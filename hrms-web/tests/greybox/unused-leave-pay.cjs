/**
 * The "27th day": unused paid casual leave. [grey-box][regression] MONEY.
 * Someone with no leave and no absent day on any working day of their OWN finished salary cycle gets one extra day of salary,
 * round((base + appraisal) / 26), in the payroll Bonus column. Off until Settings > Leave Policy turns it on.
 * Driven through the real screens and checked against Firestore:
 *  1. switch off (no key at all): every Bonus is 0 and no payslip has the line
 *  8. Settings shows the toggle OFF by default; ON + Save writes leavePolicy.unusedLeavePayActive = true, and a reload shows ON
 *  2. switch on: a full-attendance employee (one late day) earns exactly the amount; Gross, Net and the payslip line follow
 *  3. one working day with no record (while a Sunday was worked), one leave record, one absent record: Bonus 0 and the sheet says why
 *  9. a cycle that is not over yet (on the sheet for someone who joined in it): Bonus 0, "decided after the cycle ends"
 *  6. once the cycle that earned it is Paid, the row moves on to the running cycle: Bonus 0, the paid cycle is not reopened
 *  5. HR types 500 (payslip says "Attendance Bonus") or 0 (stays 0): both survive a reload even though the rule would earn more
 *  4. sending a row for review saves the earned amount in its hrms_payroll doc; the switch then goes off and that row keeps it,
 *     while an untouched eligible row goes back to 0
 *  7. once that row is paid, the employee sees the same line and amount in her own payslip (ESS shows paid payslips only)
 * Emulator only, Functions included (Mark Paid checks the payroll password). Habiba is the full-attendance employee; the others are created here and removed at the end.
 */
const { doc, setDoc, deleteDoc, writeBatch } = require('firebase/firestore');
const H = require('./harness.cjs');

const SP = process.env.GREYBOX_SHOTS || 'C:/Users/SHAZ/AppData/Local/Temp/claude/c--Users-SHAZ-OneDrive-Desktop-attendance-Attendance-App/8d0db8da-c193-4e25-849f-408791d84b2e/scratchpad';
const pad = (n) => String(n).padStart(2, '0');
const key = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const num = (s) => Number(String(s ?? '').replace(/[^\d.-]/g, '')) || 0;
const inr = (n) => n.toLocaleString('en-IN');

// the app's own cycle rule (calcPayrollCycleWindow): previous month's salary day up to the day before this month's
const cycleOf = (salaryDay) => {
  const t = new Date();
  const anchor = (y, m) => new Date(y, m, Math.min(salaryDay, new Date(y, m + 1, 0).getDate()));
  const start = anchor(t.getFullYear(), t.getMonth() - 1);
  const end = anchor(t.getFullYear(), t.getMonth()); end.setDate(end.getDate() - 1);
  return { start, end };
};
const daysOf = ({ start, end }) => { const out = []; for (const d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) out.push(key(d)); return out; };
const isSunday = (dk) => new Date(`${dk}T00:00:00`).getDay() === 0;

const TODAY = new Date();
const SALARY_DAY = Math.min(10, TODAY.getDate()); // a cycle that is certainly over today, whatever day the suite runs
const OPEN_DAY = TODAY.getDate() + 1;              // its cycle ends today: not over
const CYCLE = daysOf(cycleOf(SALARY_DAY));
const WORK = CYCLE.filter((dk) => !isSunday(dk));  // working days for staff on the default Sunday-off week

