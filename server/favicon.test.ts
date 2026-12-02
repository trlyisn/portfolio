import { test } from 'node:test';
import assert from 'node:assert/strict';
import { checkTarget, handleFavicon, iconCandidates } from './favicon.ts';

const env = { SUPABASE_URL: 'https://ref.supabase.co', SUPABASE_KEY: 'sb_publishable_x' };

test('only public http(s) targets', () => {
  assert.ok(checkTarget('https://example.com/a'));
  for (const bad of ['ftp://example.com', 'http://localhost:5173', 'http://127.0.0.1', 'http://10.0.0.1', 'http://192.168.1.1', 'http://169.254.169.254/latest', 'http://[::1]/', 'http://router', 'https://u:p@example.com', 'javascript:alert(1)']) {
    assert.equal(checkTarget(bad), null, bad);
  }
});

test('icon candidates: svg first, then sized, relative to base, favicon.ico last', () => {
  const html = `<link rel="icon" href="/small.png" sizes="16x16"><link rel="apple-touch-icon" href="touch.png"><link rel='icon' type='image/svg+xml' href='/i.svg'><link rel="icon" sizes="64x64" href="/big.png?a=1&amp;b=2">`;
  assert.deepEqual(iconCandidates(html, new URL('https://ex.com/sub/page')), [
    'https://ex.com/i.svg',
    'https://ex.com/big.png?a=1&b=2',
    'https://ex.com/sub/touch.png',
    'https://ex.com/small.png',
    'https://ex.com/favicon.ico',
  ]);
});

const req = (url: string, auth?: string) => new Request(`http://x/api/favicon?url=${encodeURIComponent(url)}`, { headers: auth ? { authorization: auth } : {} });

test('non-admins are refused before any outbound fetch', async () => {
  const seen: string[] = [];
  const f = (async (u: string) => {
    seen.push(String(u));
    return new Response('false', { status: 200 });
  }) as typeof fetch;
  assert.equal((await handleFavicon(req('https://ex.com'), env, f)).status, 403);
  assert.equal((await handleFavicon(req('https://ex.com', 'Bearer user'), env, f)).status, 403);
  assert.deepEqual(seen, ['https://ref.supabase.co/rest/v1/rpc/is_admin']);
});

test('admin: follows the page link tag, refuses redirects into private space', async () => {
  const f = (async (u: string) => {
    const url = String(u);
    if (url.endsWith('/rpc/is_admin')) return new Response('true');
    if (url === 'https://ex.com/') return new Response('<link rel="icon" href="/x.png">', { headers: { 'content-type': 'text/html' } });
    if (url === 'https://ex.com/x.png') return new Response(null, { status: 302, headers: { location: 'http://127.0.0.1/secret.png' } });
    if (url === 'https://ex.com/favicon.ico') return new Response(new Uint8Array([0, 0, 1, 0]), { headers: { 'content-type': 'image/vnd.microsoft.icon' } });
    throw new Error(`unexpected fetch ${url}`);
  }) as typeof fetch;
  const r = await handleFavicon(req('https://ex.com/', 'Bearer admin'), env, f);
  assert.equal(r.status, 200);
  assert.equal(r.headers.get('content-type'), 'image/vnd.microsoft.icon');
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff');
});
