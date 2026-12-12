# Intake: what I need from you before launch

Fill this in (or just send the answers in chat). Each item says where it lands in the site.
When everything here is answered, ask Claude to "apply the intake and prepare the launch": it replaces every placeholder, runs `npm run gate`, and stops for your approval before anything is published.

## 1. Prices and calculator (`public/assets/config.js`, then set `isPlaceholder: false`)
- [ ] Price per kWp installed, residential: min ___ max ___ MXN (or a per-panel price)
- [ ] Price per kWp, industrial: min ___ max ___ (or "quote only", then the calculator shows no price for businesses)
- [ ] Average CFE tariff per kWh for homes ___ and businesses ___ (or confirm the DAC tariff assumption)
- [ ] Panel wattage actually sold ___ W; peak sun hours for CDMX you want to assume ___
- [ ] Financing partners: CI Banco and Serfimex terms (months, annual rate); no-investment scheme for companies (conditions)
- [ ] Is it OK to show a price range publicly? (yes/no)

## 2. Evidence (do not invent; leave blank if you have none)
- [ ] 3 real cases: bill before and after, kW installed, neighborhood or company, **written permission to publish**
- [ ] Real installation photos (JPG/PNG, you own the rights)
- [ ] Certifications and the panel brand/tier claims you can prove ("Paneles Tier 1", "Póliza de mantenimiento")
- [ ] Source for "36 años" and any generated-kWh or CO2 figures

## 3. Legal identity (`public/privacidad/index.html`, footer)
- [ ] Legal name of the responsible party (Microsistemas S.A. de C.V.?), RFC, registered address
- [ ] Person or department that handles ARCO requests
- [ ] A lawyer has reviewed the privacy notice (not legal advice from Claude)

## 4. Contact and brand
- [ ] WhatsApp number to publish (currently 525611112738, confirm) and sales email `ventas@noba.mx`
- [ ] Instagram, Facebook, LinkedIn URLs (or remove them)
- [ ] Blog: publish at launch or remove the section? (the cards are placeholders)

## 5. Accounts I cannot create for you
- [ ] Cloudflare account with `noba.mx` added (DNS); then Pages project (Direct Upload), D1 `noba-leads`, Turnstile widget, Email Routing
- [ ] Sending provider if you want to reply from `privacidad@noba.mx` (Email Routing only receives)
