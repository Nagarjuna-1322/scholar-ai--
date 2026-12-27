import { expect, test, Page } from '@playwright/test';
import { emptyWorkspace } from '../src/lib/workspaceDefaults.ts';
import { readFileSync } from 'node:fs';
import { isActiveScholarship, indiaToday } from '../src/data/catalogLifecycle.ts';
import { matchesScholarshipQuery } from '../src/utils/catalogSearch.ts';
import type { Scholarship } from '../src/types/scholarship';
const catalog = JSON.parse(readFileSync(new URL('../src/data/scholarAiData.json',import.meta.url),'utf8')) as Scholarship[];
const active = catalog.filter(s=>isActiveScholarship(s));
const closeCount = active.filter(s=>!s.deadline_mode && (Date.parse(s.deadline)-Date.parse(indiaToday())) / 86400000 <= 30).length;
const nspCount = active.filter(s=>matchesScholarshipQuery(s,'NSP')).length;

async function signIn(page: Page, email: string) {
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Email Address').fill(email);
  await dialog.getByLabel('Password').fill('fixture-password');
  await dialog.getByTestId('auth-submit-button').click();
  await expect(dialog).toBeHidden();
}
async function signOut(page: Page) {
  await page.getByTestId('auth-account-button').click();
  await page.getByTestId('auth-signout-button').click();
  await expect(page.getByTestId('auth-account-button')).toHaveText('Sign In');
}

