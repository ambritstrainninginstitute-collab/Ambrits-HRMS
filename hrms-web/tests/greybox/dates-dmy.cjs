/** Screens must show dd/mm/yyyy, never a raw yyyy-mm-dd key. Needs the Functions emulator (see hiring-e2e.cjs). */
const H = require('./harness.cjs');
const { doc, setDoc } = require('firebase/firestore');
const iso = async (page) => (await page.innerText('body')).match(/\b20\d\d-\d\d-\d\d\b/g) || [];
(async () => {
  H.reseed();
  const fs = await H.db();
  await setDoc(doc(fs, 'hrms_payslips', 'AMB-001_2026-10'), { employeeId: 'AMB-001', name: 'Habiba', monthKey: '2026-10', year: 2026, month: 10, netPay: 100, paidDate: '2026-11-01', payMethod: 'Cash', cycleLabel: 'x' });
  const a = await H.openApp({ as: 'admin' });
  for (const p of ['dashboard', 'hrdashboard', 'payroll/history']) {
    await H.go(a.page, `/hrms/${p}`, 5000);
    const found = await iso(a.page);
    H.check(`${p}: no raw dates`, !found.length, found.join(','));
  }
  await a.browser.close();
  const e = await H.openApp({ as: 'employee' });
  await H.go(e.page, '/hrms/portal/ess', 8000);
  const found = await iso(e.page);
  H.check('employee portal: no raw dates', !found.length, found.join(','));
  const paths = ['/hrms/portal/leave', '/hrms/portal/leaves'];
  let line = false;
  for (const p of paths) { await H.go(e.page, p, 5000); if (/Paid leave: \d/.test(await e.page.innerText('body'))) line = true; }
  H.check('employee sees the paid leave quota line', line);
  await e.browser.close();
  H.summary('dates-dmy');
  process.exit(H.results.some((r) => !r.passed) ? 1 : 0);
})().catch((x) => { console.error(x); process.exit(1); });
