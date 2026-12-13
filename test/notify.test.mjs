import { test } from "node:test";
import assert from "node:assert/strict";
import { run } from "../workers/notify/notify.js";

const env = (count, sent, binds = []) => ({
  FROM: "avisos@noba.mx", TO: "owner@noba.mx", ADMIN_URL: "https://noba.mx/admin/",
  DB: { prepare: () => ({ bind: (...a) => { binds.push(a); return { first: async () => ({ n: count }) }; } }) },
  SEND: { send: async (m) => sent.push(m) },
});
const makeMessage = (from, to, raw) => ({ from, to, raw });
const T = 1797000900000;

test("no new leads: no email", async () => {
  const sent = [];
  await run(env(0, sent), T, makeMessage);
  assert.equal(sent.length, 0);
});
test("new leads: one email with the count and no personal data", async () => {
  const sent = [], binds = [];
  await run(env(3, sent, binds), T, makeMessage);
  assert.equal(sent.length, 1);
  assert.deepEqual(binds[0], [1797000000, 1797000900]);
  assert.match(sent[0].raw, /Subject: Noba: 3 solicitudes nuevas/);
  assert.match(sent[0].raw, /https:\/\/noba\.mx\/admin\//);
  assert.match(sent[0].raw, /Message-ID: </);
  assert.equal(/\d{10}/.test(sent[0].raw.replace(/Message-ID:.*\n/, "").replace(/Date:.*\n/, "")), false);
});
test("singular wording", async () => {
  const sent = [];
  await run(env(1, sent), T, makeMessage);
  assert.match(sent[0].raw, /1 solicitud nueva/);
});
