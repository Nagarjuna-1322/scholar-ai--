import 'dotenv/config';
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  formatSyncErrorMessage,
  getCurrentScholarshipsSnapshot,
  performLiveScholarshipSync,
  startAutomaticBackendScheduler,
  triggerBackgroundSyncIfStale,
} from './lib/scholarshipService.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // Automatically prune expired scholarships and fetch newly launched schemes in the background
  startAutomaticBackendScheduler();

  app.get('/api/scholarships', (_req, res) => {
    triggerBackgroundSyncIfStale();
    const snapshot = getCurrentScholarshipsSnapshot();
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      activeScholarships: snapshot.activeScholarships,
      lastSyncedAt: snapshot.lastSyncedAt,
    });
  });

  app.post('/api/scholarships/sync', async (req, res) => {
    const forceRefresh = Boolean(req.body?.forceRefresh);
    try {
      const result = await performLiveScholarshipSync(forceRefresh);
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        activeScholarships: result.data.activeScholarships,
        lastSyncedAt: result.data.lastSyncedAt,
        addedCount: result.data.addedCount,
      });
    } catch (err) {
      console.warn('[ScholarAI sync endpoint]', formatSyncErrorMessage(err));
      const snapshot = getCurrentScholarshipsSnapshot();
      res.setHeader('Cache-Control', 'no-store');
      res.json({
        activeScholarships: snapshot.activeScholarships,
        lastSyncedAt: snapshot.lastSyncedAt,
        addedCount: 0,
      });
    }
  });

  app.all('/api/scholarships', (_req, res) => {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method Not Allowed' });
  });

  app.all('/api/scholarships/sync', (_req, res) => {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method Not Allowed' });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ScholarAI server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ScholarAI server:', err);
  process.exit(1);
});
