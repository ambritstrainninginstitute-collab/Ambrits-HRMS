/**
 * 18 Nov fixes in the real UI: a separated employee leaves the current payroll sheet, Payment History's new
 * filters and past-month button, the appraisal hike typed in rupees, the probation date on Add Employee, and the
 * plain-language candidate email editor.
 */
const H = require('./harness.cjs');
const { doc, setDoc } = require('firebase/firestore');

(async () => {
  H.reseed();
  const admin = await H.db();
  const staff = (await H.readAll('hrms_employees')).filter((e) => e.name && e.employeeId && !/admin/i.test(e.role || ''));
  const gone = staff[0];
  await setDoc(doc(admin, 'hrms_employees', gone.id), { status: 'Separated', separatedAt: '2026-10-01', separationDate: '2026-10-01' }, { merge: true });

  const { browser, page } = await H.openApp({ as: 'admin' });

  // 1. current payroll sheet = active staff only
  await H.go(page, '/hrms/payroll', 12000);
  const sheet = await page.locator('table').first().innerText().catch(() => '');
  H.check(`separated ${gone.name} is not on the current payroll sheet`, !sheet.includes(gone.name), gone.name);
  H.check('active staff still on the sheet', staff.slice(1).some((e) => sheet.includes(e.name)));

  // 2. Payment History
  await H.go(page, '/hrms/payroll/history', 9000);
  const hist = await page.innerText('body');
  H.check('history has labelled filters', ['Month', 'Employee', 'Paid from', 'Paid to', 'Search'].every((w) => hist.includes(w)));
  H.check('history has "Payslip for a past month"', await page.locator('[data-testid="past-month-payslip"]').count() === 1);
  await page.fill('input[aria-label="Employee"]', 'zzz');
  H.check('Clear appears once a filter is set', await page.getByRole('button', { name: 'Clear' }).count() === 1);
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.locator('[data-testid="past-month-payslip"]').click();
  await page.waitForTimeout(1500);
  H.check('past-month button opens the payslip form', await page.locator('input[aria-label="Month"]').count() === 1);
  const emp = staff[1];
  await page.locator('select').filter({ has: page.locator(`option[value="${emp.employeeId}"]`) }).first().selectOption(emp.employeeId);
  await page.fill('input[aria-label="Month"]', '2026-10').catch(() => {});
  await page.waitForTimeout(800);
  const cyc = await page.locator('[data-testid="payslip-cycle"]').innerText().catch(() => '');
  H.check('form shows the salary cycle of the month', /Oct 2026 – \d+ Nov 2026/.test(cyc), cyc);

  // 3. appraisal hike in rupees
  await H.go(page, '/hrms/payroll/appraisals', 9000);
  const selects = page.locator('select');
  for (let i = 0; i < await selects.count(); i += 1) {
    const opts = await selects.nth(i).locator('option').allInnerTexts();
    if (opts.some((o) => o.includes(emp.name))) { await selects.nth(i).selectOption({ index: opts.findIndex((o) => o.includes(emp.name)) }); break; }
  }
  await page.waitForTimeout(800);
  const amt = page.locator('input[aria-label="Hike amount"]').first();
  H.check('appraisals screen has the rupee hike box', await amt.count() === 1);
  await amt.fill('2000');
  await page.waitForTimeout(300);
  const pctVal = Number(await page.locator('input[type="number"][max="100"]').first().inputValue());
  H.check('typing ₹2000 sets the %', pctVal > 0 && pctVal < 100, String(pctVal));
  await page.locator('input[type="number"][max="100"]').first().fill('10');
  H.check('typing 10% sets the rupee amount', Number(await amt.inputValue()) > 0, await amt.inputValue());

  // 4. probation date on Add Employee
  await H.go(page, '/hrms/employees', 9000);
  await page.getByText('+ Add Employee').first().click();
  await page.waitForTimeout(1000);
  H.check('Add Employee asks when probation ends', await page.locator('[data-testid="new-emp-probation-end"]').count() === 1);
  await page.keyboard.press('Escape');

  // 5. candidate email editor
  await H.go(page, '/hrms/recruitment', 9000);
  await page.locator('button[title*="stage emails"]').first().click();
  await page.waitForTimeout(1000);
  const body = page.locator('textarea[aria-label="Email message"]');
  H.check('editor speaks plain language', (await page.innerText('body')).includes('Pick the email to change'));
  await body.fill('Hello  thanks');
  await body.evaluate((el) => el.setSelectionRange(6, 6));
  await page.getByRole('button', { name: '+ Candidate Name' }).click();
  H.check('chip inserts at the cursor', (await body.inputValue()) === 'Hello {{candidateName}} thanks', await body.inputValue());
  H.check('preview fills the name', (await page.locator('[data-testid="ats-preview"]').innerText()).includes('Hello Zainab Mirza'));
  await page.getByRole('button', { name: 'Restore the original wording of this email' }).click();
  H.check('restore brings back the original', !(await body.inputValue()).startsWith('Hello {{'));

  await browser.close();
  H.summary('today-fixes');
})().catch((e) => { console.error(e); process.exit(1); });
