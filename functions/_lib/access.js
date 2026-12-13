// Verifies the Cloudflare Access JWT. Fails closed: any problem means false.
const dec = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const json = (s) => JSON.parse(new TextDecoder().decode(dec(s)));

export async function verifyAccess(request, env, fetchImpl = fetch) {
  const { ACCESS_TEAM_DOMAIN: team, ACCESS_AUD: aud } = env;
  const token = request.headers.get('cf-access-jwt-assertion');
  if (!team || !aud || !token) return false;
  try {
    const [h, p, s, extra] = token.split('.');
    if (!s || extra !== undefined) return false;
    const header = json(h);
    if (header.alg !== 'RS256') return false;
    const claims = json(p);
    const now = Math.floor(Date.now() / 1000);
    if (claims.iss !== team || !(claims.exp > now) || (claims.nbf && claims.nbf > now + 60)) return false;
    if (![claims.aud].flat().includes(aud)) return false;
    const res = await fetchImpl(`${team}/cdn-cgi/access/certs`, { signal: AbortSignal.timeout(5000) });
    const jwk = (await res.json()).keys.find((k) => k.kid === header.kid);
    if (!jwk) return false;
    const key = await crypto.subtle.importKey('jwk', jwk, { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']);
    return await crypto.subtle.verify('RSASSA-PKCS1-v1_5', key, dec(s), new TextEncoder().encode(`${h}.${p}`));
  } catch {
    return false;
  }
}
