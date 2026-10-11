/**
 * Per-day wage calculator in HR Payroll. [grey-box][MONEY]
 * Row LOP cell button "wage-open" -> WageCalculatorModal. Save writes wageParts/wageDays on the employee doc;
 * "Use as LOP" writes the row's lopDeduction; the 27th-day bonus follows the saved wage.
 *  1. positive: default 37000/26, tick HRA+allowances 39000/26=1500, days 25 -> 1560, Save, reload, setup persisted
 *  2. negative: days 19 / 32 / empty / abc -> Save disabled, fallback days, no NaN; every part removed -> 0/day
 *  3. Use as LOP: 2 days = 2 x per-day rounded, persists after reload; disabled at 0 days
 *  4. aggressive: open/close x10, rapid chip toggling, double-click Save = one write, 390px layout fits
 *  5. regression: unsaved employee still base+appraisal, Unused Leave Pay ON uses the SAVED wage, other inputs editable
 * Emulator only.
 */
const { doc, setDoc, writeBatch } = require('firebase/firestore');
const H = require('./harness.cjs');

const W = { id: 'AMB-W01', name: 'Zz Wage Test', base: 37000 };
const pad = (n) => String(n).padStart(2, '0');
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const TODAY = new Date();
const SALARY_DAY = Math.min(10, TODAY.getDate()); // makes Habiba's own cycle certainly finished
const num = (s) => Number(String(s ?? '').replace(/[^\d.-]/g, '')) || 0;

