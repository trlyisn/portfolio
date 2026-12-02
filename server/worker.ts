// Cloudflare Worker entry. Static files in dist/ are served by Workers Static Assets;
// only /api/* reaches this code (see run_worker_first in wrangler.jsonc).
// Set SUPABASE_URL and SUPABASE_KEY under the Worker's Settings → Variables and Secrets.
import { handleApi } from './api.ts';
import type { ProxyEnv } from './supabaseProxy.ts';

export default {
  fetch(request: Request, env: ProxyEnv): Promise<Response> {
    return handleApi(request, env);
  },
};
