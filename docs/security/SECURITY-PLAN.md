# Security plan: Noba MX

Scope: static site on Cloudflare Pages, `POST /api/lead` Pages Function, D1 `leads`, Turnstile, Email Routing, GitHub repo + Actions. Everything runs on free tiers.
Data at risk: name, WhatsApp number, CFE bill amount and estimate for each lead (see `docs/legal/LFPDPPP-compliance.md`). Low sensitivity per record. Harm comes from **bulk** exposure, such as a scraped list of phone numbers of people with high electricity bills.

Tags: **[repo]** implemented in this repo · **[CF]** manual in the Cloudflare dashboard · **[GH]** manual in GitHub · **[owner]** organisational.

## 1. Threat model (STRIDE-lite)

| # | Threat | Asset / entry point | Mitigation | Residual |
|---|---|---|---|---|
| S1 | Spoofing: bots submit fake leads, or someone submits another person's number | `/api/lead` | Turnstile verified server-side, honeypot `website`, WAF rate limit, optional `ALLOWED_ORIGIN` | Humans can still enter someone else's number. Sales confirms by WhatsApp before treating it as a real lead. |
| S2 | Spoofing: takeover of a Cloudflare or GitHub account | Dashboards, CI tokens | 2FA (hardware key or TOTP), least-privilege API tokens, access review | Phishing of the owner |
| S3 | Spoofing: email from @noba.mx | Domain | SPF, DMARC `p=reject`, DKIM for any sender | none significant |
| T1 | Tampering: SQL injection | Function → D1 | Parameterized `prepare().bind()` only; strict validation | none |
| T2 | Tampering: malicious code reaches the site (XSS, compromised dependency, compromised vendor file) | `public/`, `public/vendor/` | CSP without `unsafe-inline`, self-hosted vendored files reviewed in PRs, no runtime npm dependencies, branch protection | A compromised maintainer account. Mitigated by 2FA and PR review. |
| T3 | Tampering: CI workflow abuse (pwn request, unpinned action) | `.github/workflows` | Pin actions to commit SHA, `permissions:` minimal, no `pull_request_target`, deploy needs manual approval | none significant |
| R1 | Repudiation: "I never consented" | `consent_at`, `aviso_version` per row | Stored on every insert | No IP stored (deliberate trade-off for minimization) |
| I1 | Info disclosure: dump of D1 | Cloudflare account, API token | Token scoping, no D1 exports by default, 2FA, access review | Cloudflare insider or breach (processor risk) |
| I2 | Info disclosure: PII in logs or error responses | Function logs, API responses | Function logs only fixed strings (`lead_insert_failed`); responses never echo input; `Cache-Control: no-store` on `/api/*` | Cloudflare edge logs (IP/UA) held by Cloudflare |
| I3 | Info disclosure: third-party tracking | Page | No analytics, no pixels, self-hosted fonts/scripts; only third party is Turnstile | Turnstile signals go to Cloudflare (disclosed) |
| I4 | Info disclosure: secrets in the repo | Git history | `.gitignore`, secret scanning + push protection, secrets only in CF/GH secret stores | none significant |
| I5 | Info disclosure: ARCO ID documents in the mailbox | privacidad@ destination | Delete IDs when the case closes (ARCO procedure) | Mailbox provider |
| D1 | Denial of service / quota exhaustion | `/api/lead`, free-tier limits (Functions daily request cap, D1 writes) | WAF rate limit, Turnstile before any DB write, 4 KB body cap | Free tier fails closed (requests error out) and is never billed. A sustained flood stops lead capture for the day; WhatsApp links still work. |
| E1 | Elevation: CI token used beyond its purpose | GH Actions secrets | Separate tokens per job, account- and resource-scoped, environments with required reviewers | none significant |

## 2. Controls checklist

