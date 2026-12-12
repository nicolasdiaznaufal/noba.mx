// Pure validation/normalization for POST /api/lead. No I/O.

const TIPOS = new Set(['casa', 'empresa']);
// Version of the published privacy notice (public/privacidad). Bump both together.
export const CURRENT_AVISO_VERSION = '2026-12-12';
// eslint-disable-next-line no-control-regex
const CONTROL_RE = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g;
const INVALID = Object.freeze({ ok: false, error: 'invalid' });

const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

export function normalizeWhatsapp(input) {
  if (typeof input !== 'string') return null;
  const d = input.replace(/\D/g, '');
  if (d.length === 10) return d;
  if (d.length === 12 && d.startsWith('52')) return d.slice(2);
  return null;
}

export function validateLead(b) {
  if (b === null || typeof b !== 'object' || Array.isArray(b)) return INVALID;

  if (b.consent !== true) return { ok: false, error: 'consent' };

  if (!TIPOS.has(b.tipo)) return INVALID;
  if (!isNum(b.recibo) || b.recibo < 500 || b.recibo > 10_000_000) return INVALID;

  if (typeof b.nombre !== 'string') return INVALID;
  const nombre = b.nombre.replace(CONTROL_RE, '').trim();
  if (nombre.length < 1 || nombre.length > 80) return INVALID;

  const whatsapp = normalizeWhatsapp(b.whatsapp);
  if (!whatsapp) return INVALID;

  if (!Number.isInteger(b.paneles) || b.paneles < 1 || b.paneles > 100_000) return INVALID;
  if (!isNum(b.kwp) || b.kwp <= 0 || b.kwp > 100_000) return INVALID;
  if (!isNum(b.inv_min) || b.inv_min < 0 || b.inv_min > 1e10) return INVALID;
  if (!isNum(b.inv_max) || b.inv_max < b.inv_min || b.inv_max > 1e10) return INVALID;

  if (b.aviso_version !== CURRENT_AVISO_VERSION) return INVALID;
  if (typeof b.turnstile_token !== 'string' || b.turnstile_token.length < 1 || b.turnstile_token.length > 2048) return INVALID;

  return {
    ok: true,
    value: {
      tipo: b.tipo, recibo: b.recibo, nombre, whatsapp,
      paneles: b.paneles, kwp: b.kwp, inv_min: b.inv_min, inv_max: b.inv_max,
      aviso_version: b.aviso_version, turnstile_token: b.turnstile_token,
    },
  };
}
