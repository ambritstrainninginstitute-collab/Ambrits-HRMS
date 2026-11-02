/**
 * Counts Firestore documents the browser receives per page, by collection, with N fake staff: node read-count.cjs 500
 * Firestore bills one read per document returned, so this is the read count, less a small undercount for queries that return
 * nothing (billed one read each). Other users, other tabs and other screens all share the daily allowance on top of this.
 * Emulator only, fake data. Needs the emulators (without Functions: a trigger per seeded record is too slow) and vite on :3001. Restart them afterwards: the fake staff stay.
 */
process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
const H = require('./harness.cjs');
const admin = require('../../../functions/node_modules/firebase-admin');
admin.initializeApp({ projectId: 'ambrits-attendance' }, 'seed-reads');
const adb = admin.app('seed-reads').firestore();

const STAFF = Number(process.argv[2] || 500);
const DAYS = 60;

async function seed() {
  const writer = adb.bulkWriter({ throttling: { initialOpsPerSecond: 200, maxOpsPerSecond: 300 } });
  writer.onWriteError((e) => e.failedAttempts < 8); // a busy emulator times out on a large seed; a retry is enough
  for (let i = 0; i < STAFF; i++) {
    const employeeId = `FAKE-${String(i).padStart(4, '0')}`;
    const uid = `fake-uid-${i}`;
    const person = { employeeId, name: `Fake Person ${i}`, email: `fake${i}@ambrits.test`, role: 'employee', status: 'Active', baseSalary: 20000, salaryDay: 10, joiningDate: '2025-01-01' };
    writer.set(adb.doc(`users/${uid}`), person);
    writer.set(adb.doc(`hrms_employees/${employeeId}`), person);
    for (let back = 0; back <= DAYS; back++) {
      const date = H.dateKeyBack(back);
      writer.set(adb.doc(`attendance/${date}/records/${employeeId}`), { userId: uid, employeeId, employeeName: person.name, date, status: 'present', workStatus: 'offline', checkInTime: `${date}T09:00:00+05:30`, checkInTimeMs: Date.parse(`${date}T09:00:00+05:30`), checkOutTime: `${date}T18:00:00+05:30`, checkOutTimeMs: Date.parse(`${date}T18:00:00+05:30`), totalHours: 9 });
    }
  }
  writer.set(adb.doc('config/attendanceChanges'), { live: true });
  await writer.close();
}

(async () => {
  if (!process.env.READ_COUNT_NO_SEED) { H.reseed(); await seed(); } // set it to count again on the same fake staff
  const { browser, page } = await H.openApp({ as: 'admin' });
  let byCollection = {};
  // The browser's network log drops large bodies by default, which silently undercounts at 500 staff: give it room, and report any lost body.
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Network.enable', { maxTotalBufferSize: 1024 * 1024 * 1024, maxResourceBufferSize: 512 * 1024 * 1024 });
  let lostBodies = 0;
  page.on('response', async (r) => {
    if (!/Firestore\/Listen\/channel/.test(r.url()) || r.request().method() !== 'GET') return;
    const body = await r.text().catch(() => { lostBodies++; return ''; });
    for (const m of body.matchAll(/"documentChange":\s*\{\s*"document":\s*\{\s*"name":\s*"[^"]*\/documents\/([^/"]+)/g)) byCollection[m[1]] = (byCollection[m[1]] || 0) + 1;
  });
  const total = () => Object.values(byCollection).reduce((a, b) => a + b, 0);
  // Long reads arrive in big late chunks: settled means no new document for 40 seconds.
  const settle = async () => {
    let last = -1;
    let still = 0;
    for (let i = 0; i < 120 && still < 8; i++) { await page.waitForTimeout(5000); still = total() === last ? still + 1 : 0; last = total(); }
  };
  // The sheet shows rows only once the whole read has finished, however long that takes at this size.
  const rowsShown = () => page.getByText(/Fake Person \d+/).first().waitFor({ timeout: 20 * 60000 });
  const measure = async (label, path) => {
    byCollection = {};
    await page.goto(H.APP_URL + path, { waitUntil: 'domcontentloaded' });
    if (path === '/hrms/payroll') await rowsShown();
    await settle();
    const parts = Object.entries(byCollection).sort((a, b) => b[1] - a[1]).map(([c, n]) => `${c} ${n}`).join(', ');
    console.log(`READS ${STAFF} staff | ${label}: ${total()} (${parts})${lostBodies ? ` LOST BODIES ${lostBodies}` : ''}`);
    lostBodies = 0;
    return total();
  };
  // Sign-in lands on a page that loads payroll. Let a read finish, or it goes on storing copies, then drop them so the first count is really cold.
  await page.goto(`${H.APP_URL}/hrms/payroll`, { waitUntil: 'domcontentloaded' });
  await rowsShown();
  await page.evaluate(() => new Promise((res) => { const d = indexedDB.deleteDatabase('ambrits_pay_days'); d.onsuccess = d.onerror = () => res(); }));
  await measure('payroll, first open in this browser', '/hrms/payroll');
  await measure('payroll, page reopened', '/hrms/payroll');
  await measure('attendance page', '/hrms/attendance');
  await measure('dashboard', '/hrms');
  await browser.close();
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
