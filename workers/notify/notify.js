// Emails the owner how many leads arrived in the last window. Count only: no personal data leaves D1.
export const WINDOW_S = 900; // must match the cron in wrangler.toml (every 15 min)

export async function run(env, scheduledTime, makeMessage) {
  const to = Math.floor(scheduledTime / 1000);
  const row = await env.DB.prepare('SELECT COUNT(*) AS n FROM leads WHERE created_at >= ? AND created_at < ?')
    .bind(to - WINDOW_S, to).first();
  const n = row?.n ?? 0;
  if (n < 1) return 0;
  const subject = `Noba: ${n} ${n === 1 ? 'solicitud nueva' : 'solicitudes nuevas'}`;
  const raw = [
    `From: Noba <${env.FROM}>`, `To: ${env.TO}`, `Subject: ${subject}`,
    `Message-ID: <${crypto.randomUUID()}@${env.FROM.split('@')[1]}>`,
    `Date: ${new Date(scheduledTime).toUTCString()}`,
    'MIME-Version: 1.0', 'Content-Type: text/plain; charset=utf-8', '',
    `${subject}.`, '', `Revisa los datos en: ${env.ADMIN_URL}`, '',
  ].join('\r\n');
  await env.SEND.send(makeMessage(env.FROM, env.TO, raw));
  return n;
}
