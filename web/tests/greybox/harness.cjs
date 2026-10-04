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
const { chromium } = require('playwright');
const { initializeApp } = require('firebase/app');
const { initializeFirestore, connectFirestoreEmulator, collection, doc,
  getDoc, getDocs, query, where } = require('firebase/firestore');
const { setDoc, deleteDoc } = require('firebase/firestore');
const { getAuth, connectAuthEmulator, signInWithEmailAndPassword } = require('firebase/auth');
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
async function openApp({ as = 'admin', creds = null } = {}) {
  const browser = await chromium.launch();
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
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

module.exports = {
  openApp, go, db, readDoc, readAll, readWhere, readAttendance, reseed,
  check, summary, results, todayKey, dateKeyBack, APP_URL, ADMIN, EMPLOYEE,
};