const A = { id: 'AMB-001', name: 'Habiba', hik: '2' };
const PEOPLE = {
  B: { id: 'AMB-T22', name: 'Zz Missing Day', base: 24000 },
  C: { id: 'AMB-T23', name: 'Zz Leave Day', base: 22000 },
  Z: { id: 'AMB-T29', name: 'Zz Absent Day', base: 23000 },
  D: { id: 'AMB-T24', name: 'Zz Control', base: 25000, appraisal: 10 },
  E: { id: 'AMB-T25', name: 'Zz Typed Bonus', base: 26000 },
  F: { id: 'AMB-T26', name: 'Zz Typed Zero', base: 27000 },
  G: { id: 'AMB-T27', name: 'Zz Already Paid', base: 28000 },
  // joined in the cycle that ends today, so the sheet shows that cycle (an unpaid earlier one would come first)
  N: { id: 'AMB-T28', name: 'Zz Cycle Open', base: 21000, salaryDay: OPEN_DAY, joined: key(cycleOf(OPEN_DAY).start) },
};
Object.values(PEOPLE).forEach((p) => { p.email = `${p.id.toLowerCase()}@ambrits.test`; });
const hasOpen = OPEN_DAY <= 28;

const rec = (p, dk, status) => {
  const base = { userId: p.id, userName: p.name, employeeId: p.id, employeeName: p.name, date: dk, source: 'greybox', ...(p.hik ? { hikvisionId: p.hik } : {}) };
  if (status === 'leave') return { ...base, status: 'leave', workStatus: 'on_leave', checkInTime: null, checkOutTime: null };
  if (status === 'absent') return { ...base, status: 'absent', workStatus: 'absent', checkInTime: null, checkOutTime: null };
  const t = status === 'late' ? '09:40' : '09:00';
  return { ...base, status, workStatus: 'completed', checkInTime: `${dk}T${t}:00`, checkOutTime: `${dk}T18:00:00`, inTimeStr: t, outTimeStr: '18:00' };
};

// which day each person misses / is late / is on leave (a plain weekday, never a Sunday)
const MISS = WORK[10], LEAVE = WORK[13], ABSENT = WORK[16], LATE = WORK[6];
const plan = {
  A: CYCLE.map((dk) => [dk, dk === LATE ? 'late' : 'present']),                       // every day, Sundays too
  B: CYCLE.filter((dk) => dk !== MISS).map((dk) => [dk, 'present']),                  // a worked Sunday, but one weekday has no record
  C: WORK.map((dk) => [dk, dk === LEAVE ? 'leave' : 'present']),
  Z: WORK.map((dk) => [dk, dk === ABSENT ? 'absent' : 'present']),
  D: WORK.map((dk) => [dk, 'present']), E: WORK.map((dk) => [dk, 'present']), F: WORK.map((dk) => [dk, 'present']), G: WORK.map((dk) => [dk, 'present']),
};
if (hasOpen) plan.N = daysOf(cycleOf(OPEN_DAY)).filter((dk) => dk < key(TODAY) && !isSunday(dk)).map((dk) => [dk, 'present']);

const readSheet = (page) => page.evaluate(() => {
  const table = [...document.querySelectorAll('table')].find((t) => /bonuses/i.test(t.querySelector('thead')?.innerText || ''));
  if (!table) return null;
  const heads = [...table.querySelectorAll('thead th')].map((th) => th.innerText.replace(/\s+/g, ' ').trim().toLowerCase());
  const col = (re) => heads.findIndex((h) => re.test(h));
  const ix = { id: col(/^emp id/), base: col(/^basic salary/), appr: col(/^appraisal/), hra: col(/^hra/), allow: col(/^allowances/), bonus: col(/^bonuses/), inc: col(/^incentives/), ot: col(/^overtime/), gross: col(/^gross/), totded: col(/^total ded/), net: col(/^net salary/), status: col(/^status/) };
  const n = (s) => Number(String(s ?? '').replace(/[^\d.-]/g, '')) || 0;
  const out = {};
  for (const tr of table.querySelectorAll('tbody tr')) {
    const tds = [...tr.children];
    const id = tds[ix.id]?.querySelector('code')?.innerText.trim();
    if (!id) continue;
    const val = (i) => tds[i]?.querySelector('input')?.value ?? null;
    out[id] = {
      base: n(val(ix.base)), appr: tds[ix.appr]?.innerText.replace(/\s+/g, ' ').trim(), hra: n(val(ix.hra)), allow: n(val(ix.allow)),
      bonus: n(val(ix.bonus)), tip: tds[ix.bonus]?.querySelector('input')?.title || '', inc: n(tds[ix.inc]?.querySelector('strong')?.innerText),
      ot: n(tds[ix.ot]?.innerText), gross: n(tds[ix.gross]?.innerText), totded: n(tds[ix.totded]?.innerText), net: n(tds[ix.net]?.innerText),
      status: tds[ix.status]?.innerText.trim(),
    };
  }
  return out;
});
const incr = (r) => { const m = /\+(\d+(?:\.\d+)?)%/.exec(r.appr || ''); return m ? Math.round((r.base * Number(m[1])) / 100) : 0; };
const expected = (r) => Math.round((r.base + incr(r)) / 26);
const grossOf = (r) => r.base + incr(r) + r.hra + r.allow + r.bonus + r.inc + r.ot;

