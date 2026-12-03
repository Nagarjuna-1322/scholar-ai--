# Firestore Security Specification

## Data Invariants
1. Every document in `/users/{userId}` belongs strictly to the authenticated user whose `request.auth.uid == userId` and whose email is verified (`request.auth.token.email_verified == true`).
2. User documents cannot be listed/enumerated across users (`allow list: if false`).
3. Every write to `/users/{userId}` must pass `isValidUserState(incoming())` with strict `hasAll` and `hasOnly` key allowlists, bounded string lengths, numeric ranges (`marks_percent` 0..100, non-negative income and fee amounts), and bounded arrays (`completed_documents <= 50`, `savedApplications <= 200`, `compareIds <= 20`, `selectedPlanIds <= 50`).
4. `/scholarships/{scholarshipId}` and `/system/{docId}` are read-only for all client SDKs (`allow write: if false`).
5. All other paths default to deny (`allow read, write: if false`).

## Dirty Dozen Adversarial Payloads (Expected: PERMISSION_DENIED)
1. Unauthenticated read on `/users/uid123` (`request.auth == null`).
2. Cross-user read on `/users/otherUid` when signed in as `uid123`.
3. Collection `list` query on `/users` by any authenticated user.
4. Unverified email write on `/users/uid123` (`request.auth.token.email_verified == false`).
5. Shadow field injection on `/users/uid123` (`{ ...validState, isAdmin: true }`).
6. Oversized document ID poisoning on `/users/<129+ chars>` or invalid characters (`$badId`).
7. Missing required top-level key (`feePlan` omitted) on `/users/uid123`.
8. Shadow key inside `profile` (`{ ...validProfile, role: 'admin' }`).
9. Type/range violation (`marks_percent: 150` or `income: -500`).
10. Resource exhaustion array (`compareIds` with > 20 entries or `savedApplications` with > 200 entries).
11. Invalid `updatedAt` timestamp format (`"not-a-timestamp"`).
12. Client write/delete attempt on `/scholarships/1` or `/system/syncMetadata`.
