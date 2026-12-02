import { test } from 'node:test';
import assert from 'node:assert/strict';
import { proxySupabase, type ProxyEnv } from './supabaseProxy.ts';

const env: ProxyEnv = { SUPABASE_URL: 'https://abc.supabase.co', SUPABASE_KEY: 'sb_publishable_xyz' };

function capture() {
  const calls: { url: string; init: RequestInit }[] = [];
  const fetchImpl = (async (url: string, init: RequestInit) => {
    calls.push({ url, init });
    return new Response('ok', {
      status: 200,
      headers: { 'set-cookie': 'a=b', server: 'cloudflare', 'content-type': 'application/json', 'sb-project-ref': 'abc', 'sb-request-id': '1', 'x-envoy-upstream-service-time': '3' },
    });
  }) as unknown as typeof fetch;
  return { calls, fetchImpl };
}

test('forwards allowed paths to Supabase and strips identifying headers', async () => {
  const { calls, fetchImpl } = capture();
  const req = new Request('https://site.example/api/rest/v1/tiles?select=*', {
    headers: {
      authorization: 'Bearer public',
      accept: 'application/json',
      'user-agent': 'Mozilla/5.0 secret-browser',
      'x-forwarded-for': '203.0.113.9',
      'cf-connecting-ip': '203.0.113.9',
      'cf-ipcountry': 'CZ',
      referer: 'https://elsewhere.example/',
      cookie: 'session=1',
    },
  });
  const res = await proxySupabase(req, env, '/api', fetchImpl);
  assert.equal(res.status, 200);
  assert.equal(calls[0].url, 'https://abc.supabase.co/rest/v1/tiles?select=*');
  const sent = calls[0].init.headers as Headers;
  assert.equal(sent.get('apikey'), env.SUPABASE_KEY);
  assert.equal(sent.get('accept'), 'application/json');
  for (const h of ['user-agent', 'x-forwarded-for', 'cf-connecting-ip', 'cf-ipcountry', 'referer', 'cookie', 'authorization']) {
    assert.equal(sent.get(h), null, `${h} must not be forwarded`);
  }
  assert.equal(res.headers.get('set-cookie'), null);
  assert.equal(res.headers.get('server'), null);
  assert.equal(res.headers.get('sb-project-ref'), null);
  assert.equal(res.headers.get('x-envoy-upstream-service-time'), null);
  assert.equal(res.headers.get('content-type'), 'application/json');
});

test('keeps a real user session token', async () => {
  const { calls, fetchImpl } = capture();
  const req = new Request('https://site.example/api/rest/v1/items', { headers: { authorization: 'Bearer eyJuser' } });
  await proxySupabase(req, env, '/api', fetchImpl);
  assert.equal((calls[0].init.headers as Headers).get('authorization'), 'Bearer eyJuser');
});

test('legacy anon JWT keys are sent as the bearer token', async () => {
  const { calls, fetchImpl } = capture();
  await proxySupabase(new Request('https://site.example/api/rest/v1/tiles'), { ...env, SUPABASE_KEY: 'eyJanon' }, '/api', fetchImpl);
  assert.equal((calls[0].init.headers as Headers).get('authorization'), 'Bearer eyJanon');
});

test('refuses anything outside rest/auth/storage', async () => {
  const { calls, fetchImpl } = capture();
  for (const p of ['/api/pg/query', '/api/realtime/v1/websocket', '/api/', '/apix/rest/v1/tiles']) {
    const res = await proxySupabase(new Request('https://site.example' + p), env, '/api', fetchImpl);
    assert.equal(res.status, 404, p);
  }
  assert.equal(calls.length, 0);
});

test('rewrites redirects back to Supabase onto our origin', async () => {
  const fetchImpl = (async () =>
    new Response(null, { status: 302, headers: { location: 'https://abc.supabase.co/auth/v1/verify?x=1' } })) as unknown as typeof fetch;
  const res = await proxySupabase(new Request('https://site.example/api/auth/v1/authorize'), env, '/api', fetchImpl);
  assert.equal(res.headers.get('location'), '/api/auth/v1/verify?x=1');
});

test('503 when not configured', async () => {
  const res = await proxySupabase(new Request('https://site.example/api/rest/v1/tiles'), { SUPABASE_URL: '', SUPABASE_KEY: '' });
  assert.equal(res.status, 503);
});
