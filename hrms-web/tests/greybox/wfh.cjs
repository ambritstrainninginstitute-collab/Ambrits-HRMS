/**
 * Work from home. [black-box][grey-box][regression]
 * A person who works from home never scans on the machine. HR gives them the "Allow WFH" permission (Shift rules page) and
 * they check in and out themselves in the employee app, under their shift rules. Drives both sides at once.
 *  1. permission OFF: no WFH button
 *  2. HR turns it ON in Shift rules: the button appears (live), check in creates an isWFH record, check out closes it
 *  3. the HRMS employee profile "WFH Permission" must change the SAME setting the employee app reads
 * Emulator only.
 */
const { doc, deleteDoc, updateDoc } = require('firebase/firestore');
const H = require('./harness.cjs');

(async () => {
  H.reseed();
  const fs = await H.db();
  const today = H.todayKey();
  const [habiba] = await H.readWhere('users', 'email', '==', H.EMPLOYEE.email);
  const wfhFlag = async () => (await H.readDoc('users', habiba.id)).allowWFH;
  const clearToday = async () => { for (const r of await H.readAttendance(today)) if (/habiba/i.test(`${r.employeeName || ''}${r.userName || ''}`)) await deleteDoc(doc(fs, 'attendance', today, 'records', r.id)); };
  // the seeder does not remove documents an earlier run left behind: a leftover "Farhan" would trip the duplicate-employee check
  for (const e of (await H.readAll('hrms_employees')).filter((x) => /farhan/i.test(x.name || ''))) await deleteDoc(doc(fs, 'hrms_employees', e.id));
  for (const u of (await H.readAll('users')).filter((x) => /farhan/i.test(x.name || ''))) await deleteDoc(doc(fs, 'users', u.id));
  await updateDoc(doc(fs, 'users', habiba.id), { allowWFH: false });
  await clearToday();

  const emp = await H.openApp({ as: 'employee' });
  await emp.page.waitForTimeout(3000);
  const btn = emp.page.locator('[data-testid="wfh-checkin-btn"]');
  H.check('permission OFF: employee sees no WFH Check In button', (await btn.count()) === 0);

  // ── HR switches it ON from Shift rules ──
  const adm = await H.openApp({ as: 'admin' });
  await H.go(adm.page, '/hrms/shifts', 8000);
  await adm.page.locator('tr:has-text("Habiba") button:has-text("View/Edit Rules")').first().click(); await adm.page.waitForTimeout(1500);
  await adm.page.locator('[data-testid="allow-wfh-toggle"]').first().click({ force: true }); await adm.page.waitForTimeout(500);
  await adm.page.locator('[data-testid="save-btn"]').first().click(); await adm.page.waitForTimeout(3500);
  H.check('Shift rules toggle saves allowWFH=true on the person\'s login record', (await wfhFlag()) === true, `allowWFH=${await wfhFlag()}`);

  // ── employee checks in / out ──
  await emp.page.reload({ waitUntil: 'domcontentloaded' }); await emp.page.waitForTimeout(6000);
  await btn.first().waitFor({ timeout: 15000 }).catch(() => {});
  const appeared = (await btn.count()) > 0;
  if (!appeared) console.log('EMP PAGE:', (await emp.page.innerText('body')).replace(/s+/g, ' ').slice(0, 300));
  H.check('permission ON: the WFH Check In button appears', appeared);
  if (appeared) {
    await btn.click(); await emp.page.waitForTimeout(4000);
    let recs = (await H.readAttendance(today)).filter((r) => /habiba/i.test(`${r.employeeName || ''}${r.userName || ''}`));
    H.check('WFH check-in creates one record', recs.length === 1, `records=${recs.length}`);
    const r = recs[0] || {};
    H.check('the record is marked work-from-home', r.isWFH === true, `isWFH=${r.isWFH}`);
    H.check('status follows the shift rules (present or late) with a time', ['present', 'late'].includes(r.status) && !!r.checkInTimeMs, `status=${r.status}`);
    emp.page.on('dialog', (d) => d.accept());
    const out = emp.page.locator('[data-testid="wfh-checkout-btn"]');
    H.check('Check Out is offered after WFH check-in', (await out.count()) > 0);
    if (await out.count()) {
      await out.click(); await emp.page.waitForTimeout(4000);
      const after = (await H.readAttendance(today)).find((x) => /habiba/i.test(`${x.employeeName || ''}${x.userName || ''}`)) || {};
      H.check('WFH check-out is saved on the same record', !!after.checkOutTimeMs && after.isWFH === true, `out=${after.checkOutTimeMs}`);
    }
    // HR sees it
    await H.go(adm.page, '/hrms/attendance', 8000);
    H.check('HR sees the WFH person\'s punch in today\'s attendance', /Habiba/.test(await adm.page.innerText('body')));
  }

  // ── the HRMS profile's WFH Permission must be the same setting ──
  await clearToday();
  await H.go(adm.page, '/hrms/employees', 8000);
  await adm.page.locator('tr:has-text("Habiba") button:has-text("Edit")').first().click(); await adm.page.waitForTimeout(2000);
  const editBtn = adm.page.locator('.hrms-profile-modal button:has-text("Edit")').first();
  if (await editBtn.count()) { await editBtn.click(); await adm.page.waitForTimeout(800); }
  const sel = adm.page.locator('.hrms-profile-modal select').filter({ has: adm.page.locator('option:text-is("Revoked")') }).first();
  const hasSel = (await sel.count()) > 0;
  H.check('the HRMS profile has a WFH Permission dropdown', hasSel);
  if (hasSel) {
    await sel.selectOption({ label: 'Revoked' });
    await adm.page.locator('.hrms-profile-modal button:has-text("Save Changes")').first().click();
    for (let i = 0; i < 20 && (await wfhFlag()) !== false; i++) await adm.page.waitForTimeout(1000);
    H.check('HRMS profile "Revoked" also switches it off for the employee app (same login record)', (await wfhFlag()) === false, `users.allowWFH=${await wfhFlag()}`);
  }

  // ── a brand-new work-from-home hire, added by HR from the Employees section ──
  const NEW = { email: `farhan.${Date.now()}@ambrits.test`, password: 'Employee@123' }; // unique: the Auth emulator keeps accounts between runs
  await H.go(adm.page, '/hrms/employees', 7000);
  await adm.page.locator('button:has-text("+ Add Employee")').first().click(); await adm.page.waitForTimeout(800);
  await adm.page.locator('input[placeholder*="Farhan"]').first().fill('Farhan Siddiqui');
  await adm.page.locator('input[type="email"]').first().fill(NEW.email);
  await adm.page.locator('[data-testid="add-emp-wfh"]').check();
  await adm.page.locator('button:has-text("Enroll Employee")').first().click(); await adm.page.waitForTimeout(6000);
  const [login] = await H.readWhere('users', 'email', '==', NEW.email);
  H.check('Add Employee with "Works from home" creates a login record', !!login);
  H.check('the login record has an AMB employee id and allowWFH', !!login && /^AMB-\d+$/.test(login.employeeId || '') && login.allowWFH === true, login && `${login.employeeId} wfh=${login.allowWFH}`);
  const hrmsRows = (await H.readAll('hrms_employees')).filter((e) => /farhan/i.test(e.name || ''));
  H.check('the HRMS record carries the same employee id and is linked to the login', hrmsRows.length === 1 && login && hrmsRows[0].employeeId === login.employeeId && hrmsRows[0].attendanceUid === login.id, JSON.stringify(hrmsRows.map((r) => [r.employeeId, r.attendanceUid])));
  await H.go(adm.page, '/hrms/employees', 7000);
  const nameCount = ((await adm.page.innerText('body')).match(/Farhan Siddiqui/g) || []).length;
  H.check('the employee list shows the new person once (no duplicate)', nameCount === 1, `seen ${nameCount}x`);

  // the new hire logs in with email + the standard password, checks in and out from home
  // In production a server function (default codebase, not run in this stack) gives the new login the owner's standard password.
  // Do the same through the Auth emulator so the check below still proves "log in with the standard password, see the WFH card".
  if (login) {
    const call = (path, body) => fetch(`http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/${path}?key=fake`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer owner' }, body: JSON.stringify(body) }).then((r) => r.json());
    const upd = await call('accounts:update', { localId: login.id, password: NEW.password });
    if (upd.error) await call('accounts:signUp', { localId: login.id, email: NEW.email, password: NEW.password });
  }  const hire = await H.openApp({ creds: NEW });
  const hireBtn = hire.page.locator('[data-testid="wfh-checkin-btn"]');
  // a first-ever login can be slow: wait for the dashboard, and give it one reload before judging
  for (let i = 0; i < 2 && !(await hireBtn.count()); i++) {
    await hireBtn.first().waitFor({ timeout: 25000 }).catch(() => {});
    if (!(await hireBtn.count()) && i === 0) await hire.page.reload({ waitUntil: 'domcontentloaded' });
  }
  if ((await hireBtn.count()) === 0) { const errs = []; hire.page.on('pageerror', (e) => errs.push(e.message.slice(0, 160))); hire.page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text().slice(0, 160)); }); await hire.page.reload({ waitUntil: 'domcontentloaded' }); await hire.page.waitForTimeout(9000); console.log('HIRE ERRORS:', errs.slice(0, 5).join(' || ')); console.log('HIRE PAGE:', page_text = (await hire.page.innerText('body')).replace(/s+/g, ' ').slice(0, 240), '| url', hire.page.url()); }
  H.check('the new hire can log in with the standard password and sees WFH Check In', (await hireBtn.count()) > 0, hire.page.url() + ' | ' + (await hire.page.innerText('body')).replace(/\s+/g, ' ').slice(0, 160));
  if (await hireBtn.count()) {
    await hireBtn.click(); await hire.page.waitForTimeout(9000);
    let hr = (await H.readAttendance(today)).find((x) => /farhan/i.test(`${x.employeeName || ''}${x.userName || ''}`)) || {};
    H.check('their WFH check-in is a work-from-home record', hr.isWFH === true && !!hr.checkInTimeMs, `isWFH=${hr.isWFH}`);
    hire.page.on('dialog', (d) => d.accept());
    await hire.page.locator('[data-testid="wfh-checkout-btn"]').first().click(); await hire.page.waitForTimeout(7000);
    hr = (await H.readAttendance(today)).find((x) => /farhan/i.test(`${x.employeeName || ''}${x.userName || ''}`)) || {};
    H.check('their check-out is saved', !!hr.checkOutTimeMs);
    await H.go(adm.page, '/hrms/attendance', 8000);
    H.check('HR sees the new hire in the attendance list for today', /Farhan Siddiqui/.test(await adm.page.innerText('body')));
  }
  await hire.browser.close();
  // leave nothing behind for the next suite (the seeder does not remove extra documents)
  if (login) await deleteDoc(doc(fs, 'users', login.id)).catch(() => {});
  for (const r of await H.readAttendance(today)) if (/farhan/i.test(`${r.employeeName || ''}${r.userName || ''}`)) await deleteDoc(doc(fs, 'attendance', today, 'records', r.id));
  for (const r of hrmsRows) await deleteDoc(doc(fs, 'hrms_employees', r.id)).catch(() => {});

  await emp.browser.close(); await adm.browser.close();
  await updateDoc(doc(fs, 'users', habiba.id), { allowWFH: false }).catch(() => {});
  process.exit(H.summary('wfh') ? 0 : 1);
})().catch((e) => { console.error(e); process.exit(1); });