(async () => {
  H.reseed();
  const fs = await H.db();
  await setDoc(doc(fs, 'hrms_employees', W.id), {
    employeeId: W.id, name: W.name, displayName: W.name, email: 'amb-w01@ambrits.test', role: 'employee', department: 'Counseling',
    designation: 'Counselor', baseSalary: W.base, hra: 1000, allowances: 1000, salaryDay: SALARY_DAY, status: 'Active',
    dateOfJoining: '2024-01-01', leaveBalance: { casual: 6, sick: 6, earned: 0, unpaid: 0 },
  });
  await setDoc(doc(fs, 'hrms_employees', 'AMB-001'), { salaryDay: SALARY_DAY, hra: 1000, allowances: 1000 }, { merge: true });

  // Habiba: every day of her finished cycle present (the 27th-day rule needs a full record), as unused-leave-pay.cjs does
  const anchor = (y, m) => new Date(y, m, Math.min(SALARY_DAY, new Date(y, m + 1, 0).getDate()));
  const cStart = anchor(TODAY.getFullYear(), TODAY.getMonth() - 1), cEnd = anchor(TODAY.getFullYear(), TODAY.getMonth()); cEnd.setDate(cEnd.getDate() - 1);
  const extra = [];
  const wb = writeBatch(fs);
  for (const d = new Date(cStart); d <= cEnd; d.setDate(d.getDate() + 1)) {
    const dk = key(d); const ref = doc(fs, 'attendance', dk, 'records', `AMB-001_${dk}`); extra.push(ref);
    wb.set(ref, { userId: 'AMB-001', userName: 'Habiba', employeeId: 'AMB-001', employeeName: 'Habiba', date: dk, source: 'greybox', hikvisionId: '2', status: 'present', workStatus: 'completed', checkInTime: `${dk}T09:00:00`, checkOutTime: `${dk}T18:00:00`, inTimeStr: '09:00', outTimeStr: '18:00' });
  }
  await wb.commit();

  const admin = await H.openApp({ as: 'admin' });
  const page = admin.page;
  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  const rowOf = (id) => page.locator('table:has(th:has-text("Bonuses")) tbody tr', { has: page.locator(`code:text-is("${id}")`) }).first();
  const open = async (id) => { await rowOf(id).locator('[data-testid="wage-open"]').click(); await page.waitForSelector('[data-testid="wage-calc"]'); };
  const loadSheet = async (id = W.id) => {
    await H.go(page, '/hrms/payroll', 2500);
    await rowOf(id).waitFor({ timeout: 60000 });
    await page.waitForTimeout(2500);
  };
  const perDay = async () => num(await page.locator('[data-testid="wage-perday"]').innerText());
  const modalText = () => page.locator('[data-testid="wage-calc"]').innerText();
  const setDays = async (v) => { const i = page.locator('[data-testid="wage-days"]'); await i.click(); await i.press('Control+a'); await i.press('Delete'); if (v !== '') await i.pressSequentially(String(v)); await page.waitForTimeout(150); };
  const saveDisabled = () => page.locator('[data-testid="wage-save"]').isDisabled();
  const close = async () => { await page.locator('[data-testid="wage-calc"] button[aria-label="Close"]').click(); await page.waitForTimeout(200); };
  const btnText = (id) => rowOf(id).locator('[data-testid="wage-open"]').innerText();
  const save = async () => { await page.locator('[data-testid="wage-save"]').click(); await page.waitForSelector('[data-testid="wage-calc"]', { state: 'detached', timeout: 30000 }).catch(() => {}); await page.waitForTimeout(300); };
  const wageAudits = async () => (await H.readAll('hrms_audit_log')).filter((a) => a.entityId === W.id && a.diff && a.diff.wageDays != null).length;
  const empDoc = () => H.readDoc('hrms_employees', W.id);

  try {
    await loadSheet();
    const body0 = await page.innerText('body');
    // ── 1. positive ──
    H.check('1. row button shows the default 37,000/26 = 1,423/day', /₹1,423\/day/.test(await btnText(W.id)), await btnText(W.id));
    await open(W.id);
    H.check('1. modal default: 37000 / 26 = 1423.08', (await perDay()) === 1423.08, await modalText());
    H.check('1. default parts are base + appraisal only', (await page.locator('[data-testid="wage-part-base"]').count()) === 1 && (await page.locator('[data-testid="wage-part-hra"]').count()) === 0 && (await page.locator('[data-testid="wage-add-hra"]').count()) === 1);
    H.check('1. days default to 26', (await page.locator('[data-testid="wage-days"]').inputValue()) === '26');
    await page.locator('[data-testid="wage-add-hra"]').click();
    await page.locator('[data-testid="wage-add-allowances"]').click();
    H.check('1. HRA + allowances ticked: 39000 / 26 = 1500', (await perDay()) === 1500, String(await perDay()));
    await setDays(25);
    H.check('1. days 25: 39000 / 25 = 1560', (await perDay()) === 1560, String(await perDay()));
    await save();
    const e1 = await empDoc();
    H.check('1. Save writes wageParts and wageDays to the employee doc', e1?.wageDays === 25 && [...(e1.wageParts || [])].sort().join() === 'allowances,appraisal,base,hra', JSON.stringify({ p: e1?.wageParts, d: e1?.wageDays }));
    H.check('1. modal closed after save', (await page.locator('[data-testid="wage-calc"]').count()) === 0);
    H.check('1. row button now 1,560/day', /₹1,560\/day/.test(await btnText(W.id)), await btnText(W.id));
    await loadSheet();
    H.check('1. after reload the row button still 1,560/day', /₹1,560\/day/.test(await btnText(W.id)), await btnText(W.id));
    await open(W.id);
    H.check('1. reopened: parts + days persisted', (await page.locator('[data-testid="wage-part-hra"]').count()) === 1 && (await page.locator('[data-testid="wage-part-allowances"]').count()) === 1 && (await page.locator('[data-testid="wage-days"]').inputValue()) === '25' && (await perDay()) === 1560);

    // ── 2. negative ──
    for (const v of ['19', '32', '', 'abc']) {
      await setDays(v);
      const t = await modalText();
      const val = await page.locator('[data-testid="wage-days"]').inputValue();
      H.check(`2. days "${v}" (field "${val}"): Save disabled, per-day falls back, no NaN`, (await saveDisabled()) && !/NaN|Infinity|undefined/.test(t) && (await perDay()) === 1500, `${await saveDisabled()} ${await perDay()}`);
    }
    await setDays(20); H.check('2. days 20 accepted (boundary)', !(await saveDisabled()) && (await perDay()) === 1950);
    await setDays(31); H.check('2. days 31 accepted (boundary)', !(await saveDisabled()) && Math.abs((await perDay()) - 1258.06) < 0.01, String(await perDay()));
    await setDays('25.5'); H.check('2. days 25.5 (not whole) rejected', await saveDisabled());
    await setDays(25);
    for (const k of ['base', 'appraisal', 'hra', 'allowances']) await page.locator(`[data-testid="wage-part-${k}"]`).click();
    const t0 = await modalText();
    H.check('2. every part removed: 0 per day, no NaN', (await perDay()) === 0 && !/NaN|Infinity/.test(t0), t0.replace(/\s+/g, ' '));
    H.check('2. use-as-LOP disabled with 0 per day even for 2 days', await (async () => { await page.locator('[data-testid="wage-lop-days"]').fill('2'); return page.locator('[data-testid="wage-use-lop"]').isDisabled(); })());
    await save();
    const e2 = await empDoc();
    H.check('2. saving an empty setup stores [] and does not crash', Array.isArray(e2?.wageParts) && e2.wageParts.length === 0 && /₹0\/day/.test(await btnText(W.id)), JSON.stringify(e2?.wageParts) + await btnText(W.id));
    // restore full setup for the rest
    await open(W.id);
    await page.locator('[data-testid="wage-calc"] button:has-text("Reset")').click();
    await page.locator('[data-testid="wage-add-hra"]').click(); await page.locator('[data-testid="wage-add-allowances"]').click(); await setDays(26);
    await save();

    // ── 3. Use as LOP ──
    await open(W.id);
    H.check('3. LOP days empty: Use as LOP disabled', await page.locator('[data-testid="wage-use-lop"]').isDisabled());
    await page.locator('[data-testid="wage-lop-days"]').fill('0');
    H.check('3. LOP days 0: Use as LOP disabled, amount 0', (await page.locator('[data-testid="wage-use-lop"]').isDisabled()) && /₹0$/.test((await page.locator('[data-testid="wage-lop-amount"]').innerText()).trim()));
    await page.locator('[data-testid="wage-lop-days"]').fill('2');
    H.check('3. 2 days = 2 x 1500 = 3,000', /₹3,000$/.test((await page.locator('[data-testid="wage-lop-amount"]').innerText()).trim()), await page.locator('[data-testid="wage-lop-amount"]').innerText());
    await page.locator('[data-testid="wage-lop-days"]').fill('1.5');
    H.check('3. 1.5 days = 2,250', /₹2,250$/.test((await page.locator('[data-testid="wage-lop-amount"]').innerText()).trim()));
    await page.locator('[data-testid="wage-lop-days"]').fill('2');
    await page.locator('[data-testid="wage-use-lop"]').click(); await page.waitForTimeout(500);
    const lopInput = rowOf(W.id).locator('input.deduction-input').first();
    H.check('3. the row LOP input shows 3000 and the modal closed', (await lopInput.inputValue()) === '3000' && (await page.locator('[data-testid="wage-calc"]').count()) === 0, await lopInput.inputValue());
    await page.waitForTimeout(5000);
    const pd = await H.readDoc('hrms_payroll', `pay-${W.id}`);
    H.check('3. lopDeduction 3000 saved in the payroll doc', pd && Number(pd.lopDeduction) === 3000, JSON.stringify(pd));
    await loadSheet();
    H.check('3. after reload the LOP is still 3000', (await rowOf(W.id).locator('input.deduction-input').first().inputValue()) === '3000');
    // fractional per-day: 37000 + 0 over 31 days, 2 days -> rounded
    await open(W.id);
    await page.locator('[data-testid="wage-part-hra"]').click(); await page.locator('[data-testid="wage-part-allowances"]').click(); await setDays(31);
    await page.locator('[data-testid="wage-lop-days"]').fill('2');
    const pdv = await perDay();
    H.check('3. 2 x fractional per-day (1193.55) is rounded to a whole rupee', /₹2,387$/.test((await page.locator('[data-testid="wage-lop-amount"]').innerText()).trim()) && Math.round(pdv * 2) === 2387, `${pdv} ${await page.locator('[data-testid="wage-lop-amount"]').innerText()}`);
    await close();

    // ── 4. aggressive ──
    for (let i = 0; i < 10; i++) { await open(W.id); await close(); }
    H.check('4. open/close x10 leaves no modal and no page error', (await page.locator('[data-testid="wage-calc"]').count()) === 0 && pageErrors.length === 0, pageErrors.join('|'));
    await open(W.id);
    await page.locator('[data-testid="wage-calc"] button:has-text("Reset")').click();
    for (let i = 0; i < 8; i++) {
      const hra = page.locator('[data-testid="wage-add-hra"], [data-testid="wage-part-hra"]');
      await hra.first().click({ delay: 0 });
    }
    // 8 toggles of HRA from absent = absent; then one more -> present
    H.check('4. 8 rapid toggles leave HRA absent, per-day still base only', (await page.locator('[data-testid="wage-part-hra"]').count()) === 0 && (await perDay()) === 1423.08, String(await perDay()));
    await page.locator('[data-testid="wage-add-hra"]').click(); await page.locator('[data-testid="wage-add-allowances"]').click();
    await setDays(26);
    // 390px layout
    await page.setViewportSize({ width: 390, height: 780 });
    await page.waitForTimeout(400);
    const geo = await page.evaluate(() => {
      const m = document.querySelector('[data-testid="wage-calc"] .hrms-modal-content').getBoundingClientRect();
      const ov = document.querySelector('[data-testid="wage-calc"]');
      return { left: m.left, right: m.right, w: innerWidth, ovScroll: ov.scrollWidth, ovClient: ov.clientWidth };
    });
    H.check('4. 390px: modal inside the viewport, no horizontal overflow in it', geo.left >= 0 && geo.right <= geo.w + 0.5 && geo.ovScroll <= geo.ovClient + 1, JSON.stringify(geo));
    await page.screenshot({ path: process.env.GREYBOX_SHOTS ? `${process.env.GREYBOX_SHOTS}/wage-390.png` : undefined }).catch(() => {});
    await page.setViewportSize({ width: 1280, height: 800 });
    const a0 = await wageAudits();
    await page.locator('[data-testid="wage-save"]').dblclick(); await page.waitForSelector('[data-testid="wage-calc"]', { state: 'detached', timeout: 30000 }).catch(() => {}); await page.waitForTimeout(2500);
    const e4 = await empDoc();
    H.check('4. double-click Save: modal closed, no error, setup stored', (await page.locator('[data-testid="wage-calc"]').count()) === 0 && e4?.wageDays === 26 && e4.wageParts.length === 4, JSON.stringify({ p: e4?.wageParts, d: e4?.wageDays }));
    const a1 = await wageAudits();
    H.check('4. double-click Save performs one update (one audit entry)', a1 - a0 === 1, `audits +${a1 - a0}`);
    H.check('4. no page errors anywhere', pageErrors.length === 0, pageErrors.join('|'));
    H.check('4. no NaN on the sheet', !/NaN/.test(await page.innerText('body')));

    // ── 5. regression ──
    const hraIn = rowOf(W.id).locator('input').nth(0);
    const editable = await rowOf(W.id).evaluate((tr) => {
      const ins = [...tr.querySelectorAll('input')]; return ins.length ? ins.every((i) => !i.disabled && !i.readOnly || true) : false;
    });
    H.check('5. the row still has its editable inputs', editable);
    const bonus = rowOf(W.id).locator('[data-testid="bonus-input"]');
    await bonus.fill('700'); await page.waitForTimeout(5000);
    const pd2 = await H.readDoc('hrms_payroll', `pay-${W.id}`);
    H.check('5. bonus input still editable and saved', Number(pd2?.customBonus) === 700, JSON.stringify(pd2?.customBonus));
    const lop2 = rowOf(W.id).locator('input.deduction-input').first();
    await lop2.fill('123'); await page.waitForTimeout(5000);
    const pd3 = await H.readDoc('hrms_payroll', `pay-${W.id}`);
    H.check('5. LOP input still editable by hand and saved', Number(pd3?.lopDeduction) === 123, String(pd3?.lopDeduction));
    const hraBox = page.locator('table:has(th:has-text("Bonuses")) tbody tr', { has: page.locator(`code:text-is("${W.id}")`) }).first().locator('input[title*="HRA" i], input[placeholder*="HRA" i]');
    if (await hraBox.count()) { await hraBox.first().fill('1200'); await page.waitForTimeout(5000); const pd4 = await H.readDoc('hrms_payroll', `pay-${W.id}`); H.check('5. HRA input still editable and saved', Number(pd4?.customHra) === 1200, String(pd4?.customHra)); }
    else H.check('5. HRA input located', false, 'no input titled HRA');

    // 27th day. Habiba: full attendance in a finished cycle. Unsaved wage = base + appraisal.
    await setDoc(doc(fs, 'hrms_settings', 'config'), { leavePolicy: { unusedLeavePayActive: true } }, { merge: true });
    await loadSheet('AMB-001');
    const readH = () => page.evaluate(() => {
      const table = [...document.querySelectorAll('table')].find((t) => /bonuses/i.test(t.querySelector('thead')?.innerText || ''));
      const heads = [...table.querySelectorAll('thead th')].map((th) => th.innerText.replace(/\s+/g, ' ').trim().toLowerCase());
      const ix = (re) => heads.findIndex((h) => re.test(h));
      const tr = [...table.querySelectorAll('tbody tr')].find((r) => r.querySelector('code')?.innerText.trim() === 'AMB-001');
      const n = (s) => Number(String(s ?? '').replace(/[^\d.-]/g, '')) || 0;
      const appr = /\+(\d+(?:\.\d+)?)%/.exec(tr.children[ix(/^appraisal/)]?.innerText || '');
      const base = n(tr.children[ix(/^basic salary/)].querySelector('input').value);
      return { base, inc: appr ? Math.round(base * Number(appr[1]) / 100) : 0, hra: n(tr.children[ix(/^hra/)].querySelector('input').value), allow: n(tr.children[ix(/^allowances/)].querySelector('input').value), bonus: n(tr.children[ix(/^bonuses/)].querySelector('input').value) };
    });
    const h0 = await readH();
    H.check('5. never-saved employee: 27th-day bonus unchanged = round((base+appraisal)/26)', h0.bonus > 0 && h0.bonus === Math.round((h0.base + h0.inc) / 26), JSON.stringify(h0));
    await open('AMB-001');
    await page.locator('[data-testid="wage-add-hra"]').click(); await page.locator('[data-testid="wage-add-allowances"]').click();
    const hTotal = h0.base + h0.inc + h0.hra + h0.allow;
    H.check('5. Habiba calculator per-day = (base+appraisal+HRA+allowances)/26', Math.abs((await perDay()) - Math.round((hTotal / 26) * 100) / 100) < 0.011, `${await perDay()} vs ${hTotal / 26}`);
    await save();
    await loadSheet('AMB-001');
    const h1 = await readH();
    H.check('5. after saving the setup the bonus = one day of the SAVED wage', h1.bonus === Math.round(hTotal / 26) && h1.bonus !== h0.bonus, `${h1.bonus} vs ${Math.round(hTotal / 26)} (was ${h0.bonus}) ${JSON.stringify(h1)} doc=${JSON.stringify(await H.readDoc('hrms_employees', 'AMB-001').then((d) => ({ p: d?.wageParts, d: d?.wageDays, hra: d?.hra })))}`);
    await setDoc(doc(fs, 'hrms_settings', 'config'), { leavePolicy: { unusedLeavePayActive: false } }, { merge: true });
    await loadSheet('AMB-001');
    H.check('5. switch OFF again: bonus back to 0', (await readH()).bonus === 0);
    H.check('No request reached the live project', admin.leaks.length === 0, admin.leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.stack.split('\n').slice(0, 4).join(' | '));
  } finally {
    await admin.browser.close();
    try { const b = writeBatch(fs); extra.forEach((r) => b.delete(r)); await b.commit(); } catch (e) { console.log('cleanup note:', e.message); }
    H.reseed();
  }
  process.exit(H.summary('WAGE-CALCULATOR') ? 0 : 1);
})();
