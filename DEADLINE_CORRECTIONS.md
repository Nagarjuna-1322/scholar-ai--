# December 2026 deadline corrections

Verified 27 December 2026:
- HDFC Bank Parivartan ECSS 2026–27: 15 December 2026, from the school, UG and PG current-cycle sections of [the operator's programme page](https://www.parivartanecss.com/#scholarships).
- INSPIRE-SHE (2025 call opened November 2026): 14 December 2026, 23:59 IST, from the [DST portal's indexed extension announcement](https://online-inspire.gov.in/). The original call gave 7 December. Direct portal navigation was unavailable on verification day.

Both bundled catalogs now preserve these records as closed. The narrow guard also prevents the exact normalized titles for those old cycles from reappearing as open through a stale API response, cached discovery result, or Firestore read. It does not infer new deadlines or block a later-year record. It does not certify other listings, and discovering new titles is not the same as revalidating existing ones.

Run `node --test tests/verified-deadlines.test.mjs` (Node 22.18+), then `npm run lint`, `npm run build`, and `npx playwright test e2e/deadline-corrections.spec.ts` after installing dependencies and Playwright Chromium. The browser test simulates stale API data; it does not modify production.

After approval and deployment, confirm the anonymous homepage and Browse do not list either closed call as active. No production Firestore records have been modified by this branch; re-audit any independent data consumers and plan a separately authorized data correction if necessary. A new verified call should be recorded as a distinct cycle with authoritative source and deadline.

## Ongoing maintenance (27 December 2026)
The verified catalog in Git is the durable source of truth. The Vercel API serves its active subset; the frontend falls back to its bundled catalog on outage, never to an older Firestore discovery list. Firebase authentication and personal workspace are unchanged. The Indian date rule is inclusive, and Upcoming, Closed, invalid or explicitly expired rows are never active. Open tabs re-check the API every ten minutes. The previous model-generated default values and ephemeral additions were removed from the serving path, including in the Firebase Functions source (an independent Firebase deployment would need its own deployment to adopt that code).

Nani authorized a daily source-review automation to directly update both `src/data/scholarAiData.json` and `functions/data/scholarAiData.json` atomically on main. It reviews current government/private application deadlines and source-backed details, preserves stable IDs and closed records, and adds only verifiable opportunities. Vercel's existing Git integration builds the updated app. If an official programme changes, update its current-cycle row; use a new ID for new cycles. Never accept generated fields as facts. Use zero for unspecified marks/income and a manual eligibility note; never invent amounts or deadlines. Unknown date or ambiguous source means do not publish the candidate as open.

First refresh: official NSP scheme list confirmed 31 December for student applications to PM-USP CSSS, AICTE Pragati/Saksham, Ishan Uday and PMSS CAPF/Assam Rifles; programme-specific details remain subject to the posted specifications. Added UGC National Scholarship for Post Graduate Studies (NSP and UGC official guidelines) and SML Unnati (programme operator's dated notice) with a manual eligibility check for criteria not represented by the profile. The dates are verified as of 27 Dec; the website does not submit applications.

Verification: `node --test tests/*.test.mjs`, `npm run lint`, `npm run build`. The Playwright regression is available but needs installed Chromium. Review Vercel deployment status after each commit.
