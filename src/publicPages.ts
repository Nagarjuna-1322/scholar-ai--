import catalog from './data/scholarAiData.json';

export const origin = 'https://scholar-ai-bice-zeta.vercel.app';
export const publicPages = [
  { screen: 'discover', path: '/', title: 'ScholarAI — Verified Indian Scholarship Discovery & Eligibility Platform' },
  { screen: 'browse', path: '/browse.html', title: 'Browse Scholarships | ScholarAI' },
  { screen: 'portals', path: '/portals.html', title: 'Official Scholarship Portals | ScholarAI' },
  ...catalog.map(({ id, title }) => ({
    screen: 'detail' as const, id, path: `/scholarships/${id}.html`, title: `${title} | ScholarAI`,
  })),
] as const;
