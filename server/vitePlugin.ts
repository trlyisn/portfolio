import type { IncomingMessage } from 'node:http';
import type { Plugin } from 'vite';
import { handleApi } from './api.ts';
import type { ProxyEnv } from './supabaseProxy.ts';

function readBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (c: Buffer) => chunks.push(c));
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

/** Serves /api/* in `vite dev` with the exact same proxy code as production. */
export function supabaseDevProxy(env: ProxyEnv): Plugin {
  return {
    name: 'supabase-dev-proxy',
    configureServer(server) {
      server.middlewares.use('/api', async (req, res) => {
        try {
          const headers = new Headers();
          for (const [k, v] of Object.entries(req.headers)) {
            if (typeof v === 'string') headers.set(k, v);
            else if (Array.isArray(v)) headers.set(k, v.join(', '));
          }
          const method = req.method ?? 'GET';
          const body = method === 'GET' || method === 'HEAD' ? undefined : new Uint8Array(await readBody(req));
          // connect strips the mount path from req.url
          const request = new Request(`http://localhost/api${req.url ?? ''}`, { method, headers, body });
          const r = await handleApi(request, env);
          res.statusCode = r.status;
          r.headers.forEach((v, k) => res.setHeader(k, v));
          res.end(Buffer.from(await r.arrayBuffer()));
        } catch (err) {
          res.statusCode = 502;
          res.end(`proxy error: ${(err as Error).message}`);
        }
      });
    },
  };
}
