# Noba MX: build plan (Plan A)

Cloudflare Pages (static `public/`) + Pages Function `POST /api/lead` + D1 (`leads`) + Turnstile.
Source in GitHub; CI checks every push; deploy is manual and blocked by the launch gate while placeholders remain. **Not launched.**

## API contract: `POST /api/lead` (JSON)
Request: `{ tipo: "casa"|"empresa", recibo: number (500..10_000_000), nombre: string (1..80), whatsapp: string (10 digits MX, non-digits stripped), paneles: int, kwp: number, inv_min: number, inv_max: number, consent: true, aviso_version: string, turnstile_token: string, website: "" }` (`website` is a honeypot: non-empty = silently accept and drop).
Responses: `200 {ok:true}`; `400 {ok:false,error:"invalid"|"consent"}`; `403 {ok:false,error:"turnstile"}`; `405`; `413`; `415`; `500 {ok:false,error:"server"}`. Never echo input or internals.
Bindings: `DB` (D1), `TURNSTILE_SECRET` (secret), optional `ALLOWED_ORIGIN`.
D1 `leads`: `id TEXT PK (uuid)`, `created_at INTEGER (unix s)`, `nombre`, `whatsapp`, `tipo`, `recibo_mxn`, `paneles`, `kwp`, `inv_min`, `inv_max`, `consent_at INTEGER`, `aviso_version`. No IP, no user agent stored.
Retention: rows older than 365 days are deleted by a scheduled GitHub Action.

## Tasks
1. Repo scaffold, cleanup, ignore rules (done by controller).
2. Backend: function, validation, Turnstile verify, D1 migration, retention SQL, tests. (Sonnet)
3. Legal and security docs, privacy notice page, ARCO procedure. (Opus)
4. Frontend: split inline CSS/JS, self-host fonts and libraries, wire form to API with consent and Turnstile, strict CSP headers. (controller)
5. Launch gate + site checks + CI + retention workflow + manual deploy workflow. (controller)
6. README, agent pipeline doc. (controller)
7. Whole-branch review by Opus, one fix pass, PR to `main`. Not merged, not deployed.

## Placeholder rule
Any unknown business fact is written `[[PLACEHOLDER: what is needed]]` in user-visible text, or `isPlaceholder: true` in config. `npm run gate` fails while any exist.
