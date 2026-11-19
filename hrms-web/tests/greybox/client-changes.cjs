/**
 * Client changes of 2026-11-11, through the real screens and the real Cloud Functions. [grey-box]
 *  - Mark Paid by bank transfer needs a reference; the payslip notice is mailed after the payment; Undo withdraws it
 *  - Payslip Archive: edit a paid payslip (date/bank only), past months in bulk, delete a typed one, Mail / no-email case
 *  - Attendance: jump straight to an old salary cycle
 *  - Past Candidates: prospective mark + filter
 *  - Employee profile: probation end date
 *  - Holiday for chosen employees only (HR list + the employee's own list)
 *  - security: staff cannot send a payslip mail, mark a candidate, set a holiday or change their probation date
 * Needs the Functions emulator and its fake-SMTP settings (see hiring-e2e.cjs). Emulator only.
 */
const net = require('net');
const H = require('./harness.cjs');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const { initializeFirestore, connectFirestoreEmulator, doc, setDoc, deleteDoc, Timestamp } = require('firebase/firestore');
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require('firebase/functions');

const inbox = [];
const smtp = net.createServer((sock) => {
  let buf = ''; let inData = false; let cur = { to: [], raw: '' };
  sock.write('220 fake ESMTP\r\n');
  sock.on('error', () => {});
  sock.on('data', (d) => {
    buf += d.toString('binary');
    for (;;) {
      if (inData) {
        const end = buf.indexOf('\r\n.\r\n');
        if (end < 0) return;
        cur.raw = buf.slice(0, end); buf = buf.slice(end + 5); inData = false;
        inbox.push(cur); cur = { to: [], raw: '' };
        sock.write('250 queued\r\n');
        continue;
      }
      const nl = buf.indexOf('\r\n');
      if (nl < 0) return;
      const line = buf.slice(0, nl); buf = buf.slice(nl + 2);
      const up = line.toUpperCase();
      if (up.startsWith('EHLO')) sock.write('250-fake\r\n250 AUTH PLAIN LOGIN\r\n');
      else if (up.startsWith('AUTH')) sock.write('235 ok\r\n');
      else if (up.startsWith('RCPT')) { cur.to.push((line.match(/<([^>]+)>/) || [])[1]); sock.write('250 ok\r\n'); }
      else if (up.startsWith('DATA')) { inData = true; sock.write('354 go\r\n'); }
      else if (up.startsWith('QUIT')) { sock.write('221 bye\r\n'); sock.end(); }
      else sock.write('250 ok\r\n');
    }
  });
});

async function side(who, name) {
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' }, name);
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  await signInWithEmailAndPassword(auth, who.email, who.password);
  const fns = getFunctions(app); connectFunctionsEmulator(fns, '127.0.0.1', 5001);
  return { fs, fns };
}

const MAIL_TO = 'habiba.personal@example.com';
const slip = (employeeId, name, monthKey, net, extra = {}) => ({
  employeeId, name, department: 'Training', monthKey, year: Number(monthKey.slice(0, 4)), month: Number(monthKey.slice(5, 7)),
  cycleLabel: `cycle ending ${monthKey}`, netPay: net, paidDate: `${monthKey}-10`, payMethod: 'Cash', publishedAt: Timestamp.now(), ...extra,
  data: { employeeId, name, department: 'Training', baseSalary: net, grossSalary: net, netPay: net, cycleEndDate: `${monthKey}-09`, paidDate: `${monthKey}-10`, payMethod: 'Cash', cycleWindowLabel: `cycle ending ${monthKey}`, workingDays: 26, daysPresent: 26, absentDays: 0, ...extra },
});

