import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { scan } from "../scripts/launch-gate.mjs";

function site(files) {
  const root = mkdtempSync(join(tmpdir(), "gate-"));
  for (const [p, c] of Object.entries(files)) {
    const f = join(root, p); mkdirSync(join(f, ".."), { recursive: true }); writeFileSync(f, c);
  }
  return root;
}
const clean = { "public/index.html": "<p>ok</p>", "public/robots.txt": "User-agent: *\nAllow: /\n", "wrangler.toml": 'database_id = "abc"' };

test("clean site passes", () => assert.deepEqual(scan(site(clean)), []));
test("[[PLACEHOLDER]] text blocks launch", () =>
  assert.ok(scan(site({ ...clean, "public/index.html": "<p>[[PLACEHOLDER: x]]</p>" })).length > 0));
test("class=ph marker blocks launch", () =>
  assert.ok(scan(site({ ...clean, "public/index.html": '<span class="ph">x</span>' })).length > 0));
test("isPlaceholder true blocks launch", () =>
  assert.ok(scan(site({ ...clean, "public/assets/config.js": "isPlaceholder: true," })).length > 0));
test("TODO and empty href=# block launch", () => {
  assert.ok(scan(site({ ...clean, "public/assets/app.js": "// TODO fix" })).length > 0);
  assert.ok(scan(site({ ...clean, "public/index.html": '<a href="#">x</a>' })).length > 0);
});
test("unset D1 id blocks launch", () =>
  assert.ok(scan(site({ ...clean, "wrangler.toml": 'database_id = "REPLACE_WITH_D1_ID_BEFORE_DEPLOY"' })).length > 0));
test("robots Disallow-all and noindex block launch", () => {
  assert.ok(scan(site({ ...clean, "public/robots.txt": "User-agent: *\nDisallow: /\n" })).length > 0);
  assert.ok(scan(site({ ...clean, "public/privacidad/index.html": '<meta name="robots" content="noindex">' })).length > 0);
});
