import { test } from "node:test";
import assert from "node:assert/strict";
import { verifyAccess } from "../functions/_lib/access.js";
import { toCsv } from "../functions/_lib/csv.js";
import { onRequest as guard } from "../functions/admin/_middleware.js";
import { onRequestGet } from "../functions/admin/index.js";

const TEAM = "https://noba.cloudflareaccess.com", AUD = "aud-123";
const env = { ACCESS_TEAM_DOMAIN: TEAM, ACCESS_AUD: AUD };
const b64 = (x) => Buffer.from(typeof x === "string" ? x : JSON.stringify(x)).toString("base64url");

const { publicKey, privateKey } = await crypto.subtle.generateKey(
  { name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
const jwk = { ...(await crypto.subtle.exportKey("jwk", publicKey)), kid: "k1" };
const certs = async () => new Response(JSON.stringify({ keys: [jwk] }));
const now = () => Math.floor(Date.now() / 1000);

async function token(claims = {}, header = {}) {
  const h = b64({ alg: "RS256", kid: "k1", ...header });
  const p = b64({ iss: TEAM, aud: [AUD], exp: now() + 300, email: "owner@noba.mx", ...claims });
  const s = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", privateKey, new TextEncoder().encode(`${h}.${p}`));
  return `${h}.${p}.${Buffer.from(s).toString("base64url")}`;
}
const req = (t, url = "https://noba.mx/admin/") => new Request(url, t ? { headers: { "cf-access-jwt-assertion": t } } : {});

test("access: valid token passes", async () => assert.equal(await verifyAccess(req(await token()), env, certs), true));
test("access: fails closed", async () => {
  const good = await token();
  assert.equal(await verifyAccess(req(), env, certs), false, "no token");
  assert.equal(await verifyAccess(req(good), {}, certs), false, "unconfigured");
  assert.equal(await verifyAccess(req(await token({ exp: now() - 1 })), env, certs), false, "expired");
  assert.equal(await verifyAccess(req(await token({ aud: ["other"] })), env, certs), false, "aud");
  assert.equal(await verifyAccess(req(await token({ iss: "https://evil.example" })), env, certs), false, "iss");
  assert.equal(await verifyAccess(req(await token({}, { alg: "none" })), env, certs), false, "alg");
  assert.equal(await verifyAccess(req(await token({}, { kid: "zz" })), env, certs), false, "kid");
  const [h, , s] = good.split(".");
  assert.equal(await verifyAccess(req(`${h}.${b64({ iss: TEAM, aud: [AUD], exp: now() + 300 })}.${s}`), env, certs), false, "tampered");
  assert.equal(await verifyAccess(req("garbage"), env, certs), false, "garbage");
  assert.equal(await verifyAccess(req(good), env, async () => { throw new Error("net"); }), false, "certs down");
});

test("middleware returns 403 without a token and does not call next", async () => {
  let called = false;
  const res = await guard({ request: req(), env, next: () => { called = true; return new Response("x"); } });
  assert.equal(res.status, 403);
  assert.equal(called, false);
});

test("csv neutralises spreadsheet formulas and quotes correctly", () => {
  const csv = toCsv(["a", "b"], [{ a: "=HYPERLINK(1)", b: 'x,"y"' }, { a: "+52", b: -5 }, { a: "@cmd", b: "line\nbreak" }]);
  assert.match(csv, /'=HYPERLINK\(1\)/);
  assert.match(csv, /"x,""y"""/);
  assert.match(csv, /'\+52,-5/);
  assert.match(csv, /'@cmd,"line\nbreak"/);
});

const row = { id: "1", created_at: 1797000000, nombre: "<script>x</script>", whatsapp: "5512345678", tipo: "casa", recibo_mxn: 4500, paneles: 8, kwp: 4.4, inv_min: 1, inv_max: 2, consent_at: 1797000000, aviso_version: "2026-12-12" };
const DB = { prepare: () => ({ all: async () => ({ results: [row] }) }) };

test("admin page escapes values and sends strict headers", async () => {
  const res = await onRequestGet({ request: req(null), env: { DB } });
  const html = await res.text();
  assert.equal(html.includes("<script>x"), false);
  assert.match(html, /&lt;script&gt;/);
  assert.match(res.headers.get("content-security-policy"), /default-src 'none'/);
  assert.equal(res.headers.get("cache-control"), "no-store");
  assert.match(res.headers.get("x-robots-tag"), /noindex/);
});

test("admin csv download", async () => {
  const res = await onRequestGet({ request: req(null, "https://noba.mx/admin/?format=csv"), env: { DB } });
  assert.match(res.headers.get("content-type"), /text\/csv/);
  assert.match(res.headers.get("content-disposition"), /attachment/);
  assert.match(await res.text(), /5512345678/);
});

test("admin db failure is a generic 500", async () => {
  const res = await onRequestGet({ request: req(null), env: { DB: { prepare: () => { throw new Error("secret detail"); } } } });
  assert.equal(res.status, 500);
  assert.equal((await res.text()).includes("secret detail"), false);
});
