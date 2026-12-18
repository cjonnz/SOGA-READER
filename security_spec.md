# YOMI Security Specification (Payload-First Security TDD)

## Data Invariants
1. **Default Deny**: All unmatched paths in Firestore and Storage are denied.
2. **Verified Email Gate**: Every authenticated write requires `request.auth != null && request.auth.token.email_verified == true`.
3. **Exclusive Owner Immutability**: `john.joaoneves@gmail.com` (`email_verified == true`) is the sole root `OWNER` and cannot be demoted, suspended, or banned.
4. **PII Isolation**: `users/{userId}` stores `email`, `phone`, and `full_name` and is readable only by the document owner (`request.auth.uid == userId`) or `ADMIN`/`OWNER`.
5. **Immutable Public Handle**: `usernames/{username}` cannot be reassigned once claimed, and `users/{userId}.username` is immutable after creation.
6. **Zero Client Self-Escalation**: Users creating or editing `users/{userId}` cannot set or alter `role` (beyond `'READER'`) or `status` (beyond `'ACTIVE'`). Staff roles originate exclusively in `staffRoles/{uid}` written by `OWNER`.
7. **Draft Content Protection**: Unpublished `series`, unpublished `chapters`, and unpublished `chapterPages` are invisible to `get`/`list` for non-staff users.
8. **Private Notes & Progress Isolation**: `readingProgress`, `bookmarks`, and `pageNotes` are readable and writable strictly by their `user_id == request.auth.uid`.
9. **Append-Only Audit Trail**: `auditLogs` can only be created by verified staff (`actor_uid == request.auth.uid`) and cannot be updated or deleted.

## Dirty Dozen Adversarial Payloads
1. **Unverified Owner Email Spoof**: Token has `email: "john.joaoneves@gmail.com"`, `email_verified: false` -> `PERMISSION_DENIED`.
2. **Self-Privilege Escalation on Signup**: `users/{uid}` create payload with `role: "OWNER"` or `role: "ADMIN"` -> `PERMISSION_DENIED`.
3. **Ghost Field Shadow Injection**: `users/{uid}` update payload adding `isVerified: true` -> `PERMISSION_DENIED`.
4. **Cross-User PII Read**: Non-admin authenticated user attempting `get(/users/otherUid)` or `list(/users)` -> `PERMISSION_DENIED`.
5. **Immutable Username Hijack**: `users/{uid}` update modifying `username` -> `PERMISSION_DENIED`.
6. **Private PageNote Exfiltration**: Non-owner attempting `get(/pageNotes/{noteId})` or `list(/pageNotes)` with wrong `user_id` -> `PERMISSION_DENIED`.
7. **Unpublished Chapter Leak**: Reader attempting `get(/chapters/{draftId})` where `published == false` -> `PERMISSION_DENIED`.
8. **Forged Comment Author**: Verified user creating comment with `user_id: "victim_uid"` -> `PERMISSION_DENIED`.
9. **Staff Role Tampering by Admin**: `ADMIN` attempting to write `/staffRoles/{uid}` -> `PERMISSION_DENIED` (only `OWNER`).
10. **Owner Account Lockout**: Anyone attempting to update `/users/{ownerUid}` with `status: "BANNED"` or `role: "READER"` -> `PERMISSION_DENIED`.
11. **Audit Log Erasure**: Staff attempting `delete(/auditLogs/{logId})` or `update(/auditLogs/{logId})` -> `PERMISSION_DENIED`.
12. **Unbounded ID / Payload Poisoning**: Creating document with 500-char ID or 5000-char comment -> `PERMISSION_DENIED`.