### Application ([repo])
- [x] [repo] CSP in `public/_headers`: `default-src 'none'`, `script-src 'self' https://challenges.cloudflare.com`, `style-src 'self'`, `frame-src https://challenges.cloudflare.com`, `connect-src 'self' https://challenges.cloudflare.com`, `form-action 'self'`, `base-uri 'none'`, `frame-ancestors 'none'`, `upgrade-insecure-requests`. **No `unsafe-inline` or `unsafe-eval`.** The only third-party origin is Turnstile.
- [x] [repo] HSTS `max-age=31536000; includeSubDomains; preload`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy` (camera, mic, geo, payment, usb off), COOP and CORP `same-origin`.
- [ ] [repo] Before submitting to hstspreload.org, confirm every subdomain of noba.mx (mail routing included) is HTTPS-only. Preload is hard to undo.
- [x] [repo] Turnstile verified server-side before any write. The IP is not sent to siteverify.
- [ ] [repo] Recommended: also check `hostname === "noba.mx"` (and `action`, if set) in the siteverify response.
- [x] [repo] Honeypot `website`: silent 200 and drop.
- [x] [repo] Strict validation (types, ranges, 10-digit phone, `consent === true`). Body cap 4 KB. JSON content type only. 405, 413 and 415 handled.
- [x] [repo] Parameterized SQL only (`prepare(...).bind(...)`).
- [x] [repo] No IP and no user agent stored. Schema in `migrations/0001_leads.sql`.
- [x] [repo] No PII in logs: only fixed error codes are logged; responses never echo input.
- [x] [repo] Retention: `scripts/retention.sql` deletes rows older than 365 days on a schedule.
- [x] [repo] Dependency-free runtime: the function imports only local modules. `package.json` has no runtime dependencies; tooling runs via `npx wrangler`.
- [x] [repo] Self-hosted fonts and libraries under `public/vendor/`. No CDN except Turnstile. No analytics or ad pixels.
- [x] [repo] Privacy notice page has no inline style or script (CSP-safe).
- [ ] [repo] CI workflows: pin every action to a full commit SHA, set `permissions: contents: read` by default, never use `pull_request_target`, run `npm test` and `npm run gate -- --report` on every push.
- [ ] [repo] `.github/dependabot.yml` for `github-actions` (and `npm` if devDependencies appear).

### Cloudflare ([CF])
- [ ] [CF] Account 2FA required for every member. Prefer security keys. Keep members to a minimum (see §6).
- [ ] [CF] Production env vars: `TURNSTILE_SECRET` as an **encrypted secret**; `ALLOWED_ORIGIN=https://noba.mx`; D1 binding `DB`.
- [ ] [CF] Turnstile widget: hostnames limited to `noba.mx` (and `www.noba.mx` if used). Managed mode. No pre-clearance cookie.
- [ ] [CF] **API tokens for CI**, one per job, account-scoped, with an expiry date (≤ 12 months) and client IP filtering left off (GitHub runners use changing IPs):
  - `CF_DEPLOY_TOKEN`: Account → *Cloudflare Pages: Edit* and *D1: Edit* (the deploy job applies D1 migrations). Held only by the `production` environment, restricted to branch `main`.
  - `CF_RETENTION_TOKEN`: Account → *D1: Edit* only.
  - Never use the Global API Key.
- [ ] [CF] **WAF rate-limiting rule** (Free plan: 1 rule, IP-based, 10 s period, path matching only):
  - Name: `lead-api-burst`
  - Expression: `(http.request.uri.path eq "/api/lead")`
  - Characteristics: IP · Period: 10 s · Requests: **5** · Action: **Block** · Duration: 10 s
  - This stops scripted bursts cheaply. Turnstile is the real gate.
- [ ] [CF] Security → Bots: Bot Fight Mode **on** (free). Check that it does not block `/api/lead` from real browsers.
- [ ] [CF] SSL/TLS: Full (strict) is not needed for Pages (origin is Cloudflare). Turn on *Always Use HTTPS* and set *Minimum TLS* to 1.2.
- [ ] [CF] Pages → Web Analytics **off** (the notice states there is no analytics).
- [ ] [CF] Accept the Cloudflare DPA (account legal settings). Record the date in the compliance doc.
- [ ] [CF] Notifications: turn on email alerts for Pages deploys, security events, and API token creation (Audit Logs).

### GitHub ([GH])
- [ ] [GH] Org/user 2FA required for everyone with write access.
- [ ] [GH] Branch protection (ruleset) on `main`: require a PR, 1 approval, required status checks (tests + gate report), block force-pushes and deletion, include administrators.
- [ ] [GH] Secret scanning **and push protection** on. Dependabot alerts and security updates on.
- [ ] [GH] Environment `production` with required reviewer (owner) that holds `CF_DEPLOY_TOKEN`. `CF_RETENTION_TOKEN` lives in a separate environment `retention` scoped to the scheduled workflow.
- [ ] [GH] Actions settings: "Allow only actions by GitHub and verified creators" (or a pinned allowlist). Default workflow permissions: read-only.
- [ ] [GH] Repo stays **private** if any operational docs could hold contact details. It holds no PII by design: never commit D1 exports, ARCO evidence or ID documents.

## 3. DNS and email security ([CF])

Email Routing receives ventas@ and privacidad@ and forwards them. It **does not send**.
- [ ] **MX + SPF**: added by Email Routing (`v=spf1 include:_spf.mx.cloudflare.net ~all`). Once a sending provider for replies is chosen, add its include and tighten to `-all`.
- [ ] **DKIM**: publish the selector of whichever provider sends as @noba.mx. Until one exists, nothing sends as @noba.mx.
- [ ] **DMARC**: `_dmarc.noba.mx TXT "v=DMARC1; p=reject; adkim=s; aspf=s; rua=mailto:<reports address>"`. Start with `p=quarantine` for 2 weeks if a sender is being added, then move to `reject`.
- [ ] **DNSSEC**: turn it on in Cloudflare DNS and add the DS record at the .mx registrar ([[PLACEHOLDER: registrar]]).
- [ ] **CAA**: `0 issue "letsencrypt.org"`, `0 issue "pki.goog"`, `0 issue "ssl.com"`, `0 issue "digicert.com"`, `0 iodef "mailto:privacidad@noba.mx"`. Cloudflare documents that it adds its Universal SSL CAs when CAA records exist; check after saving that the certificate renews.
- [ ] Registrar account: 2FA and registrar lock on.
- [ ] No wildcard DNS records. Remove unused records.

