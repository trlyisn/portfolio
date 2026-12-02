import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { supabaseDevProxy } from './server/vitePlugin.ts';

export default defineConfig(({ mode }) => {
  // Not VITE_-prefixed on purpose: these stay on the server and never reach the bundle.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [react(), supabaseDevProxy({ SUPABASE_URL: env.SUPABASE_URL ?? '', SUPABASE_KEY: env.SUPABASE_KEY ?? '' })],
  };
});
