/**
 * Syncs users.department/designation to match the values already set on
 * hrms_employees overrides (via fix_org_departments.cjs), so the legacy
 * /admin app — which reads users directly, not the HRMS merge — shows the
 * same department as HRMS.
 *
 * Only touches department + designation. Nothing else on these live,
 * client-used records is modified (name, ID, hikvisionId, salary, etc.
 * are untouched).
 *
 * Usage: node scripts/sync_users_department.cjs [--write]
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

// Same values as fix_org_departments.cjs — keeping users and hrms_employees in sync.
const EMPLOYEE_FIXES = {
  'BDHWmaB6bKhtQJLRyMid4DJiwgn2': { department: 'Counseling', designation: 'Counselor' },     // AL Hannan
  'juuJlyDdd2RFh18q8mfNBnCk8H63': { department: 'Counseling', designation: 'Counselor' },     // Habiba
  'bDLyxizJcienCUwhQ4w6DwfvgsY2': { department: 'Overseas', designation: 'Trainer' },         // SYID
  'pSdrBo4NowNiBlhgMoGLSw2DFHm1': { department: 'Trainer', designation: 'Trainer' },          // Safa
  'qZDutFIlk8dGs7s6hERU7F5X6hd2': { department: 'Housekeeping', designation: 'Maid' },        // Sabita
};

(async () => {
  for (const [uid, patch] of Object.entries(EMPLOYEE_FIXES)) {
    const before = await db.collection('users').doc(uid).get();
    if (!before.exists) {
      console.log(`users/${uid}: NOT FOUND, skipping.`);
      continue;
    }
    const b = before.data();
    console.log(`users/${uid} (${b.name}): dept "${b.department}" -> "${patch.department}", desig "${b.designation}" -> "${patch.designation}" ${DRY_RUN ? '(WOULD SET)' : '(SETTING)'}`);
    if (!DRY_RUN) await db.collection('users').doc(uid).set(patch, { merge: true });
  }
  console.log(DRY_RUN ? '\nDry run — re-run with --write to apply.' : '\nDone.');
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
