import assert from 'node:assert/strict';
import { test } from 'node:test';
import { emptyWorkspace, createSessionFence } from '../src/lib/workspaceDefaults.ts';
import { matchesScholarshipQuery, mergeWorkspaceCatalog } from '../src/utils/catalogSearch.ts';
import { evaluateScholarshipEligibility } from '../src/utils/matching.ts';
import { readFileSync } from 'node:fs';
const catalog = JSON.parse(readFileSync(new URL('../src/data/scholarAiData.json', import.meta.url), 'utf8'));
test('fresh account has no sample applications, compare selections or costs', () => {
  const fresh = emptyWorkspace('Test');
  assert.equal(fresh.profile.name,'Test');
  assert.equal(fresh.profile.marks_percent,0);
  assert.equal(fresh.profile.income,0);
  assert.deepEqual(fresh.savedApplications,[]);
  assert.deepEqual(fresh.compareIds,[]);
  assert.deepEqual(fresh.feePlan.selectedPlanIds,[]);
  assert.equal(fresh.feePlan.tuitionFee,0);
});
test('delayed auth results cannot cross account boundaries or survive sign-out', () => {
  const fence = createSessionFence();
  const a = fence.begin('A');
  assert(!fence.canUse('A'));
  const b = fence.begin('B');
  assert(!fence.finish(a,'A'));
  assert(!fence.canUse('A'));
  assert(fence.finish(b,'B'));
  assert(fence.canUse('B'));
  fence.begin(null);
  assert(!fence.canUse('B'));
  assert(!fence.finish(b,'B'));
});
test('NSP acronym finds official NSP rows but not the word transport', () => {
  for (const id of [1,2,3,6,8,23,25]) assert(matchesScholarshipQuery(catalog.find(s=>s.id===id),'NSP'));
  assert(!matchesScholarshipQuery(catalog.find(s=>s.id===24),'NSP'));
  assert(matchesScholarshipQuery(catalog.find(s=>s.id===24),'SML Unnati'));
});
test('archive retains old saved records without reopening them', () => {
  const active = [catalog.find(s=>s.id===25)];
  const all = mergeWorkspaceCatalog(active,catalog);
  assert.equal(all.length, catalog.length);
  assert.equal(all.find(s=>s.id===25).application_status,'Open');
  assert.equal(all.find(s=>s.id===14).application_status,'Closed');
  assert.notEqual(all.find(s=>s.id===23).application_status,'Open');
});
test('unknown profile cannot produce a certain eligibility result', () => {
  const today = new Date(); const future = new Date(today.getTime()+365*86400000).toISOString().slice(0,10);
  const row = {...catalog.find(s=>s.id===24),deadline:future,application_status:'Open'};
  const result = evaluateScholarshipEligibility(emptyWorkspace().profile,row);
  assert.notEqual(result.status,'Eligible');
  assert(result.missingInformation.some(x=>x.includes('course')));
});
