# LFPDPPP compliance map: Noba MX quote form

> **Not legal advice.** Engineering's reading of the law, written so a lawyer can check it fast. A Mexican data-protection lawyer must review this file, the privacy notice (`public/privacidad/index.html`) and `docs/legal/ARCO-PROCEDURE.md` **before launch**.
> Verified against the official consolidated text on 2026-12-12 (see [Sources](#sources)). Article numbers below refer to the **2025 LFPDPPP**.

## Texto del aviso simplificado (para el formulario)

Max 60 words. It must cover Art. 16 II (Art. 15 I–IV plus the link to the full notice). The frontend should reuse this text as is. Once the placeholder is filled in, count the words again.

> Microsistemas ([[PLACEHOLDER: razón social y domicilio]]) usará tu nombre, WhatsApp y monto de tu recibo CFE (ningún dato sensible) solo para darte esta cotización y contactarte. Los guardamos 12 meses. Puedes limitar su uso, revocar tu consentimiento o ejercer tus derechos ARCO en privacidad@noba.mx. Aviso integral: noba.mx/privacidad

The required consent checkbox goes next to it ("Acepto el tratamiento de mis datos"). The form sends `consent: true` and `aviso_version: "2026-12-12"`.

## Legal frame (verified)

| Item | Current state |
|---|---|
| Law | *Ley Federal de Protección de Datos Personales en Posesión de los Particulares*. Published in the DOF on **20 Mar 2025** and in force since 21 Mar 2025. It abrogates the 2010 law (Transitorio Segundo). Last reform: DOF 14 Nov 2025, which only changed Art. 4 (supplementary procedural code). |
| Authority | **Secretaría Anticorrupción y Buen Gobierno** (Art. 2 XV), which replaced the INAI. It handles complaints (*procedimiento de protección de derechos*, Art. 40–52), verification (Art. 54–56) and sanctions (Art. 57–61). Its resolutions can be challenged through *amparo* (Art. 51). |
| "Días" | Business days (Art. 2 VIII). |
| Consent | Tacit consent is valid by default (Art. 7). **Financial or patrimonial data need express consent** (Art. 7). Consent can be revoked at any time with no retroactive effect, and the notice must say how (Art. 7). |
| Privacy notice | Full notice contents: Art. 15 I–VI. Data collected electronically: give the **simplified** notice (Art. 15 I–IV) plus where to read the full one (Art. 16 II). |
| ARCO | Request contents: Art. 28. Answer within **20 business days**. Carry out the decision within **15 business days** after answering. Each deadline can be extended **once** by an equal period if justified (Art. 31). ARCO is free except reproduction or shipping costs (Art. 34). Grounds for refusal: Art. 33. The controller must designate a person or department for requests (Art. 29). |
| Cancellation | Cancellation means a blocking period, then deletion. The controller must notify the data subject once the data are cancelled (Art. 24). |
| Transfers | A transfer to a third party needs the notice to be passed on to the recipient, plus a clause saying whether the data subject accepts it (Art. 35). Art. 36 lists the exceptions. Sending data to a **persona encargada** (processor) is not a "transferencia" (Art. 2 XX). |
| Security | Administrative, technical and physical measures (Art. 18). Confidentiality duty for everyone who handles the data (Art. 20). |
| Breach | Breaches that significantly affect patrimonial or moral rights must be reported to the data subjects **immediately** (Art. 19). The law text sets no notice to the Secretaría and no fixed hour count. |
| Sanctions | 100–160,000 UMA (Art. 59 II) or 200–320,000 UMA (Art. 59 III). Up to double for sensitive data. |

**Bill amount (`recibo_mxn`).** It can reasonably be read as patrimonial data. Design choice: always get **express** consent through an unticked checkbox, and store `consent_at` and `aviso_version`. This satisfies Art. 7 under either reading. No sensitive data (Art. 2 VI) are collected.

## Data inventory

| Field | Source | Purpose | Legal basis | Retention | Where it lives |
|---|---|---|---|---|---|
| `nombre` | Form | Address the person in the quote and follow-up | Express consent (Art. 7) | 12 months from `created_at`, then deleted | D1 `leads` |
| `whatsapp` (10 digits) | Form | Contact to deliver the quote; key for ARCO lookups | Express consent | 12 months | D1 `leads` |
| `tipo`, `recibo_mxn` | Form | Size the system and produce the estimate | Express consent (patrimonial: see above) | 12 months | D1 `leads` |
| `paneles`, `kwp`, `inv_min`, `inv_max` | Computed client-side | Record what estimate was shown | Express consent | 12 months | D1 `leads` |
| `consent_at`, `aviso_version` | Server / form | Proof of consent and of which notice was accepted | Accountability (Art. 13) | Same row, 12 months | D1 `leads` |
| `id`, `created_at` | Server | Row key; drives retention | Accountability | 12 months | D1 `leads` |
| Turnstile signals (IP, UA, browser signals) | Cloudflare widget | Bot protection | Needed for security (Art. 18). Disclosed in the notice. | Cloudflare's own policy. **Noba stores none.** | Cloudflare |
| Edge request metadata (IP, UA) | Cloudflare network | Delivery, DDoS, WAF | Processor operation | Cloudflare's own policy. Noba stores none and has no analytics. | Cloudflare |
| WhatsApp conversation | Visitor starts the chat via `wa.me` | Sales follow-up | Consent (the visitor starts the chat) | **[[PLACEHOLDER: chat retention policy]]** | WhatsApp/Meta, Noba's WhatsApp Business account |

**Not collected:** IP address or user agent in D1, cookies set by Noba, analytics, ad pixels, sensitive data, minors' data (no age check, so the notice states the service is for adults).

### Processors and transfers

| Party | Role | Data | Location | Basis / note |
|---|---|---|---|---|
| Cloudflare, Inc. (Pages, Functions, D1, Email Routing, WAF) | Encargado (processor) | Every row in D1, request metadata, privacidad@/ventas@ mail in transit | Global network. D1 primary location is not in Mexico (available location hints are outside MX), so this is **storage abroad** | Remission to a processor (Art. 2 XII, XX). Disclosed in the notice. Accept the Cloudflare DPA in the dashboard: see checklist. |
| Cloudflare Turnstile | Processor for the challenge; Cloudflare says it acts as controller when it uses signals to improve bot detection | Browser/device signals, IP | Global | Disclosed in the notice. Cloudflare Turnstile Privacy Addendum. |
| WhatsApp / Meta Platforms | **Not a recipient of the D1 data.** The visitor opens WhatsApp themselves. Meta runs the chat under its own terms; Noba is controller of what it keeps from the chat. | Chat content, phone number | Outside MX | Disclosed as a handoff, not as a transfer by Noba. Lawyer to confirm the characterization. |
| Email destination mailbox for privacidad@ / ventas@ | Processor | ARCO requests, ID documents | **[[PLACEHOLDER: destination mailbox provider]]** | Must be named in the notice if it is a third-party provider |
| Sales partners (CI Banco, Serfimex) | **No transfer today** | none | n/a | Any sharing needs a new notice version and its own consent (Art. 11, 35) |

## Obligations mapped to controls

| Obligation (article) | Control | Where implemented / owner |
|---|---|---|
| Lawfulness and loyalty, no deceptive collection (Art. 6) | Estimates labelled as estimates; no hidden fields beyond the honeypot | `public/index.html`: frontend |
| Consent, express for patrimonial data (Art. 7) | Unticked required checkbox. API rejects the request without `consent: true` (`400 consent`). `consent_at` and `aviso_version` stored. | `functions/_lib/validate.js`, `functions/api/lead.js`, `public/index.html`: backend/frontend |
| Revoking consent (Art. 7) | Email to privacidad@noba.mx, handled as cancellation plus opposition | `docs/legal/ARCO-PROCEDURE.md`: privacy owner |
| Purpose limitation, new purpose means new consent (Art. 11) | One primary purpose only. No marketing. Any new purpose means a new `aviso_version` and a separate opt-in. | Notice §4: owner |
| Proportionality (Art. 12) | Five inputs only. No IP/UA in D1. | Migration `0001_leads.sql`: backend |
| Deletion when no longer needed (Art. 10) | Scheduled deletion of rows older than 365 days | `scripts/retention.sql` plus a scheduled GitHub Action: controller |
| Full notice contents (Art. 15) | Full notice covers I–VI | `public/privacidad/index.html`: owner + lawyer |
| Simplified notice at collection (Art. 16 II) | Text above, shown next to the checkbox with a link to `/privacidad/` | `public/index.html`: frontend |
| Security measures (Art. 18) | See `docs/security/SECURITY-PLAN.md` | engineering + owner |
| Breach notification (Art. 19) | Runbook in SECURITY-PLAN §Incident response; notice to data subjects via WhatsApp/email | owner |
| Confidentiality (Art. 20) | Written confidentiality commitment from everyone with Cloudflare/D1/WhatsApp access; access review | owner (manual) |
| ARCO without delay (Art. 21, 27–34) | Indexed `whatsapp` column; procedure and SQL templates; 20/15-day tracker | `docs/legal/ARCO-PROCEDURE.md`, `scripts/arco-delete.sql`: privacy owner |
| Designated data-protection contact (Art. 29) | privacidad@noba.mx routed to a named person | Cloudflare Email Routing: owner |
| Cancellation notice to the data subject (Art. 24) | Template C2 in the ARCO procedure | privacy owner |
| Propagating rectification or cancellation to third parties (Art. 24) | No third parties receive D1 data. Also delete the matching WhatsApp chat. | privacy owner |
| Transfer clause (Art. 35) | Notice states there are no transfers; processors listed | notice |

## Launch checklist (legal items still pending)

- [ ] Fill in the controller identity: legal name, RFC, address (Art. 15 I). Placeholders are in the notice and in the simplified text.
- [ ] Name the person responsible for privacy requests (Art. 29) and the forwarding mailbox for privacidad@noba.mx.
- [ ] Lawyer review of this file, the notice, the simplified text and the ARCO procedure.
- [ ] Lawyer to confirm: (a) whether `recibo_mxn` counts as patrimonial data (the design already uses express consent); (b) the blocking period on cancellation, which is planned as immediate deletion because no contract exists; (c) that the WhatsApp handoff is not a transfer by Noba; (d) whether storing data outside Mexico with Cloudflare needs more than disclosure.
- [ ] Check in the DOF whether a **new Reglamento** of the 2025 law has been published. If so, re-check the notice and ARCO steps (see Unverified).
- [ ] Accept the Cloudflare Data Processing Addendum for the account (Dashboard → Account → Configurations/Legal). Record the date.
- [ ] Set and publish the WhatsApp chat retention policy (placeholder in the inventory), and set up the WhatsApp Business account under Microsistemas.
- [ ] Decide how replies are sent *from* privacidad@noba.mx. Email Routing only receives mail, so a sending provider with SPF/DKIM is needed.
- [ ] Get signed confidentiality commitments from everyone with access (Art. 20).
- [ ] Turn on the retention workflow and confirm one successful run.
- [ ] Remove `noindex` from the notice at launch (the launch gate enforces this).

## Unverified / open

- **Reglamento:** The law points to a Reglamento for several procedures (Art. 17, 41, 54, 57). I found no evidence of a new Reglamento published in the DOF. Whether the 2011 Reglamento still applies under the new law is **not verified**.
- **Secretaría intake channel:** I did not verify how and where data subjects currently file complaints with the Secretaría Anticorrupción y Buen Gobierno (portal or address). The notice describes the right in general terms only.
- **Breach to the authority:** The law text has no duty to notify the Secretaría. Secondary rules may add one: not verified.
- **Cloudflare details** (Turnstile signal list and retention; D1 physical region for this account) come from vendor documentation, not from the account itself.
- **One source dates the decree 21 Mar 2025** (IAPP). The official Diputados text says 20 Mar 2025 (DOF evening edition). I used 20 Mar.

## Sources

- Official consolidated text, Cámara de Diputados (última reforma DOF 14-11-2025): https://www.diputados.gob.mx/LeyesBiblio/pdf/LFPDPPP.pdf (articles quoted above read from this PDF on 2026-12-12)
- Reform history: https://www.diputados.gob.mx/LeyesBiblio/ref/lfpdppp.htm
- SCJN DOF synthesis, 20 Mar 2025 evening edition: https://scjn.gob.mx/sites/default/files/sintesis_dof_gocdmx/documento/2025-03/DOF%2020032025%20S%C3%8DNTESIS%20VESPERTINA.pdf
- EY, new LFPDPPP (in force 21 Mar 2025): https://www.ey.com/es_mx/technical/tax/boletines-fiscales/nueva-ley-federal-proteccion-datos-personal-posesion-particulares
- Hogan Lovells, procedures moved from INAI to the Secretaría: https://www.hoganlovells.com/es/publications/mexicos-new-federal-data-protection-law-what-it-means-for-companies
- Greenberg Traurig, abrogation and the Secretaría as authority: https://www.gtlaw.com/es/insights/2025/3/nueva-ley-general-proteccion-de-datos
- KPMG, amparo against Secretaría resolutions: https://kpmg.com/mx/es/tendencias/2025/04/flash-nueva-ley-federal-de-proteccion-de-datos-personales-en-posesion-de-los-particulares.html
- Cloudflare Turnstile Privacy Addendum: https://www.cloudflare.com/turnstile-privacy-policy/
- Cloudflare blog on Turnstile and cookies: https://blog.cloudflare.com/turnstile-private-captcha-alternative/
- Cloudflare D1 Time Travel: https://developers.cloudflare.com/d1/reference/time-travel/
