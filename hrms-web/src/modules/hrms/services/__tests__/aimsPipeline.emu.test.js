// @vitest-environment node
// End-to-end on the emulators (skipped otherwise): real writeSalaryToAims / removeSalaryFromAims against an AIMS
// Firestore emulator running the AIMS repo's own rules. Accounts exist only inside the emulator.
// Run from the AIMS folder: firebase emulators:exec --only firestore,auth --project demo-aims "<vitest this file>"
import { describe, it, expect, vi, beforeAll } from 'vitest';
import fs from 'fs';
import { initializeApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from 'firebase/auth';
import { getFirestore, connectFirestoreEmulator, doc, getDoc, deleteDoc, updateDoc, setDoc } from 'firebase/firestore';

const ON = !!process.env.FIRESTORE_EMULATOR_HOST && !!process.env.FIREBASE_AUTH_EMULATOR_HOST;
const P = 'demo-aims';
const app = initializeApp({ projectId: P, apiKey: 'demo-key' }, 'aims-e2e');
const auth = getAuth(app);
const db = getFirestore(app);
if (ON) {
  connectAuthEmulator(auth, `http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}`, { disableWarnings: true });
  const [h, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
  connectFirestoreEmulator(db, h, Number(port));
}
let current = null;
vi.mock('../AimsAdapter', () => ({ ensureAimsAuth: async () => current, getAimsDb: () => db }));
const { writeSalaryToAims, removeSalaryFromAims, backfillSalariesToAims } = await import('../AimsExpensesPipeline');

// Seed a users doc bypassing rules (emulator "owner" token).
const seedUser = (uid, fields) => fetch(
  `http://${process.env.FIRESTORE_EMULATOR_HOST}/v1/projects/${P}/databases/(default)/documents/users/${uid}`,
  { method: 'PATCH', headers: { Authorization: 'Bearer owner', 'Content-Type': 'application/json' },
    body: JSON.stringify({ fields: Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, { stringValue: v }])) }) });
const signUp = async (email) => (await createUserWithEmailAndPassword(auth, email, 'emulator-only-1')).user;

const now = new Date();
const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
const today = `${month}-${String(now.getDate()).padStart(2, '0')}`;
const row = { employeeId: 'AMB-001', name: 'Habiba', cycleWindowLabel: 'Oct cycle' };
const opts = { net: 23450, paidDate: today, payMethod: 'Bank Transfer', monthKey: month, payrollId: 'pay-AMB-001' };
const id = `hrms_salary_pay-AMB-001_${month}`;

