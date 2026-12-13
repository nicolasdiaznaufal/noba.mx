import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { onRequestPost, onRequest } from '../functions/api/lead.js';

const payload = () => ({
  tipo: 'empresa', recibo: 30000, nombre: 'Secreto Nombre', whatsapp: '+52 55 1234 5678',
  paneles: 20, kwp: 11, inv_min: 200000, inv_max: 260000,
  consent: true, aviso_version: '2026-12-12', turnstile_token: 'tok', website: '',
});

function fakeDB({ fail = false } = {}) {
  const rows = [];
  return {
    rows,
    prepare(sql) {
      return { bind: (...args) => ({ run: async () => {
        if (fail) throw new Error('boom');
        rows.push({ sql, args }); return { success: true };
      } }) };
    },
  };
}

let fetchCalls;
function mockFetch(impl) {
  fetchCalls = [];
  globalThis.fetch = async (url, init) => { fetchCalls.push({ url, init }); return impl(url, init); };
}
const tsOk = () => new Response(JSON.stringify({ success: true }), { status: 200 });
const tsBad = () => new Response(JSON.stringify({ success: false }), { status: 200 });

function req(body, { method = 'POST', headers = {}, raw } = {}) {
  return new Request('https://noba.mx/api/lead', {
    method,
    headers: { 'content-type': 'application/json', ...headers },
    body: method === 'GET' ? undefined : (raw ?? JSON.stringify(body)),
  });
}
const mkEnv = (extra = {}) => ({ DB: fakeDB(), TURNSTILE_SECRET: 'sek', ...extra });

beforeEach(() => mockFetch(tsOk));

test('happy path stores normalized row', async () => {
  const env = mkEnv();
  const res = await onRequestPost({ request: req(payload()), env });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(res.headers.get('cache-control'), 'no-store');
  assert.equal(env.DB.rows.length, 1);
  const { sql, args } = env.DB.rows[0];
  assert.match(sql, /INSERT INTO leads/i);
  assert.match(args[0], /^[0-9a-f-]{36}$/);
  assert.ok(Number.isInteger(args[1]) && Math.abs(args[1] - Date.now() / 1000) < 10);
  assert.ok(args.includes('5512345678'));
  assert.ok(args.includes('Secreto Nombre'));
  assert.ok(args.includes('2026-12-12'));
  assert.ok(!args.includes('tok'));
  assert.equal(args.filter((a) => a === args[1]).length >= 2, true); // consent_at
  const f = fetchCalls[0];
  assert.equal(f.url, 'https://challenges.cloudflare.com/turnstile/v0/siteverify');
  assert.equal(f.init.method, 'POST');
  assert.doesNotMatch(String(f.init.body), /remoteip/);
  assert.match(String(f.init.body), /secret=sek|"secret":"sek"/);
});

test('response never echoes name', async () => {
  const res = await onRequestPost({ request: req(payload()), env: mkEnv() });
  assert.doesNotMatch(await res.text(), /Secreto/);
  const bad = await onRequestPost({ request: req({ ...payload(), recibo: 1 }), env: mkEnv() });
  assert.doesNotMatch(await bad.text(), /Secreto/);
});

test('invalid field -> 400 invalid, nothing stored, no turnstile call', async () => {
  const env = mkEnv();
  const res = await onRequestPost({ request: req({ ...payload(), whatsapp: '12' }), env });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { ok: false, error: 'invalid' });
  assert.equal(env.DB.rows.length, 0);
  assert.equal(fetchCalls.length, 0);
});

test('missing consent -> 400 consent', async () => {
  const env = mkEnv();
  const res = await onRequestPost({ request: req({ ...payload(), consent: false }), env });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { ok: false, error: 'consent' });
  assert.equal(env.DB.rows.length, 0);
});

test('malformed JSON -> 400 invalid', async () => {
  const res = await onRequestPost({ request: req(null, { raw: '{nope' }), env: mkEnv() });
  assert.equal(res.status, 400);
  assert.deepEqual(await res.json(), { ok: false, error: 'invalid' });
});

test('honeypot returns 200 and drops', async () => {
  const env = mkEnv();
  const res = await onRequestPost({ request: req({ ...payload(), website: 'http://spam' }), env });
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
  assert.equal(env.DB.rows.length, 0);
  assert.equal(fetchCalls.length, 0);
});

