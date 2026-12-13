<h1 align="center">noba.mx</h1>
<p align="center"><b>Paneles solares en CDMX.</b> Un cotizador que parte del recibo de luz y termina en WhatsApp.</p>
<p align="center">
  <img alt="status" src="https://img.shields.io/badge/status-build%20complete%2C%20not%20launched-orange">
  <img alt="stack" src="https://img.shields.io/badge/stack-Cloudflare%20Pages%20%2B%20D1-F38020">
  <img alt="cost" src="https://img.shields.io/badge/cost-free%20tier-brightgreen">
  <img alt="deps" src="https://img.shields.io/badge/runtime%20deps-0-blue">
</p>

> **Not launched.** The site is built but every business figure is a placeholder. The deploy workflow refuses to run until `npm run gate` passes.

## What it does

1. The visitor types their CFE bill, name and WhatsApp number, accepts the privacy notice, and gets an estimate: panels, kWp, savings, investment range, monthly payment.
2. The lead is saved in Cloudflare D1 and deleted automatically after **12 months**.
3. A prefilled WhatsApp message opens the conversation with sales.

```
Browser ──► Cloudflare Pages (public/)           static page, strict CSP, no third-party requests
   │
   └─ POST /api/lead ──► Pages Function ──► Turnstile siteverify
                              │
                              └──► D1 `leads`  ──► GitHub Action deletes rows > 365 days
```

## Repo map

| Path | What |
|---|---|
| `public/` | The site: `index.html`, `assets/`, self-hosted fonts and libraries, `privacidad/`, `_headers` |
| `functions/api/lead.js` | Lead endpoint: validation, Turnstile, parameterized insert |
| `functions/admin/` | Owner-only lead list and CSV export, behind Cloudflare Access (verified server-side) |
| `workers/notify/` | Cron Worker that emails a count of new leads (no personal data) |
| `migrations/` | D1 schema |
| `scripts/launch-gate.mjs` | Fails while any placeholder or pre-launch setting remains |
| `scripts/retention.sql`, `arco-delete.sql` | 12-month purge, ARCO deletion template |
| `docs/` | `PLAN.md`, `AGENTS.md`, `LAUNCH-CHECKLIST.md`, `security/`, `legal/` |
| `.github/workflows/` | `ci.yml` (every push), `deploy.yml` (manual, gated), `retention.yml` |

## Develop

```bash
npm test                 # unit + site tests (Node >= 20, no install needed)
npm run gate             # what still blocks launch
cp .dev.vars.example .dev.vars
npm run db:migrate:local
npm run dev              # wrangler Pages dev server (Cloudflare dummy Turnstile keys)
```

### Preview the page
`npm run dev` and open <http://127.0.0.1:8788>. It serves `public/` with the real security headers. The Turnstile box shows an error until a real site key is set in `public/assets/config.js`; that is expected.

## Contributing
`main` is protected: open a pull request, CI (`test`) must pass, then squash-merge. Direct pushes are blocked, including for admins.

## Security and privacy

- Strict CSP (no `unsafe-inline`), HSTS, COOP/CORP, `nosniff`, locked Permissions-Policy.
- Fonts and JS libraries are self-hosted: visitors' IPs never go to Google or a CDN.
- Turnstile + honeypot + server-side validation; fail-closed; parameterized SQL; no IP or user agent stored; no personal data in logs.
- Mexican privacy law (LFPDPPP, 2025 text): privacy notice, explicit consent, ARCO rights procedure, 12-month retention.
- Details: [`docs/security/SECURITY-PLAN.md`](docs/security/SECURITY-PLAN.md), [`docs/legal/LFPDPPP-compliance.md`](docs/legal/LFPDPPP-compliance.md). Not legal advice; a lawyer must review before launch.

## How it was built

An agent pipeline with one role per stage: Opus for design and security review, Sonnet for building, Haiku for fast checks, and a human for every merge and deploy. See [`docs/AGENTS.md`](docs/AGENTS.md).

## Launch

Follow [`docs/LAUNCH-CHECKLIST.md`](docs/LAUNCH-CHECKLIST.md). Nothing ships until the gate is green and the owner approves the Deploy run.

<sub>Noba is backed by Microsistemas. © Noba.</sub>
