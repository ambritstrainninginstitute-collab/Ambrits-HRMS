/**
 * scripts/backfill_employee_identity.cjs
 *
 * One-time script: materialize canonical identity fields onto the 5 pre-existing
 * hrms_employees docs so the frontend can stop using LEGACY_IDENTITY_SEED for matching.
 *
 * After this script confirms all 5 docs are backfilled:
 *   1. Verify manually: `node scripts/backfill_employee_identity.cjs --verify`
 *   2. Remove KNOWN_STAFF_ALIASES from AimsAdapter.js
 *   3. The LEGACY_IDENTITY_SEED table in hrmsAccountUtils.js can also be deleted
 *      once `identityBackfilled: true` is present on every active employee doc.
 *
 * Usage:
 *   node scripts/backfill_employee_identity.cjs              # dry run
 *   node scripts/backfill_employee_identity.cjs --write      # commit to Firestore
 *   node scripts/backfill_employee_identity.cjs --verify     # check current state
 *
 * Requires: GOOGLE_APPLICATION_CREDENTIALS env var pointing to a service account
 * key file with Firestore read/write access to the Attendance App project.
 */

'use strict';

// firebase-admin v14 uses modular subpath imports (same pattern as the other
// scripts in this folder) — the old admin.credential/admin.firestore()
// namespaced API this script was written against no longer exists on the
// default export, so `admin.credential` was always undefined.
const { initializeApp, applicationDefault } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const DRY_RUN = !process.argv.includes('--write');
const VERIFY_ONLY = process.argv.includes('--verify');

// ── Identity seed (mirrors LEGACY_IDENTITY_SEED in hrmsAccountUtils.js) ──────
const LEGACY_IDENTITY_SEED = [
  {
    // AMB-002, not AMB-01 — see hrmsAccountUtils.js for why. Migrated in real
    // Firestore 2026-09-22; kept here so a future --write run on the other
    // legacy staff never regresses him back to the colliding id.
    employeeId: 'AMB-002', name: 'AL Hannan', email: 'alhannan@ambrits.com', salaryDay: 19,
    department: 'Student Counseling & Admissions', designation: 'Counselor / Admissions',
    hikvisionId: '3',
    match: { names: ['hannan'], emails: ['alhannan'], ids: ['AMB-002', 'AMB-01', 'AMB-02', 'AMB-2'] },
  },
  {
    employeeId: 'AMB-001', name: 'Habiba', email: 'habiba@ambrits.com', salaryDay: 10,
    department: 'Academic Faculty & Counseling', designation: 'Senior Counselor & Faculty Lead',
    hikvisionId: '2',
    match: { names: ['habiba'], emails: ['habiba'], ids: ['AMB-001', 'AMB-QRGM'] },
  },
  {
    employeeId: 'AMB-003', name: 'Safa Mahveen', email: 'safa@ambrits.com', salaryDay: 10,
    department: 'Academic Faculty', designation: 'Faculty Trainer',
    hikvisionId: '4',
    match: { names: ['safa'], emails: ['safa'], ids: ['AMB-M4QR', 'AMB-003', 'AMB-03'] },
  },
  {
    employeeId: 'AMB-005', name: 'Sabita', email: 'sabita@ambrits.com', salaryDay: 6,
    department: 'Campus Operations', designation: 'Campus Facilities & Support',
    hikvisionId: '6',
    match: { names: ['sabita'], emails: ['sabita'], ids: ['AMB-005', 'AMB-05'] },
  },
  {
    employeeId: 'AMB-004', name: 'SYID', email: 'syid@ambrits.com', salaryDay: 15,
    department: 'Overseas & PTE Faculty', designation: 'Overseas Specialist',
    hikvisionId: '5',
    match: { names: ['syid', 'syed'], emails: ['syid'], ids: ['AMB-004', 'AMB-04'] },
  },
];

function findSeed(name, email, empId) {
  const n = (name || '').toLowerCase();
  const e = (email || '').toLowerCase();
  const id = (empId || '').toUpperCase();
  return LEGACY_IDENTITY_SEED.find(({ match }) =>
    match.ids.includes(id) ||
    match.emails.some(x => e.includes(x)) ||
    match.names.some(x => n.includes(x))
  ) || null;
}

async function main() {
  if (!process.env.GOOGLE_APPLICATION_CREDENTIALS) {
    console.error('ERROR: GOOGLE_APPLICATION_CREDENTIALS env var not set.');
    console.error('  Set it to the path of your Firebase service account JSON key.');
    process.exit(1);
  }

  const app = initializeApp({ credential: applicationDefault() });
  const db = getFirestore(app);

  console.log(`\n=== Employee Identity Backfill ===`);
  console.log(`Mode: ${VERIFY_ONLY ? 'VERIFY' : DRY_RUN ? 'DRY RUN (pass --write to commit)' : 'WRITE'}\n`);

  const snap = await db.collection('hrms_employees').get();
  if (snap.empty) {
    console.log('hrms_employees collection is empty — nothing to backfill.');
    return;
  }

  const results = [];

  for (const doc of snap.docs) {
    const data = doc.data();
    const seed = findSeed(data.name, data.email, data.employeeId);

    if (!seed) {
      results.push({ docId: doc.id, name: data.name, status: 'no_seed_match', skipped: true });
      continue;
    }

    if (data.identityBackfilled) {
      results.push({ docId: doc.id, name: data.name, status: 'already_backfilled', skipped: true });
      continue;
    }

    const patch = {
      employeeId: seed.employeeId,
      hikvisionId: seed.hikvisionId,
      salaryDay: seed.salaryDay,
      department: data.department || seed.department,
      designation: data.designation || seed.designation,
      identityBackfilled: true,
      identityBackfilledAt: FieldValue.serverTimestamp(),
    };

    results.push({ docId: doc.id, name: data.name, seed: seed.employeeId, patch, status: 'pending' });

    if (!DRY_RUN && !VERIFY_ONLY) {
      await db.collection('hrms_employees').doc(doc.id).update(patch);
      results[results.length - 1].status = 'written';
    }
  }

  // Report
  console.log('Results:');
  for (const r of results) {
    if (r.skipped) {
      console.log(`  SKIP  [${r.docId}] ${r.name} — ${r.status}`);
    } else if (r.status === 'written') {
      console.log(`  WROTE [${r.docId}] ${r.name} → employeeId=${r.seed}, hikvisionId=${r.patch.hikvisionId}`);
    } else {
      console.log(`  DRY   [${r.docId}] ${r.name} → would set employeeId=${r.seed}, hikvisionId=${r.patch.hikvisionId}`);
    }
  }

  const pending = results.filter(r => !r.skipped);
  const written = results.filter(r => r.status === 'written');
  const alreadyDone = results.filter(r => r.status === 'already_backfilled');

  console.log(`\nSummary: ${pending.length} eligible, ${written.length} written, ${alreadyDone.length} already backfilled, ${results.filter(r => r.status === 'no_seed_match').length} unmatched.`);

  if (DRY_RUN && !VERIFY_ONLY && pending.length > 0) {
    console.log('\nRe-run with --write to commit these changes.');
  }
  if (alreadyDone.length === LEGACY_IDENTITY_SEED.length) {
    console.log('\nAll 5 legacy employees are backfilled. Safe to remove KNOWN_STAFF_ALIASES and LEGACY_IDENTITY_SEED.');
  }
}

main().catch(err => {
  console.error('Backfill failed:', err);
  process.exit(1);
});
