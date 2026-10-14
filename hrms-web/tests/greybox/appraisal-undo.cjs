/**
 * Appraisal undo + history. [grey-box][MONEY]
 * Payroll > Appraisals: "Remove" per row and "Remove all appraisals" put salaries back to the base before the hike (0%),
 * every grant and removal is an append-only record in hrms_appraisals, and the history card lists them newest first.
 *  1. grant 10% to two staff -> employee docs carry 10%, history has two GRANT records
 *  2. remove one: confirm dialog, doc 0% / 0 hike / no date, base unchanged, REMOVE record with previousPercentage 10, survives reload
 *  3. negative: dismissing the dialog changes nothing and writes nothing
 *  4. remove all: every hiked row back to base, REMOVE records, button gone, history newest first
 *  5. grant again after a removal works; phone width has no sideways scroll; no page errors
 * Writes are slow on the emulator, so every wait polls for the state instead of sleeping a fixed time.
 * Emulator only.
 */
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const admin = await H.openApp({ as: 'admin' });
  const page = admin.page;
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  let accept = true;
  const dialogs = [];
  page.on('dialog', (d) => { dialogs.push(d.message()); (accept ? d.accept() : d.dismiss()).catch(() => {}); });

  const until = async (fn, ms = 30000) => {
    const t = Date.now();
    for (;;) {
      try { const v = await fn(); if (v) return v; } catch { /* retry */ }
      if (Date.now() - t > ms) return false;
      await page.waitForTimeout(400);
    }
  };
  const emps = async () => (await H.readAll('hrms_employees')).filter((e) => /^AMB-00[1-5]$/.test(e.employeeId || e.id));
  const hist = async () => (await H.readAll('hrms_appraisals')).filter((r) => r.type === 'SALARY_APPRAISAL');
  const hikedCount = async () => (await emps()).filter((e) => Number(e.appraisalPercentage) > 0).length;
  const rowsShown = () => page.locator('[data-testid="appraisal-history-row"]').count();
  const allBtn = () => page.locator('[data-testid="appraisal-remove-all"]');
  const allBtnText = async () => ((await allBtn().count()) ? allBtn().innerText() : '');

  const openSection = async () => {
    await H.go(page, '/hrms/payroll', 2500);
    await page.locator('button.hrms-flow-step', { hasText: 'Appraisals' }).first().click({ timeout: 60000 });
    await page.waitForSelector('[data-testid="appraisal-history"]', { timeout: 60000 });
    await page.waitForTimeout(1500);
  };
  const grant = async (index, expectHiked) => {
    await page.locator('form select').first().selectOption({ index });
    await page.waitForTimeout(200);
    await page.locator('button[type="submit"]:has-text("Apply")').click();
    return until(async () => (await hikedCount()) === expectHiked);
  };

  await openSection();
  const before = Object.fromEntries((await emps()).map((e) => [e.employeeId || e.id, Number(e.baseSalary) || 0]));

  // 1. grant to the first two staff
  H.check('1 first grant saved', await grant(0, 1));
  H.check('1 second grant saved', await grant(1, 2));
  const hiked = (await emps()).filter((e) => Number(e.appraisalPercentage) === 10);
  H.check('1 two employees carry a 10% appraisal', hiked.length === 2, `${hiked.length} hiked`);
  H.check('1 history has two GRANT records', await until(async () => (await hist()).filter((r) => r.action === 'GRANT' && r.appraisalPercentage === 10).length === 2));
  H.check('1 history card lists them', await until(async () => (await rowsShown()) === 2), `${await rowsShown()} rows`);
  H.check('1 Remove all button shows the count', await until(async () => /Remove all appraisals \(2\)/.test(await allBtnText())), await allBtnText());

  // 2. remove one
  accept = true; dialogs.length = 0;
  const firstId = hiked[0].employeeId || hiked[0].id;
  const firstRow = page.locator('[data-testid="appraisal-remove-row"]').first();
  await firstRow.click();
  H.check('2 confirm dialog asked first', await until(async () => dialogs.length === 1 && /Remove the \+10% appraisal/.test(dialogs[0]), 8000), dialogs[0]);
  H.check('2 one employee left with a hike', await until(async () => (await hikedCount()) === 1), `hiked=${await hikedCount()}`);
  const removedEmp = (await emps()).find((e) => !Number(e.appraisalPercentage) && hiked.some((h) => (h.employeeId || h.id) === (e.employeeId || e.id)));
  H.check('2 removed doc is back to 0% and 0 hike, date cleared', !!removedEmp && !Number(removedEmp.appraisalIncrement) && !removedEmp.appraisalDate, JSON.stringify(removedEmp && [removedEmp.appraisalPercentage, removedEmp.appraisalIncrement, removedEmp.appraisalDate]));
  H.check('2 base salary unchanged', !!removedEmp && Number(removedEmp.baseSalary) === before[removedEmp.employeeId || removedEmp.id], `${removedEmp && removedEmp.baseSalary}`);
  const rem = (await hist()).filter((r) => r.action === 'REMOVE');
  H.check('2 REMOVE record written with the old percentage', rem.length === 1 && rem[0].previousPercentage === 10 && rem[0].appraisalPercentage === 0, JSON.stringify(rem.map((r) => [r.previousPercentage, r.appraisalPercentage])));
  H.check('2 history now shows 3 rows, newest is a removal', await until(async () => (await rowsShown()) === 3 && (await page.locator('[data-testid="appraisal-history-row"]').first().getAttribute('data-action')) === 'REMOVE'));
  H.check('2 Remove all button counts 1', await until(async () => /\(1\)/.test(await allBtnText())), await allBtnText());
  await openSection();
  H.check('2 still removed after a reload', await until(async () => /\(1\)/.test(await allBtnText()) && (await rowsShown()) === 3), await allBtnText());

  // 3. negative: dismiss -> nothing changes
  accept = false; dialogs.length = 0;
  const histCount = (await hist()).length;
  await allBtn().click();
  await until(async () => dialogs.length === 1, 8000);
  await page.waitForTimeout(2500);
  H.check('3 dismissed dialog: nothing removed, nothing written', (await hikedCount()) === 1 && (await hist()).length === histCount && dialogs.length === 1, `hiked=${await hikedCount()}`);

  // 4. remove all
  accept = true; dialogs.length = 0;
  await allBtn().click();
  H.check('4 nobody has a hike left', await until(async () => (await hikedCount()) === 0), `hiked=${await hikedCount()}`);
  const all = await emps();
  H.check('4 no leftover hike amounts', all.every((e) => !Number(e.appraisalIncrement)), JSON.stringify(all.map((e) => e.appraisalIncrement)));
  H.check('4 every base salary unchanged', all.every((e) => Number(e.baseSalary) === before[e.employeeId || e.id]), 'compared with before');
  H.check('4 Remove all button gone', await until(async () => (await allBtn().count()) === 0));
  const h4 = await hist();
  H.check('4 history: 2 grants + 2 removals, nothing deleted', h4.filter((r) => r.action === 'GRANT').length === 2 && h4.filter((r) => r.action === 'REMOVE').length === 2, `${h4.length} records`);
  H.check('4 history card shows 4 rows', await until(async () => (await rowsShown()) === 4), `${await rowsShown()} rows`);

  // 5. grant again after removal; phone width
  H.check('5 a new grant after a removal works', await grant(0, 1));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(600);
  H.check('5 no sideways page scroll on a phone', !(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)));
  H.check('5 no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));

  await admin.browser.close();
  process.exit(H.summary('appraisal-undo') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
