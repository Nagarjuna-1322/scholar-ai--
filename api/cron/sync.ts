import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  formatSyncErrorMessage,
  performLiveScholarshipSync,
} from '../../lib/scholarshipService.ts';

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  try {
    const result = await performLiveScholarshipSync(true);
    res.status(200).json({
      ok: true,
      activeCount: result.data.activeScholarships.length,
      removedCount: result.data.removedExpired.length,
      addedCount: result.data.addedCount,
      lastSyncedAt: result.data.lastSyncedAt,
    });
  } catch (err) {
    console.warn('[ScholarAI Vercel cron]', formatSyncErrorMessage(err));
    res.status(200).json({ ok: false });
  }
}
