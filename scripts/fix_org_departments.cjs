/**
 * Fixes the Organization page showing wrong/empty department data.
 *
 * Root cause (confirmed via scripts/check_org_data.cjs):
 * 1. hrms_employees (the override collection Edit Profile writes to, which
 *    wins over the users doc) has stale department/designation values —
 *    e.g. Habiba & AL Hannan both override to "Student Counseling &
 *    Admissions" even though their real users docs already say "Counselor".
 * 2. hrms_departments/hrms_teams/hrms_designations are genuinely empty (0
 *    docs) — nothing was ever seeded, so the Departments/Designations/Teams
 *    tabs correctly show 0. This creates the 4 real departments.
 *
 * Usage: node scripts/fix_org_departments.cjs [--write]
 */
'use strict';
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');

if (!getApps().length) {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS first.'); process.exit(1); }
  initializeApp({ credential: cert(require(keyPath)) });
}
const db = getFirestore();
const DRY_RUN = !process.argv.includes('--write');

// Keyed by real users/hrms_employees doc ID (confirmed via check_org_data.cjs).
const EMPLOYEE_FIXES = {
  'BDHWmaB6bKhtQJLRyMid4DJiwgn2': { department: 'Counseling', designation: 'Counselor' },     // AL Hannan
  'juuJlyDdd2RFh18q8mfNBnCk8H63': { department: 'Counseling', designation: 'Counselor' },     // Habiba
  'bDLyxizJcienCUwhQ4w6DwfvgsY2': { department: 'Overseas', designation: 'Trainer' },         // SYID
  'pSdrBo4NowNiBlhgMoGLSw2DFHm1': { department: 'Trainer', designation: 'Trainer' },          // Safa
  'qZDutFIlk8dGs7s6hERU7F5X6hd2': { department: 'Housekeeping', designation: 'Maid' },        // Sabita
};

const REAL_DEPARTMENTS = [
  { id: 'DEP-COUNSELING', name: 'Counseling' },
  { id: 'DEP-OVERSEAS', name: 'Overseas' },
  { id: 'DEP-TRAINER', name: 'Trainer' },
  { id: 'DEP-HOUSEKEEPING', name: 'Housekeeping' },
];

(async () => {
  for (const [uid, patch] of Object.entries(EMPLOYEE_FIXES)) {
    console.log(`hrms_employees/${uid}: ${DRY_RUN ? 'WOULD SET' : 'SETTING'} ${JSON.stringify(patch)}`);
    if (!DRY_RUN) await db.collection('hrms_employees').doc(uid).set(patch, { merge: true });
  }

  console.log('');
  for (const dep of REAL_DEPARTMENTS) {
    console.log(`hrms_departments/${dep.id}: ${DRY_RUN ? 'WOULD SET' : 'SETTING'} ${JSON.stringify(dep)}`);
    if (!DRY_RUN) await db.collection('hrms_departments').doc(dep.id).set(dep, { merge: true });
  }

  console.log(DRY_RUN ? '\nDry run — re-run with --write to apply.' : '\nDone.');
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
