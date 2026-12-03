import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  formatSyncErrorMessage,
  getCurrentScholarshipsSnapshot,
  performLiveScholarshipSync,
} from '../../lib/scholarshipService.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const body =
    typeof req.body === 'string'
      ? (JSON.parse(req.body || '{}') as { forceRefresh?: boolean })
      : ((req.body ?? {}) as { forceRefresh?: boolean });
  const forceRefresh = Boolean(body.forceRefresh);

  try {
    const result = await performLiveScholarshipSync(forceRefresh);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      activeScholarships: result.data.activeScholarships,
      lastSyncedAt: result.data.lastSyncedAt,
      addedCount: result.data.addedCount,
    });
  } catch (err) {
    console.warn('[ScholarAI Vercel sync]', formatSyncErrorMessage(err));
    const snapshot = getCurrentScholarshipsSnapshot();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      activeScholarships: snapshot.activeScholarships,
      lastSyncedAt: snapshot.lastSyncedAt,
      addedCount: 0,
    });
  }
}