test('turnstile failure -> 403, nothing stored', async () => {
  mockFetch(tsBad);
  const env = mkEnv();
  const res = await onRequestPost({ request: req(payload()), env });
  assert.equal(res.status, 403);
  assert.deepEqual(await res.json(), { ok: false, error: 'turnstile' });
  assert.equal(env.DB.rows.length, 0);
});

test('turnstile non-200 / bad json -> 403', async () => {
  mockFetch(() => new Response('x', { status: 500 }));
  let res = await onRequestPost({ request: req(payload()), env: mkEnv() });
  assert.equal(res.status, 403);
  mockFetch(() => new Response('not json', { status: 200 }));
  res = await onRequestPost({ request: req(payload()), env: mkEnv() });
  assert.equal(res.status, 403);
});

test('fetch throws -> 403', async () => {
  mockFetch(() => { throw new Error('net'); });
  const env = mkEnv();
  const res = await onRequestPost({ request: req(payload()), env });
  assert.equal(res.status, 403);
  assert.equal(env.DB.rows.length, 0);
});

test('missing TURNSTILE_SECRET fails closed', async () => {
  const env = mkEnv({ TURNSTILE_SECRET: undefined });
  const res = await onRequestPost({ request: req(payload()), env });
  assert.equal(res.status, 403);
  assert.equal(env.DB.rows.length, 0);
});

test('wrong content-type -> 415', async () => {
  const res = await onRequestPost({ request: req(payload(), { headers: { 'content-type': 'text/plain' } }), env: mkEnv() });
  assert.equal(res.status, 415);
});

test('oversize body -> 413 (header and actual)', async () => {
  const big = JSON.stringify({ ...payload(), nombre: 'a'.repeat(5000) });
  let res = await onRequestPost({ request: req(null, { raw: big }), env: mkEnv() });
  assert.equal(res.status, 413);
  const r2 = req(null, { raw: big, headers: { 'content-length': '10' } });
  res = await onRequestPost({ request: r2, env: mkEnv() });
  assert.equal(res.status, 413);
});

test('GET -> 405 with Allow', async () => {
  const res = await onRequest({ request: req(null, { method: 'GET' }), env: mkEnv() });
  assert.equal(res.status, 405);
  assert.equal(res.headers.get('allow'), 'POST');
});

test('origin mismatch -> 403; match ok; unset ok', async () => {
  const env = mkEnv({ ALLOWED_ORIGIN: 'https://noba.mx' });
  let res = await onRequestPost({ request: req(payload(), { headers: { origin: 'https://evil.com' } }), env });
  assert.equal(res.status, 403);
  res = await onRequestPost({ request: req(payload()), env });
  assert.equal(res.status, 403);
  assert.equal(env.DB.rows.length, 0);
  res = await onRequestPost({ request: req(payload(), { headers: { origin: 'https://noba.mx' } }), env });
  assert.equal(res.status, 200);
});

test('D1 error -> 500 server', async () => {
  const env = mkEnv({ DB: fakeDB({ fail: true }) });
  const res = await onRequestPost({ request: req(payload()), env });
  assert.equal(res.status, 500);
  assert.deepEqual(await res.json(), { ok: false, error: 'server' });
});

test('turnstile token from another hostname is rejected when TURNSTILE_HOSTNAME is set', async () => {
  const real = globalThis.fetch;
  globalThis.fetch = async () => new Response(JSON.stringify({ success: true, hostname: 'evil.example' }));
  try {
    const request = new Request('https://noba.mx/api/lead', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ tipo: 'casa', recibo: 2500, nombre: 'Ana', whatsapp: '5512345678', paneles: 8, kwp: 4.4, inv_min: 1, inv_max: 2, consent: true, aviso_version: '2026-12-12', turnstile_token: 't', website: '' }),
    });
    const { onRequestPost } = await import('../functions/api/lead.js');
    const res = await onRequestPost({ request, env: { TURNSTILE_SECRET: 's', TURNSTILE_HOSTNAME: 'noba.mx', DB: {} } });
    assert.equal(res.status, 403);
  } finally { globalThis.fetch = real; }
});
