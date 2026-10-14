/**
 * Payslip archive: past payslips by month/year for HR and for each employee. [grey-box]
 *  - HR sees every employee's saved payslips, filters by year, month and name, opens one
 *  - an employee sees ONLY their own, with the same year/month filters
 *  - an opened payslip has the company stamp + signature, the Training Hub logo, no employee signature
 *  - "Save paid payslips" copies this cycle's Paid rows into the archive (month = month the cycle ends)
 *  - an employee can neither read a colleague's payslip nor write one
 * Emulator only.
 */
const H = require('./harness.cjs');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const { initializeFirestore, connectFirestoreEmulator, doc, getDoc, setDoc, deleteDoc, Timestamp } = require('firebase/firestore');

async function employeeDb() {
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' }, 'greybox-slip');
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  await signInWithEmailAndPassword(auth, H.EMPLOYEE.email, H.EMPLOYEE.password);
  return fs;
}

const slip = (employeeId, name, monthKey, net) => ({
  employeeId, name, department: 'Training', monthKey, year: Number(monthKey.slice(0, 4)), month: Number(monthKey.slice(5, 7)),
  cycleLabel: `cycle ending ${monthKey}`, netPay: net, publishedAt: Timestamp.now(),
  data: { employeeId, name, department: 'Training', baseSalary: net, netPay: net, cycleWindowLabel: `cycle ending ${monthKey}`, workingDays: 26, daysPresent: 26, absentDays: 0 },
});

