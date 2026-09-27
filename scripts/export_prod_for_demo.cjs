/**
 * READ-ONLY export of real production data (users, hrms_employees, attendance)
 * for copying into the LOCAL EMULATOR ONLY. Never writes to production.
 *
 * Usage: node scripts/export_prod_for_demo.cjs
 * Requires: firebase login (already logged in as project admin) — uses
 * Application Default Credentials, no service account key needed.
 */
'use strict';
const { initializeApp, applicationDefault, getApps } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const fs = require('fs');
const path = require('path');

if (!getApps().length) {
  initializeApp({ credential: applicationDefault(), projectId: 'ambrits-attendance' });
}
const db = getFirestore();

(async () => {
  console.log('[export] Reading PRODUCTION (read-only)...');
  const out = { users: [], hrms_employees: [], attendance: {} };

  const usersSnap = await db.collection('users').get();
  out.users = usersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(`  users: ${out.users.length}`);

  const hrmsSnap = await db.collection('hrms_employees').get();
  out.hrms_employees = hrmsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
  console.log(`  hrms_employees: ${out.hrms_employees.length}`);

  // Last 14 days of attendance
  const today = new Date();
  for (let i = 0; i < 14; i++) {
    const d = new Date(today); d.setDate(d.getDate() - i);
    const dateKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const recSnap = await db.collection('attendance').doc(dateKey).collection('records').get();
    if (!recSnap.empty) {
      out.attendance[dateKey] = recSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      console.log(`  attendance/${dateKey}: ${recSnap.size} record(s)`);
    }
  }

  const outPath = path.join(__dirname, '..', 'backups', 'prod_export_for_demo.json');
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, JSON.stringify(out, null, 2));
  console.log(`\n[export] Saved to ${outPath}`);
  console.log('[export] Nothing was written to production. This file is imported into the emulator only.');
  process.exit(0);
})().catch(err => {
  console.error('[export] FAILED:', err.message);
  console.error('If this is a permission error, the logged-in account may not have Firestore read access via ADC.');
  process.exit(1);
});
