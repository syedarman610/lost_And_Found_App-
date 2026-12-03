/**
 * CampusFind Firestore Rules TDD Specification ("Dirty Dozen" Payloads)
 * Designed for Firebase Emulator (@firebase/rules-unit-testing).
 */

export const DIRTY_DOZEN_CASES = [
  {
    name: '1. Unverified email spoof rejected on item create',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: false },
    path: 'items/item_unverified',
    op: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '2. Self-role escalation to security rejected on user update',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'users/student_1',
    op: 'update',
    payload: { role: 'security' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '3. Shadow ghost field injection rejected on item create',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'items/item_ghost',
    op: 'create',
    payload: { isVerified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '4. Cross-user PII profile read rejected',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'users/student_2',
    op: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '5. Blanket non-admin list on /users rejected',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'users',
    op: 'list',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '6. Poster UID spoofing rejected on item create',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'items/item_spoof',
    op: 'create',
    payload: { posterId: 'student_2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '7. Unauthorized security custody claim rejected for non-admin',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'items/item_sec',
    op: 'create',
    payload: { heldBySecurity: true, securityRef: 'SEC-9999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '8. Invalid building outside UET enum rejected',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'items/item_bldg',
    op: 'create',
    payload: { building: 'Unknown Hall' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '9. Terminal state revert from returned to active rejected',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'items/item_returned',
    op: 'update',
    payload: { status: 'active' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '10. Non-participant chat message write rejected by Master Gate',
    auth: { uid: 'outsider_1', email: 'o1@university.edu', email_verified: true },
    path: 'conversations/conv_1/messages/msg_1',
    op: 'create',
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '11. Forged backdated timestamp rejected on item create',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: 'items/item_ts',
    op: 'create',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    name: '12. Oversized ID poisoning rejected by isValidId',
    auth: { uid: 'student_1', email: 's1@university.edu', email_verified: true },
    path: `items/${'a'.repeat(200)}`,
    op: 'create',
    expected: 'PERMISSION_DENIED',
  },
] as const;
