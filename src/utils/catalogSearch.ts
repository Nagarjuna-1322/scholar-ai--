import type { Scholarship } from '../types/scholarship';
const tokens = (text: string) => text.toLowerCase().normalize('NFKD').match(/[a-z0-9]+/g) ?? [];
export function matchesScholarshipQuery(s: Scholarship, query: string): boolean {
  const wanted = tokens(query);
  if (!wanted.length) return true;
  const pool = tokens([s.title, s.provider, s.provider_type, s.category, s.description, ...s.eligible_courses,
    ...s.eligible_states, ...s.tags, s.gender_requirement === 'Female' ? 'women girls female' : '', s.source_portal, s.apply_link, s.official_source_url ?? '',
    s.apply_link.includes('scholarships.gov.in') ? 'NSP National Scholarship Portal' : ''].join(' '));
  return wanted.every(word => pool.some(candidate => candidate === word ||
    (word.length >= 4 && candidate.startsWith(word))));
}

export function mergeWorkspaceCatalog(active: Scholarship[], baseline: Scholarship[]): Scholarship[] {
  const activeIds = new Set(active.map(s => s.id));
  const archived = baseline.filter(s => !activeIds.has(s.id)).map(s => ({
    ...s, application_status: s.application_status === 'Open' ? 'Unverified' : s.application_status,
  }));
  return [...active, ...archived];
}
