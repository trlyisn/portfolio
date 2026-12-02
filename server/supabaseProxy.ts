/**
 * Same-origin proxy: browser → /api/* → Supabase.
 *
 * - Visitors' browsers only ever talk to our own domain.
 * - Identifying request headers (IP, user agent, referrer, cookies, Cloudflare
 *   geo headers) are stripped, so Supabase only sees the proxy.
 * - The project API key is injected here and never shipped in the JS bundle.
 *
 * Runs unchanged in Cloudflare Pages Functions and in the Vite dev server.
 */

export interface ProxyEnv {
  SUPABASE_URL: string;
  /** Publishable (sb_publishable_…) or legacy anon key. Never the secret/service key. */
  SUPABASE_KEY: string;
}

/** Placeholder key the browser client sends; replaced with the real one here. */
export const CLIENT_KEY = 'public';

const ALLOWED_PATH = /^\/(rest|auth|storage)\/v1\//;

const FORWARD_REQUEST_HEADERS = new Set([
  'accept',
  'accept-profile',
  'authorization',
  'cache-control',
  'content-profile',
  'content-type',
  'if-none-match',
  'prefer',
  'range',
  'x-client-info',
  'x-supabase-api-version',
  'x-upsert',
]);

const DROP_RESPONSE_HEADERS = [
  'set-cookie',
  'content-encoding',
  'content-length',
  'transfer-encoding',
  'connection',
  'alt-svc',
  'nel',
  'report-to',
  'server',
  'cf-ray',
  'cf-cache-status',
  'strict-transport-security',
  'access-control-allow-origin',
  'access-control-allow-credentials',
];

export async function proxySupabase(req: Request, env: ProxyEnv, prefix = '/api', fetchImpl: typeof fetch = fetch): Promise<Response> {
  if (!env.SUPABASE_URL || !env.SUPABASE_KEY) return new Response('backend not configured', { status: 503 });

  const url = new URL(req.url);
  const path = url.pathname.slice(prefix.length);
  if (!url.pathname.startsWith(prefix + '/') || !ALLOWED_PATH.test(path)) {
    return new Response('not found', { status: 404 });
  }

  const upstream = env.SUPABASE_URL.replace(/\/+$/, '');
  const target = upstream + path + url.search;

  // Allow-list, not deny-list: anything not named here never leaves.
  const headers = new Headers();
  req.headers.forEach((v, k) => {
    if (FORWARD_REQUEST_HEADERS.has(k.toLowerCase())) headers.set(k, v);
  });
  headers.set('apikey', env.SUPABASE_KEY);
  const auth = headers.get('authorization');
  if (!auth || auth === `Bearer ${CLIENT_KEY}`) {
    // No user session: act as the anonymous role.
    if (env.SUPABASE_KEY.startsWith('sb_')) headers.delete('authorization');
    else headers.set('authorization', `Bearer ${env.SUPABASE_KEY}`);
  }

  const init: RequestInit = { method: req.method, headers, redirect: 'manual' };
  if (req.method !== 'GET' && req.method !== 'HEAD') init.body = await req.arrayBuffer();

  const res = await fetchImpl(target, init);

  const out = new Headers(res.headers);
  for (const h of DROP_RESPONSE_HEADERS) out.delete(h);
  // Infrastructure fingerprints (project ref, gateway/request ids).
  for (const k of [...out.keys()]) if (k.startsWith('sb-') || k.startsWith('x-envoy') || k.startsWith('cf-')) out.delete(k);
  // Keep redirects that point back at Supabase on our origin.
  const loc = out.get('location');
  if (loc && loc.startsWith(upstream + '/')) out.set('location', prefix + loc.slice(upstream.length));

  return new Response(req.method === 'HEAD' ? null : res.body, { status: res.status, statusText: res.statusText, headers: out });
}
