import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, existsSync } from "node:fs";

const html = readFileSync("public/index.html", "utf8");
const headers = existsSync("public/_headers") ? readFileSync("public/_headers", "utf8") : "";

test("index.html has no inline <script> bodies or <style> blocks", () => {
  assert.equal(/<style[\s>]/i.test(html), false, "inline <style> found");
  for (const m of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
    if (!/\bsrc=/.test(m[1])) assert.fail("inline <script> found");
  }
  assert.equal(/\sstyle="/i.test(html), false, "inline style attribute found");
  assert.equal(/\son[a-z]+="/i.test(html), false, "inline event handler found");
});

test("page loads no third-party hosts except Cloudflare Turnstile", () => {
  const hosts = new Set([...html.matchAll(/(?:src|href)="(https?:\/\/[^"/]+)/g)].map(m => m[1]));
  for (const h of hosts) {
    assert.ok(h === "https://challenges.cloudflare.com" || h === "https://wa.me", `unexpected host ${h}`);
  }
});

test("form has consent checkbox, honeypot, turnstile slot and privacy link", () => {
  assert.match(html, /id="consent"[^>]*type="checkbox"|type="checkbox"[^>]*id="consent"/);
  assert.match(html, /id="website"/);
  assert.match(html, /id="ts"/);
  assert.match(html, /href="\/privacidad\/"/);
});

test("_headers sets a strict CSP and core security headers", () => {
  assert.ok(headers.length > 0, "public/_headers missing");
  const csp = /Content-Security-Policy:\s*(.+)/.exec(headers)?.[1] ?? "";
  assert.ok(csp, "no CSP");
  assert.equal(/unsafe-inline|unsafe-eval/.test(csp), false, "CSP allows unsafe-*");
  for (const d of ["default-src 'none'", "script-src 'self' https://challenges.cloudflare.com", "connect-src 'self'", "frame-src https://challenges.cloudflare.com", "frame-ancestors 'none'", "base-uri 'none'", "form-action 'self'"]) {
    assert.ok(csp.includes(d), `CSP missing: ${d}`);
  }
  for (const h of ["Strict-Transport-Security", "X-Content-Type-Options: nosniff", "Referrer-Policy", "Permissions-Policy", "Cross-Origin-Opener-Policy"]) {
    assert.ok(headers.includes(h), `missing header ${h}`);
  }
});

test("/api/* responses are never cached", () => {
  assert.match(headers, /\/api\/\*[\s\S]*?Cache-Control:\s*no-store/);
});

test("mutable assets are not cached as immutable (no content hash in names)", () => {
  assert.equal(/\/assets\/\*\s*\n\s*Cache-Control:[^\n]*immutable/.test(headers), false);
  assert.match(headers, /\/assets\/fonts\/\*[\s\S]*?immutable/);
});

test("client limits match the server validator", () => {
  const app = readFileSync("public/assets/app.js", "utf8");
  assert.match(app, /10_?000_?000/);
  assert.match(app, /startsWith\("52"\)/);
  assert.match(html, /id="nombre"[^>]*maxlength="80"/);
});

test("deploy workflow only runs from main and uses env-scoped secrets", () => {
  const wf = readFileSync(".github/workflows/deploy.yml", "utf8");
  assert.match(wf, /if:\s*github\.ref == 'refs\/heads\/main'/);
  assert.match(wf, /secrets\.CF_DEPLOY_TOKEN/);
  assert.equal(/secrets\.CLOUDFLARE_API_TOKEN/.test(wf), false);
  const ret = readFileSync(".github/workflows/retention.yml", "utf8");
  assert.match(ret, /environment:\s*retention/);
  assert.match(ret, /secrets\.CF_RETENTION_TOKEN/);
});
