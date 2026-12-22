/**
 * Grey-box harness: drive the UI, then assert what actually landed in Firestore.
 *
 * Every bug this project has produced has the same shape — the button works,
 * the screen updates, and nothing is saved. A pixel-only test passes all of
 * them. So each check here does the action through the real UI and then reads
 * the database back independently.
 *
 * Emulator only. `db()` refuses to connect to anything that is not localhost,
 * so a misconfigured run fails loudly instead of touching client data.
 */
const { chromium, firefox, webkit, devices } = require('playwright');
const { initializeApp } = require('firebase/app');
const { initializeFirestore, connectFirestoreEmulator, collection, doc,
  getDoc, getDocs, query, where } = require('firebase/firestore');
const { setDoc, deleteDoc } = require('firebase/firestore');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
const { getApp } = require('firebase/app');
const { getFunctions, connectFunctionsEmulator, httpsCallable } = require('firebase/functions');
const { execFileSync } = require('child_process');
const path = require('path');

const APP_URL = process.env.GREYBOX_URL || 'http://localhost:3001';
const EMU_FS = '127.0.0.1';
const EMU_FS_PORT = 8080;

const ADMIN = { email: 'admin@ambrits.test', password: 'TestAdmin123!' };
const EMPLOYEE = { email: 'habiba@ambrits.test', password: 'TestEmp123!' };

let _db = null;
async function db() {
  if (_db) return _db;
  if (!/^(127\.0\.0\.1|localhost)$/.test(EMU_FS)) throw new Error('Refusing: not a local emulator');
  const app = initializeApp({ projectId: 'ambrits-attendance', apiKey: 'emu', appId: '1:1:web:1' }, 'greybox');
  const auth = getAuth(app);
  connectAuthEmulator(auth, `http://${EMU_FS}:9099`, { disableWarnings: true });
  const fs = initializeFirestore(app, {});
  connectFirestoreEmulator(fs, EMU_FS, EMU_FS_PORT);
  await signInWithEmailAndPassword(auth, ADMIN.email, ADMIN.password);
  _db = fs;
  return fs;
}

// ── Firestore readers ────────────────────────────────────────────────────
const readDoc = async (col, id) => {
  const s = await getDoc(doc(await db(), col, id));
  return s.exists() ? { id: s.id, ...s.data() } : null;
};
const readAll = async (col) => {
  const s = await getDocs(collection(await db(), col));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
};
const readWhere = async (col, field, op, val) => {
  const s = await getDocs(query(collection(await db(), col), where(field, op, val)));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
};
const readAttendance = async (dateKey) => {
  const s = await getDocs(collection(await db(), 'attendance', dateKey, 'records'));
  return s.docs.map(d => ({ id: d.id, ...d.data() }));
};

// ── Browser ──────────────────────────────────────────────────────────────
// What onUserCreatedSyncToRTDB / onUserSyncToRTDB do in production: every staff login has an RTDB entry, and database.rules.json
// gives chat only to those. That trigger lives in the default functions codebase, which this stack does not run.
async function mirrorUsersToRtdb() {
  const entries = Object.fromEntries((await readAll('users')).map(({ id, role, name, photoURL }) => [id, { role: role || 'employee', name: name || '', photoURL: photoURL || '' }]));
  await fetch('http://127.0.0.1:9000/users.json?ns=ambrits-attendance-default-rtdb', { method: 'PUT', headers: { Authorization: 'Bearer owner' }, body: JSON.stringify(entries) });
}

