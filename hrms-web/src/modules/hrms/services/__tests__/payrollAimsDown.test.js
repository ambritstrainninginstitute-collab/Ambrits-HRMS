// [regression] Review I1/I2 against the real adapter on an in-memory Firestore and a fake aimsData callable.
// I1: AIMS down must mark AIMS-linked rows "incentives unknown", never pay a silent 0. I2: archiving never overwrites a payslip.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { store, call } = vi.hoisted(() => ({ store: new Map(), call: vi.fn() }));
vi.mock('../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: null }, storage: {}, functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: () => call }));
vi.mock('../../../../services/AttendanceService', () => ({ default: { getRecordsInRange: async () => ({}), getRecordsForPay: async () => ({}) } }));
vi.mock('../../../../services/SettingsService', () => ({ default: { getSettingsForUser: () => ({ startHour: 9, endHour: 18 }), isEmployeeWorkingOnDate: () => true, _resolveKnownStaffSchedule: () => null } }));
vi.mock('firebase/firestore', async (orig) => {
  const snap = (path, v) => ({ id: path.split('/').pop(), exists: () => v !== undefined, data: () => v });
  const docsOf = (col, clauses = []) => [...store].filter(([k]) => k.startsWith(`${col}/`) && !k.slice(col.length + 1).includes('/'))
    .filter(([, v]) => clauses.every(({ f, op, val }) => (op === 'in' ? val.includes(v[f]) : v[f] === val)))
    .map(([k, v]) => snap(k, v));
  return {
    ...(await orig()),
    collection: (_fs, col) => ({ col }),
    query: (q, ...clauses) => ({ col: q.col, clauses }),
    where: (f, op, val) => ({ f, op, val }),
    doc: (_fs, col, id) => ({ path: `${col}/${id}` }),
    getDocs: async (q) => { const docs = docsOf(q.col, q.clauses); return { docs, empty: !docs.length, size: docs.length, forEach: (fn) => docs.forEach(fn) }; },
    getDocsFromServer: async (q) => { const docs = docsOf(q.col, q.clauses); return { docs, empty: !docs.length, size: docs.length, forEach: (fn) => docs.forEach(fn) }; },
    getDoc: async (r) => snap(r.path, store.get(r.path)),
    setDoc: async (r, d) => { store.set(r.path, d); },
    runTransaction: async (_fs, fn) => fn({
      get: async (r) => snap(r.path, store.get(r.path)),
      set: (r, d) => { store.set(r.path, d); }, update: (r, d) => { store.set(r.path, { ...store.get(r.path), ...d }); }, delete: (r) => { store.delete(r.path); },
    }),
    serverTimestamp: () => 'TS',
  };
});
import { db } from '../HrmsFirestoreAdapter';
import { invalidateAimsCache } from '../AimsAdapter';

const users = {
  'users/u-asha': { name: 'Asha Rao', email: 'asha@x.com', employeeId: 'AMB-077', designation: 'Admission Counsellor', role: 'employee', baseSalary: 20000, salaryDay: 19 },
  'users/u-tom': { name: 'Tom Trainer', email: 'tom@x.com', employeeId: 'AMB-090', designation: 'PTE Trainer', role: 'employee', baseSalary: 15000, salaryDay: 19 },
};
const AIMS = { users: [{ id: 'a1', name: 'Asha Rao', email: 'asha@x.com', employeeId: 'AMB-077' }], students: [{ id: 's1', counselorId: 'a1', track: 'Regular', startDate: '2026-10-05' }], incentives: [] };
const rowOf = (rows, id) => rows.find((r) => r.employeeId === id);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 20)); // salary day 19 -> the cycle owed is 19 Sep - 18 Oct
  sessionStorage.setItem('ambrits_profile_cache', JSON.stringify({ role: 'admin', email: 'hr@x.com' })); // the portal only asks AIMS for a login the server would allow
  store.clear(); Object.entries(users).forEach(([k, v]) => store.set(k, v));
  invalidateAimsCache(); call.mockReset();
  vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => { sessionStorage.removeItem('ambrits_profile_cache'); vi.useRealTimers(); vi.restoreAllMocks(); });

describe('I1: payroll when aimsData fails', () => {
  it('AIMS up: counselor incentive counted, nobody flagged', async () => {
    call.mockResolvedValue({ data: AIMS });
    const rows = await db.getPayrollRecords();
    expect(rowOf(rows, 'AMB-077')).toMatchObject({ customIncentive: 200, aimsUnavailable: false });
    expect(rowOf(rows, 'AMB-090').aimsUnavailable).toBe(false);
  });

  it('AIMS down: AIMS-linked counselor flagged (incentive unknown), trainer stays payable', async () => {
    call.mockRejectedValue(Object.assign(new Error('x'), { code: 'functions/unavailable' }));
    const rows = await db.getPayrollRecords();
    expect(rowOf(rows, 'AMB-077').aimsUnavailable).toBe(true);
    expect(rowOf(rows, 'AMB-090').aimsUnavailable).toBe(false);
  });

  it('AIMS down but the incentive is saved on the payroll doc (frozen when paid): known, not flagged', async () => {
    vi.setSystemTime(new Date(2026, 9, 15)); // that cycle is still the row
    store.set('hrms_payroll/pay-AMB-077', { employeeId: 'AMB-077', cycle: 'Current Cycle', cycleStartDate: '2026-09-19', cycleEndDate: '2026-10-18', status: 'Paid', paidDate: '2026-10-20', customIncentive: 700, netSalary: 20700 });
    call.mockRejectedValue(new Error('down'));
    const r = rowOf(await db.getPayrollRecords(), 'AMB-077');
    expect(r).toMatchObject({ aimsUnavailable: false, customIncentive: 700 });
  });
});

describe('I2: archive never overwrites a paid payslip', () => {
  const payload = { employeeId: 'AMB-077', name: 'Asha', cycleEndDate: '2026-10-18', netPay: 20000, paidDate: '2026-10-20' };
  it('createOnly keeps the payslip the payment wrote, and creates a missing one', async () => {
    store.set('hrms_payslips/AMB-077_2026-10', { netPay: 19000, paidAt: 'TS' });
    expect((await db.savePayslip(payload, { createOnly: true })).created).toBe(false);
    expect(store.get('hrms_payslips/AMB-077_2026-10')).toEqual({ netPay: 19000, paidAt: 'TS' });
    store.delete('hrms_payslips/AMB-077_2026-10');
    expect((await db.savePayslip(payload, { createOnly: true })).created).toBe(true);
    expect(store.get('hrms_payslips/AMB-077_2026-10').netPay).toBe(20000);
  });
});
