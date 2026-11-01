/**
 * The real scheduled midnight job against the Firestore emulator. A biometric checkout scan leaves workStatus 'working', so the
 * job sees that record too: it must close it without touching the scan, and must not tell anyone they forgot to check out.
 */
process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
process.env.GCLOUD_PROJECT = 'demo-hrms';

const { scheduledMidnightAutoCheckout } = require('../functions/index.js');
// functions/ has its own firebase-admin; the repo root's is another major version.
const admin = require('../functions/node_modules/firebase-admin');
if (!admin.apps.length) admin.initializeApp({ projectId: 'demo-hrms' });

const pad = (n) => String(n).padStart(2, '0');
const now = new Date();
const TODAY = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`; // the job's own date key
const IN = new Date(`${TODAY}T09:00:00+05:30`).getTime();
const OUT = new Date(`${TODAY}T16:30:00+05:30`).getTime();

const db = () => admin.firestore();
const rec = (id) => db().doc(`attendance/${TODAY}/records/${id}`);
const count = async (coll, id) => (await db().collection(coll).where('userId', '==', id).get()).size;

beforeEach(async () => {
  await rec('SCANNED').set({
    userId: 'SCANNED', employeeName: 'Scan', date: TODAY, workStatus: 'working', status: 'present',
    checkInTime: new Date(IN).toISOString(), checkInTimeMs: IN,
    checkOutTime: new Date(OUT).toISOString(), checkOutTimeMs: OUT, lastScanTime: new Date(OUT).toISOString(),
    grossHours: 7.5, breakHours: 0, totalHours: 7.5,
  });
  await rec('FORGOT').set({
    userId: 'FORGOT', employeeName: 'Open', date: TODAY, workStatus: 'working', status: 'present',
    checkInTime: new Date(IN).toISOString(), checkInTimeMs: IN, checkOutTime: null, checkOutTimeMs: null,
  });
  await scheduledMidnightAutoCheckout.run({});
});

afterEach(async () => {
  await Promise.all([rec('SCANNED').delete(), rec('FORGOT').delete()]);
  for (const coll of ['adminAlerts', 'notifications']) {
    const snap = await db().collection(coll).where('date', '==', TODAY).get();
    await Promise.all(snap.docs.map((d) => d.ref.delete()));
  }
});

test('a real checkout scan survives: same time and hours, no system flag, nobody told they forgot', async () => {
  const d = (await rec('SCANNED').get()).data();
  expect(d.checkOutTimeMs).toBe(OUT);
  expect(d.totalHours).toBe(7.5);
  expect(d.grossHours).toBe(7.5);
  expect(d.workStatus).toBe('checked_out');
  expect(d.autoCheckedOut).toBeUndefined();
  expect(d.autoCloseReason).toBeUndefined();
  expect(await count('adminAlerts', 'SCANNED')).toBe(0);
  expect(await count('notifications', 'SCANNED')).toBe(0);
});

test('a day with no checkout is still closed at 23:59, flagged, and HR and the employee are told', async () => {
  const d = (await rec('FORGOT').get()).data();
  expect(d.checkOutTimeMs).toBe(new Date(`${TODAY}T23:59:59+05:30`).getTime());
  expect(d.workStatus).toBe('checked_out');
  expect(d.autoCheckedOut).toBe(true);
  expect(await count('adminAlerts', 'FORGOT')).toBe(1);
  expect(await count('notifications', 'FORGOT')).toBe(1);
});
