import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import type { IncomingMessage, ServerResponse } from 'http';
import path from 'path';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function readRequestBody(req: IncomingMessage): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on('data', (chunk: Buffer | string) => {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks)));
    req.on('error', reject);
  });
}

function netlifyFunctionsDevPlugin(): Plugin {
  const functionMap: Record<string, string> = {
    '/.netlify/functions/assistant': 'netlify/functions/assistant.ts',
    '/api/assistant': 'netlify/functions/assistant.ts',
    '/.netlify/functions/health': 'netlify/functions/health.ts',
    '/api/health': 'netlify/functions/health.ts',
  };

  return {
    name: 'netlify-functions-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use(
        async (req: IncomingMessage, res: ServerResponse, next: () => void) => {
          const urlPath = (req.url || '/').split('?')[0];
          const targetRel = functionMap[urlPath];
          if (!targetRel) {
            next();
            return;
          }

          try {
            const modulePath = path.resolve(__dirname, targetRel);
            const mod = (await server.ssrLoadModule(modulePath)) as {
              default: (request: Request, context: unknown) => Promise<Response>;
            };

            const method = req.method || 'GET';
            const headers = new Headers();
            for (const [key, value] of Object.entries(req.headers)) {
              if (typeof value === 'string') {
                headers.set(key, value);
              } else if (Array.isArray(value)) {
                headers.set(key, value.join(', '));
              }
            }

            const hasBody = method !== 'GET' && method !== 'HEAD';
            const rawBody = hasBody ? await readRequestBody(req) : undefined;
            const origin = `http://${req.headers.host || 'localhost:3000'}`;
            const webReq = new Request(new URL(req.url || '/', origin), {
              method,
              headers,
              body: hasBody && rawBody ? new Uint8Array(rawBody) : undefined,
            });

            const webRes = await mod.default(webReq, {});
            res.statusCode = webRes.status;
            webRes.headers.forEach((value, key) => {
              res.setHeader(key, value);
            });
            const arrayBuffer = await webRes.arrayBuffer();
            res.end(Buffer.from(arrayBuffer));
          } catch (error) {
            console.error('Local Netlify function error:', error);
            res.statusCode = 500;
            res.setHeader('Content-Type', 'application/json; charset=utf-8');
            res.end(
              JSON.stringify({
                error:
                  error instanceof Error
                    ? error.message
                    : 'Gagal menjalankan fungsi lokal.',
              })
            );
          }
        }
      );
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  if (env.GEMINI_API_KEY && !process.env.GEMINI_API_KEY) {
    process.env.GEMINI_API_KEY = env.GEMINI_API_KEY;
  }

  return {
    plugins: [
      react(),
      tailwindcss(),
      netlifyFunctionsDevPlugin(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, { recursive: true, force: true });
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
