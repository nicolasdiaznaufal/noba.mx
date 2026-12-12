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
- [ ] API token limited to Pages edit + D1 edit; add as GitHub secrets `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID`

## GitHub
- [ ] Branch protection on `main` (PR + CI required), 2FA, secret scanning, Dependabot on
- [ ] Environment `production` with required reviewer
- [ ] Variable `DEPLOYED=true` after launch to enable the retention job

## Go live
- [ ] `public/robots.txt` Allow, remove `noindex`, add sitemap
- [ ] Run **Deploy** workflow