test('public navigation, keyword, deadline, sector and official links', async ({ page }) => {
  await page.goto('/');
  const cards = page.getByRole('button',{name:'View details',exact:true});
  await expect(cards).toHaveCount(active.length);
  await expect(page.getByRole('link',{name:/Apply on official portal/i})).toHaveCount(0);
  await page.getByRole('tab',{name:'Closing Soon'}).click();
  await expect(cards).toHaveCount(closeCount);
  await page.getByRole('tab',{name:'Government',exact:true}).click();
  await expect(cards).toHaveCount(active.filter(s=>s.category==='Government').length);
  await page.getByRole('button',{name:'NSP',exact:true}).click();
  await expect(page.getByText(`Showing ${nspCount} active ${nspCount === 1 ? 'listing' : 'listings'} of ${active.length} total`)).toBeVisible();
  await expect(page.getByRole('heading',{name:/SML Unnati/})).toHaveCount(0);
  await page.getByRole('textbox',{name:'Filter directory by keyword'}).fill('');
  await expect(cards).toHaveCount(active.length);
  await page.getByRole('button',{name:'Portals',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Official Indian Scholarship Portals'})).toBeVisible();
  await expect(page.locator('a[href="https://mahadbt2.maharashtra.gov.in/"]')).toBeVisible();
});

test('synthetic sign-in hydrates old saved history and isolates accounts; compare, profile and planner work', async ({ page }) => {
  const alice = emptyWorkspace('Alice');
  const fixtureRow = {...catalog.find(s=>s.id===25)!, application_status:'Open',isExpired:false,deadline:new Date(Date.now()+30*86400000).toISOString().slice(0,10),last_verified_at:indiaToday()};
  await page.route('**/api/scholarships',route=>route.fulfill({json:{activeScholarships:[fixtureRow]}}));
  alice.profile.course='Engineering'; alice.profile.academic_year='2nd Year';
  alice.profile.marks_percent=86; alice.profile.income=250000;
  alice.savedApplications.push({scholarshipId:14,savedAt:'2026-12-01',status:'Submitted',completedDocs:[],notes:'Archived application note'});
  await page.addInitScript(({state}) => {
    if (!sessionStorage.getItem('qa-prepared')) {
      localStorage.setItem('scholar-qa-cloud:alice', JSON.stringify(state));
      localStorage.setItem('scholar_ai_auth_v2', JSON.stringify({uid:'stale',name:'Stale Auth'}));
      sessionStorage.setItem('qa-prepared','1');
    }
  },{state:alice});
  await page.goto('/');
  await expect(page.getByTestId('auth-account-button')).toHaveText('Sign In');
  await page.getByRole('button',{name:'Tracker',exact:true}).click();
  await signIn(page,'alice@example.test');
  await expect(page.getByRole('heading',{name:'Application Tracker & Annual Fee Planner'})).toBeVisible();
  await expect(page.getByText('Archived / not confirmed open')).toBeVisible();
  await expect(page.getByRole('link',{name:/Apply on official portal/i})).toHaveCount(0);
  await page.getByRole('button',{name:'View details',exact:true}).click();
  await expect(page.getByRole('link',{name:'Check Official Programme',exact:true})).toHaveCount(1);
  await expect(page.getByRole('link',{name:'Apply on Official Portal',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'Tracker (1)',exact:true}).click();
  await expect(page.getByRole('textbox',{name:/notes/i})).toHaveValue('Archived application note');
  await page.getByRole('textbox',{name:/notes/i}).fill('Updated fixture note');
  await page.getByRole('tab',{name:'Annual Fee Planner'}).click();
  await page.getByLabel('Annual College Tuition Fee (₹)').fill('100000');
  await page.getByTestId('check-eligibility-button').click();
  await expect(page.getByRole('combobox',{name:'Course / Stream'})).toHaveValue('Engineering');
  await page.getByRole('combobox',{name:'Course / Stream'}).selectOption('Masters');
  await page.getByRole('button',{name:'Browse',exact:true}).click();
  await page.getByRole('button',{name:'Compare side-by-side'}).first().click();
  await page.getByRole('button',{name:'Compare (1)',exact:true}).click();
  await expect(page.getByRole('heading',{name:/Compare scholarships across/})).toBeVisible();
  await expect(page.getByRole('button',{name:'Clear comparison'})).toBeVisible();
  await expect(page.getByRole('link',{name:'Open Official Portal',exact:true})).toHaveCount(0);
  await page.getByRole('button',{name:'View details',exact:true}).click();
  await expect(page.getByRole('link',{name:'Apply on Official Portal',exact:true})).toHaveCount(1);
  await expect.poll(async()=>page.evaluate(()=>JSON.parse(localStorage.getItem('scholar-qa-cloud:alice') || '{}').profile?.course)).toBe('Masters');
  await page.reload();
  await expect(page.getByTestId('auth-account-button')).not.toHaveText('Sign In');
  await page.getByRole('button',{name:'Tracker (1)',exact:true}).click();
  await expect(page.getByRole('textbox',{name:/notes/i})).toHaveValue('Updated fixture note');
  await signOut(page);
  await page.getByRole('button',{name:'Tracker',exact:true}).click();
  await signIn(page,'bob@example.test');
  await expect(page.getByRole('heading',{name:'Application Tracker & Annual Fee Planner'})).toBeVisible();
  await expect(page.getByText('Archived application note')).toHaveCount(0);
  await expect(page.getByRole('button',{name:'Tracker',exact:true})).toBeVisible();
  await page.getByTestId('check-eligibility-button').click();
  await expect(page.getByRole('combobox',{name:'Course / Stream'})).toHaveValue('');
});

test('mobile navigation exposes the directory and account gate', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'Open navigation menu'}).click();
  await page.getByRole('button',{name:'Browse',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Browse NSP, AICTE, State & CSR Scholarships'})).toBeVisible();
  await page.getByRole('button',{name:'Filters',exact:true}).click();
  await expect(page.getByRole('heading',{name:'Refine Criteria'})).toBeVisible();
  await expect(page.getByRole('radio',{name:'Private / Corporate CSR'}).filter({visible:true})).toBeVisible();
});


test('every open listing exposes a single official application action only below the details', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');
  for (const scheme of active) {
    const card = page.locator('article').filter({has:page.getByRole('button',{name:scheme.title,exact:true})});
    await expect(card.getByRole('link',{name:/Apply on official portal/i})).toHaveCount(0);
    await card.getByRole('button',{name:'View details',exact:true}).click();
    await expect(page.getByRole('heading',{name:scheme.title,exact:true,level:1})).toBeVisible();
    const apply = page.getByRole('link',{name:'Apply on Official Portal',exact:true});
    await expect(apply).toHaveCount(1);
    await expect(apply).toHaveAttribute('href',scheme.apply_link);
    await expect(apply).toHaveAttribute('target','_blank');
    await expect(apply).not.toBeInViewport();
    await apply.scrollIntoViewIfNeeded();
    await expect(apply).toBeInViewport();
    await expect(page.getByRole('region',{name:'Ready to apply?'}).getByRole('link',{name:/Verify official source/})).toHaveAttribute('href',scheme.official_source_url!);
    await page.getByRole('button',{name:'Back to Scholarship Directory'}).click();
  }
});

test('mobile details require scrolling to reach official application link', async ({ page }) => {
  await page.setViewportSize({width:390,height:844});
  await page.goto('/');
  await page.getByRole('button',{name:'View details',exact:true}).first().click();
  const apply = page.getByRole('link',{name:'Apply on Official Portal',exact:true});
  await expect(apply).toHaveCount(1);
  await expect(apply).not.toBeInViewport();
  await apply.scrollIntoViewIfNeeded();
  await expect(apply).toBeInViewport();
});
