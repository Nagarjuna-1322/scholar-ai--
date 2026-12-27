// Source-backed corrections for the documented 2026 calls only.
// Keep the old-cycle bound explicit so future-year listings are not suppressed.
const key = (title: string) => title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

const correctedDeadlines = new Map([
  [key('INSPIRE Scholarship for Higher Education (SHE)'), {
    deadline: '2026-12-14',
    source: 'https://online-inspire.gov.in/',
  }],
  [key("HDFC Bank Parivartan's ECSS Programme 2026-27"), {
    deadline: '2026-12-15',
    source: 'https://www.parivartanecss.com/#scholarships',
  }],
]);

export function applyVerifiedDeadlineCorrection<T extends {
  title: string;
  deadline: string;
  application_status: string;
  isExpired?: boolean;
  official_source_url?: string;
  last_verified_at?: string;
}>(item: T): T {
  const correction = correctedDeadlines.get(key(item.title));
  if (!correction || item.deadline > '2026-12-31') return item;
  return {
    ...item,
    deadline: correction.deadline,
    application_status: 'Closed',
    isExpired: true,
    official_source_url: correction.source,
    last_verified_at: '2026-12-27',
  };
}
