import { verifyAccess } from '../_lib/access.js';

// Everything under /admin requires a valid Cloudflare Access token, even if the Access app is misconfigured.
export async function onRequest({ request, env, next }) {
  if (!(await verifyAccess(request, env))) {
    return new Response('Forbidden', { status: 403, headers: { 'cache-control': 'no-store' } });
  }
  return next();
}
