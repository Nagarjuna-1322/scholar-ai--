import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { indiaToday, isActiveScholarship, validIsoDate } from '../src/data/catalogLifecycle.ts';
const read = (p) => JSON.parse(readFileSync(new URL(p, import.meta.url),'utf8'));
const catalog = read('../src/data/scholarAiData.json');
test('India time: deadline day remains open, following day expires', () => {
  const row = { deadline:'2026-12-31', application_status:'Open' };
  const end = indiaToday(new Date('2026-12-31T18:29:59Z'));
  const next = indiaToday(new Date('2026-12-31T18:30:00Z'));
  assert.equal(end,'2026-12-31'); assert.equal(next,'2027-01-01');
  assert.equal(isActiveScholarship(row,end),true); assert.equal(isActiveScholarship(row,next),false);
});
test('upcoming, closed, marked-expired and malformed dates never appear as open', () => {
  for(const row of [
    {deadline:'2027-01-01',application_status:'Upcoming'},
    {deadline:'2027-01-01',application_status:'Closed'},
    {deadline:'2027-01-01',application_status:'Open',isExpired:true},
    {deadline:'2027-02-30',application_status:'Open'},
  ]) assert.equal(isActiveScholarship(row,'2026-12-27'),false);
  assert.equal(validIsoDate('2027-02-30'),false);
});
test('catalog mirrors have unique stable IDs, source URLs, valid dates and both funding sectors', () => {
  assert.deepEqual(catalog,read('../functions/data/scholarAiData.json'));
  assert.equal(new Set(catalog.map(s=>s.id)).size,catalog.length);
  assert(catalog.some(s=>s.id===23&&s.category==='Government'));
  assert(catalog.some(s=>s.id===24&&s.category==='Private'));
  for(const s of catalog) {
    assert(validIsoDate(s.deadline) || (['rolling','varies'].includes(s.deadline_mode) && s.deadline === ''));
    assert(s.official_source_url.startsWith('https://'));
    assert(s.apply_link.startsWith('https://'));
  }
});

test('Firebase and Vercel use identical lifecycle and source-correction modules', () => {
  for (const file of ['catalogLifecycle.ts', 'verifiedDeadlineCorrections.ts']) {
    assert.equal(readFileSync(new URL('../src/data/' + file, import.meta.url),'utf8'),
      readFileSync(new URL('../functions/src/' + file, import.meta.url),'utf8'));
  }
});

test('rolling and variable-date portals stay active only with recent verification', () => {
  for (const mode of ['rolling','varies']) {
    const row = { deadline:'', deadline_mode:mode, application_status:'Open', last_verified_at:'2026-12-27' };
    assert(isActiveScholarship(row,'2027-01-03'));
    assert(!isActiveScholarship(row,'2027-01-04'));
    assert(!isActiveScholarship({...row, application_status:'Unverified'},'2026-12-27'));
  }
});
