/**
 * Gives every EMPLOYEE account the same initial password so HR can hand out one login rule.
 *
 *   node scripts/set_employee_passwords.cjs                 DRY RUN (default) - prints the plan, writes nothing
 *   node scripts/set_employee_passwords.cjs --apply         does it
 *   node scripts/set_employee_passwords.cjs --apply --password "Something@123"
 *
 * Needs GOOGLE_APPLICATION_CREDENTIALS pointing at a service-account key for ambrits-attendance.
 * Admin accounts (role: admin, or the two owner emails) are NEVER touched.
 * Only updates existing Auth users matched by the email on their users/ doc; it creates no accounts.
 */
'use strict';
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore } = require('firebase-admin/firestore');

const APPLY = process.argv.includes('--apply');
const pi = process.argv.indexOf('--password');
const PASSWORD = pi > -1 ? process.argv[pi + 1] : '';
if (!PASSWORD) { console.error('Pass --password <value> (no default; never commit one).'); process.exit(1); }
const OWNERS = new Set(['ambritstraininghub@gmail.com', 'ambritstrainninginstitute@gmail.com']);

if (!getApps().length) {
  const keyPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (!keyPath) { console.error('Set GOOGLE_APPLICATION_CREDENTIALS first.'); process.exit(1); }
  initializeApp({ credential: cert(require(keyPath)) });
}
const auth = getAuth();
const db = getFirestore();

(async () => {
  if (PASSWORD.length < 6) { console.error('Firebase needs a password of 6+ characters.'); process.exit(1); }
  const snap = await db.collection('users').get();
  const plan = { update: [], noAuth: [], skipAdmin: [], noEmail: [] };

  for (const d of snap.docs) {
    const u = d.data();
    const email = String(u.email || '').trim().toLowerCase();
    if (u.role === 'admin' || OWNERS.has(email)) { plan.skipAdmin.push(email || d.id); continue; }
    if (!email) { plan.noEmail.push(`${u.name || d.id} (${d.id})`); continue; }
    try {
      const rec = await auth.getUserByEmail(email);
      plan.update.push({ uid: rec.uid, email, name: u.name || '' });
    } catch (e) {
      if (e.code === 'auth/user-not-found') plan.noAuth.push(email); else throw e;
    }
  }

  console.log(`${APPLY ? 'APPLY' : 'DRY RUN'} - password "${PASSWORD}"`);
  console.log(`  will set password : ${plan.update.length}`);
  plan.update.forEach(p => console.log(`      ${p.email}  ${p.name}`));
  console.log(`  no Auth account   : ${plan.noAuth.length} (not created)`);
  plan.noAuth.forEach(e => console.log(`      ${e}`));
  console.log(`  users doc, no email: ${plan.noEmail.length}`);
  plan.noEmail.forEach(e => console.log(`      ${e}`));
  console.log(`  admins skipped    : ${plan.skipAdmin.length}`);

  if (!APPLY) { console.log('\nNothing written. Re-run with --apply to execute.'); return; }
  let ok = 0, fail = 0;
  for (const p of plan.update) {
    try { await auth.updateUser(p.uid, { password: PASSWORD }); ok++; }
    catch (e) { fail++; console.error(`  FAILED ${p.email}: ${e.message}`); }
  }
  console.log(`\nDone. updated=${ok} failed=${fail}`);
})().catch((err) => { console.error('Failed:', err.message); process.exit(1); });
