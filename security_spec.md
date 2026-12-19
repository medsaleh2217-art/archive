# Security Specification & Invariants

## 1. Data Invariants
1. A `UserProfile` at `/users/{userId}` can only be read, created, or updated by the authenticated user (`isSignedIn()`) whose `request.auth.uid == userId` (or read by the verified Admin `medsaleh2217@gmail.com`).
2. `StudyProgress` documents at `/users/{userId}/progress/{moduleId}` belong strictly to `{userId}` (`ownerId == userId == request.auth.uid`), and `masteredCardIds` / `solvedChallengeIds` are bounded to max 100 entries.
3. A `CohortMaterial` at `/materials/{materialId}` must have `ownerId == request.auth.uid` on create, `ownerId` and `createdAt` immutable on update, bounded strings (`content <= 80000`, `title <= 160`), and valid enum values (`category` in `['cours', 'td', 'devoir', 'examen']`, `fileType` in `['markdown', 'code', 'text', 'pdf', 'image']`, `visibility` in `['cohort', 'private']`, `status` in `['approved', 'pending', 'rejected']`).
4. Moderation Invariant: Only the verified Admin (`request.auth.token.email_verified == true && request.auth.token.email.lower() == 'medsaleh2217@gmail.com'`) can create a material directly with `status == 'approved'` or change `status` to `'approved'` / `'rejected'`. Regular authenticated users (via Google or Email/Password without forced verification) MUST create materials with `status == 'pending'`.
5. Public Read Scope: Unauthenticated visitors and students can only read `/materials/{materialId}` where `visibility == 'cohort' && status == 'approved'`. Owners can additionally read their own `pending`, `rejected`, or `private` documents; Admin can read all documents.
6. Binary PDF & Image Chunks at `/materials/{materialId}/chunks/{chunkId}` enforce strict payload bounds (`data <= 700000` base64 chars, `index` 0..99) and inherit visibility/write permissions from their parent `/materials/{materialId}` document.
7. Subject Logos at `/moduleLogos/{moduleId}` are publicly readable when `isPublic == true`, and can only be created, updated, or deleted by the verified Admin (`medsaleh2217@gmail.com`).
8. Server timestamps (`request.time`) are enforced on `createdAt` and `updatedAt`.

## 2. Adversarial Payloads Checklist
1. Unauthenticated read of a `pending` or `private` `/materials/mat1` -> `PERMISSION_DENIED`.
2. Unauthenticated write to `/materials/mat1` or `/moduleLogos/python` -> `PERMISSION_DENIED`.
3. User A creating `/materials/mat1` with `status: 'approved'` (bypassing Admin moderation) -> `PERMISSION_DENIED`.
4. User A updating their own `/materials/mat1` from `status: 'pending'` to `status: 'approved'` -> `PERMISSION_DENIED`.
5. Unverified email claiming `medsaleh2217@gmail.com` (`email_verified == false`) attempting Admin approval or logo write -> `PERMISSION_DENIED`.
6. User A reading User B's `/users/userB` profile -> `PERMISSION_DENIED`.
7. User A creating `/materials/mat1` with `ownerId: "userB"` -> `PERMISSION_DENIED`.
8. User A updating or deleting an `approved` cohort material owned by User B -> `PERMISSION_DENIED`.
9. User A injecting a ghost field `isAdmin: true` into `/users/userA` or `/materials/mat1` -> `PERMISSION_DENIED`.
10. User A setting `createdAt` to a spoofed past client timestamp or mutating `ownerId`/`createdAt` -> `PERMISSION_DENIED`.
11. User A writing a non-admin logo into `/moduleLogos/python` or oversized `data` chunk `> 700KB` into `/materials/mat1/chunks/chunk_0` -> `PERMISSION_DENIED`.
12. User A writing >100 items into `masteredCardIds` on `/users/userA/progress/python` -> `PERMISSION_DENIED`.
