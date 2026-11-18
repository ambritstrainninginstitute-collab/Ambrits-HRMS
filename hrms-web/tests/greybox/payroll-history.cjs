/**
 * Payment History: record a past payment, edit every amount with live totals, change trail. [grey-box]
 *  - "+ Record past payment" saves a typed payslip that shows in the history as Recorded later
 *  - editing it: changing HRA updates Gross and Net on screen before saving; the saved payslip has the new net and a trail row
 *  - a paid PAYROLL payslip: an amount change asks for the payroll password; a wrong one saves nothing
 * Emulator only.
 */
const H = require('./harness.cjs');
const { doc, setDoc, deleteDoc, Timestamp } = require('firebase/firestore');

(async () => {
  H.reseed();
  const admin = await H.db();
  await H.setPayrollPassword();
  for (const old of await H.readAll('hrms_payslips')) await deleteDoc(doc(admin, 'hrms_payslips', old.id));
  // a paid payroll payslip (booked in AIMS in real life)
  await setDoc(doc(admin, 'hrms_payslips', 'AMB-003_2026-09'), {
    employeeId: 'AMB-003', name: 'Safa Mahveen', monthKey: '2026-09', year: 2026, month: 9, cycleLabel: '10/08/2026 – 09/09/2026',
    netPay: 22000, paidDate: '2026-09-12', payMethod: 'UPI', publishedAt: Timestamp.now(),
    data: { employeeId: 'AMB-003', name: 'Safa Mahveen', baseSalary: 22000, grossSalary: 22000, netPay: 22000, paidDate: '2026-09-12', payMethod: 'UPI', cycleEndDate: '2026-09-09' },
  });
  const until = async (page, fn, ms = 15000) => { const t = Date.now(); for (;;) { try { if (await fn()) return true; } catch { /* retry */ } if (Date.now() - t > ms) return false; await page.waitForTimeout(300); } };

  const { page, browser } = await H.openApp({ as: 'admin' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));
  await H.go(page, '/hrms/payroll/history', 7000);
  const card = page.locator('[data-testid="salary-paid-history"]');
  const form = page.locator('[data-testid="payslip-generate-form"]');
  H.check('history card shows with its summary numbers', await until(page, async () => (await card.locator('[data-testid="history-kpis"]').count()) === 1));

  // 1. record a payment made in cash and never entered
  await card.locator('[data-testid="record-past-payment"]').click();
  await form.locator('select[aria-label="Employee"]').selectOption('AMB-001');
  await form.locator('input[aria-label="Month"]').fill('2026-08');
  await form.locator('input[aria-label="Gross"]').fill('25000');
  await form.locator('input[aria-label="Basic"]').fill('20000');
  await form.locator('input[aria-label="Deductions"]').fill('');
  await form.locator('input[aria-label="Paid date"]').fill('2026-08-14');
  await form.locator('select[aria-label="Payment mode"]').selectOption('Cash');
  await form.locator('button:has-text("Save payslip")').click();
  H.check('past payment saved as a typed payslip', await until(page, async () => (await H.readDoc('hrms_payslips', 'AMB-001_2026-08'))?.netPay === 25000));
  const row = card.locator('[data-testid="paid-row"]', { hasText: 'Habiba' });
  H.check('it is listed as Recorded later', await until(page, async () => (await row.locator('[data-testid="recorded-later"]').count()) === 1));

  // 2. edit it: totals recompute live
  await row.click();
  await page.locator('[data-testid="paid-edit"]').click();
  H.check('edit opens the full breakdown', await until(page, async () => (await form.locator('[data-testid="payslip-breakdown"]').count()) === 1));
  await form.locator('[data-testid="line-hra"]').fill('3000');
  await form.locator('[data-testid="line-pf"]').fill('1800');
  H.check('net recomputed on screen while typing (25,000 + 3,000 − 1,800 = 26,200)', await H.sees(form.locator('[data-testid="payslip-live-net"]'), /Net ₹26,200/));
  H.check('a typed payslip asks no password', (await form.locator('[data-testid="edit-password"]').count()) === 0);
  await form.locator('button:has-text("Save changes")').click();
  const saved = async () => H.readDoc('hrms_payslips', 'AMB-001_2026-08');
  H.check('saved: new net, gross, and a change-history row', await until(page, async () => { const s = await saved(); return s.netPay === 26200 && s.data.grossSalary === 28000 && (s.data.editHistory || []).some((h) => h.field === 'netPay' && h.to === 26200); }));

  // 3. a paid payroll payslip: amounts need the payroll password
  const safa = card.locator('[data-testid="paid-row"]', { hasText: 'Safa' });
  await until(page, async () => (await safa.count()) === 1);
  await safa.click();
  await page.locator('[data-testid="paid-edit"]').click();
  await form.locator('[data-testid="line-customBonus"]').fill('1000');
  H.check('payroll payslip amount change asks for the payroll password', await until(page, async () => (await form.locator('[data-testid="edit-password"]').count()) === 1));
  await form.locator('[data-testid="edit-password"]').fill('wrong-password');
  await form.locator('button:has-text("Save changes")').click();
  H.check('wrong password: refused, nothing saved', await H.sees(form.locator('[role="alert"]'), /password/i) && (await H.readDoc('hrms_payslips', 'AMB-003_2026-09')).netPay === 22000);
  await form.locator('[data-testid="edit-password"]').fill(H.PAY_PW);
  await form.locator('button:has-text("Save changes")').click();
  H.check('right password: new net 23,000 saved with a trail row', await until(page, async () => { const s = await H.readDoc('hrms_payslips', 'AMB-003_2026-09'); return s.netPay === 23000 && (s.data.editHistory || []).length > 0; }));

  H.check('no page errors', errors.length === 0, errors.slice(0, 3).join(' | '));
  await browser.close();
  for (const old of await H.readAll('hrms_payslips')) await deleteDoc(doc(admin, 'hrms_payslips', old.id));
  process.exit(H.summary('payroll-history') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
