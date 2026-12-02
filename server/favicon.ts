/**
 * GET /api/favicon?url=<page>  (admin only)
 *
 * Finds a site's icon and returns its bytes from our own origin, so the admin
 * editor can store it inline (as a data: URL) and visitors never contact the
 * third-party site.
 */
import type { ProxyEnv } from './supabaseProxy.ts';

const MAX_HTML = 512 * 1024;
const MAX_ICON = 256 * 1024;
const TIMEOUT_MS = 6000;
const UA = 'Mozilla/5.0 (compatible; icon-fetch)';

const SAFE_HEADERS = {
  'cache-control': 'no-store',
  'x-content-type-options': 'nosniff',
  'content-security-policy': "default-src 'none'; style-src 'unsafe-inline'",
  'content-disposition': 'attachment',
};

const text = (msg: string, status: number) => new Response(msg, { status, headers: { 'content-type': 'text/plain; charset=utf-8', ...SAFE_HEADERS } });

/** Public http(s) URL only: no credentials, no localhost, no private/link-local IP literals. */
export function checkTarget(raw: string): URL | null {
  let u: URL;
  try {
    u = new URL(raw);
  } catch {
    return null;
  }
  if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (u.username || u.password) return null;
  const h = u.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.internal') || !h.includes('.') && !h.includes(':')) return null;
  const v4 = /^(\d+)\.(\d+)\.(\d+)\.(\d+)$/.exec(h);
  if (v4) {
    const [a, b] = [Number(v4[1]), Number(v4[2])];
    if (a === 0 || a === 10 || a === 127 || (a === 169 && b === 254) || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168) || (a === 100 && b >= 64 && b <= 127) || a >= 224) return null;
  }
  if (h.includes(':')) return null; // IPv6 literals: not worth the edge cases
  return u;
}

/** Icon candidates from a page's <link> tags, best first, falling back to /favicon.ico. */
export function iconCandidates(html: string, base: URL): string[] {
  const found: { href: string; score: number }[] = [];
  for (const tag of html.match(/<link\b[^>]*>/gi) ?? []) {
    const attr = (name: string) => new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag)?.slice(2).find((x) => x !== undefined);
    const rel = (attr('rel') ?? '').toLowerCase().split(/\s+/);
    const href = attr('href');
    if (!href || !(rel.includes('icon') || rel.includes('apple-touch-icon'))) continue;
    const sizes = attr('sizes') ?? '';
    const type = attr('type') ?? '';
    const size = Number(/(\d+)x\d+/.exec(sizes)?.[1] ?? 0);
    // Prefer vectors, then something at least 32px, then anything.
    const score = type.includes('svg') || /\.svg(\?|$)/i.test(href) ? 1000 : size >= 32 ? 500 - Math.abs(size - 64) : rel.includes('apple-touch-icon') ? 300 : 100;
    try {
      found.push({ href: new URL(href.replace(/&amp;/g, '&'), base).href, score });
    } catch {
      /* bad href */
    }
  }
  const list = found.sort((a, b) => b.score - a.score).map((f) => f.href);
  list.push(new URL('/favicon.ico', base).href);
  return [...new Set(list)];
}

/** Read at most `max` bytes. Over the cap: null, or with `truncate` the first `max` bytes. */
async function readCapped(res: Response, max: number, truncate = false): Promise<Uint8Array<ArrayBuffer> | null> {
  const reader = res.body?.getReader();
  if (!reader) return new Uint8Array();
  const chunks: Uint8Array[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (n + value.byteLength > max) {
      await reader.cancel();
      if (!truncate) return null;
      chunks.push(value.subarray(0, max - n));
      n = max;
      break;
    }
    n += value.byteLength;
    chunks.push(value);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const c of chunks) {
    out.set(c, o);
    o += c.byteLength;
  }
  return out;
}

async function isAdmin(auth: string | null, env: ProxyEnv, fetchImpl: typeof fetch): Promise<boolean> {
  if (!auth?.startsWith('Bearer ') || auth === 'Bearer public') return false;
  const r = await fetchImpl(`${env.SUPABASE_URL.replace(/\/+$/, '')}/rest/v1/rpc/is_admin`, {
    method: 'POST',
    headers: { apikey: env.SUPABASE_KEY, authorization: auth, 'content-type': 'application/json' },
    body: '{}',
  });
  return r.ok && (await r.json()) === true;
}

export async function handleFavicon(req: Request, env: ProxyEnv, fetchImpl: typeof fetch = fetch): Promise<Response> {
  if (req.method !== 'GET') return text('method not allowed', 405);
  if (!(await isAdmin(req.headers.get('authorization'), env, fetchImpl))) return text('forbidden', 403);

  const page = checkTarget(new URL(req.url).searchParams.get('url') ?? '');
  if (!page) return text('url must be a public http(s) address', 400);

  /** Fetch with redirects followed by hand, so every hop passes checkTarget. */
  const get = async (u: string, accept: string): Promise<{ res: Response; url: URL } | null> => {
    let target = checkTarget(u);
    for (let hop = 0; target && hop < 4; hop++) {
      const res = await fetchImpl(target.href, { headers: { 'user-agent': UA, accept }, redirect: 'manual', signal: AbortSignal.timeout(TIMEOUT_MS) }).catch(() => null);
      if (!res) return null;
      const loc = res.headers.get('location');
      if (res.status >= 300 && res.status < 400 && loc) {
        await res.body?.cancel();
        target = checkTarget(new URL(loc, target).href);
        continue;
      }
      return { res, url: target };
    }
    return null;
  };

  let candidates = [new URL('/favicon.ico', page).href];
  const got = await get(page.href, 'text/html');
  if (got?.res.ok && (got.res.headers.get('content-type') ?? '').includes('html')) {
    // Icons live in <head>, so the start of a huge page is enough.
    const bytes = await readCapped(got.res, MAX_HTML, true);
    // Relative hrefs resolve against wherever redirects ended up.
    if (bytes) candidates = iconCandidates(new TextDecoder().decode(bytes), got.url);
  }

  for (const c of candidates.slice(0, 5)) {
    const r = (await get(c, 'image/*'))?.res;
    if (!r?.ok) continue;
    const type = (r.headers.get('content-type') ?? '').split(';')[0].trim().toLowerCase();
    const bytes = await readCapped(r, MAX_ICON);
    if (!bytes?.byteLength) continue;
    const isIco = type.includes('icon') || /\.ico(\?|$)/i.test(c);
    if (!type.startsWith('image/') && !isIco) continue;
    return new Response(bytes, { status: 200, headers: { ...SAFE_HEADERS, 'content-type': isIco && !type.startsWith('image/') ? 'image/x-icon' : type } });
  }
  return text('no icon found', 404);
}
