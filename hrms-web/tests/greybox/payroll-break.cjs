/**
 * Payroll, trying to break it like a rushed / careless user. [black-box + grey-box] Emulator only.
 *  - every payroll screen at desktop and phone width: no page error, no sideways scroll, cursor over every button
 *  - double click Confirm paid, two tabs paying the same person, reload in the middle of a payment
 *  - future payment date, bad amounts in the sheet and the payslip form, odd names
 *  - salary periods: attendance cycle box cannot go into the future
 */
const H = require('./harness.cjs');
const { doc, setDoc, deleteDoc, Timestamp } = require('firebase/firestore');

const STAGES = ['', '/appraisals', '/review', '/approval', '/payslip', '/payment', '/history'];
const until = async (page, fn, ms = 20000) => { const t = Date.now(); for (;;) { try { if (await fn()) return true; } catch { /* retry */ } if (Date.now() - t > ms) return false; await page.waitForTimeout(400); } };
const slipsOf = (id) => H.readWhere('hrms_payslips', 'employeeId', '==', id);
const tomorrow = () => { const d = new Date(); d.setDate(d.getDate() + 1); return d.toLocaleDateString('en-CA'); };

async function openPay(page, name) {
  await H.go(page, '/hrms/payroll/payment', 8000);
  await page.locator('tr', { hasText: name }).locator('button', { hasText: 'Mark as Paid' }).first().click({ timeout: 10000 });
  await page.locator('[data-testid="pay-dialog"]').waitFor();
  await page.locator('[data-testid="pay-mode-cash"]').check();
  await page.fill('[data-testid="pay-password"]', H.PAY_PW);
}
const approve = (admin, id) => setDoc(doc(admin, 'hrms_payroll', `pay-${id}`), { employeeId: id, cycle: 'Current Cycle', status: 'Approved' }, { merge: true });

