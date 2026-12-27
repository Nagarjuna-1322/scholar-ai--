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

  // The refresh endpoint is read-only; it does not use caller-provided parameters.
  const forceRefresh = false;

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
