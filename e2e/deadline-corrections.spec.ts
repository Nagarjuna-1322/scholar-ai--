import { expect, test } from '@playwright/test';
import { readFileSync } from 'node:fs';
import type { Scholarship } from '../src/types/scholarship';

const catalog = JSON.parse(readFileSync(new URL('../src/data/scholarAiData.json', import.meta.url), 'utf8')) as Scholarship[];

test('Discover and Browse never show the two closed calls as open after an API refresh', async ({ page }) => {
  const committed = catalog.find((s) => s.id === 14)!;
  const inspire = catalog.find((s) => s.id === 5)!;
  const control = { ...committed, id: 10001, title: 'Regression control scholarship', deadline: '2027-01-15', application_status: 'Open', isExpired: false };
  const stale = [
    { ...committed, deadline: '2026-12-30', application_status: 'Open', isExpired: false },
    { ...inspire, deadline: '2026-12-31', application_status: 'Open', isExpired: false },
  ];
  await page.clock.install({ time: new Date('2026-12-27T10:00:00+05:30') });
  // Delay the API until the bundled fallback has been checked, then return stale records.
  let release!: () => void;
  const ready = new Promise<void>((resolve) => { release = resolve; });
  await page.route('**/api/scholarships', async (route) => {
    await ready;
    await route.fulfill({ json: { activeScholarships: [...stale, control] } });
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: /High-value scholarships open right now/i })).toBeVisible();
  await expect(page.getByRole('button', { name: /HDFC Bank Parivartan's ECSS Programme/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /INSPIRE Scholarship for Higher Education/i })).toHaveCount(0);
  release();
  await expect(page.getByRole('button', { name: 'Regression control scholarship', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Browse All 1 Active Scheme', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Browse', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Regression control scholarship', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: /HDFC Bank Parivartan's ECSS Programme/i })).toHaveCount(0);
  await expect(page.getByRole('button', { name: /INSPIRE Scholarship for Higher Education/i })).toHaveCount(0);
});
