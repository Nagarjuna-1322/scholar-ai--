import catalog from './data/scholarAiData.json';

export const origin = 'https://scholar-ai-bice-zeta.vercel.app';
export const publicPages = [
  { screen: 'discover', path: '/', title: 'ScholarAI | Find Indian Scholarships and Check Eligibility', description: 'Scholar AI helps students in India find government and private scholarships, check eligibility, compare awards and visit official application portals.' },
  { screen: 'browse', path: '/browse.html', title: 'Browse Scholarships | ScholarAI', description: 'Explore Indian scholarships by course, state and category. Check deadlines and eligibility requirements before applying.' },
  { screen: 'portals', path: '/portals.html', title: 'Official Scholarship Portals | ScholarAI', description: 'Find official Indian scholarship portals for national, state and private schemes and check where to apply.' },
  ...catalog.map(({ id, title, description }) => ({
    screen: 'detail' as const, id, description, path: `/scholarships/${id}.html`, title: `${title} | ScholarAI`,
  })),
] as const;