async function openApp({ as = 'admin', creds = null } = {}) {
  await mirrorUsersToRtdb();
  // GREYBOX_BROWSER=firefox|webkit and GREYBOX_DEVICE="Pixel 7"|"iPhone 13" rerun a suite in another engine / phone screen.
  const browser = await ({ chromium, firefox, webkit })[process.env.GREYBOX_BROWSER || 'chromium'].launch();
  const ctx = await browser.newContext({ ...devices[process.env.GREYBOX_DEVICE || ''], serviceWorkers: 'block' });
  // The payroll sheet opens in its 8-column Summary view; the edit suites need every editable box, so they start in "All columns".
  await ctx.addInitScript(() => { try { localStorage.setItem('hrms_pay_cols', 'all'); } catch { /* storage blocked */ } });
  const page = await ctx.newPage();
  const leaks = [];
  page.on('request', r => {
    const u = r.url();
    if (/ambrits-attendance/.test(u) && /googleapis|firebaseio/.test(u)) leaks.push(u.slice(0, 90));
  });

  const who = creds || (as === 'admin' ? ADMIN : EMPLOYEE);
  await page.goto(APP_URL + '/', { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForTimeout(3500);
  const body = await page.innerText('body');
  if (/Sign In|Email or Employee/i.test(body)) {
    await page.fill('input[placeholder*="mail" i], input[type="text"]', who.email);
    await page.fill('input[type="password"]', who.password);
    await page.click('button[type="submit"]');
    await page.waitForTimeout(8000);
  }
  return { browser, page, leaks };
}

const go = async (page, path, settle = 6000) => {
  // On a slow machine the post-login redirect can still be in flight and
  // cancel this navigation. Retry once; any other error still fails the suite.
  await page.goto(APP_URL + path, { waitUntil: 'domcontentloaded' }).catch(async (e) => {
    if (!/interrupted by another navigation/.test(e.message)) throw e;
    await page.waitForTimeout(3000);
    await page.goto(APP_URL + path, { waitUntil: 'domcontentloaded' });
  });
  await page.waitForTimeout(settle);
};

/**
 * Reset the emulator to the seeded baseline. Tests mutate salaries and create
 * documents, so a suite that does not reset is only correct the first time it
 * runs — and a test that passes only on a clean machine is worse than no test.
 */
function reseed() {
  const root = path.resolve(__dirname, '..', '..', '..');
  execFileSync('node', [path.join(root, 'scripts', 'seed_emulator.cjs'), '--emulator'],
    { cwd: root, stdio: 'pipe' });
}

// ── Hiring gates ─────────────────────────────────────────────────────────
// Stage moves need the server-checked password, so these suites need the Functions emulator (see hiring-e2e.cjs).
const STAGE_PW = 'Stage-Pass-E2e-9';
const PAY_PW = 'Pay-Pass-E2e-9';
let _fns = null;
async function callFn(name, data) {
  await db();
  if (!_fns) { _fns = getFunctions(getApp('greybox')); connectFunctionsEmulator(_fns, EMU_FS, 5001); }
  return httpsCallable(_fns, name)(data);
}
const setStagePassword = () => callFn('setAtsStagePassword', { newPassword: STAGE_PW });
const setPayrollPassword = () => callFn('setPayrollPassword', { newPassword: PAY_PW });
const confirmCashPayment = async (page) => {
  await page.locator('[data-testid="pay-mode-cash"]').check();
  await page.fill('[data-testid="pay-password"]', PAY_PW);
  await page.click('[data-testid="pay-confirm"]');
  await page.waitForSelector('[data-testid="pay-dialog"]', { state: 'detached', timeout: 40000 });
};
// The popup a stage move opens must be usable even when it was opened from the application popup.
const isOnTop = (loc) => loc.evaluate((i) => {
  const r = i.getBoundingClientRect();
  return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) === i;
});
const stagePopupOnTop = (page) => isOnTop(page.locator('input[placeholder="Enter authorization password"]'));
// Mail is hiring-e2e's subject; here it is unticked so nothing depends on an SMTP server.
const confirmStageMove = async (page) => {
  const box = page.locator('input[placeholder="Enter authorization password"]');
  await box.fill(STAGE_PW);
  const mail = page.locator('[data-testid="mail-send"]');
  if (await mail.count()) await mail.uncheck();
  await page.click('button:has-text("Confirm Move")');
  await box.waitFor({ state: 'detached', timeout: 30000 });
};
// Interview and Offer open their own popup after the password; the move is saved only when that is submitted.
const finishStageMove = async (page, stage) => {
  await confirmStageMove(page);
  if (stage !== 'Interview' && stage !== 'Offer') return;
  const dlg = page.locator('.hrms-modal-overlay').last();
  await dlg.locator('input[type="date"]').first().waitFor({ timeout: 15000 });
  if (stage === 'Offer') { const pay = dlg.locator('input').first(); if (!(await pay.inputValue())) await pay.fill('30000'); }
  await dlg.locator('input[type="date"]').first().fill(dateKeyBack(-5));
  await dlg.locator('button[type="submit"]').click();
};
// Hiring screen (Dec 2026 layout): a card shows one next-step button; Move back, No reply, Reject and, at Interview, Move to Selected sit in its ⋯ menu.
const rowMenu = async (row, item) => { await row.locator('.ats-menu-btn').click(); await item(row.locator('[role="menuitem"]')).click(); };
const cardAction = async (card, title) => {
  await card.waitFor({ timeout: 30000 });
  const shown = card.locator(`button[title^="${title}"]`);
  return (await shown.count()) ? shown.click() : rowMenu(card, () => card.locator(`[role="menuitem"][title^="${title}"]`));
};
const jobAction = (row, label) => rowMenu(row, (items) => items.filter({ hasText: label }));
const toPipeline = (page) => page.locator('[data-testid="view-pipeline"]').click();
const hiringSection = (page, key) => page.locator(`[data-testid="hiring-${key}"]`).click(); // candidates | interviews | forms
const confirmRejection = async (page, reason = 'Greybox: not a fit') => {
  await page.fill('#rejection-reason-input', reason);
  await page.click('button:has-text("Confirm Rejection")');
};

// ── Reporting ────────────────────────────────────────────────────────────
const results = [];
function check(name, passed, detail = '') {
  results.push({ name, passed, detail });
  console.log(`${passed ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  return passed;
}
function summary(label) {
  const failed = results.filter(r => !r.passed);
  console.log(`\n=== ${label}: ${results.length - failed.length}/${results.length} passed ===`);
  failed.forEach(f => console.log(`  FAILED: ${f.name} — ${f.detail}`));
  return failed.length === 0;
}

// LOCAL date, matching the app's date-fns format(new Date(),'yyyy-MM-dd') and
// the seeder. toISOString() is UTC, which is still yesterday until 05:30 IST —
// assertions then read a date nothing was seeded under.
const localKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const todayKey = () => localKey(new Date());
const dateKeyBack = (n) => { const d = new Date(); d.setDate(d.getDate() - n); return localKey(d); };
// Waits for the locator to show the text instead of sleeping a fixed time; false if it never does.
const sees = (loc, re, ms = 15000) => loc.filter({ hasText: re }).first().waitFor({ timeout: ms }).then(() => true, () => false);

module.exports = {
  sees, openApp, go, db, readDoc, readAll, readWhere, readAttendance, reseed,
  setStagePassword, setPayrollPassword, PAY_PW, confirmCashPayment, isOnTop, stagePopupOnTop, confirmStageMove, finishStageMove, confirmRejection, cardAction, jobAction, toPipeline, hiringSection, check, summary, results, todayKey, dateKeyBack, APP_URL, ADMIN, EMPLOYEE,
};
