import type { VercelRequest, VercelResponse } from '@vercel/node';
import {
  getCurrentScholarshipsSnapshot,
} from '../lib/scholarshipService.ts';

export default function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  const snapshot = getCurrentScholarshipsSnapshot();
  res.setHeader('Cache-Control', 'no-store');
  res.status(200).json({
    activeScholarships: snapshot.activeScholarships,
    lastSyncedAt: snapshot.lastSyncedAt,
  });
}
