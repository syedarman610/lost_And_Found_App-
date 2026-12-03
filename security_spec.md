# CampusFind Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **Identity Integrity:** Every user-owned write (`users/{uid}`, `items`, `conversations`, `messages`, `reports`) requires `request.auth != null && request.auth.token.email_verified == true`, and the owner/author field (`uid`, `posterId`, `claimantId`, `senderId`, `reporterId`) must equal `request.auth.uid`.
2. **PII Isolation:** `/users/{userId}` stores the user's `email` and is readable only by the owner (`request.auth.uid == userId`) or verified security admins. Other users never read `/users/{userId}`.
3. **No Self-Assigned Privileges:** A user creating or updating `/users/{userId}` cannot set `role == 'security'` or `heldBySecurity == true` on `/items` unless they are already a verified admin (`/admins/{uid}` or verified bootstrapped admin email).
4. **Master Gate & Atomicity on Messages:** A message under `/conversations/{conversationId}/messages/{messageId}` cannot exist without an existing parent conversation whose `status == 'open'`, where `senderId` is `posterId` or `claimantId`, and creating a message atomically updates `lastMessageAt == request.time` on the parent conversation.
5. **Terminal State Locking:** Once an item reaches `status == 'returned'` or `'archived'`, or a report reaches `'dismissed'` or `'archived'`, non-admin users cannot revert or modify it.
6. **Temporal & ID Integrity:** Document IDs match `^[a-zA-Z0-9_-]{1,128}$`, and `createdAt`/`updatedAt` timestamps must equal `request.time`.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unverified Email Spoof:** Authenticated user with `email_verified: false` tries to create `/items/item_test` -> `PERMISSION_DENIED`.
2. **Self-Role Escalation:** Non-admin user updates `/users/{uid}` with `{ "role": "security" }` -> `PERMISSION_DENIED`.
3. **Shadow Ghost Field Injection:** Poster creates `/items/item_ghost` with extra `{ "isVerified": true }` key -> `PERMISSION_DENIED`.
4. **Cross-User PII Read:** User A tries `get(/users/user_B)` -> `PERMISSION_DENIED`.
5. **Blanket User Scrape:** Non-admin tries `list(/users)` -> `PERMISSION_DENIED`.
6. **Poster Spoofing:** User A tries creating `/items/item_spoof` with `posterId: "user_B"` -> `PERMISSION_DENIED`.
7. **Unauthorized Security Custody Claim:** Student creates `/items/item_sec` with `heldBySecurity: true` -> `PERMISSION_DENIED`.
8. **Invalid Building Enum:** User posts `/items/item_bldg` with `building: "Unknown Hall"` -> `PERMISSION_DENIED`.
9. **Terminal State Revert:** Poster updates `/items/item_ret` (currently `status: "returned"`) back to `status: "active"` -> `PERMISSION_DENIED`.
10. **Orphan / Non-Participant Chat Message:** User C (not `posterId` or `claimantId`) tries creating `/conversations/c1/messages/m1` -> `PERMISSION_DENIED`.
11. **Timestamp Forgery:** User creates `/items/item_ts` with backdated `createdAt` instead of server `request.time` -> `PERMISSION_DENIED`.
12. **ID Poisoning / Resource Exhaustion:** Attacker tries creating `/items/${'a'.repeat(500)}` or injecting a `>1000`-char `description` -> `PERMISSION_DENIED`.
