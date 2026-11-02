/**
 * Absent to leave after the security rules, in a real browser: an absent day stops being absent in the payroll row at once, with
 * HR's own login, under the deployed rules; an employee cannot do it to themselves. The record written here is the exact shape of
 * the convertAbsentToLeave callable; tests/error-log-and-chat.test.js runs the callable itself (it lives in the default codebase,
 * which this stack does not run because its triggers call out to FCM). Its only button, on EmployeeDetailScreen, has no route.
 */
const { doc, setDoc, getDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const { browser, page } = await H.openApp({ as: 'admin' });
  await H.go(page, '/hrms/payroll', 8000);
  const rowOf = () => page.evaluate(async () => {
    const m = await import('/src/modules/hrms/services/HrmsFirestoreAdapter.js');
    const db = m.db;
    const rows = await db.getPayrollRecords();
    const r = rows.find((x) => x.employeeId === 'AMB-001');
    return { start: r.cycleStartDate, end: r.cycleEndDate, absentDays: r.absentDays, daysPresent: r.daysPresent };
  });
  const before = await rowOf();

  // Take away one seeded working day inside the cycle, as a real absence, under HR's login.
  const absentDay = await page.evaluate(async ({ start, end }) => {
    const fs = await import('/src/config/firebase.js');
    const f = await import('/node_modules/.vite/deps/firebase_firestore.js');
    const svc = (await import('/src/services/AttendanceService.js')).default;
    for (let d = new Date(`${end}T00:00:00`); d >= new Date(`${start}T00:00:00`); d.setDate(d.getDate() - 1)) {
      const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const snap = await f.getDocs(f.collection(fs.firestore, 'attendance', dk, 'records'));
      const rec = snap.docs.find((x) => x.data().employeeId === 'AMB-001');
      if (rec) { await f.deleteDoc(rec.ref); svc.invalidateDate(dk); return { dk, id: rec.id }; }
    }
    return null;
  }, before);
  H.check('a seeded day was made absent under HR\'s login', !!absentDay, JSON.stringify(absentDay));
  const absent = await rowOf();
  H.check('payroll sees the absence at once', absent.absentDays === (before.absentDays || 0) + 1, `${before.absentDays} -> ${absent.absentDays}`);

  // The conversion: same doc, same fields as the callable.
  await page.evaluate(async ({ dk, id }) => {
    const fs = await import('/src/config/firebase.js');
    const f = await import('/node_modules/.vite/deps/firebase_firestore.js');
    const svc = (await import('/src/services/AttendanceService.js')).default;
    await f.setDoc(f.doc(fs.firestore, 'attendance', dk, 'records', id), {
      date: dk, dateKey: dk, employeeId: 'AMB-001', status: 'leave', workStatus: 'on_leave', approvedByAdmin: true, adminReason: 'Greybox', convertedAt: f.serverTimestamp(),
    }, { merge: true });
    svc.invalidateDate(dk);
  }, absentDay);
  const after = await rowOf();
  H.check('after conversion the day is no longer absent', after.absentDays === before.absentDays, `${absent.absentDays} -> ${after.absentDays}`);
  await browser.close();

  const emp = await H.openApp({ as: 'employee' });
  const refused = await emp.page.evaluate(async ({ dk, id }) => {
    const fs = await import('/src/config/firebase.js');
    const f = await import('/node_modules/.vite/deps/firebase_firestore.js');
    return f.setDoc(f.doc(fs.firestore, 'attendance', dk, 'records', id), { status: 'leave', workStatus: 'on_leave' }, { merge: true }).then(() => false, () => true);
  }, { dk: H.dateKeyBack(3), id: 'AMB-001' });
  H.check('an employee cannot turn their own past day into leave', refused);
  await emp.browser.close();
  process.exit(H.summary('absent-to-leave') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
