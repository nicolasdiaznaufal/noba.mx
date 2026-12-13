import { toCsv } from '../_lib/csv.js';

const COLS = ['created_at', 'nombre', 'whatsapp', 'tipo', 'recibo_mxn', 'paneles', 'kwp', 'inv_min', 'inv_max', 'aviso_version', 'id'];
const SQL = `SELECT ${COLS.join(', ')} FROM leads ORDER BY created_at DESC LIMIT 1000`;
const SECURE = {
  'content-security-policy': "default-src 'none'; style-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer',
};
const esc = (v) => String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const when = (t) => new Date(t * 1000).toLocaleString('es-MX', { timeZone: 'America/Mexico_City' });

export async function onRequestGet({ request, env }) {
  let rows;
  try {
    rows = (await env.DB.prepare(SQL).all()).results;
  } catch {
    console.error('admin_query_failed');
    return new Response('Error', { status: 500, headers: SECURE });
  }
  if (new URL(request.url).searchParams.get('format') === 'csv') {
    const data = rows.map((r) => ({ ...r, created_at: new Date(r.created_at * 1000).toISOString() }));
    return new Response('﻿' + toCsv(COLS, data), {
      headers: { ...SECURE, 'content-type': 'text/csv; charset=utf-8', 'content-disposition': 'attachment; filename="noba-leads.csv"' },
    });
  }
  const body = rows.map((r) => `<tr><td>${esc(when(r.created_at))}</td><td>${esc(r.nombre)}</td><td><a href="https://wa.me/52${esc(r.whatsapp)}" rel="noreferrer">${esc(r.whatsapp)}</a></td><td>${esc(r.tipo)}</td><td>$${esc(r.recibo_mxn)}</td><td>${esc(r.paneles)}</td><td>${esc(r.kwp)}</td></tr>`).join('');
  const html = `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Noba: solicitudes</title><link rel="stylesheet" href="/assets/admin.css"></head><body><h1>Solicitudes (${rows.length})</h1><p><a href="?format=csv">Descargar CSV</a>. Datos personales: no compartir; se borran a los 12 meses.</p><div class="scroll"><table><thead><tr><th>Fecha</th><th>Nombre</th><th>WhatsApp</th><th>Tipo</th><th>Recibo</th><th>Paneles</th><th>kWp</th></tr></thead><tbody>${body}</tbody></table></div></body></html>`;
  return new Response(html, { headers: { ...SECURE, 'content-type': 'text/html; charset=utf-8' } });
}
