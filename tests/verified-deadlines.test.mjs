import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { applyVerifiedDeadlineCorrection } from '../functions/src/verifiedDeadlineCorrections.ts';

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const catalog = read('../src/data/scholarAiData.json');
const firebaseCatalog = read('../functions/data/scholarAiData.json');
const today = '2026-12-27';
const isOpen = (s) => s.deadline >= today && s.application_status !== 'Closed' && !s.isExpired;

test('both bundled catalogs agree and the two documented calls are closed', () => {
  assert.deepEqual(catalog, firebaseCatalog);
  for (const [id, deadline] of [[5, '2026-12-14'], [14, '2026-12-15']]) {
    const item = catalog.find((s) => s.id === id);
    assert.equal(item.deadline, deadline);
    assert.equal(item.application_status, 'Closed');
    assert.equal(isOpen(item), false);
  }
});

test('stale API and Firestore records cannot reopen the corrected calls', () => {
  for (const [id, stale] of [[5, '2026-12-31'], [14, '2026-12-30']]) {
    const original = catalog.find((s) => s.id === id);
    const record = { ...original, deadline: stale, application_status: 'Open', isExpired: false };
    assert.equal(isOpen(record), true);
    const corrected = applyVerifiedDeadlineCorrection(record);
    assert.equal(corrected.deadline, original.deadline);
    assert.equal(isOpen(corrected), false);
    assert.equal(record.deadline, stale);
  }
});

test('unrelated scholarships and later-year records are not changed', () => {
  const unrelated = { title: 'Example new scholarship', deadline: '2026-12-31', application_status: 'Open' };
  const newCycle = { ...catalog.find((s) => s.id === 5), deadline: '2027-12-31', application_status: 'Open' };
  assert.equal(applyVerifiedDeadlineCorrection(unrelated), unrelated);
  assert.equal(applyVerifiedDeadlineCorrection(newCycle), newCycle);
});