// one payslip, read from its modal; returns what is on it
const readSlip = (page) => page.evaluate(() => {
  const sh = document.querySelector('.payslip-a4-sheet');
  const rows = [...sh.querySelectorAll('.payslip-table tbody tr')].map((tr) => [...tr.children].map((td) => td.innerText.trim()));
  const n = (s) => Number(String(s ?? '').replace(/[^\d.-]/g, '')) || 0;
  const line = (re) => { const r = rows.find((x) => re.test(x[0])); return r ? n(r[1]) : null; };
  return {
    text: sh.innerText, unused: line(/^Unused Casual Leave Pay \(1 day\)$/), attendance: line(/^Attendance Bonus$/),
    gross: line(/^Total Earnings/), ded: n(rows.find((x) => /^Total Earnings/.test(x[0]))?.[3]), net: n(sh.querySelector('.payslip-net-amount')?.innerText),
  };
});

(async () => {
  H.reseed();
  await H.setPayrollPassword(); // Mark Paid asks the server for it
  const fs = await H.db();
  // reseed keeps payslips; one another suite left for Habiba would show "Download Payslip" and spoil check 7
  for (const s of await H.readWhere('hrms_payslips', 'employeeId', '==', 'AMB-001')) await deleteDoc(doc(fs, 'hrms_payslips', s.id));
  const created = []; // attendance docs and the payslip this suite adds; reseed would not remove them
  const seeded = (dk) => !isSunday(dk) && Math.round((new Date(key(TODAY) + 'T00:00:00') - new Date(dk + 'T00:00:00')) / 86400000) <= 30;

  // ── people, attendance, one already-paid payroll doc ──
  let batch = writeBatch(fs); let ops = 0;
  const put = async (ref, data) => { batch.set(ref, data); if (++ops >= 400) { await batch.commit(); batch = writeBatch(fs); ops = 0; } };
  for (const [k, p] of Object.entries(PEOPLE)) {
    if (k === 'N' && !hasOpen) continue;
    await put(doc(fs, 'hrms_employees', p.id), {
      employeeId: p.id, name: p.name, displayName: p.name, email: p.email, role: 'employee', department: 'Counseling', designation: 'Counselor',
      baseSalary: p.base, salaryDay: p.salaryDay || SALARY_DAY, status: 'Active', dateOfJoining: '2024-01-01',
      leaveBalance: { casual: 6, sick: 6, earned: 0, unpaid: 0 }, ...(p.appraisal ? { appraisalPercentage: p.appraisal } : {}), ...(p.joined ? { joiningDate: p.joined } : {}),
    });
  }
  await batch.commit(); batch = writeBatch(fs); ops = 0;
  await setDoc(doc(fs, 'hrms_employees', A.id), { salaryDay: SALARY_DAY }, { merge: true });
  for (const [k, rows] of Object.entries(plan)) {
    const p = k === 'A' ? A : PEOPLE[k];
    for (const [dk, status] of rows) {
      await put(doc(fs, 'attendance', dk, 'records', `${p.id}_${dk}`), rec(p, dk, status));
      if (k !== 'A' || !seeded(dk)) created.push(doc(fs, 'attendance', dk, 'records', `${p.id}_${dk}`));
    }
  }
  await batch.commit();
  await setDoc(doc(fs, 'hrms_payroll', `pay-${PEOPLE.G.id}`), { employeeId: PEOPLE.G.id, cycle: 'Current Cycle', status: 'Paid', paidDate: key(TODAY), cycleStartDate: key(cycleOf(SALARY_DAY).start), cycleEndDate: key(cycleOf(SALARY_DAY).end), txnId: 'TXN-GREYBOX', payMethod: 'Bank Transfer' });

  const admin = await H.openApp({ as: 'admin' });
  const page = admin.page;
  const IDS = [A.id, ...Object.entries(PEOPLE).filter(([k]) => k !== 'N' || hasOpen).map(([, p]) => p.id)];
  const rowOf = (id) => page.locator('table:has(th:has-text("Bonuses")) tbody tr', { has: page.locator(`code:text-is("${id}")`) }).first();

  const loadSheet = async () => {
    await H.go(page, '/hrms/payroll', 2500);
    let prev = '', same = 0, cur = null;
    for (let i = 0; i < 45 && same < 2; i++) {
      cur = await readSheet(page).catch(() => null);
      const s = JSON.stringify(cur);
      same = cur && IDS.every((id) => cur[id]) && s === prev ? same + 1 : 0;
      prev = s; if (same < 2) await page.waitForTimeout(1500);
    }
    return cur;
  };
  const slipOf = async (id, shot) => {
    await rowOf(id).locator('button:has-text("Payslip")').click();
    await page.waitForSelector('.payslip-a4-sheet', { timeout: 15000 });
    await page.waitForTimeout(400);
    const s = await readSlip(page);
    if (shot) await page.locator('.payslip-a4-sheet').screenshot({ path: `${SP}/${shot}` });
    await page.locator('.btn-close-action').click(); await page.waitForTimeout(300);
    return s;
  };
  const essSlip = async () => {
    const e = await H.openApp({ as: 'employee' });
    try {
      await H.go(e.page, '/hrms/portal/ess', 6000);
      await e.page.waitForFunction(() => /\d/.test(document.querySelector('[data-testid="ess-payslip-net"]')?.innerText || ''), null, { timeout: 30000 }).catch(() => {});
      await e.page.locator('button:has-text("Download Payslip")').first().click();
      await e.page.waitForSelector('.payslip-a4-sheet', { timeout: 15000 });
      await e.page.waitForTimeout(400);
      return await readSlip(e.page);
    } finally { await e.browser.close(); }
  };
  const essHasSlip = async () => {
    const e = await H.openApp({ as: 'employee' });
    try {
      await H.go(e.page, '/hrms/portal/ess', 6000);
      await e.page.waitForTimeout(3000);
      return (await e.page.locator('button:has-text("Download Payslip")').count()) > 0;
    } finally { await e.browser.close(); }
  };
  const setSwitch = (on) => setDoc(doc(fs, 'hrms_settings', 'config'), { leavePolicy: { unusedLeavePayActive: on } }, { merge: true });
  const payDoc = (id) => H.readDoc('hrms_payroll', `pay-${id}`);

  try {
    H.check('setup: the cycle is over and the plan has a Sunday worked by the missing-day employee',
      CYCLE.length >= 28 && CYCLE.some((dk) => isSunday(dk) && plan.B.some(([d]) => d === dk)) && !isSunday(MISS), `${CYCLE[0]}..${CYCLE[CYCLE.length - 1]} missing ${MISS}`);
    const holidays = await H.readDoc('hrms_settings', 'holidays');
    H.check('setup: no holiday falls on the day left out', !(holidays?.list || []).some((h) => String(h.date).slice(0, 10) === MISS), JSON.stringify(holidays?.list || []));

    // ── 1. switch off (no key) ──
    const cfg0 = await H.readDoc('hrms_settings', 'config');
    H.check('1. the switch has no key at all after a fresh seed', cfg0?.leavePolicy?.unusedLeavePayActive === undefined, JSON.stringify(cfg0?.leavePolicy));
    const off = await loadSheet();
    H.check('1. every employee row is on the sheet', off && IDS.every((id) => off[id]), IDS.filter((id) => !off?.[id]).join(','));
    const offIds = Object.keys(off || {});
    H.check('1. every Bonus on the whole sheet is 0 with the switch off', offIds.length > 0 && offIds.every((id) => off[id].bonus === 0), offIds.filter((id) => off[id].bonus).map((id) => `${id}=${off[id].bonus}`).join(','));
    H.check('1. the Bonus tooltip is the plain "Bonus"', offIds.every((id) => off[id].tip === 'Bonus'), offIds.filter((id) => off[id].tip !== 'Bonus').join(','));
    let withLine = [];
    for (const id of offIds) { const s = await slipOf(id); if (/Unused Casual Leave/i.test(s.text) || s.unused != null) withLine.push(id); }
    H.check('1. no payslip has an "Unused Casual Leave Pay" line', withLine.length === 0, withLine.join(','));

    // ── 8. Settings ──
    await H.go(page, '/hrms/settings', 5000);
    await page.locator('h3:text-is("Leave Policy")').click(); await page.waitForTimeout(700);
    const sw = page.locator('xpath=//div[text()="Unused Leave Pay (27th day)"]/parent::div/following-sibling::button');
    const bg = () => sw.evaluate((e) => getComputedStyle(e).backgroundColor);
    const OFFC = 'rgb(209, 213, 219)', ONC = 'rgb(22, 163, 74)';
    H.check('8. Settings > Leave Policy shows "Unused Leave Pay (27th day)"', (await sw.count()) === 1);
    H.check('8. it is OFF by default', (await bg()) === OFFC, await bg());
    H.check('8. the old zero-leave-bonus switch is gone', !/zero[\s-]*leave/i.test(await page.innerText('body')));
    await sw.click(); await page.waitForTimeout(500);
    H.check('8. clicking turns it ON on screen', (await bg()) === ONC, await bg());
    await page.locator('button:has-text("Save Section")').first().click(); await page.waitForTimeout(3000);
    const cfg1 = await H.readDoc('hrms_settings', 'config');
    H.check('8. Save writes leavePolicy.unusedLeavePayActive === true to Firestore', cfg1?.leavePolicy?.unusedLeavePayActive === true, JSON.stringify(cfg1?.leavePolicy));
    await H.go(page, '/hrms/settings', 5000);
    await page.locator('h3:text-is("Leave Policy")').click(); await page.waitForTimeout(700);
    H.check('8. after a reload it still shows ON', (await bg()) === ONC, await bg());

    // ── 2. switch on, full attendance ──
    const on = await loadSheet();
    const a = on?.[A.id] || {};
    const expA = expected(a);
    H.check('2. Habiba (every day present, one late) earns round(salary / 26) in Bonus', expA > 0 && a.bonus === expA, `base=${a.base} bonus=${a.bonus} expected=${expA}`);
    H.check('2. her Bonus tooltip names the unused casual leave and the amount', a.tip.includes('Unused casual leave: 1 day') && a.tip.includes(`₹${inr(expA)}`), a.tip);
    H.check('2. her Gross includes it and Net = Gross - deductions', a.gross === grossOf(a) && a.net === Math.max(0, a.gross - a.totded), `gross=${a.gross} formula=${grossOf(a)} net=${a.net}`);
    const slipA = await slipOf(A.id, 'unused-leave-payslip.png');
    H.check('2. her payslip has "Unused Casual Leave Pay (1 day)" with that amount', slipA.unused === a.bonus && slipA.attendance == null, `line=${slipA.unused}`);
    H.check('2. the payslip Gross and Net match the sheet', slipA.gross === a.gross && slipA.net === a.net, `${slipA.gross}/${slipA.net} vs ${a.gross}/${a.net}`);
    const d = on?.[PEOPLE.D.id] || {};
    H.check('2. appraisal is included: (25,000 + 10%) / 26', d.bonus === expected(d) && expected(d) === Math.round((d.base + Math.round(d.base * 0.1)) / 26) && d.bonus > 0, `base=${d.base} appr=${d.appr} bonus=${d.bonus}`);
    H.check('2. its Gross includes the bonus too', d.gross === grossOf(d), `${d.gross} vs ${grossOf(d)}`);
    for (const k of ['E', 'F']) { const r = on?.[PEOPLE[k].id] || {}; H.check(`2. ${PEOPLE[k].name} is eligible before HR changes anything`, r.bonus === expected(r) && r.bonus > 0, `${r.bonus} vs ${expected(r)}`); }

    // ── 3. one thing in the cycle cancels it ──
    for (const [k, why] of [['B', 'missing weekday (a Sunday was worked)'], ['C', 'leave record'], ['Z', 'absent record']]) {
      const r = on?.[PEOPLE[k].id] || {};
      H.check(`3. ${why}: Bonus 0 and the tooltip says why`, r.bonus === 0 && /No extra day: 1 working day without attendance/.test(r.tip), `bonus=${r.bonus} tip=${r.tip}`);
      H.check(`3. ${why}: Gross has no extra day`, r.gross === grossOf(r), `${r.gross} vs ${grossOf(r)}`);
    }
    H.check('3. the same switch on the same day: someone eligible still earns it (not a global off)', a.bonus > 0 && d.bonus > 0);
    const slipB = await slipOf(PEOPLE.B.id);
    H.check('3. the missing-day payslip has no unused-leave line', slipB.unused == null && !/Unused Casual/.test(slipB.text));

    // ── 9. cycle not over ──
    if (hasOpen) {
      const n = on[PEOPLE.N.id] || {};
      H.check('9. cycle not finished: Bonus 0 and the tooltip says it is decided after the cycle ends', n.bonus === 0 && /Decided after the salary cycle ends/.test(n.tip), `bonus=${n.bonus} tip=${n.tip}`);
    } else console.log('SKIP  9. no salary day can leave the cycle open this late in the month');

    // ── 6. already paid ──
    const g = on[PEOPLE.G.id] || {};
    H.check('6. once the cycle is Paid the row moves on to the running cycle at 0 (the paid cycle is not reopened)', g.status === 'Pending' && g.bonus === 0, `status=${g.status} bonus=${g.bonus}`);
    const slipG = await slipOf(PEOPLE.G.id);
    H.check('6. its payslip has no bonus line', slipG.unused == null && slipG.attendance == null);

    // ── 7. employee, live (the switch is on, nothing saved) ──
    H.check('7. Habiba has no payslip to download while the cycle is unpaid (staff see paid payslips only)', !(await essHasSlip()), '');

    // ── 5. HR overrides ──
    await rowOf(PEOPLE.E.id).locator('[data-testid="bonus-input"]').fill('500'); await page.waitForTimeout(500);
    await rowOf(PEOPLE.F.id).locator('[data-testid="bonus-input"]').fill('0');
    for (let i = 0; i < 40; i++) { const e = await payDoc(PEOPLE.E.id), f = await payDoc(PEOPLE.F.id); if (e?.customBonus === 500 && f && 'customBonus' in f) break; await page.waitForTimeout(500); } // wait for both saves, not a fixed pause
    const dE = await payDoc(PEOPLE.E.id), dF = await payDoc(PEOPLE.F.id);
    H.check('5. typing 500 saves customBonus 500', dE?.customBonus === 500, JSON.stringify(dE));
    H.check('5. typing 0 saves customBonus 0 (the key exists)', dF && 'customBonus' in dF && dF.customBonus === 0, JSON.stringify(dF));
    const after = await loadSheet();
    H.check('5. 500 survives a reload', after[PEOPLE.E.id].bonus === 500, `${after[PEOPLE.E.id].bonus}`);
    H.check('5. 0 survives a reload although the rule would earn it', after[PEOPLE.F.id].bonus === 0 && expected(after[PEOPLE.F.id]) > 0, `${after[PEOPLE.F.id].bonus}`);
    H.check('5. Gross follows the typed numbers', after[PEOPLE.E.id].gross === grossOf(after[PEOPLE.E.id]) && after[PEOPLE.F.id].gross === grossOf(after[PEOPLE.F.id]));
    const slipE = await slipOf(PEOPLE.E.id), slipF = await slipOf(PEOPLE.F.id);
    H.check('5. the typed 500 reads "Attendance Bonus", not the unused-leave line', slipE.attendance === 500 && slipE.unused == null, `att=${slipE.attendance} unused=${slipE.unused}`);
    H.check('5. the typed 0 leaves no bonus line', slipF.attendance == null && slipF.unused == null);

    // ── 4. freeze on review, then the switch goes off ──
    const preA = after[A.id];
    H.check('4. Habiba is Pending before review and still earns the amount', preA.status === 'Pending' && preA.bonus === expA, `${preA.status} ${preA.bonus}`);
    H.check('4. the control row has no payroll doc yet', (await payDoc(PEOPLE.D.id)) == null);
    await rowOf(A.id).locator('button.btn-pay').click(); await page.waitForTimeout(5000);
    const dA = await payDoc(A.id);
    H.check('4. sending for review saves status In Review with the earned amount', dA?.status === 'In Review' && dA.customBonus === expA && dA.unusedLeaveBonus === expA, JSON.stringify({ s: dA?.status, c: dA?.customBonus, u: dA?.unusedLeaveBonus }));
    H.check('4. the control row was not touched', (await payDoc(PEOPLE.D.id)) == null);
    await setSwitch(false);
    const frozen = await loadSheet();
    const fa = frozen[A.id];
    H.check('4. switch off: Habiba keeps the same bonus and status In Review', fa.bonus === expA && fa.status === 'In Review', `${fa.bonus} ${fa.status}`);
    H.check('4. her Gross and Net still include it', fa.gross === grossOf(fa) && fa.net === Math.max(0, fa.gross - fa.totded) && fa.gross === a.gross, `${fa.gross} vs ${a.gross}`);
    H.check('4. the untouched eligible row goes back to 0', frozen[PEOPLE.D.id].bonus === 0 && frozen[PEOPLE.D.id].tip === 'Bonus', `${frozen[PEOPLE.D.id].bonus}`);
    H.check('4. typed 500 and typed 0 are unchanged', frozen[PEOPLE.E.id].bonus === 500 && frozen[PEOPLE.F.id].bonus === 0);
    const slipFa = await slipOf(A.id);
    H.check('4. her payslip still reads "Unused Casual Leave Pay (1 day)" at the saved amount', slipFa.unused === expA, `${slipFa.unused}`);
    // approve and pay her row: only then does the payslip reach her screen, with the frozen amount
    await rowOf(A.id).locator('button.btn-pay').click(); await page.waitForTimeout(3000);
    await rowOf(A.id).locator('button.btn-pay').click();
    await H.confirmCashPayment(page); await page.waitForTimeout(3000);
    const e2 = await essSlip();
    H.check('4. once paid, Habiba\'s own payslip shows the unused-leave line at the frozen amount and the same net', e2.unused === expA && e2.net === fa.net, `ess=${e2.unused}/${e2.net} sheet=${expA}/${fa.net}`);

    H.check('No request reached the live project', admin.leaks.length === 0, admin.leaks.join(' '));
  } catch (err) {
    H.check('suite ran without throwing', false, err.stack.split('\n').slice(0, 3).join(' | '));
  } finally {
    await admin.browser.close();
    try {
      for (let i = 0; i < created.length; i += 400) { const b = writeBatch(fs); created.slice(i, i + 400).forEach((r) => b.delete(r)); await b.commit(); }
    } catch (e) { console.log('cleanup note:', e.message); }
    H.reseed(); // puts Habiba's seeded attendance, the settings, payroll and employees back
  }
  process.exit(H.summary('UNUSED-LEAVE-PAY') ? 0 : 1);
})();
