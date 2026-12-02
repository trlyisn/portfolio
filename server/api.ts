import { handleFavicon } from './favicon.ts';
import { proxySupabase, type ProxyEnv } from './supabaseProxy.ts';

/** Single entry for /api/*, shared by the Cloudflare Worker (server/worker.ts) and the Vite dev server. */
export function handleApi(req: Request, env: ProxyEnv, fetchImpl: typeof fetch = fetch): Promise<Response> {
  const path = new URL(req.url).pathname;
  if (path === '/api/favicon') return handleFavicon(req, env, fetchImpl);
  return proxySupabase(req, env, '/api', fetchImpl);
}