describe.skipIf(!ON)('HRMS -> AIMS salary pipeline (emulator, AIMS rules)', () => {
  let admin;
  beforeAll(async () => {
    // Load the AIMS repo's own rules into the emulator (AIMS_RULES = path to AIMS firestore.rules).
    const put = await fetch(`http://${process.env.FIRESTORE_EMULATOR_HOST}/emulator/v1/projects/${P}:securityRules`, {
      method: 'PUT', body: JSON.stringify({ rules: { files: [{ name: 'firestore.rules', content: fs.readFileSync(process.env.AIMS_RULES, 'utf8') }] } }) });
    expect(put.ok).toBe(true);
    admin = await signUp('ambritstrainninginstitute@gmail.com');
    await seedUser(admin.uid, { role: 'super_admin', email: 'ambritstrainninginstitute@gmail.com', name: 'Institute Admin' });
  });

  it('admin Mark Paid writes the expense; repeat click overwrites the same doc', async () => {
    current = admin;
    expect(await writeSalaryToAims(row, opts)).toMatchObject({ id });
    await writeSalaryToAims(row, opts); // double click / second admin
    const snap = await getDoc(doc(db, 'expenses', id));
    expect(snap.exists()).toBe(true);
    const d = snap.data();
    expect(d).toMatchObject({ source: 'HRMS', category: 'Salaries', amount: 23450, employeeId: 'AMB-001', employeeName: 'Habiba', expenseDate: today, monthKey: month, paymentMode: 'Bank', createdBy: admin.uid });
    fs.writeFileSync(process.env.AIMS_E2E_OUT || 'aims-e2e-doc.json', JSON.stringify([{ id, ...d, createdAt: null, paidAt: null }]));
  });

  it('KNOWN (AIMS rules catch-all, not changed by us): any AIMS staff can delete it; admin re-pay restores it', async () => {
    await signOut(auth);
    const c = await signUp('counselor.e2e@example.com');
    await seedUser(c.uid, { role: 'counselor', email: 'counselor.e2e@example.com', name: 'C' });
    try { await deleteDoc(doc(db, 'expenses', id)); } finally { await signOut(auth); }
    current = (await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', 'emulator-only-1')).user;
    await writeSalaryToAims(row, opts);
    expect((await getDoc(doc(db, 'expenses', id))).exists()).toBe(true);
    await signOut(auth);
  });

  it('signed-out user cannot read or write it', async () => {
    await expect(getDoc(doc(db, 'expenses', id))).rejects.toThrow(/permission|false for/i);
    await expect(setDoc(doc(db, 'expenses', 'x'), { amount: 1 })).rejects.toThrow(/permission|false for/i);
  });

  it('admin Undo removes it from AIMS', async () => {
    current = (await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', 'emulator-only-1')).user;
    expect(await removeSalaryFromAims(opts.payrollId, month)).toMatchObject({ id });
    expect((await getDoc(doc(db, 'expenses', id))).exists()).toBe(false);
  });

  it('backfill: past months + this month copied with real paid dates, twice = no duplicates', async () => {
    current = (await signInWithEmailAndPassword(auth, 'ambritstrainninginstitute@gmail.com', 'emulator-only-1')).user;
    const y = now.getFullYear(), mo = now.getMonth() + 1;
    const mk = (back) => { const d = new Date(y, mo - 1 - back, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };
    const rows = [
      { employeeId: 'AMB-005', name: 'Sabita', monthKey: mk(0), netPay: 2600, paidDate: `${mk(0)}-09`, payMethod: 'Bank Transfer', payrollId: 'pay-AMB-005' },
      { employeeId: 'AMB-005', name: 'Sabita', monthKey: mk(1), netPay: 2500, paidDate: `${mk(1)}-10`, payMethod: 'UPI' },
      { employeeId: 'AMB-001', name: 'Habiba', monthKey: mk(1), netPay: 31000, paidDate: `${mk(1)}-11`, payMethod: 'Bank Transfer' },
      { employeeId: 'AMB-001', name: 'Habiba', monthKey: mk(2), netPay: 30000, paidDate: `${mk(2)}-10`, payMethod: 'Cash' },
      { employeeId: 'AMB-009', name: 'No Date', monthKey: mk(1), netPay: 1, paidDate: '' },
    ];
    expect(await backfillSalariesToAims([...rows, rows[0]])).toEqual({ written: 4, existing: 0, skipped: 1, failed: 0 });
    expect(await backfillSalariesToAims(rows)).toEqual({ written: 0, existing: 4, skipped: 1, failed: 0 });
    const all = [];
    for (const r of rows.slice(0, 4)) {
      const sid = `hrms_salary_${r.payrollId || `pay-${r.employeeId}`}_${r.monthKey}`;
      const snap = await getDoc(doc(db, 'expenses', sid));
      expect(snap.exists()).toBe(true);
      expect(snap.data()).toMatchObject({ source: 'HRMS', amount: r.netPay, expenseDate: r.paidDate, employeeName: r.name });
      all.push({ id: sid, ...snap.data(), createdAt: null, paidAt: null });
    }
    fs.writeFileSync(process.env.AIMS_E2E_HISTORY_OUT || 'aims-e2e-history.json', JSON.stringify(all));
    await signOut(auth);
  });

  it('not connected (employee browser): nothing written', async () => {
    current = null;
    expect(await writeSalaryToAims(row, opts)).toEqual({ aims: 'skipped' });
    current = admin;
  });
});