(async () => {
  H.reseed();
  const admin = await H.db();
  await H.setPayrollPassword();
  for (const s of await H.readAll('hrms_payslips')) await deleteDoc(doc(admin, 'hrms_payslips', s.id));
  const step = async (name, fn) => { try { await fn(); } catch (e) { H.check(`${name}: ran without throwing`, false, e.message.split('\n')[0]); } };

  // ── 1. Every payroll screen, desktop and phone, cursor over every button ──
  for (const [w, h] of process.env.NO_SWEEP ? [] : [[1366, 800], [390, 844]]) {
    await step(`sweep ${w}`, async () => {
      const { browser, page } = await H.openApp({ as: 'admin' });
      await page.setViewportSize({ width: w, height: h });
      const errs = []; page.on('pageerror', (e) => errs.push(e.message));
      page.on('console', (m) => { if (m.type() === 'error' && !/PERMISSION_DENIED|favicon|net::ERR|Failed to load resource/i.test(m.text())) errs.push(m.text().slice(0, 140)); });
      const wide = []; let hovered = 0;
      for (const s of STAGES) {
        await H.go(page, `/hrms/payroll${s}`, 6000);
        const over = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (over > 2) wide.push(`${s || '/sheet'} +${over}px`);
        const btns = page.locator('main button:visible, .hrms-tab-content button:visible');
        const n = Math.min(await btns.count(), 40);
        for (let i = 0; i < n; i += 1) { try { await btns.nth(i).hover({ timeout: 1500 }); hovered += 1; } catch { /* covered/moved */ } }
        await page.screenshot({ path: `tests/greybox/shots/payroll-${w}${s.replace('/', '-') || '-sheet'}.png`, fullPage: false });
      }
      H.check(`${w}px: all 7 payroll screens open with no page or console error`, errs.length === 0, errs.slice(0, 3).join(' | '));
      H.check(`${w}px: no screen scrolls sideways`, wide.length === 0, wide.join(', '));
      H.check(`${w}px: cursor moved over buttons on every screen (${hovered})`, hovered > STAGES.length);
      await browser.close();
    });
  }

  const { browser, page } = await H.openApp({ as: 'admin' });
  const errors = []; page.on('pageerror', (e) => errors.push(e.message));

  // ── 2. Future payment date ──
  await step('future date', async () => {
    await approve(admin, 'AMB-002');
    await openPay(page, 'AL Hannan');
    await page.fill('#pay-date', tomorrow());
    const alert = page.locator('[data-testid="pay-dialog"] [role="alert"]');
    await page.click('[data-testid="pay-confirm"]');
    H.check('payment dated tomorrow is refused', await H.sees(alert, /cannot be in the future/) && (await H.readDoc('hrms_payroll', 'pay-AMB-002')).status !== 'Paid');
    await page.fill('#pay-date', '');
    await page.click('[data-testid="pay-confirm"]');
    H.check('payment with no date is refused', await H.sees(alert, /Choose the payment date/) && (await H.readDoc('hrms_payroll', 'pay-AMB-002')).status !== 'Paid');
    await page.fill('[data-testid="pay-password"]', 'wrong-password');
    await page.fill('#pay-date', new Date().toLocaleDateString('en-CA'));
    await page.click('[data-testid="pay-confirm"]');
    H.check('wrong payroll password is refused with a message', await H.sees(alert, /Incorrect payroll password/) && (await H.readDoc('hrms_payroll', 'pay-AMB-002')).status !== 'Paid');
    await page.keyboard.press('Escape'); await page.locator('button:has-text("Cancel")').first().click().catch(() => {});
  });

  // ── 3. Double click Confirm paid ──
  await step('double click', async () => {
    await openPay(page, 'AL Hannan');
    await page.locator('[data-testid="pay-confirm"]').dblclick();
    await page.locator('[data-testid="pay-dialog"]').waitFor({ state: 'detached', timeout: 40000 });
    const p = await H.readDoc('hrms_payroll', 'pay-AMB-002');
    H.check('double click pays once: Paid, one payslip', p.status === 'Paid' && (await slipsOf('AMB-002')).length === 1, `${p.status} ${(await slipsOf('AMB-002')).length}`);
  });

  // ── 4. Two tabs pay the same person ──
  await step('two tabs', async () => {
    await approve(admin, 'AMB-004');
    const tabB = await page.context().newPage();
    await openPay(page, 'SYID');
    await openPay(tabB, 'SYID');
    await tabB.click('[data-testid="pay-confirm"]');
    await tabB.locator('[data-testid="pay-dialog"]').waitFor({ state: 'detached', timeout: 40000 });
    const first = await H.readDoc('hrms_payroll', 'pay-AMB-004');
    await page.click('[data-testid="pay-confirm"]');
    const told = await H.sees(page.locator('body'), /already/i, 20000);
    const second = await H.readDoc('hrms_payroll', 'pay-AMB-004');
    H.check('second tab cannot pay again: same payment kept, one payslip', first.status === 'Paid' && second.paidAt?.seconds === first.paidAt?.seconds && second.txnId === first.txnId && (await slipsOf('AMB-004')).length === 1,
      `${second.status} ${(await slipsOf('AMB-004')).length}`);
    H.check('second tab tells the user why', told);
    await page.keyboard.press('Escape'); await page.locator('[data-testid="pay-dialog"] button:has-text("Cancel")').click().catch(() => {});
    await tabB.close();
  });

  // ── 5. Reload in the middle of a payment ──
  await step('reload mid-pay', async () => {
    await approve(admin, 'AMB-005');
    await openPay(page, 'Sabita');
    await page.click('[data-testid="pay-confirm"]');
    await page.waitForTimeout(250); // the scenario itself: reload a quarter second into the save
    await page.reload(); await page.locator('tr', { hasText: 'Sabita' }).first().waitFor({ timeout: 20000 });
    const p = await H.readDoc('hrms_payroll', 'pay-AMB-005'); const n = (await slipsOf('AMB-005')).length;
    H.check('reload mid-payment leaves it all-or-nothing (Paid + payslip, or neither)', (p.status === 'Paid' && n === 1) || (p.status !== 'Paid' && n === 0), `${p.status} payslips ${n}`);
    await page.goBack(); await page.goForward(); await page.locator('tr', { hasText: 'Sabita' }).first().waitFor({ timeout: 20000 });
    H.check('Back / Forward after it: no page error', errors.length === 0, errors.join(' | '));
  });

  // ── 6. Bad amounts in the payroll sheet ──
  await step('sheet amounts', async () => {
    await setDoc(doc(admin, 'hrms_payroll', 'pay-AMB-003'), { employeeId: 'AMB-003', status: 'Pending', customBonus: 0 }, { merge: true });
    await H.go(page, '/hrms/payroll', 8000);
    const row = page.locator('tr', { hasText: 'Safa' }).first();
    const bonus = row.locator('[data-testid="bonus-input"]');
    for (const bad of ['-5000', 'abc', '1e400']) {
      await bonus.fill(bad).catch(() => {}); await bonus.blur(); await page.waitForTimeout(1500); // proving nothing gets saved needs a settle time; there is no event to wait for
      const b = (await H.readDoc('hrms_payroll', 'pay-AMB-003')).customBonus;
      H.check(`bonus "${bad}" never saves a minus / text / infinity`, b == null || b === '' || (Number.isFinite(Number(b)) && Number(b) >= 0), String(b));
    }
    H.check('sheet: no page error after bad typing', errors.length === 0, errors.join(' | '));
  });

  // ── 7. Payslip form: silly numbers, odd name ──
  await step('payslip form', async () => {
    const sabita = (await H.readWhere('hrms_employees', 'employeeId', '==', 'AMB-005'))[0];
    await setDoc(doc(admin, 'hrms_employees', sabita.id), { name: '<img src=x onerror=alert(1)> Sabita "O\'Neil" ' + 'x'.repeat(120) }, { merge: true });
    let dialogs = 0; page.on('dialog', (d) => { dialogs += 1; d.dismiss(); });
    await H.go(page, '/hrms/payroll/payslip', 7000);
    const card = page.locator('[data-testid="payslip-archive"]'); const form = page.locator('[data-testid="payslip-generate-form"]');
    await card.locator('[data-testid="record-past-payment"]').click(); if (await card.locator('[data-testid="record-older"]').count()) await card.locator('[data-testid="record-older"]').click();
    await form.locator('select[aria-label="Employee"]').selectOption('AMB-005');
    await form.locator('input[aria-label="Month"]').fill('2026-10');
    const tryIt = async (gross, ded, date) => {
      await form.locator('[data-testid="line-baseSalary"]').fill(gross);
      await form.locator('[data-testid="line-otherDeduction"]').fill(ded); await form.locator('input[aria-label="Paid date"]').fill(date);
      const prev = await form.locator('[role="alert"]').innerText({ timeout: 300 }).catch(() => '');
      await form.locator('button:has-text("Save payslip")').click();
      let out = prev; // wait for the form to close or the message to change
      await until(page, async () => { out = (await form.count()) ? await form.locator('[role="alert"]').innerText({ timeout: 300 }).catch(() => '') : 'closed'; return out !== prev && out !== ''; }, 10000); // '' = message cleared while saving
      return out;
    };
    const today = new Date().toLocaleDateString('en-CA');
    H.check('deductions above gross refused', /exceed/i.test(await tryIt('1000', '5000', today)));
    H.check('negative gross refused', /0 or more/i.test(await tryIt('-1', '', today)));
    H.check('future paid date refused', /future/i.test(await tryIt('1000', '', tomorrow())));
    H.check('nothing saved by the refused tries', !(await H.readDoc('hrms_payslips', 'AMB-005_2026-10')));
    { const r = await tryIt('25000', '500', today); const s = await H.readDoc('hrms_payslips', 'AMB-005_2026-10');
      H.check('a fair one saves', r === 'closed' && s?.netPay === 24500, `form=${r} net=${s?.netPay}`); }
    H.check('odd name shows as text: no script ran, page fine', dialogs === 0 && (await card.locator('img[src="x"]').count()) === 0 && errors.length === 0, `${dialogs} ${errors.join(' | ')}`);
  });

  // ── 8. Salary period box cannot jump into the future ──
  await step('cycle future', async () => {
    await H.go(page, '/hrms/attendance', 7000);
    await page.locator('.org-section-tab', { hasText: /report/i }).first().click();
    await page.locator('button', { hasText: /^Salary Cycle$/ }).first().click();
    const box = page.locator('[data-testid="cycle-month"]');
    const d = new Date(); d.setMonth(d.getMonth() + 3);
    const future = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    await box.fill(future);
    H.check('typing a future month does not open a future salary cycle', await until(page, async () => (await box.inputValue()) <= (await box.getAttribute('max')), 10000), await box.inputValue());
  });

  await browser.close();
  process.exit(H.summary('payroll-break') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
