# December 2026 deadline corrections

Verified 27 December 2026:
- HDFC Bank Parivartan ECSS 2026–27: 15 December 2026, from the school, UG and PG current-cycle sections of [the operator's programme page](https://www.parivartanecss.com/#scholarships).
- INSPIRE-SHE (2025 call opened November 2026): 14 December 2026, 23:59 IST, from the [DST portal's indexed extension announcement](https://online-inspire.gov.in/). The original call gave 7 December. Direct portal navigation was unavailable on verification day.

Both bundled catalogs now preserve these records as closed. The narrow guard also prevents the exact normalized titles for those old cycles from reappearing as open through a stale API response, cached discovery result, or Firestore read. It does not infer new deadlines or block a later-year record. It does not certify other listings, and discovering new titles is not the same as revalidating existing ones.

Run `node --test tests/verified-deadlines.test.mjs` (Node 22.18+), then `npm run lint`, `npm run build`, and `npx playwright test e2e/deadline-corrections.spec.ts` after installing dependencies and Playwright Chromium. The browser test simulates stale API data; it does not modify production.

After approval and deployment, confirm the anonymous homepage and Browse do not list either closed call as active. No production Firestore records have been modified by this branch; re-audit any independent data consumers and plan a separately authorized data correction if necessary. A new verified call should be recorded as a distinct cycle with authoritative source and deadline.
