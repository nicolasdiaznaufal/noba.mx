# ARCO and consent-revocation procedure

Internal procedure. **Not legal advice: lawyer review required before launch.** Legal basis: LFPDPPP 2025, Art. 7 (revocation), 21–34 (ARCO). "Días" means business days (Art. 2 VIII).

- **Channel:** privacidad@noba.mx (Cloudflare Email Routing → [[PLACEHOLDER: destination mailbox]]). Requests that arrive by WhatsApp or ventas@ are forwarded to privacidad@ the same day, and the reply asks the person to confirm by email or accepts the WhatsApp thread as the channel.
- **Responsible person (Art. 29):** [[PLACEHOLDER: name and role]]. Backup: [[PLACEHOLDER]].
- **Log:** a private register outside the repo, one row per request: case ID (`ARCO-YYYY-NNN`), date received, right, requester WhatsApp (last 4 digits only), deadlines, status, date closed. Store no ID images in the log.

## Deadlines (business days, Mexican federal calendar)

| Step | Deadline | Basis |
|---|---|---|
| Acknowledge receipt | 1 day (internal target) | good practice |
| Ask for missing information or identity documents | as soon as possible, at the latest within 5 days (internal target) | Art. 28 |
| **Send the decision** | **≤ 20 days** from the date received | Art. 31 |
| **Carry it out** (if granted) | **≤ 15 days** after the decision is sent | Art. 31 |
| Extension | Once per deadline, for an equal period, with a written reason sent before the deadline expires | Art. 31 |

Cost: free (Art. 34). The person can complain to the Secretaría Anticorrupción y Buen Gobierno within 15 days of the answer, or once the deadline passes with no answer (Art. 40).

## Steps

1. **Receive.** Assign a case ID, log it, send template **R1**.
2. **Check the request (Art. 28).** It needs: name, a contact for notifications, the right being exercised, the data concerned (not needed for access), and proof of identity. For rectification it also needs the correction and supporting evidence (Art. 30). If something is missing, send **R2**.
3. **Verify identity.** Use two factors, and collect no more than needed:
   - (a) **Control of the number:** send a 6-digit code from Noba's WhatsApp Business number to the number on record; the person sends the code back by email. And
   - (b) **ID:** a copy of an official ID where only the name and photo are visible (they may cover CURP, address and other data). A representative also sends a power of attorney plus their own ID.
   - If identity cannot be verified, refuse under Art. 33 I with **R5**.
4. **Look up the data.** Use the *ACCESS* query in `scripts/arco-delete.sql` with the 10-digit number (no +52, no spaces):
   ```
   npx wrangler d1 execute noba-leads --remote --command "SELECT id, created_at, nombre, whatsapp, tipo, recibo_mxn, paneles, kwp, inv_min, inv_max, consent_at, aviso_version FROM leads WHERE whatsapp = '5512345678';"
   ```
   Before running it, check the value matches `^[0-9]{10}$`, and paste only that value: never free text from the email. Also search the WhatsApp Business chats for the number.
5. **Decide and answer (≤ 20 days)** using the matching template below.
6. **Carry it out (≤ 15 days after the answer).**
   - **Access:** reply with the rows as a plain table in the email body. Send no attachments with other people's data.
   - **Rectification:** for each corrected field, using the row `id` from step 4:
     ```
     npx wrangler d1 execute noba-leads --remote --command "UPDATE leads SET nombre = 'Nombre Corregido' WHERE id = '<uuid>';"
     ```
     Only `nombre` and `whatsapp` are corrected. The estimate fields are records of what was shown, so the person can ask for deletion instead.
   - **Cancellation, opposition and consent revocation:** all three are carried out as **full deletion** for this system. There is no contract, so **no blocking period** applies (lawyer to confirm). Run the *CANCELLATION* statement and then the *Confirm* statement from `scripts/arco-delete.sql` (it must return 0). Delete the WhatsApp chat and the contact from the Business account. Send **C2** (Art. 24 notice).
   - Record in the log the date carried out and the time the D1 deletion ran. This entry is the list to replay after any Time Travel restore (`docs/security/SECURITY-PLAN.md` §5).
