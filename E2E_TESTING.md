# End-to-end testing

ScholarAI uses [Playwright](https://playwright.dev/) for browser tests.

## Install

```bash
npm install --legacy-peer-deps
npx playwright install chromium
```

The browser binary is installed locally and is not committed to the repository.

## Public tests

Public and guest-protection tests do not require credentials:

```bash
npm run e2e
```

Playwright starts the local server automatically on `http://127.0.0.1:3000`. To test a deployed or already-running environment instead:

```bash
E2E_BASE_URL=https://your-preview.example.com npm run e2e
```

## Real Firebase login tests

Create a dedicated, non-production Firebase Email/Password account for end-to-end testing. Do not use a personal account and do not commit credentials.

```bash
export E2E_TEST_EMAIL='playwright-test@example.com'
export E2E_TEST_PASSWORD='use-a-dedicated-test-password'
npx playwright install chromium
npm run e2e
```

The authenticated test verifies:

1. Email/password login reaches Firebase and closes the auth dialog.
2. The authenticated user can open the protected Eligibility workspace.
3. The Firebase session persists after a page reload.
4. The user can sign out and returns to the signed-out state.

If `E2E_TEST_EMAIL` or `E2E_TEST_PASSWORD` is not set, the real-login test is reported as skipped while public tests still run. In CI, store both values as encrypted repository secrets and expose them as environment variables.

## Debugging

```bash
npm run e2e:ui
npm run e2e:report
```

Failed tests retain traces, screenshots, and videos under `test-results/` for diagnosis. These files are ignored by Git.

## Local full regression with synthetic accounts

Run `npm run test:regression`, `npm run lint`, `npm run build`, and `npm run e2e:qa` after installing dependencies and Playwright Chromium. If an independently installed compatible Chromium is available, set `QA_CHROMIUM_PATH` to its executable for the QA run. The separate QA Vite config binds only to localhost and substitutes an in-browser Firebase fixture; it is not the default production build, contains no real credentials, and never signs in to or writes real Firebase. It tests an API refresh with stale rows, search/filter/navigation, archived tracker records, profile/fee plan, compare, sign-in/out and two account boundaries, and mobile navigation. The existing credential-based E2E remains separate and is not run without a dedicated test account.

December 27 audit: fixed keyword substring false positives (NSP vs transport), missing portal search metadata, inconsistent closing-soon filter, stale portal links and counts, guest/demo data, duplicate sign-in hydration and potential saved-workspace overwrite, archive history visibility, and misleading fee/sync assurances. Actual Firebase provider sign-in and email delivery require a dedicated real test account; these were not exercised by the synthetic test. Do not use an ordinary user's account to test destructive workflows.

The dossier-only application flow checks that all open cards show View details without a direct Apply action, all active dossiers expose exactly one official application link beneath the complete details, saved and compared scholarships route to their dossiers, archived entries do not claim to be open, and the application button requires scrolling on mobile and desktop.
