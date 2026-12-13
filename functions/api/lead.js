import { validateLead } from '../_lib/validate.js';

const MAX_BYTES = 4096;
const VERIFY_URL = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

function json(status, body, extra = {}) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
  });
}
const fail = (status, error) => json(status, { ok: false, error });

async function verifyTurnstile(token, secret, hostname) {
  if (!secret) return false;
  try {
    const res = await fetch(VERIFY_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ secret, response: token }).toString(),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data = await res.json();
    return data?.success === true && (!hostname || data.hostname === hostname);
  } catch {
    return false;
  }
}

// Reads at most MAX_BYTES, so an oversized chunked body is never buffered whole.
async function readCapped(request) {
  if (!request.body) return '';
  const chunks = [];
  let size = 0;
  for await (const chunk of request.body) {
    size += chunk.byteLength;
    if (size > MAX_BYTES) return null;
    chunks.push(chunk);
  }
  return new Response(new Blob(chunks)).text();
}

export async function onRequestPost({ request, env }) {
  if (env.ALLOWED_ORIGIN && request.headers.get('origin') !== env.ALLOWED_ORIGIN) {
    return fail(403, 'forbidden');
  }

  const ct = (request.headers.get('content-type') || '').toLowerCase();
  if (!/^application\/json\s*(;|$)/.test(ct)) return fail(415, 'unsupported');

  const declared = Number(request.headers.get('content-length'));
  if (Number.isFinite(declared) && declared > MAX_BYTES) return fail(413, 'too_large');

  let text;
  try {
    text = await readCapped(request);
  } catch {
    return fail(400, 'invalid');
  }
  if (text === null) return fail(413, 'too_large');

  let body;
  try {
    body = JSON.parse(text);
  } catch {
    return fail(400, 'invalid');
  }

  if (body && typeof body === 'object' && typeof body.website === 'string' && body.website !== '') {
    return json(200, { ok: true }); // honeypot: silently drop
  }

  const v = validateLead(body);
  if (!v.ok) return fail(400, v.error);
  const d = v.value;

  if (!(await verifyTurnstile(d.turnstile_token, env.TURNSTILE_SECRET, env.TURNSTILE_HOSTNAME))) return fail(403, 'turnstile');

  const now = Math.floor(Date.now() / 1000);
  try {
    await env.DB.prepare(
      'INSERT INTO leads (id, created_at, nombre, whatsapp, tipo, recibo_mxn, paneles, kwp, inv_min, inv_max, consent_at, aviso_version) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).bind(
      crypto.randomUUID(), now, d.nombre, d.whatsapp, d.tipo, d.recibo,
      d.paneles, d.kwp, d.inv_min, d.inv_max, now, d.aviso_version,
    ).run();
  } catch {
    console.error('lead_insert_failed');
    return fail(500, 'server');
  }
  return json(200, { ok: true });
}

export async function onRequest() {
  return json(405, { ok: false, error: 'method' }, { allow: 'POST' });
}
