// Explicit local-only QA server. Never used by npm run build or Vercel.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { readFileSync } from 'node:fs';
import { isActiveScholarship } from './src/data/catalogLifecycle.ts';
const mock = fileURLToPath(new URL('./e2e/fixtures/firebaseMock.ts', import.meta.url));
export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'qa-catalog-api',
    configureServer(server) {
      server.middlewares.use('/api/scholarships', (_req,res) => {
        const catalog = JSON.parse(readFileSync(new URL('./src/data/scholarAiData.json', import.meta.url),'utf8'));
        res.setHeader('Content-Type','application/json');
        res.end(JSON.stringify({activeScholarships:catalog.filter((s: Parameters<typeof isActiveScholarship>[0]) => isActiveScholarship(s)),lastSyncedAt:'fixture'}));
      });
    },
  }],
  resolve: { alias: [
    { find: /^firebase\/(auth|app|firestore)$/, replacement: mock },
  ] },
  server: { host: '127.0.0.1', port: 3215, strictPort: true },
});
