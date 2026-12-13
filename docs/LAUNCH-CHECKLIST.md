# Launch checklist (nothing here is done yet)

## Business facts (replace every `[[PLACEHOLDER]]`, then `npm run gate` must pass)
- [ ] Real price per kWp, CFE tariff, sun hours, panel wattage, financing terms; set `isPlaceholder: false` in `public/assets/config.js`
- [ ] 3 real cases with permission, real photos, certifications
- [ ] Legal name, address and RFC of the responsible party in the privacy notice
- [ ] Social links, final simplified-notice text

## Legal
- [ ] Lawyer reviews `public/privacidad/index.html` and `docs/legal/` (not legal advice)
- [ ] `privacidad@noba.mx` working and monitored; ARCO procedure owner named

## Cloudflare (free)
- [ ] Add `noba.mx` to Cloudflare DNS, set nameservers at the registrar, enable DNSSEC
- [ ] Create Pages project `noba-mx`; D1 database `noba-leads`; put its id in `wrangler.toml`
- [ ] Turnstile widget: site key in `config.js`, secret as Pages secret `TURNSTILE_SECRET`
- [ ] Email Routing: `ventas@`, `privacidad@` -> owner inbox; SPF, DKIM, DMARC
- [ ] WAF rate-limit rule on `/api/lead`
- [ ] Create the Pages project as **Direct Upload** (NOT Git integration, which would deploy without the launch gate)
- [ ] Two scoped API tokens: `CF_DEPLOY_TOKEN` (Pages edit + D1 edit) as secret of GitHub environment `production`; `CF_RETENTION_TOKEN` (D1 edit only) as secret of environment `retention`; `CF_ACCOUNT_ID` in both

## Lead inbox and alerts
- [ ] Cloudflare Zero Trust (free plan): Access application for `noba.mx/admin*` (and the `*.pages.dev` host), policy = your email only
- [ ] Pages variables `ACCESS_TEAM_DOMAIN`, `ACCESS_AUD`, `TURNSTILE_HOSTNAME` (without the first two, `/admin` answers 403)
- [ ] Email Routing: verify your inbox as a destination address
- [ ] Put the D1 id in `workers/notify/wrangler.toml`, then `npx wrangler secret put TO -c workers/notify/wrangler.toml` and `npx wrangler deploy -c workers/notify/wrangler.toml`
- [ ] Submit one test lead: it shows at `/admin/` and an email arrives within 15 minutes; then delete it

## GitHub
- [x] Branch protection on `main` (PR + passing CI, no force-push, admins included), secret scanning + push protection, Dependabot alerts: done 2026-12-12
- [ ] 2FA on your GitHub and Cloudflare accounts (only you can enable it)
- [x] Environments `production` and `retention` limited to `main`, you as required reviewer (secrets still to add)
- [ ] Retention is a legal duty (12 months): set `DEPLOYED=true` the same day you deploy; GitHub pauses schedules after 60 days without repo activity, so also run the workflow manually each quarter and check the oldest `created_at` (`SELECT MIN(created_at) FROM leads`)
- [ ] Variable `DEPLOYED=true` after launch to enable the retention job

## Go live
- [ ] `public/robots.txt` Allow, remove `noindex`, add sitemap
- [ ] Run **Deploy** workflow
