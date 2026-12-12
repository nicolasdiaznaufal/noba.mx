import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateLead, normalizeWhatsapp } from '../functions/_lib/validate.js';

const base = () => ({
  tipo: 'casa', recibo: 2500, nombre: '  Ana Pérez ', whatsapp: '55 1234-5678',
  paneles: 8, kwp: 4.4, inv_min: 80000, inv_max: 100000,
  consent: true, aviso_version: '2026-12-12', turnstile_token: 'tok', website: '',
});

test('valid input is normalized', () => {
  const r = validateLead(base());
  assert.equal(r.ok, true);
  assert.equal(r.value.nombre, 'Ana Pérez');
  assert.equal(r.value.whatsapp, '5512345678');
  assert.equal(r.value.tipo, 'casa');
});

test('normalizeWhatsapp', () => {
  assert.equal(normalizeWhatsapp('5512345678'), '5512345678');
  assert.equal(normalizeWhatsapp('+52 55 1234 5678'), '5512345678');
  assert.equal(normalizeWhatsapp('525512345678'), '5512345678');
  assert.equal(normalizeWhatsapp('12345'), null);
  assert.equal(normalizeWhatsapp('12 5512345678'), null);
  assert.equal(normalizeWhatsapp(5512345678), null);
});

test('control chars stripped from nombre', () => {
  const r = validateLead({ ...base(), nombre: 'A\u0000n\u0007a\n' });
  assert.equal(r.value.nombre, 'Ana');
});

const bad = [
  ['tipo not whitelisted', { tipo: 'otro' }],
  ['tipo missing', { tipo: undefined }],
  ['recibo too low', { recibo: 499 }],
  ['recibo too high', { recibo: 10_000_001 }],
  ['recibo string', { recibo: '2500' }],
  ['recibo NaN', { recibo: NaN }],
  ['recibo null', { recibo: null }],
  ['nombre empty', { nombre: '   ' }],
  ['nombre only control chars', { nombre: '\u0001\u0002' }],
  ['nombre too long', { nombre: 'a'.repeat(81) }],
  ['nombre not string', { nombre: 5 }],
  ['whatsapp short', { whatsapp: '123' }],
  ['whatsapp 11 digits', { whatsapp: '55123456789' }],
  ['whatsapp 12 not 52', { whatsapp: '125512345678' }],
  ['paneles float', { paneles: 2.5 }],
  ['paneles zero', { paneles: 0 }],
  ['kwp Infinity', { kwp: Infinity }],
  ['kwp negative', { kwp: -1 }],
  ['inv_min string', { inv_min: 'x' }],
  ['inv_max < inv_min', { inv_min: 200000, inv_max: 100 }],
  ['aviso is an old/other version', { aviso_version: '2026-01-15' }],
  ['aviso bad format', { aviso_version: '15/01/2026' }],
  ['aviso missing', { aviso_version: undefined }],
  ['token missing', { turnstile_token: '' }],
  ['token not string', { turnstile_token: 1 }],
];
for (const [name, patch] of bad) {
  test(`invalid: ${name}`, () => {
    const r = validateLead({ ...base(), ...patch });
    assert.deepEqual(r, { ok: false, error: 'invalid' });
  });
}

test('consent must be exactly true', () => {
  for (const c of [false, 'true', 1, undefined, null]) {
    assert.deepEqual(validateLead({ ...base(), consent: c }), { ok: false, error: 'consent' });
  }
});

test('non-object bodies invalid', () => {
  for (const b of [null, [], 'x', 5]) assert.deepEqual(validateLead(b), { ok: false, error: 'invalid' });
});

test('nombre: bidi and zero-width characters are stripped', () => {
  const r = validateLead({ ...base(), nombre: 'Ana\u202E\u200B Pérez' });
  assert.equal(r.ok, true);
  assert.equal(r.value.nombre, 'Ana Pérez');
});
