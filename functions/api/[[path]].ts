// Cloudflare Pages Function: every /api/* request goes through the privacy proxy (and /api/favicon).
// Set SUPABASE_URL and SUPABASE_KEY in the Pages project's environment variables.
import { handleApi } from '../../server/api.ts';
import type { ProxyEnv } from '../../server/supabaseProxy.ts';

export const onRequest = (ctx: { request: Request; env: ProxyEnv }): Promise<Response> => handleApi(ctx.request, ctx.env);