(async () => {
  await new Promise((r) => smtp.listen(2525, '127.0.0.1', r));
  H.reseed();
  const admin = await H.db();
  await H.setPayrollPassword();
  const emp = await side(H.EMPLOYEE, 'greybox-cc'); const adm = await side(H.ADMIN, 'greybox-cc-admin');
  const empDoc = async (id) => (await H.readWhere('hrms_employees', 'employeeId', '==', id))[0];
  const habiba = await empDoc('AMB-001'); const safa = await empDoc('AMB-003');
  await setDoc(doc(admin, 'hrms_employees', habiba.id), { personalEmail: MAIL_TO }, { merge: true });
  await setDoc(doc(admin, 'hrms_employees', safa.id), { personalEmail: '', email: 'safa@ambrits.com' }, { merge: true }); // login-only address = no mailbox
  for (const old of await H.readAll('hrms_payslips')) await deleteDoc(doc(admin, 'hrms_payslips', old.id));
  const until = async (page, fn, ms = 20000) => { const t = Date.now(); for (;;) { try { if (await fn()) return true; } catch { /* retry */ } if (Date.now() - t > ms) return false; await page.waitForTimeout(400); } };
  const { browser, page } = await H.openApp({ as: 'admin' });
  const errors = []; page.on('pageerror', (e) => { if (!/due to access control checks/.test(e.message)) errors.push(e.message); }); // WebKit reports requests a navigation cancelled this way; a real block would fail the data checks
  const step = async (name, fn) => { try { await fn(); } catch (e) { H.check(`${name}: ran without throwing`, false, e.message.split('\n')[0]); } };

  // ── 1. Bank transfer, mail after payment, undo ────────────────────────
  await step('pay', async () => {
    await setDoc(doc(admin, 'hrms_payroll', 'pay-AMB-001'), { employeeId: 'AMB-001', cycle: 'Current Cycle', status: 'Approved' }, { merge: true });
    await H.go(page, '/hrms/payroll/payment', 9000);
    await page.locator('tr', { hasText: 'Habiba' }).getByRole('button', { name: 'Mark as Paid' }).click();
    await page.locator('[data-testid="pay-mode-bank"]').check();
    await page.fill('[data-testid="pay-password"]', H.PAY_PW);
    await page.click('[data-testid="pay-confirm"]');
    H.check('bank transfer without a reference is refused, nothing paid', await H.sees(page.locator('[data-testid="pay-dialog"] [role="alert"]'), /reference number/i)
      && (await H.readDoc('hrms_payroll', 'pay-AMB-001')).status !== 'Paid');
    await page.fill('[data-testid="pay-ref"]', 'UTR-E2E-1');
    H.check('Bank transfer shows the bank on file (or says none)', await H.sees(page.locator('[data-testid="pay-bank"]'), /Pay to:|No bank details/));
    H.check('payslip mail box starts UNticked', !(await page.locator('[data-testid="pay-mail"]').isChecked()));
    await page.locator('[data-testid="pay-mail"]').check();
    await page.fill('[data-testid="pay-password"]', H.PAY_PW);
    await page.click('[data-testid="pay-confirm"]');
    await page.waitForSelector('[data-testid="pay-dialog"]', { state: 'detached', timeout: 40000 });
    const paid = await H.readDoc('hrms_payroll', 'pay-AMB-001');
    H.check('paid by Bank Transfer with the typed reference', paid.status === 'Paid' && paid.payMethod === 'Bank Transfer' && paid.txnId === 'UTR-E2E-1', `${paid.status} ${paid.payMethod} ${paid.txnId}`);
    const slips = () => H.readWhere('hrms_payslips', 'employeeId', '==', 'AMB-001');
    H.check('payslip saved with the reference', (await slips())[0]?.data?.txnId === 'UTR-E2E-1');
    H.check('payslip notice reached the employee\'s personal email', await until(page, async () => inbox.some((m) => m.to.includes(MAIL_TO) && /Payslip for/.test(m.raw) && /UTR-E2E-1/.test(m.raw))), `${inbox.length} mails`);
    H.check('popup says the payslip was emailed (masked address)', await H.sees(page.locator('[data-testid="mail-result"]'), /Payslip emailed to .*\*\*\*@/),
      await page.locator('[data-testid="mail-result"]').innerText({ timeout: 1500 }).then((t) => t.replace(/\s+/g, ' ')).catch(() => `no popup; inbox=${inbox.map((m) => `${m.to}:${m.raw.slice(0, 160).replace(/\s+/g, ' ')}`).join(' || ')}`));
    H.check('HR bell notification written (no amounts)', await until(page, async () => (await H.readWhere('hrms_notifications', 'employeeId', '==', 'HR')).some((n) => n.title === 'Payslip emailed' && !/₹|Rs/.test(n.body || ''))));
    if (await page.locator('[data-testid="mail-close"]').count()) await page.locator('[data-testid="mail-close"]').click();
    H.check('saved payslip is stamped as mailed, payment data intact', await until(page, async () => { const s = (await slips())[0]; return !!s?.data?.mailedAt && s.data.txnId === 'UTR-E2E-1' && s.netPay > 0; }));
    await H.go(page, '/hrms/payroll', 9000);
    await page.locator('tr', { hasText: 'Habiba' }).first().locator('[data-testid="undo-earlier"]').click({ timeout: 8000 });
    const undo = page.locator('[data-testid="pay-password-dialog"]');
    await undo.locator('[data-testid="pay-password"]').fill(H.PAY_PW);
    await undo.locator('[data-testid="pay-confirm"]').click();
    H.check('Undo payment: back to Pending and the payslip is withdrawn', await until(page, async () => (await H.readDoc('hrms_payroll', 'pay-AMB-001')).status === 'Pending' && (await slips()).length === 0));
  });

  // ── 2. Payslip archive ────────────────────────────────────────────────
  await step('archive', async () => {
    await setDoc(doc(admin, 'hrms_payslips', 'AMB-001_2026-09'), slip('AMB-001', 'Habiba', '2026-09', 30500));
    await setDoc(doc(admin, 'hrms_payslips', 'AMB-003_2026-09'), slip('AMB-003', 'Safa Mahveen', '2026-09', 22000));
    await H.go(page, '/hrms/payroll/payslip', 7000);
    const card = page.locator('[data-testid="payslip-archive"]');
    const row = (name) => card.locator('[data-testid="paid-row"]', { hasText: name });
    const form = page.locator('[data-testid="payslip-generate-form"]');
    await until(page, async () => (await card.locator('[data-testid="paid-row"]').count()) === 2);

    await row('Habiba').locator('[data-testid="payslip-edit"]').click();
    H.check('edit a payroll payslip: every amount shown in the breakdown with live totals, employee fixed', (await form.locator('[data-testid="payslip-breakdown"]').count()) === 1 && await form.locator('select[aria-label="Employee"]').isDisabled());
    H.check('date/bank-only edit asks no password', (await form.locator('[data-testid="edit-password"]').count()) === 0);
    await form.locator('input[aria-label="Paid date"]').fill('2026-09-12');
    await form.locator('input[aria-label="Bank account"]').fill('  9988776655  ');
    await form.locator('button:has-text("Save changes")').click();
    H.check('edit saved: new date and bank account, net pay untouched', await until(page, async () => { const s = await H.readDoc('hrms_payslips', 'AMB-001_2026-09'); return s.paidDate === '2026-09-12' && s.data.bankAccount === '9988776655' && s.netPay === 30500 && !!s.data.editedAt; }));

    await row('Habiba').locator('[data-testid="payslip-edit"]').click();
    await form.locator('input[aria-label="Paid date"]').fill('');
    await form.locator('button:has-text("Save changes")').click();
    H.check('edit with the paid date cleared is refused, saved date kept', await H.sees(form.locator('[role="alert"]'), /date/i) && (await H.readDoc('hrms_payslips', 'AMB-001_2026-09')).paidDate === '2026-09-12');
    await form.locator('button:has-text("Cancel")').click();

    // past months in bulk for Sabita, salary from her record
    const sabita = await empDoc('AMB-005');
    await setDoc(doc(admin, 'hrms_employees', sabita.id), { joiningDate: '2026-07-15', baseSalary: 18000 }, { merge: true });
    await setDoc(doc(admin, 'hrms_payslips', 'AMB-005_2026-08'), slip('AMB-005', 'Sabita', '2026-08', 17000));
    await H.go(page, '/hrms/payroll/payslip', 7000);
    await card.locator('[data-testid="record-past-payment"]').click(); if (await card.locator('[data-testid="record-older"]').count()) await card.locator('[data-testid="record-older"]').click();
    await form.locator('select[aria-label="Employee"]').selectOption('AMB-005');
    H.check('picking the employee copies her latest payslip (August, 17000) and says so', await until(page, async () => /Net ₹17,000/.test(await form.locator('[data-testid="payslip-live-net"]').innerText()))
      && await H.sees(form.locator('[data-testid="payslip-filled-from"]'), /August 2026 payslip/), await form.locator('[data-testid="payslip-live-net"]').innerText());
    await form.locator('input[aria-label="Month"]').fill('2026-05');
    await form.locator('input[aria-label="To month"]').fill('2026-09');
    await form.locator('button:has-text("Create payslips")').click();
    H.check('bulk: says what it created and what it skipped', await until(page, async () => /Created 2 payslip\(s\); skipped 1 that already existed\. 2 month\(s\) left out: before the joining date/.test(await card.locator('[data-testid="history-note"]').innerText())), await card.locator('[data-testid="history-note"]').innerText().catch(() => ''));
    const sab = (await H.readWhere('hrms_payslips', 'employeeId', '==', 'AMB-005')).sort((a, b) => a.monthKey.localeCompare(b.monthKey));
    H.check('bulk: only months from the joining month (Jul, Aug, Sep); none before', sab.map((s) => s.monthKey).join() === '2026-07,2026-08,2026-09', sab.map((s) => s.monthKey).join());
    H.check('bulk: the month that already had a payslip is not overwritten', sab[1].netPay === 17000 && sab[1].source !== 'manual');
    H.check('bulk: each new one is dated its month end with the copied amounts', sab[0].paidDate === '2026-07-31' && sab[0].netPay === 17000 && sab[2].paidDate === '2026-09-30' && sab[0].source === 'manual', `${sab[0]?.paidDate} ${sab[0]?.netPay}`);

    await until(page, async () => (await row('Sabita').count()) === 3);
    H.check('a payroll payslip has no Delete; a typed one has', (await row('Habiba').locator('[data-testid="payslip-delete"]').count()) === 0 && (await row('Sabita').locator('[data-testid="payslip-delete"]').count()) === 2);
    const jul = card.locator('[data-testid="paid-row"]', { hasText: 'Sabita' }).filter({ hasText: 'July' });
    await jul.locator('[data-testid="payslip-delete"]').click();
    H.check('first Delete click only asks to confirm', await H.sees(jul.locator('[data-testid="payslip-delete"]'), /Confirm delete/) && !!(await H.readDoc('hrms_payslips', 'AMB-005_2026-07')));
    await jul.locator('[data-testid="payslip-delete"]').click();
    H.check('second click deletes it', await until(page, async () => !(await H.readDoc('hrms_payslips', 'AMB-005_2026-07'))));

    const before = inbox.length;
    await row('Habiba').locator('[data-testid="payslip-mail"]').click();
    H.check('Mail button sends the notice and stamps the payslip', await until(page, async () => inbox.length === before + 1 && !!(await H.readDoc('hrms_payslips', 'AMB-001_2026-09')).data.mailedAt));
    H.check('archive shows it as mailed; edited data survived the stamp', await until(page, async () => (await row('Habiba').locator('[data-testid="payslip-mailed"]').count()) === 1)
      && (await H.readDoc('hrms_payslips', 'AMB-001_2026-09')).data.bankAccount === '9988776655',
      `badges=${await row('Habiba').locator('[data-testid="payslip-mailed"]').count()} rows=${await row('Habiba').count()} bank=${(await H.readDoc('hrms_payslips', 'AMB-001_2026-09'))?.data?.bankAccount}`);
    await row('Safa').locator('[data-testid="payslip-mail"]').click();
    H.check('no personal email: clear message, nothing sent, nothing stamped', await until(page, async () => /No personal email on file/.test(await card.locator('[data-testid="payslip-note"]').innerText()))
      && inbox.length === before + 1 && !(await H.readDoc('hrms_payslips', 'AMB-003_2026-09')).data.mailedAt);
  });

  // ── 3. Attendance: jump to an old salary cycle ────────────────────────
  await step('attendance', async () => {
    await H.go(page, '/hrms/attendance', 7000);
    await page.locator('.org-section-tab', { hasText: /report/i }).first().click();
    await page.locator('button', { hasText: /^Salary Cycle$/ }).first().click();
    const box = page.locator('[data-testid="cycle-month"]');
    await box.waitFor({ timeout: 10000 });
    const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 4);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    await box.fill(key);
    const label = d.toLocaleString('en-US', { month: 'long' });
    H.check('month box jumps four cycles back in one step', await H.sees(page.locator('body'), new RegExp(`${label} ${d.getFullYear()} cycle`)) && (await box.inputValue()) === key, await box.inputValue());
    H.check('a future month cannot be picked', (await box.getAttribute('max')) === `${new Date().getFullYear()}-${String(new Date().getMonth() + 1).padStart(2, '0')}`);
  });

  // ── 4. Prospective candidates ─────────────────────────────────────────
  await step('prospective', async () => {
    const A = 'APP-DEMO-01'; const B = 'APP-DEMO-02';
    for (const id of [A, B]) await setDoc(doc(admin, 'hrms_candidates', id), { status: 'Rejected', stage: 'Rejected' }, { merge: true });
    await H.go(page, '/hrms/recruitment', 7000);
    await page.locator('button:has-text("Past Candidates")').click();
    await page.locator(`[data-testid="prospect-btn-${A}"]`).click();
    H.check('Mark prospective is saved on the candidate', await until(page, async () => (await H.readDoc('hrms_candidates', A)).prospective === true));
    H.check('badge shows; still Rejected', (await page.locator(`[data-testid="prospective-${A}"]`).count()) === 1 && (await H.readDoc('hrms_candidates', A)).status === 'Rejected');
    await page.selectOption('select[aria-label="Outcome"]', 'Prospective');
    H.check('"Prospective only" shows that one, hides the other', await until(page, async () => (await page.locator(`[data-testid="talent-pool-${A}"]`).count()) === 1 && (await page.locator(`[data-testid="talent-pool-${B}"]`).count()) === 0));
    await H.go(page, '/hrms/recruitment', 7000);
    await page.locator('button:has-text("Past Candidates")').click();
    H.check('still marked after a reload', await page.locator(`[data-testid="prospective-${A}"]`).waitFor({ timeout: 15000 }).then(() => true, () => false));
    await page.locator(`[data-testid="prospect-btn-${A}"]`).click();
    H.check('clicking again removes the mark', await until(page, async () => (await H.readDoc('hrms_candidates', A)).prospective === false));
  });

  // ── 5. Probation end date ─────────────────────────────────────────────
  await step('probation', async () => {
    await H.go(page, '/hrms/employees', 5000);
    await page.locator('tr', { hasText: 'Habiba' }).getByText('Edit / Profile').first().click();
    const modal = page.locator('.hrms-profile-modal');
    H.check('profile shows the company default until a date is set', await H.sees(modal, /Probation Ends\s*Company default/i));
    await modal.locator('button:has-text("Edit Details")').click();
    await modal.locator('.hrms-profile-field', { hasText: 'Probation Ends' }).locator('input[type="date"]').fill('2027-01-15');
    await modal.locator('button:has-text("Save Changes")').click();
    H.check('probation end date saved on the employee', await until(page, async () => (await empDoc('AMB-001')).probationEndDate === '2027-01-15'));
    H.check('other details survived the save (email, joining date)', (await empDoc('AMB-001')).personalEmail === MAIL_TO && (await empDoc('AMB-001')).name === habiba.name, JSON.stringify([(await empDoc('AMB-001')).personalEmail, (await empDoc('AMB-001')).joiningDate, habiba.joiningDate]));
  });

  // ── 6. Holiday for chosen employees ───────────────────────────────────
  await step('holiday', async () => {
    await H.go(page, '/hrms/leave', 7000);
    const form = page.locator('form:has(#holiday-for)');
    const add = async (date, name, ids) => {
      await form.locator('input[type="date"]').fill(date); await form.locator('input[type="text"]').fill(name);
      await form.locator('#holiday-for').selectOption(ids);
      await form.locator('button[type="submit"]').click();
      await H.sees(page.locator('body'), new RegExp(`Holiday "${name}" marked`)); // "marked" shows once the server has it; then the next add
    };
    await add('2027-02-10', 'Safa team day', ['AMB-003']);
    await add('2027-02-11', 'Habiba day', ['AMB-001']);
    await add('2027-02-12', 'Founders Day', []);
    const list = async () => (await H.readDoc('hrms_settings', 'holidays'))?.list || [];
    H.check('saved: two limited holidays and one for everyone', await until(page, async () => { const l = await list(); const f = (d) => l.find((h) => h.date === d);
      return f('2027-02-10')?.employeeIds?.join() === 'AMB-003' && f('2027-02-11')?.employeeIds?.join() === 'AMB-001' && f('2027-02-12') && !f('2027-02-12').employeeIds; }), JSON.stringify(await list()).slice(0, 200));
    H.check('HR list names who a limited holiday is for', /Safa team day[\s\S]*Only: Safa Mahveen/.test(await page.innerText('body')));
    H.check('the picker is cleared after each add', (await form.locator('#holiday-for').evaluate((s) => s.selectedOptions.length)) === 0);
  });
  // ── 7. Employee calendar: past salary cycles, 90 days; paid history totals ──
  await step('past cycles', async () => {
    await H.go(page, '/hrms/attendance', 7000);
    await page.locator('.org-section-tab', { hasText: 'Staff Directory' }).first().click();
    const card = page.locator('div').filter({ has: page.locator('h4', { hasText: 'Habiba' }) }).filter({ has: page.getByRole('button', { name: /History/ }) }).last();
    await card.getByRole('button', { name: /History/ }).click();
    const modal = page.locator('.hrms-cal-modal');
    await modal.getByRole('button', { name: 'Salary Cycle', exact: true }).click();
    const startOf = async () => { const m = (await modal.innerText()).match(/Salary Cycle \((\d{2})\/(\d{2})\/(\d{4})/); return m ? Number(m[3]) * 12 + Number(m[2]) : NaN; };
    H.check('calendar: current salary cycle shown', await H.sees(modal, /Salary Cycle \(\d{2}\/\d{2}\/\d{4}/) && !/Past Salary Cycle/.test(await modal.innerText()));
    const now = await startOf();
    await modal.locator('[data-testid="cycle-prev"]').click(); await modal.locator('[data-testid="cycle-prev"]').click();
    H.check('calendar: "Previous cycle" twice opens the cycle two months back', await H.sees(modal, /Past Salary Cycle/) && await until(page, async () => (await startOf()) === now - 2), `${now} -> ${await startOf()}`);
    await modal.locator('[data-testid="cycle-next"]').click(); await modal.locator('[data-testid="cycle-next"]').click();
    H.check('calendar: "Next cycle" comes back and stops at the current one', await until(page, async () => (await startOf()) === now) && await modal.locator('[data-testid="cycle-next"]').isDisabled());
    await modal.getByRole('button', { name: 'Last 90 Days' }).click();
    H.check('calendar: Last 90 Days filter', await H.sees(modal, /Last 90 Days \(\d{2}\/\d{2}\/\d{4}/));
    await page.keyboard.press('Escape');

    await H.go(page, '/hrms/payroll/history', 7000);
    const hist = page.locator('[data-testid="salary-paid-history"]');
    H.check('paid history: payments recorded later in the archive are listed and tagged', await hist.locator('[data-testid="recorded-later"]').first().waitFor({ timeout: 15000 }).then(() => true, () => false));
    H.check('paid history: count and total shown', await H.sees(hist.locator('[data-testid="paid-total"]'), /\d+ payments?, total ₹[\d,]+/));
    await hist.locator('[data-testid="more-actions"]').click(); // the CSV download lives in the ⋯ menu
    const [dl] = await Promise.all([page.waitForEvent('download', { timeout: 15000 }), hist.locator('[data-testid="register-export"]').click()]);
    const csv = require('fs').readFileSync(await dl.path(), 'utf8');
    H.check('salary register downloads with every component and the AIMS column', /^Employee ID,Name,Pay month,Cycle,Basic \(incl\. hike\),HRA,.*Arrears.*,Net paid,.*,AIMS/.test(csv.split('\n')[0]) && csv.split('\n').length > 1, csv.split('\n')[0].slice(0, 120));
  });
  // ── 8. Scheduled salary change; editing a draft payslip ──
  await step('salary plan', async () => {
    const safa = await empDoc('AMB-003');
    await H.go(page, '/hrms/payroll/appraisals', 7000);
    const card = page.locator('[data-testid="salary-plan"]');
    const add = async (from, base) => {
      await card.locator('select[aria-label="Employee"]').selectOption('AMB-003');
      await card.locator('input[aria-label="Starts on"]').fill(from);
      await card.locator('input[aria-label="New monthly salary"]').fill(String(base));
      await card.locator('[data-testid="salary-plan-add"]').click();
      return H.sees(card.locator('[data-testid="salary-plan-msg"]'), /saved/);
    };
    H.check('schedule: a change that has started and one far ahead are saved on the employee', await add('2020-01-01', 31000) && await add('2099-01-01', 40000)
      && await until(page, async () => ((await empDoc('AMB-003')).salaryPlan || []).map((p) => `${p.from}:${p.base}`).join() === '2020-01-01:31000,2099-01-01:40000'));
    H.check('schedule: the salary on record itself is untouched', (await empDoc('AMB-003')).baseSalary === safa.baseSalary);

    await H.go(page, '/hrms/payroll', 9000);
    const row = page.locator('tr', { hasText: 'Safa' }).filter({ has: page.locator('input.salary-input') }).first();
    H.check('sheet: this cycle pays the scheduled salary, the box is locked and says why', await until(page, async () => (await row.locator('input.salary-input').inputValue()) === '31000')
      && await row.locator('input.salary-input').evaluate((i) => i.readOnly) && await H.sees(row.locator('[data-testid="salary-scheduled"]'), /Scheduled from 01\/01\/2020/), await row.locator('input.salary-input').inputValue());
    H.check('sheet: the next change is shown ahead', await H.sees(row.locator('[data-testid="salary-next"]'), /40,000 from 01\/01\/2099/));

    // draft payslip: edit HRA on the payslip itself; it lands in the payroll record and the net follows
    await row.getByRole('button', { name: /Payslip/ }).click();
    const sheet = page.locator('.hrms-payslip-modal');
    const netText = () => sheet.locator('.payslip-net-amount').innerText();
    const before = await netText();
    await sheet.locator('[data-testid="payslip-edit-toggle"]').click();
    const hra = sheet.locator('[data-testid="slip-edit-customHra"]');
    await hra.fill('1234'); await hra.press('Enter');
    H.check('draft payslip: an HRA typed on the payslip is saved to the payroll record', await until(page, async () => Number((await H.readDoc('hrms_payroll', 'pay-AMB-003'))?.customHra) === 1234));
    H.check('draft payslip: the net on it follows at once', await until(page, async () => (await netText()) !== before), `${before} -> ${await netText()}`);
    await sheet.locator('.btn-close-action').click();

    await H.go(page, '/hrms/payroll/appraisals', 7000);
    for (let i = 0; i < 2; i += 1) { const rm = card.locator('[data-testid="salary-plan-remove"]').first(); await rm.click(); await rm.click(); await H.sees(card.locator('[data-testid="salary-plan-msg"]'), /removed/); }
    H.check('schedule: removing both leaves no plan', await until(page, async () => ((await empDoc('AMB-003')).salaryPlan || []).length === 0));
  });
  H.check('HR screens: no page errors', errors.length === 0, errors.slice(0, 2).join(' | '));
  await browser.close();

  await step('employee view', async () => {
    const em = await H.openApp({ as: 'employee' });
    await H.go(em.page, '/hrms/portal/ess', 9000);
    const text = await em.page.innerText('body');
    H.check('employee sees her own holiday and the company one, not a colleague\'s', /Habiba day/.test(text) && /Founders Day/.test(text) && !/Safa team day/.test(text));
    await em.browser.close();
  });

  // ── 7. Security ───────────────────────────────────────────────────────
  const denied = (p) => p.then(() => false).catch((e) => /permission|insufficient|denied|unauth/i.test(`${e.code} ${e.message}`));
  const before = inbox.length;
  H.check('staff cannot send a payslip mail (server refuses)', await denied(httpsCallable(emp.fns, 'sendHrMail')({ kind: 'payslip', payload: { to: 'x@example.com', subject: 's', body: 'b' } })) && inbox.length === before);
  H.check('payslip mail with a bad address is refused by the server', await httpsCallable(adm.fns, 'sendHrMail')({ kind: 'payslip', payload: { to: 'a@b.co, evil@x.com', subject: 's', body: 'b' } }).then(() => false).catch(() => true) && inbox.length === before);
  H.check('staff cannot mark a candidate prospective', await denied(setDoc(doc(emp.fs, 'hrms_candidates', 'APP-DEMO-02'), { prospective: true }, { merge: true })));
  H.check('staff cannot declare a holiday', await denied(setDoc(doc(emp.fs, 'hrms_settings', 'holidays'), { list: [] }, { merge: true })));
  H.check('staff cannot change their own probation date', await denied(setDoc(doc(emp.fs, 'hrms_employees', habiba.id), { probationEndDate: '2020-01-01' }, { merge: true })));
  H.check('staff cannot stamp or edit a payslip', await denied(setDoc(doc(emp.fs, 'hrms_payslips', 'AMB-001_2026-09'), { netPay: 1 }, { merge: true })));

  for (const old of await H.readAll('hrms_payslips')) await deleteDoc(doc(admin, 'hrms_payslips', old.id));
  await setDoc(doc(admin, 'hrms_settings', 'holidays'), { list: [] });
  smtp.close();
  process.exit(H.summary('client-changes') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