(async () => {
  H.reseed();
  const admin = await H.db();
  const empFs = await employeeDb();
  for (const old of await H.readAll('hrms_payslips')) await deleteDoc(doc(admin, 'hrms_payslips', old.id)); // reseed leaves this collection alone
  const seeds = [
    ['AMB-001', 'Habiba', '2026-10', 31000], ['AMB-001', 'Habiba', '2026-09', 30500], ['AMB-001', 'Habiba', '2025-12', 28000],
    ['AMB-003', 'Safa Mahveen', '2026-10', 22000],
  ];
  for (const [e, n, m, v] of seeds) await setDoc(doc(admin, 'hrms_payslips', `${e}_${m}`), slip(e, n, m, v));
  // a Paid row for the "save paid payslips" button (cycle ends 9 Oct 2026)
  await setDoc(doc(admin, 'hrms_payroll', 'pay-AMB-002'), { employeeId: 'AMB-002', name: 'AL Hannan', cycle: 'Current Cycle', status: 'Paid', baseSalary: 26000, paidDate: '2026-10-10', cycleStartDate: '2026-09-10', cycleEndDate: '2026-10-09', cycleWindowLabel: '10 Sep – 9 Oct' }, { merge: true });

  const until = async (page, fn, ms = 15000) => { const t = Date.now(); for (;;) { try { if (await fn()) return true; } catch { /* retry */ } if (Date.now() - t > ms) return false; await page.waitForTimeout(400); } };

  // ── HR ─────────────────────────────────────────────────────────
  const hr = await H.openApp({ as: 'admin' });
  const p = hr.page; const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await H.go(p, '/hrms/payroll/payslip', 7000);
  const card = p.locator('[data-testid="payslip-archive"]');
  const rows = () => card.locator('[data-testid="payslip-row"]').count();
  H.check('HR: archive card is on the Payslip step', await until(p, async () => (await card.count()) === 1));
  H.check('HR: sees every employee\'s saved payslips (4)', await until(p, async () => (await rows()) === 4), `${await rows()}`);
  await card.locator('select[aria-label="Year"]').selectOption('2026');
  H.check('HR: year 2026 -> 3 payslips', (await rows()) === 3);
  await card.locator('select[aria-label="Month"]').selectOption('10');
  H.check('HR: year 2026 + October -> 2 payslips (Habiba, Safa)', (await rows()) === 2);
  await card.locator('input[aria-label="Employee"]').fill('safa');
  H.check('HR: + name "safa" -> 1 payslip', (await rows()) === 1);
  await card.locator('input[aria-label="Employee"]').fill('zzz-nobody');
  H.check('HR: no match shows a clear message, not a blank table', (await rows()) === 0 && /Payslip data not available for October 2026/.test(await card.innerText()));
  await card.locator('input[aria-label="Employee"]').fill('');
  await card.locator('select[aria-label="Year"]').selectOption('');
  await card.locator('select[aria-label="Month"]').selectOption('');
  H.check('HR: clearing the filters brings all 4 back', (await rows()) === 4);

  await card.locator('select[aria-label="Year"]').selectOption('2026');
  await card.locator('select[aria-label="Month"]').selectOption('8');
  H.check('HR: a month with no payslip says the data is not available', (await rows()) === 0 && /Payslip data not available for August 2026./.test(await card.innerText()), (await card.innerText()).slice(-80));
  await card.locator('select[aria-label="Year"]').selectOption('');
  await card.locator('select[aria-label="Month"]').selectOption('');

  // open one payslip
  await card.locator('[data-testid="payslip-row"]').first().locator('button:has-text("View")').click();
  await p.waitForSelector('.payslip-a4-sheet', { timeout: 10000 });
  await p.waitForTimeout(1200);
  const sheet = await p.locator('.payslip-a4-sheet').innerText();
  H.check('payslip: no Employee Signature, has Authorised Signatory', !/Employee Signature/i.test(sheet) && /Authorised Signatory/.test(sheet));
  H.check('payslip: professional totals (Total Earnings / Total Deductions / Net Salary Payable)', /Total Earnings/.test(sheet) && /Total Deductions/.test(sheet) && /Net Salary Payable/i.test(sheet) && !/\(A\)|\(B\)|A − B/.test(sheet));
  const imgs = await p.evaluate(() => ['img.payslip-stamp', 'img.payslip-signature', '.payslip-brand img'].map((q) => document.querySelector(q)?.naturalWidth || 0));
  H.check('payslip: stamp, signature and logo images all load', imgs.every((w) => w > 0), imgs.join('/'));
  const geo = await p.evaluate(() => {
    const s = document.querySelector('.payslip-a4-sheet').getBoundingClientRect();
    const t = document.querySelector('img.payslip-stamp').getBoundingClientRect();
    const g = document.querySelector('img.payslip-signature').getBoundingClientRect();
    return { centre: Math.abs((t.left + t.width / 2) - (s.left + s.width / 2)), overlap: !(t.right <= g.left || g.right <= t.left || t.bottom <= g.top || g.bottom <= t.top) };
  });
  H.check('payslip: stamp is centred on the page and does not sit over the signature', geo.centre < 12 && !geo.overlap, JSON.stringify(geo));

  // save paid payslips
  await p.reload({ waitUntil: 'domcontentloaded' }); await p.waitForTimeout(6000);
  await until(p, async () => (await p.locator('.badge-paid').count()) > 0, 30000); // the Paid row must be on screen before the button can see it
  await p.locator('[data-testid="payslip-save-paid"]').click();
  const saved = await until(p, async () => !!(await H.readDoc('hrms_payslips', 'AMB-002_2026-10')), 20000);
  H.check('HR: "Save paid payslips" writes AMB-002_2026-10 (month the cycle ends)', saved);
  const d = await H.readDoc('hrms_payslips', 'AMB-002_2026-10');
  H.check('saved record carries employee, name, year, month and a frozen payslip copy', !!d && d.employeeId === 'AMB-002' && d.year === 2026 && d.month === 10 && d.data?.name === 'AL Hannan', JSON.stringify(d || {}).slice(0, 120));
  H.check('HR: the new payslip shows in the archive (5)', await until(p, async () => (await rows()) === 5), `${await rows()}`);
  H.check('HR: no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await hr.browser.close();

  // ── Employee (Habiba) ──────────────────────────────────────────
  const em = await H.openApp({ as: 'employee' });
  const q = em.page; const eErrors = []; q.on('pageerror', (e) => eErrors.push(e.message));
  await H.go(q, '/hrms/portal/ess', 9000);
  const ecard = q.locator('[data-testid="payslip-archive"]');
  const erows = () => ecard.locator('[data-testid="payslip-row"]').count();
  H.check('employee: "My Payslips" card is on their page', await until(q, async () => (await ecard.count()) === 1));
  H.check('employee: sees only their own 3 payslips', await until(q, async () => (await erows()) === 3), `${await erows()}`);
  const text = await ecard.innerText();
  H.check('employee: no colleague name or amount shown', !/Safa|AL Hannan/.test(text) && !/22,000/.test(text));
  H.check('employee: no employee search box and no save button (HR only)', (await ecard.locator('input[aria-label="Employee"]').count()) === 0 && (await ecard.locator('[data-testid="payslip-save-paid"]').count()) === 0);
  await ecard.locator('select[aria-label="Year"]').selectOption('2025');
  H.check('employee: year 2025 -> 1 payslip (December)', (await erows()) === 1 && /December 2025/.test(await ecard.innerText()));
  await ecard.locator('select[aria-label="Year"]').selectOption('2026');
  await ecard.locator('select[aria-label="Month"]').selectOption('9');
  H.check('employee: 2026 + September -> 1 payslip', (await erows()) === 1 && /September 2026/.test(await ecard.innerText()));
  await ecard.locator('select[aria-label="Month"]').selectOption('3');
  await ecard.locator('select[aria-label="Year"]').selectOption('2024');
  H.check('employee: a past month with no payslip says the data is not available', (await erows()) === 0 && /Payslip data not available for March 2024./.test(await ecard.innerText()), (await ecard.innerText()).slice(-80));
  await ecard.locator('select[aria-label="Month"]').selectOption('');
  await ecard.locator('select[aria-label="Year"]').selectOption('');
  await ecard.locator('[data-testid="payslip-row"]').first().locator('button:has-text("View")').click();
  await q.waitForSelector('.payslip-a4-sheet', { timeout: 10000 });
  H.check('employee: opens their payslip with Habiba\'s name', /Habiba/.test(await q.locator('.payslip-a4-sheet').innerText()));
  H.check('employee: no page errors', eErrors.length === 0, eErrors.slice(0, 2).join(' | '));
  await em.browser.close();

  // ── rules ──────────────────────────────────────────────────────
  const can = async (fn) => fn().then(() => true).catch((e) => !/permission|insufficient/i.test(`${e.code} ${e.message}`));
  H.check('rules: employee cannot read a colleague\'s payslip', !(await can(() => getDoc(doc(empFs, 'hrms_payslips', 'AMB-003_2026-10')))));
  H.check('rules: employee can read their own', await can(() => getDoc(doc(empFs, 'hrms_payslips', 'AMB-001_2026-10'))));
  H.check('rules: employee cannot write or change a payslip', !(await can(() => setDoc(doc(empFs, 'hrms_payslips', 'AMB-001_2026-10'), { netPay: 999999 }, { merge: true }))) && (await H.readDoc('hrms_payslips', 'AMB-001_2026-10')).netPay === 31000);
  process.exit(H.summary('payslip-archive') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
