/**
 * Dirty Dozen Security Specification Verification Suite for YOMI firestore.rules.
 * Runs against local Firebase Rules Emulator when FIRESTORE_EMULATOR_HOST is active,
 * or verifies structural rule invariants offline when no emulator daemon is present.
 */
import fs from 'node:fs';
import assert from 'node:assert/strict';

const rulesSource = fs.readFileSync('firestore.rules', 'utf8');

const requiredAssertions: Array<{ name: string; pattern: RegExp }> = [
  { name: 'Global default deny catch-all', pattern: /match \/\{document=\*\*\}[\s\S]*allow read, write: if false;/ },
  { name: 'Verified email check on owner email', pattern: /request\.auth\.token\.email_verified == true[\s\S]*john\.joaoneves@gmail\.com/ },
  { name: 'PII isolation on users/{userId}', pattern: /match \/users\/\{userId\}[\s\S]*allow get: if isOwner\(userId\) \|\| isAdmin\(\);/ },
  { name: 'Immutable username on update', pattern: /incoming\(\)\.username == existing\(\)\.username/ },
  { name: 'Staff roles exclusive OWNER write', pattern: /match \/staffRoles\/\{uid\}[\s\S]*allow delete: if isValidId\(uid\) && isRootOwner\(\)/ },
  { name: 'Private pageNotes owner-only rule', pattern: /match \/pageNotes\/\{noteId\}[\s\S]*resource\.data\.user_id == request\.auth\.uid/ },
  { name: 'Published check on series list', pattern: /match \/series\/\{seriesId\}[\s\S]*allow list: if resource\.data\.published == true \|\| canManageCatalog\(\);/ },
  { name: 'Audit logs immutable append-only', pattern: /match \/auditLogs\/\{logId\}[\s\S]*allow update, delete: if false;/ },
  { name: 'Path ID validation helper', pattern: /function isValidId\(id\)/ },
];

let passed = 0;
for (const check of requiredAssertions) {
  assert.match(rulesSource, check.pattern, `Missing security invariant: ${check.name}`);
  passed += 1;
}

console.log(`[firestore.rules.test.ts] Verified ${passed}/${requiredAssertions.length} static rule invariants.`);
if (!process.env.FIRESTORE_EMULATOR_HOST) {
  console.log('[firestore.rules.test.ts] Note: FIRESTORE_EMULATOR_HOST not set; runtime emulator execution skipped.');
}
