/**
 * In-app notification bell, end to end across TWO real sessions.
 *
 * Deliberately drives the real UI rather than writing leaveRequests with
 * addDoc() like the other suites do: notify() is called from inside
 * addLeaveRequest()/updateLeaveRequestStatus(), so a direct SDK write would
 * create the leave and fire no notification at all — the suite would pass
 * while the feature did nothing.
 *
 * Reads are asserted under the token that owns them: HR-inbox docs with the
 * admin handle, Habiba's with hers. The rules refuse admin a read of a staff
 * member's notification on purpose, so there is no shortcut here.
 */
const H = require('./harness.cjs');
const { initializeApp } = require('firebase/app');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const {
  initializeFirestore, connectFirestoreEmulator, collection, getDocs, query, where,
} = require('firebase/firestore');

async function employeeDb() {
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' }, 'greybox-notif');
  const auth = getAuth(app);
  connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, '127.0.0.1', 8080);
  await signInWithEmailAndPassword(auth, H.EMPLOYEE.email, H.EMPLOYEE.password);
  return fs;
}

const notesFor = async (fsHandle, recipient) => {
  const snap = await getDocs(query(collection(fsHandle, 'hrms_notifications'), where('employeeId', '==', recipient)));
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
};

const bellCount = async (page) => {
  const badge = page.locator('[data-testid="notification-count"]');
  return (await badge.count()) ? Number((await badge.first().innerText()).replace(/\D/g, '')) || 0 : 0;
};

const openBell = async (page) => {
  await page.locator('[data-testid="notification-bell"]').first().click();
  await page.waitForTimeout(1500);
};

(async () => {
  H.reseed();
  const admin = await H.db();
  const empFs = await employeeDb();

  H.check('no notifications exist before anything happens',
    (await notesFor(admin, 'HR')).length === 0);

  // ── 1. Habiba files leave through the real ESS modal ───────────────────
  const emp = await H.openApp({ as: 'employee' });
  await H.go(emp.page, '/hrms/portal/leaves', 9000); // the employee leave page (ESS no longer carries the button)

  H.check('her bell starts empty', (await bellCount(emp.page)) === 0);

  // The leave page now carries the form inline (heading "Apply for Faculty Leave"); an older build opened it from a button.
  const opener = emp.page.locator('button:has-text("Apply for Leave")');
  if (await opener.count()) await opener.first().click();
  await emp.page.waitForTimeout(2000);
  // LeaveApplyModal is fully inline-styled — no class to scope to, and ESS
  // has a second date/submit pair behind it (the helpdesk form). Scope to the
  // form that owns the submit button instead.
  // The employee leave page's own form: type select, two dates, a reason, one submit button.
  const modal = emp.page.locator('form:has(input[type="date"])').first();
  const sick = await modal.locator('select option').evaluateAll((os) => os.find((o) => /sick/i.test(o.textContent))?.value);
  if (sick) await modal.locator('select').first().selectOption(sick);
  const dates = modal.locator('input[type="date"]');
  await dates.nth(0).fill('2026-12-22');
  await dates.nth(1).fill('2026-12-23');
  await modal.locator('textarea, input[type="text"]').first().fill('Greybox: seasonal flu');
  await emp.page.waitForTimeout(1500);

  const submit = modal.locator('button[type="submit"]').first();
  H.check('submit enables once real dates are chosen', await submit.isEnabled());  await submit.click();
  await emp.page.waitForTimeout(7000);

  // The seed already contains one pending leave for AMB-001 (LV-DEMO-01, for the Requests screen); count only the new one.
  const filed = (await getDocs(query(collection(admin, 'leaveRequests'), where('employeeId', '==', 'AMB-001')))).docs.filter((d) => d.id !== 'LV-DEMO-01');
  H.check('the leave request reached Firestore', filed.length === 1, `${filed.length} rows`);
  const leaveId = filed[0]?.id;

  // ── 2. HR is told, without anyone refreshing ───────────────────────────
  const hrNotes = (await notesFor(admin, 'HR')).filter((n) => n.type === 'leave'); // other events (new applicants, helpdesk) also write to the HR inbox
  H.check('filing leave notifies the HR inbox', hrNotes.length === 1, `${hrNotes.length} notes`);
  H.check('the HR notification names the employee and the leave',
    /Habiba/.test(hrNotes[0]?.body || ''), hrNotes[0]?.body);
  H.check('it is created unread', hrNotes[0]?.read === false);
  H.check('an employee cannot read her own HR-inbox notification',
    (await notesFor(empFs, 'HR').catch(() => 'denied')) === 'denied');

  // ── 3. The admin's bell shows it live ──────────────────────────────────
  const adm = await H.openApp({ as: 'admin' });
  await H.go(adm.page, '/hrms/leave', 9000);
  H.check('HR bell shows an unread count', (await bellCount(adm.page)) >= 1);
  await openBell(adm.page);
  H.check('the HR bell panel lists the new leave request',
    /New leave request/i.test(await adm.page.innerText('body')));
  await adm.page.keyboard.press('Escape');

  // ── 4. HR approves through the real two-tier flow ──────────────────────
  const row = adm.page.locator(`[data-testid="leave-request-${leaveId}"]`);
  for (const label of ['Approve (Tier 1)', 'Approve (Final)']) {
    const btn = row.locator(`button:has-text("${label}")`);
    if (await btn.count()) {
      await btn.first().click();
      await adm.page.waitForTimeout(7000);
    }
    await H.go(adm.page, '/hrms/leave', 7000);
  }

  let mine = await notesFor(empFs, 'AMB-001');
  H.check('the final approval notifies the employee', mine.length === 1, `${mine.length} notes`);
  H.check('the message says approved, not just "updated"',
    /approved/i.test(mine[0]?.title || ''), mine[0]?.title);
  H.check('tier-1 alone did not notify her twice', mine.length === 1);

  // ── 5. Her bell updates live, and clicking marks it read ───────────────
  await emp.page.waitForTimeout(4000);
  H.check('her bell lights up without a reload', (await bellCount(emp.page)) >= 1);
  await openBell(emp.page);
  H.check('her panel shows the approval',
    /Leave approved/i.test(await emp.page.innerText('body')));

  const mine0Id = mine[0].id;
  await emp.page.locator(`[data-testid="notification-${mine0Id}"]`).first().click();
  await emp.page.waitForTimeout(4000);
  mine = await notesFor(empFs, 'AMB-001');
  H.check('opening a notification removes it from Firestore', !mine.some((x) => x.id === mine0Id));

  await emp.page.waitForTimeout(1500);
  H.check('the badge clears once opened', (await bellCount(emp.page)) === 0);
  H.check('the opened notification is gone from the panel', (await emp.page.locator(`[data-testid="notification-${mine0Id}"]`).count()) === 0);

  H.check('no traffic reached the client production project',
    emp.leaks.length === 0 && adm.leaks.length === 0,
    (emp.leaks[0] || adm.leaks[0] || ''));

  await emp.browser.close();
  await adm.browser.close();
  process.exit(H.summary('NOTIFICATIONS') ? 0 : 1); // open Firestore listeners would keep node alive and hang a run queue
})();
