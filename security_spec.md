# Security Specification & Invariants

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the verified authenticated user whose `request.auth.uid == userId`.
2. `StudyProgress` documents at `/users/{userId}/progress/{moduleId}` belong strictly to `{userId}` (`ownerId == userId == request.auth.uid`), and `masteredCardIds` / `solvedChallengeIds` are bounded to max 100 entries.
3. A `CohortMaterial` at `/materials/{materialId}` must have `ownerId == request.auth.uid` on create, `ownerId` immutable on update, bounded strings (`content <= 80000`, `title <= 160`), and valid enum values (`category` in `['cours', 'td', 'tp', 'examen']`, `visibility` in `['cohort', 'private']`).
4. List queries on `/materials` must only return documents where `resource.data.ownerId == request.auth.uid` or `resource.data.visibility == 'cohort'`.
5. Server timestamps (`request.time`) are enforced on `createdAt` and `updatedAt`.

## 2. Dirty Dozen Adversarial Payloads
1. Unauthenticated read/write to `/materials/mat1` -> `PERMISSION_DENIED`.
2. User A reading User B's `/users/userB` profile -> `PERMISSION_DENIED`.
3. User A creating `/materials/mat1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
4. User A updating `/materials/mat1` owned by User B -> `PERMISSION_DENIED`.
5. User A injecting a ghost field `isAdmin: true` into `/users/userA` -> `PERMISSION_DENIED`.
6. User A setting `createdAt` to a spoofed past client timestamp -> `PERMISSION_DENIED`.
7. User A mutating `ownerId` or `createdAt` during an update on `/materials/mat1` -> `PERMISSION_DENIED`.
8. User A supplying an invalid document ID containing `/` or >128 chars -> `PERMISSION_DENIED`.
9. User A submitting `category: "invalid_cat"` outside the allowlist -> `PERMISSION_DENIED`.
10. User A uploading >80KB `content` string to exhaust storage -> `PERMISSION_DENIED`.
11. Unverified email (`email_verified == false`) attempting writes -> `PERMISSION_DENIED`.
12. User A writing >100 items into `masteredCardIds` on `/users/userA/progress/python` -> `PERMISSION_DENIED`.