7. **Close.** Delete the ID copies and the verification code from the mailbox (and its trash). Keep the log row and the email thread without attachments for 12 months, as evidence of compliance.

## Response templates (es-MX)

**R1: Acuse de recibo**
> Asunto: [ARCO-{id}] Recibimos tu solicitud
>
> Hola, {nombre}. Recibimos tu solicitud el {fecha}. Su folio es ARCO-{id}. Te responderemos a más tardar el {fecha + 20 días hábiles}. Para proteger tu información, primero confirmaremos que eres tú: en breve te enviaremos un código por WhatsApp al número que registraste. Respóndenos ese código por este correo, junto con una copia de tu identificación oficial donde se vean solo tu nombre y tu foto (puedes tapar los demás datos).
> Noba (Microsistemas) · privacidad@noba.mx

**R2: Falta información**
> Asunto: [ARCO-{id}] Necesitamos un dato más
>
> Hola, {nombre}. Para atender tu solicitud necesitamos: {lista: número de WhatsApp con el que cotizaste / qué derecho quieres ejercer / el dato correcto y un documento que lo respalde / identificación}. En cuanto lo recibamos, seguimos con el trámite.

**A1: Acceso procedente**
> Asunto: [ARCO-{id}] Estos son tus datos
>
> Hola, {nombre}. Estos son los datos que tenemos asociados al número {***1234}:
> {tabla: fecha, nombre, WhatsApp, tipo, recibo, paneles, kWp, inversión estimada, fecha de consentimiento, versión del aviso}
> Los usamos solo para darte tu cotización y contactarte. Se borran 12 meses después de capturados. Puedes pedir que los corrijamos o borremos cuando quieras.

**C1: Cancelación, oposición o revocación procedente**
> Asunto: [ARCO-{id}] Respuesta a tu solicitud
>
> Hola, {nombre}. Tu solicitud es procedente. Borraremos tus datos de nuestra base de cotizaciones y nuestra conversación de WhatsApp a más tardar el {fecha + 15 días hábiles}, y te avisaremos al terminar. Desde hoy no te volveremos a contactar.

**C2: Aviso de cancelación realizada (Art. 24)**
> Asunto: [ARCO-{id}] Tus datos fueron eliminados
>
> Hola, {nombre}. El {fecha} eliminamos tus datos de nuestra base de cotizaciones y de WhatsApp. Por razones técnicas, una copia de respaldo automática puede conservarse hasta 7 días más y después se borra sola; no la usamos para ningún fin. También borramos la identificación que nos enviaste. Gracias.

**RC: Rectificación realizada**
> Asunto: [ARCO-{id}] Corregimos tus datos
>
> Hola, {nombre}. El {fecha} corregimos {campo} a «{valor}». Si algo más está mal, avísanos.

**N1: No tenemos datos tuyos**
> Asunto: [ARCO-{id}] Respuesta a tu solicitud
>
> Hola, {nombre}. Buscamos el número {***1234} en nuestros registros y no encontramos datos asociados. Es posible que nunca los hayamos recibido o que ya se hayan borrado (los conservamos máximo 12 meses).

**R5: Improcedente (Art. 33)**
> Asunto: [ARCO-{id}] Respuesta a tu solicitud
>
> Hola, {nombre}. No podemos atender tu solicitud porque {motivo: no fue posible acreditar tu identidad / afectaría derechos de un tercero / existe impedimento legal}. {Pruebas, si aplica.} Puedes presentar una nueva solicitud con la información faltante. Si no estás de acuerdo, puedes acudir ante la Secretaría Anticorrupción y Buen Gobierno dentro de los 15 días hábiles siguientes a esta respuesta.

**X1: Ampliación de plazo (Art. 31)**
> Asunto: [ARCO-{id}] Necesitamos más tiempo
>
> Hola, {nombre}. Por {motivo concreto} necesitamos ampliar el plazo de {respuesta/ejecución} por {20/15} días hábiles más, hasta el {fecha}. Es la única ampliación permitida.