## 4. Incident response and breach notification runbook

Owner: [[PLACEHOLDER: incident lead name]]. Backup: [[PLACEHOLDER: backup name]]. Keep a timestamped incident log (outside the repo) from minute 0.

1. **Detect.** Sources: Cloudflare alerts or audit log, GitHub secret-scanning alert, unexpected D1 row counts, a report sent to privacidad@.
2. **Contain (first hour).**
   - Revoke and rotate the affected tokens (Cloudflare API tokens, `TURNSTILE_SECRET`, GitHub PATs).
   - Remove suspicious Cloudflare/GitHub members. Force sign-out. Re-check 2FA.
   - If the site or code was tampered with, roll back to the last good deployment in Pages.
   - If the API is abused, put `/api/lead` behind a WAF block rule. WhatsApp links still work.
3. **Preserve evidence.** Export the audit logs (Cloudflare, GitHub). Note D1 Time Travel bookmarks (`wrangler d1 time-travel info`). Do not copy lead data locally unless needed, and if you do, encrypt it.
4. **Assess (within 24 h).** Which rows, which fields, which time window, was data exfiltrated or only exposed? Does it "significantly affect patrimonial or moral rights" (Art. 19)? A bulk leak of names, phones and bill amounts: **assume yes**.
5. **Notify data subjects immediately** once affected people are known (Art. 19, "de forma inmediata"; the law gives no hour count). Use WhatsApp from the business number or the original contact channel. Content: what happened, when, which data, what Noba did, what they can do (be alert to scam calls or messages that cite their bill), and contact privacidad@noba.mx.
6. **Authority.** The law text has no duty to notify the Secretaría Anticorrupción y Buen Gobierno. Have counsel decide whether to notify voluntarily and whether any Reglamento applies.
7. **Processor incidents.** If Cloudflare or Meta reports a breach that affects Noba data, apply steps 4–5.
8. **Close.** Root cause, fixes, update this plan, record the lessons learned in the incident log.

Template for the notice to affected people (Spanish):
> Hola, {nombre}. Te escribimos de Noba (Microsistemas). El {fecha} detectamos un acceso no autorizado a nuestra base de cotizaciones. Pudieron verse tu nombre, tu número de WhatsApp y el monto de recibo que capturaste. Ya cerramos el acceso y cambiamos nuestras credenciales. Ten cuidado con llamadas o mensajes que mencionen tu recibo y pidan pagos o datos bancarios: nosotros nunca te los pediremos por WhatsApp. Si quieres que borremos tus datos o tienes dudas, escribe a privacidad@noba.mx.

## 5. Backup and restore (D1)

- **Stance: Time Travel only.** No routine exports. Leads have low value to keep, and every copy is one more thing to secure and to cover in ARCO.
- Time Travel keeps point-in-time restore for **7 days on Workers Free** (30 on Paid).
- Restore (destructive: it overwrites data written after the timestamp, and returns a bookmark so the restore can be undone):
  ```
  npx wrangler d1 time-travel info noba-leads
  npx wrangler d1 time-travel restore noba-leads --timestamp=<UNIX_TS>
  ```
- **After any restore**, before reopening the API: (1) re-run `scripts/retention.sql`; (2) re-apply every ARCO cancellation logged after the restore point (see the ARCO procedure log). A restore must never bring back deleted people.
- ARCO deletions stay recoverable through Time Travel for up to 7 days, then age out. The notice and the ARCO answer say so.
- If an export is ever needed (migration), encrypt it and keep it off the repo and off shared drives. Delete it within 7 days. Log it.

## 6. Access review cadence

| When | What | Who |
|---|---|---|
| Quarterly | Cloudflare members and roles; API tokens (delete unused, check expiry); GitHub collaborators, deploy keys, environments; 2FA status for everyone | owner |
| Quarterly | Confirm the retention workflow ran each scheduled time; `SELECT MIN(created_at) FROM leads` is under 365 days old | owner |
| Quarterly | WhatsApp Business account: linked devices and agents | owner |
| On departure of anyone | Remove from Cloudflare, GitHub, WhatsApp Business and email forwarding the same day; rotate shared secrets | owner |
| Yearly | Review this plan, the privacy notice (bump `aviso_version` if anything changes) and the confidentiality commitments | owner + counsel |
