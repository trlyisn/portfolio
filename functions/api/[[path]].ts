// Cloudflare Pages Function: every /api/* request goes through the privacy proxy.
// Set SUPABASE_URL and SUPABASE_KEY in the Pages project's environment variables.
import { proxySupabase, type ProxyEnv } from '../../server/supabaseProxy.ts';

export const onRequest = (ctx: { request: Request; env: ProxyEnv }): Promise<Response> => proxySupabase(ctx.request, ctx.env);
