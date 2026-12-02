import { createClient } from '@supabase/supabase-js';

/**
 * All traffic goes to our own origin (/api), which proxies to Supabase and
 * injects the real API key. 'public' is a placeholder the proxy swaps out.
 * Sessions live in localStorage: no cookies.
 */
export const supabase = createClient(`${location.origin}/api`, 'public', {
  auth: {
    flowType: 'pkce',
    persistSession: true,
    autoRefreshToken: true,
    detectSessionInUrl: true,
    storage: window.localStorage,
  },
});

export const PUBLIC_BUCKET = 'public-files';
export const PRIVATE_BUCKET = 'private-files';

/** Same-origin URL for an object in the public bucket. */
export function publicFileUrl(path: string): string {
  return `/api/storage/v1/object/public/${PUBLIC_BUCKET}/${path.split('/').map(encodeURIComponent).join('/')}`;
}
