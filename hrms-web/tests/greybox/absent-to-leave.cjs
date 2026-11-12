/**
 * Absent to leave after the security rules, in a real browser: an absent day stops being absent in the payroll row at once, with
 * HR's own login, under the current rules; an employee cannot do it to themselves. The record written here is the exact shape of
 * the convertAbsentToLeave callable; tests/error-log-and-chat.test.js runs the callable itself (it lives in the default codebase,
 * which this stack does not run because its triggers call out to FCM). Its only button, on EmployeeDetailScreen, has no route.
 */
const H = require('./harness.cjs');

// The app's own copies of Firestore and its services: a second copy of the SDK would not accept the app's instance.
const app = `(async () => {
  const url = performance.getEntriesByType('resource').map((e) => e.name).find((n) => /firebase_firestore\\.js/.test(n));
  const f = await import(url);
  const { firestore } = await import('/src/config/firebase.js');
  const svc = (await import('/src/services/AttendanceService.js')).default;
  return { f, firestore, svc };
})()`;

(async () => {
  H.reseed();
  const { browser, page } = await H.openApp({ as: 'admin' });
  await H.go(page, '/hrms/payroll', 8000);
  const rowOf = () => page.evaluate(async () => {
    const { db } = await import('/src/modules/hrms/services/HrmsFirestoreAdapter.js');
    const r = (await db.getPayrollRecords()).find((x) => x.employeeId === 'AMB-001');
    return { start: r.cycleStartDate, end: r.cycleEndDate, absentDays: r.absentDays, daysPresent: r.daysPresent };
  });
  const before = await rowOf();

  // Take away one seeded working day inside the cycle, as a real absence, under HR's login.
  const absentDay = await page.evaluate(async ({ start, end, app: code }) => {
    const { f, firestore, svc } = await eval(code); // eslint-disable-line no-eval
    for (let d = new Date(`${end}T00:00:00`); d >= new Date(`${start}T00:00:00`); d.setDate(d.getDate() - 1)) {
      if (d.getDay() === 0) continue;
      const dk = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const snap = await f.getDocs(f.collection(firestore, 'attendance', dk, 'records'));
      const rec = snap.docs.find((x) => x.data().employeeId === 'AMB-001');
      if (rec) { await f.deleteDoc(rec.ref); svc.invalidateDate(dk); return { dk, id: rec.id }; }
    }
    return null;
  }, { ...before, app });
  H.check('a seeded day was made absent under HR\'s login', !!absentDay, JSON.stringify(absentDay));
  const absent = await rowOf();
  H.check('payroll sees the absence at once', absent.absentDays === (before.absentDays || 0) + 1, `${before.absentDays} -> ${absent.absentDays}`);

  // The conversion: same doc, same fields as the callable.
  await page.evaluate(async ({ dk, id, app: code }) => {
    const { f, firestore, svc } = await eval(code); // eslint-disable-line no-eval
    await f.setDoc(f.doc(firestore, 'attendance', dk, 'records', id), {
      date: dk, dateKey: dk, employeeId: 'AMB-001', status: 'leave', workStatus: 'on_leave', approvedByAdmin: true, adminReason: 'Greybox', convertedAt: f.serverTimestamp(),
    }, { merge: true });
    svc.invalidateDate(dk);
  }, { ...absentDay, app });
  const after = await rowOf();
  H.check('after conversion the day is no longer absent', (after.absentDays || 0) === (before.absentDays || 0), `${absent.absentDays} -> ${after.absentDays}`);
  await browser.close();

  const emp = await H.openApp({ as: 'employee' });
  await emp.page.waitForTimeout(3000);
  const seededOwn = (await H.readAttendance(H.dateKeyBack(3))).find((r) => r.employeeId === 'AMB-001');
  const refused = await emp.page.evaluate(async ({ dk, id, app: code }) => {
    const { f, firestore } = await eval(code); // eslint-disable-line no-eval
    return f.setDoc(f.doc(firestore, 'attendance', dk, 'records', id), { status: 'leave', workStatus: 'on_leave', adminReason: 'self-service' }, { merge: true }) // must differ: a no-op write is allowed.then(() => 'written', (e) => e.code);
  }, { dk: H.dateKeyBack(3), id: seededOwn ? seededOwn.id : 'AMB-001', app })
    .catch((e) => (/PERMISSION_DENIED/.test(e.message) ? 'permission-denied' : e.message));
  H.check('an employee cannot turn their own past day into leave', refused === 'permission-denied', refused);
  await emp.browser.close();
  process.exit(H.summary('absent-to-leave') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
