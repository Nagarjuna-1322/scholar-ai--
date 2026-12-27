import fs from 'node:fs';
import path from 'node:path';
import { onRequest } from 'firebase-functions/v2/https';
import { onSchedule } from 'firebase-functions/v2/scheduler';
import { indiaToday, isActiveScholarship, deadlineOrder } from './catalogLifecycle';
import { applyVerifiedDeadlineCorrection } from './verifiedDeadlineCorrections';

type CatalogRow = { id: number; title: string; deadline: string; application_status: string;
  isExpired?: boolean; last_verified_at?: string; deadline_mode?: 'rolling' | 'varies' };

function snapshot() {
  const catalog = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'data', 'scholarAiData.json'), 'utf8')) as CatalogRow[];
  const today = indiaToday();
  return {
    activeScholarships: catalog.map(applyVerifiedDeadlineCorrection)
      .filter((item) => isActiveScholarship(item, today))
      .sort(deadlineOrder),
    lastSyncedAt: catalog.map((item) => item.last_verified_at ?? '').sort().at(-1) || null,
  };
}

export const scholarshipsApi = onRequest({ cors: true }, (req, res) => {
  res.setHeader('Cache-Control', 'no-store');
  const route = req.path.replace(/\/+$/, '');
  if ((req.method === 'GET' && (route === '' || route === '/api/scholarships')) ||
      (req.method === 'POST' && route === '/api/scholarships/sync')) {
    res.status(200).json(snapshot());
    return;
  }
  res.status(405).json({ error: 'Method Not Allowed' });
});

// Preserve the existing function name for deployments; no unverified model writes.
export const scheduledScholarshipSync = onSchedule('0 2 * * *', () => {
  console.log('[catalog] active records:', snapshot().activeScholarships.length);
});
