import { expect, Page, test } from '@playwright/test';

const testEmail = process.env.E2E_TEST_EMAIL;
const testPassword = process.env.E2E_TEST_PASSWORD;

async function signIn(page: Page) {
  await page.getByTestId('auth-account-button').click();
  const dialog = page.getByRole('dialog');
  await dialog.getByLabel('Email Address').fill(testEmail!);
  await dialog.getByLabel('Password').fill(testPassword!);
  await dialog.getByTestId('auth-submit-button').click();
  await expect(dialog).toBeHidden({ timeout: 20_000 });
  await expect(page.getByTestId('auth-account-button')).not.toHaveText('Sign In');
}

test.describe('public application flows', () => {
  test('loads Discover, browses the directory, and opens scholarship details', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/ScholarAI/);
    await expect(
      page.getByRole('heading', { name: /Discover verified Indian scholarships/i })
    ).toBeVisible();

    await page.getByRole('button', { name: 'Browse', exact: true }).click();
    await expect(
      page.getByRole('heading', { name: /Browse NSP, AICTE, State & CSR Scholarships/i })
    ).toBeVisible();

    await page.getByRole('button', { name: 'View details', exact: true }).first().click();
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Apply on Official Portal' })).toBeVisible();
  });

  test('requires sign-in before Eligibility and personal actions', async ({ page }) => {
    await page.goto('/');
    await page.getByTestId('check-eligibility-button').click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText('Sign in to ScholarAI');
    await expect(page.getByRole('status')).toContainText('personal ScholarAI workspace');
  });
});

test.describe('real Firebase email authentication', () => {
  test.skip(
    !testEmail || !testPassword,
    'Set E2E_TEST_EMAIL and E2E_TEST_PASSWORD to run real Firebase login tests.'
  );

  test('signs in, persists the session, opens Eligibility, and signs out', async ({ page }) => {
    await page.goto('/');
    await signIn(page);

    await page.getByTestId('check-eligibility-button').click();
    await expect(
      page.getByRole('heading', { name: /Indian Student Eligibility Engine/i })
    ).toBeVisible();

    await page.reload();
    await expect(page.getByTestId('auth-account-button')).not.toHaveText('Sign In');
    await expect(
      page.getByRole('heading', { name: /Indian Student Eligibility Engine/i })
    ).toBeVisible();

    await page.getByTestId('auth-account-button').click();
    await page.getByTestId('auth-signout-button').click();
    await expect(page.getByTestId('auth-account-button')).toHaveText('Sign In');
    await expect(page.getByRole('dialog')).toBeHidden();
  });
});
