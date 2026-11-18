// [money] The whole path on the real adapter with an in-memory Firestore: attendance + leave -> row -> Mark Paid -> Undo.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import portalSource from '../../HrmsAdminPortal.jsx?raw';

const { store, attendance, deleted, invalidateDate, ownFresh, dayFresh, leaveDown } = vi.hoisted(() => ({ store: new Map(), attendance: vi.fn(), deleted: [], invalidateDate: vi.fn(), ownFresh: vi.fn(), dayFresh: vi.fn(), leaveDown: { on: false } }));
vi.mock('../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: null }, storage: {}, functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: () => async () => ({ data: { users: [], students: [], incentives: [] } }) }));
vi.mock('firebase/storage', () => ({ ref: (_s, path) => ({ path }), uploadBytes: async () => ({}), getDownloadURL: async () => 'url', deleteObject: async (r) => { deleted.push(r.path); }, getStorage: () => ({}) }));
vi.mock('../../../../services/AttendanceService', () => ({ default: { getRecordsForPay: (s, e) => attendance(s, e), getRecordsInRange: (s, e) => attendance(s, e), invalidateDate, readOwnRecordsFresh: (...a) => ownFresh(...a), readDayFresh: (...a) => dayFresh(...a) } }));
vi.mock('../../../../services/SettingsService', () => ({ default: {
  getSettingsForUser: () => ({ startHour: 9, endHour: 18 }),
  isEmployeeWorkingOnDate: (_e, d) => d.getDay() !== 0,
  _resolveKnownStaffSchedule: () => null,
} }));
vi.mock('firebase/firestore', async (orig) => {
  const snap = (path, v) => ({ id: path.split('/').pop(), exists: () => v !== undefined, data: () => v });
  const docsOf = (col, clauses = []) => [...store].filter(([k]) => k.startsWith(`${col}/`) && !k.slice(col.length + 1).includes('/'))
    .filter(([, v]) => clauses.every((c) => (c.or || [c]).some(({ f, op, val }) => (op === 'in' ? val.includes(v[f]) : v[f] === val))))
    .map(([k, v]) => snap(k, v));
  const read = async (q) => { if (leaveDown.on && q.col === 'leaveRequests') throw new Error('leave offline'); const docs = docsOf(q.col, q.clauses); return { docs, empty: !docs.length, size: docs.length, forEach: (fn) => docs.forEach(fn) }; };
  const put = (r, d, o) => { store.set(r.path, o?.merge ? { ...store.get(r.path), ...d } : d); };
  return {
    ...(await orig()),
    collection: (_fs, col) => ({ col }),
    query: (q, ...clauses) => ({ col: q.col, clauses }),
    where: (f, op, val) => ({ f, op, val }),
    or: (...filters) => ({ or: filters }),
    doc: (_fs, col, id) => ({ path: `${col}/${id}` }),
    getDocs: read,
    getDocsFromServer: read,
    getDoc: async (r) => snap(r.path, store.get(r.path)),
    setDoc: async (r, d, o) => put(r, d, o),
    addDoc: async () => ({ id: 'x' }),
    runTransaction: async (_fs, fn) => fn({
      get: async (r) => snap(r.path, store.get(r.path)),
      set: put, update: (r, d) => { store.set(r.path, { ...store.get(r.path), ...d }); }, delete: (r) => { store.delete(r.path); },
    }),
    serverTimestamp: () => 'TS',
  };
});
import { db } from '../HrmsFirestoreAdapter';
import { invalidateAimsCache } from '../AimsAdapter';
import { paymentPatch } from '../payrollRules';

// Salary day 19, today 20 Oct: the cycle owed is 19 Sep - 18 Oct, whose working days are every day but Sundays.
const EMP = 'AMB-001';
const ROW = `pay-${EMP}`;
const empDoc = () => store.get(`hrms_employees/${EMP}`);
const sundays = ['2026-09-20', '2026-09-27', '2026-10-04', '2026-10-11', '2026-10-18'];
const daysOf = (from, to) => { const out = []; for (let d = new Date(`${from}T00:00:00`), e = new Date(`${to}T00:00:00`); d <= e; d.setDate(d.getDate() + 1)) out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`); return out; };
const WORKDAYS = daysOf('2026-09-19', '2026-10-18').filter((d) => !sundays.includes(d));
let away;
const seed = (emp = {}) => {
  store.set('users/u-a', { name: 'Asha Rao', email: 'asha@x.com', employeeId: EMP, role: 'employee', baseSalary: 26000, salaryDay: 19 });
  store.set(`hrms_employees/${EMP}`, { employeeId: EMP, uid: 'u-a', name: 'Asha Rao', email: 'asha@x.com', baseSalary: 26000, salaryDay: 19, joiningDate: '2025-01-01', leaveBalance: { casual: 1, sick: 0, earned: 0, unpaid: 0 }, ...emp });
};
const row = async () => (await db.getPayrollRecords()).find((r) => r.employeeId === EMP);
const pay = (r, extra = {}) => db.settlePayment({
  id: r.id,
  patch: { ...paymentPatch({ paidDate: '2026-10-20', payMethod: 'Cash', employeeId: EMP }, '2026-10-20'), cycleStartDate: r.cycleStartDate, cycleEndDate: r.cycleEndDate, lopDeduction: r.lopDeduction, lopManual: Boolean(r.lopManual), netSalary: 25000, ...extra },
  payslip: { ...r, netPay: 25000, paidDate: '2026-10-20', payMethod: 'Cash' },
  employeeDocId: EMP, leaveCover: r.leaveCover,
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 20, 10, 0, 0));
  store.clear(); deleted.length = 0; away = []; leaveDown.on = false;
  seed();
  invalidateAimsCache();
  attendance.mockReset();
  attendance.mockImplementation(async (s, e) => Object.fromEntries(daysOf(s, e).map((d) => [d, d >= '2026-10-20' || away.includes(d) || sundays.includes(d) ? [] : [{ id: EMP, employeeId: EMP, userId: 'u-a', status: 'present', checkInTime: `${d}T09:00:00` }]])));
  invalidateDate.mockReset();
  ownFresh.mockReset(); ownFresh.mockImplementation((s, e) => attendance(s, e));
  dayFresh.mockReset(); dayFresh.mockImplementation(async (d) => (await attendance(d, d))[d]);
  vi.spyOn(console, 'warn').mockImplementation(() => {}); vi.spyOn(console, 'log').mockImplementation(() => {});
});
afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); });

describe('the row', () => {
  it('is for the finished cycle until it is paid', async () => {
    const r = await row();
    expect([r.cycleStartDate, r.cycleEndDate, r.cycleState]).toEqual(['2026-09-19', '2026-10-18', 'finished']);
    expect(WORKDAYS).toHaveLength(25);
    expect(r.daysPresent).toBe(25);
    expect(r.lopDeduction).toBe(0);
  });

  it('absent with paid leave left: covered, no cut; paid leave finished: cut at salary / 26', async () => {
    away = ['2026-09-21', '2026-09-22'];
    const r = await row();
    expect(r).toMatchObject({ absentDays: 2, coveredDays: 1, lopDays: 1, lopDeduction: 1000 });
    expect(r.leaveCover).toEqual([{ date: '2026-09-21', portion: 1, field: 'monthly' }]);
  });

  it('the quota is per employee: 2 a month covers both, 0 covers none, and approved leave uses it up', async () => {
    away = ['2026-09-21', '2026-09-22'];
    empDoc().monthlyPaidLeave = 2;
    expect(await row()).toMatchObject({ coveredDays: 2, lopDays: 0, lopDeduction: 0 });
    empDoc().monthlyPaidLeave = 0;
    expect(await row()).toMatchObject({ coveredDays: 0, lopDays: 2, lopDeduction: 2000 });
    empDoc().monthlyPaidLeave = 1;
    away = ['2026-09-21', '2026-09-22', '2026-09-23'];
    store.set('leaveRequests/L9', { employeeId: EMP, status: 'approved', type: 'CL', fromDate: '2026-09-21', toDate: '2026-09-21', days: 1 });
    expect(await row()).toMatchObject({ coveredDays: 0, lopDays: 2 });
  });

  it('HR corrects absent to present: the cut is gone on the next read', async () => {
    away = ['2026-09-21', '2026-09-22'];
    expect((await row()).lopDeduction).toBe(1000);
    away = ['2026-09-21'];
    const r = await row();
    expect(r).toMatchObject({ lopDeduction: 0, lopDays: 0, coveredDays: 1 });
  });

  it('approved leave is not an absence and uses no extra balance; approved LOP is cut', async () => {
    away = ['2026-09-21', '2026-09-22'];
    store.set('leaveRequests/L1', { employeeId: EMP, status: 'approved', type: 'SL', fromDate: '2026-09-21', toDate: '2026-09-21', days: 1 });
    store.set('leaveRequests/L2', { employeeId: EMP, status: 'approved', type: 'LOP', fromDate: '2026-09-22', toDate: '2026-09-22', days: 1 });
    expect(await row()).toMatchObject({ absentDays: 0, coveredDays: 0, lopDays: 1, lopDeduction: 1000 });
  });

  it('leave filed under the mobile-app uid still counts', async () => {
    away = ['2026-09-21'];
    store.set('leaveRequests/L1', { employeeId: 'u-a', status: 'approved', type: 'SL', fromDate: '2026-09-21', toDate: '2026-09-21', days: 1 });
    expect((await row()).absentDays).toBe(0);
  });

  it('a late punch never cuts pay', async () => {
    attendance.mockImplementation(async (s, e) => Object.fromEntries(daysOf(s, e).map((d) => [d, sundays.includes(d) || d >= '2026-10-20' ? [] : [{ id: EMP, employeeId: EMP, userId: 'u-a', status: 'late', checkInTime: `${d}T10:00:00` }]])));
    expect(await row()).toMatchObject({ absentDays: 0, lopDeduction: 0 });
  });

  it('attendance read failed: nothing is cut, the row is flagged and cannot be paid', async () => {
    attendance.mockRejectedValue(new Error('offline'));
    const r = await row();
    expect(r).toMatchObject({ attendanceUnavailable: true, lopDeduction: 0 });
    expect(() => paymentPatch({ ...r, paidDate: '2026-10-20', payMethod: 'Cash' }, '2026-10-20')).toThrow(/could not be read/);
  });

  it('no attendance at all in the cycle: flagged, no silent cut', async () => {
    attendance.mockImplementation(async (s, e) => Object.fromEntries(daysOf(s, e).map((d) => [d, []])));
    const r = await row();
    expect(r).toMatchObject({ noAttendance: true, lopDeduction: 0, daysPresent: null });
  });

  it('a typed LOP wins, and the automatic one is still known', async () => {
    away = ['2026-09-21', '2026-09-22'];
    await db.updatePayrollRecord(`pay-${EMP}`, { lopDeduction: 300, lopManual: true, employeeId: EMP, cycle: 'Current Cycle', cycleStartDate: '2026-09-19', cycleEndDate: '2026-10-18' });
    expect(await row()).toMatchObject({ lopDeduction: 300, lopManual: true, lopAuto: 1000 });
    await db.updatePayrollRecord(`pay-${EMP}`, { lopManual: false, cycleStartDate: '2026-09-19', cycleEndDate: '2026-10-18' });
    expect(await row()).toMatchObject({ lopDeduction: 1000, lopManual: false });
  });

  it('an amount saved before this feature was typed by HR, so it stands; a saved 0 does not block the cut', async () => {
    away = ['2026-09-21', '2026-09-22'];
    store.set(`hrms_payroll/pay-${EMP}`, { employeeId: EMP, cycle: 'Current Cycle', cycleStartDate: '2026-09-19', cycleEndDate: '2026-10-18', lopDeduction: 700 });
    expect((await row()).lopDeduction).toBe(700);
    store.set(`hrms_payroll/pay-${EMP}`, { employeeId: EMP, cycle: 'Current Cycle', cycleStartDate: '2026-09-19', cycleEndDate: '2026-10-18', lopDeduction: 0 });
    expect((await row()).lopDeduction).toBe(1000);
  });
});

describe('leaver and joiner', () => {
  it('left after 12 working days: paid per day for 12', async () => {
    seed({ status: 'Relieved', separationDate: '2026-10-02' }); // 19 Sep .. 2 Oct = 12 working days
    expect(await row()).toBeUndefined(); // the current sheet is the active team only
    const r = (await db.getPayrollRecords('September 2026')).find((x) => x.employeeId === EMP); // their last month, by name
    expect(r.payableDays).toBe(12);
    expect(r.partialCycle).toEqual({ fromKey: '2026-09-19', toKey: '2026-10-02' });
    expect(26000 - r.lopDeduction).toBe(12000);
  });
  it('joined mid-cycle: days before joining are not absent, paid per day', async () => {
    seed({ joiningDate: '2026-10-05' });
    away = daysOf('2026-09-19', '2026-10-04');
    const r = await row();
    expect(r.absentDays).toBe(0);
    expect(r.payableDays).toBe(12); // 5..17 Oct minus Sunday 11 Oct
    expect(26000 - r.lopDeduction).toBe(12000);
  });
});

describe('the check at the moment of payment', () => {
  it.each([
    ['another id, matched by email', { employeeId: 'LEGACY-9', email: 'asha@x.com' }],
    ['another id, matched by name', { employeeId: 'LEGACY-9', name: 'ASHA RAO' }],
    ['another id, matched by empDocId', { employeeId: 'LEGACY-9', empDocId: EMP }],
    ['the same id in another case', { employeeId: 'amb-001' }],
  ])('a saved doc under %s: the row still finds its basis, so this person can be paid', async (_, saved) => {
    store.set('hrms_payroll/pay-legacy', { cycle: 'Current Cycle', ...saved });
    const r = (await db.getPayrollRecords()).find((x) => x.id === ROW);
    expect(r.employeeId).toBe(saved.employeeId); // the saved doc's id won on the row
    expect(await db.attendanceChangedSince(r.id)).toEqual([]);
    away = ['2026-09-21']; // and a real change still shows
    expect(await db.attendanceChangedSince(r.id)).toEqual(['2026-09-21']);
  });

  it('the portal asks by the row id, the one thing a saved doc cannot replace', () => {
    expect(portalSource).toContain('db.attendanceChangedSince(target.id)');
  });

  it('nothing changed: empty, so the payment goes ahead, and no full day is read', async () => {
    await row();
    expect(await db.attendanceChangedSince(ROW)).toEqual([]);
    expect(dayFresh).not.toHaveBeenCalled();
    expect(invalidateDate).not.toHaveBeenCalled();
  });

  it('a correction from another device: that day is named and dropped from every cache', async () => {
    away = ['2026-09-21'];
    await row();
    away = [];
    expect(await db.attendanceChangedSince(ROW)).toEqual(['2026-09-21']);
    expect(invalidateDate).toHaveBeenCalledWith('2026-09-21');
  });

  it('a status changed on an existing record counts too', async () => {
    await row();
    const before = attendance.getMockImplementation();
    attendance.mockImplementation(async (s, e) => {
      const map = await before(s, e);
      if (map['2026-09-22']) map['2026-09-22'] = [{ ...map['2026-09-22'][0], status: 'late' }];
      return map;
    });
    expect(await db.attendanceChangedSince(ROW)).toEqual(['2026-09-22']);
  });

  it('a record only the wider matcher finds (no id fields) does not block a good payment for ever', async () => {
    const onlyEmail = (d) => [{ id: 'legacy-doc', email: 'asha@x.com', status: 'present', checkInTime: `${d}T09:00:00` }];
    attendance.mockImplementation(async (s, e) => Object.fromEntries(daysOf(s, e).map((d) => [d, sundays.includes(d) || d >= '2026-10-20' ? [] : onlyEmail(d)])));
    await row();
    ownFresh.mockImplementation(async (s, e) => Object.fromEntries(daysOf(s, e).map((d) => [d, []])));
    expect(await db.attendanceChangedSince(ROW)).toEqual([]);
    expect(dayFresh).toHaveBeenCalled();
  });

  it('asks for every id the matcher knows, so a correction under any of them is seen', async () => {
    await row();
    await db.attendanceChangedSince(ROW);
    const [, , ids] = ownFresh.mock.calls[0];
    expect(ids).toEqual(expect.arrayContaining([EMP, 'u-a']));
  });

  it('a row never worked out here is unknown, so not safe; a failed read stops the payment', async () => {
    expect(await db.attendanceChangedSince('pay-AMB-404')).toEqual(['unknown']);
    await row();
    ownFresh.mockRejectedValue(new Error('offline'));
    await expect(db.attendanceChangedSince(ROW)).rejects.toThrow('offline');
  });
});

describe('the check also covers approved leave, which decides the cut without touching attendance', () => {
  const LEAVE = 'leaveRequests/L1';
  const approved = (extra = {}) => ({ employeeId: EMP, status: 'approved', type: 'CL', fromDate: '2026-09-21', toDate: '2026-09-21', days: 1, ...extra });

  it('HR B approves after HR A loaded the sheet: changed, and a refresh clears it', async () => {
    empDoc().monthlyPaidLeave = 0;
    away = ['2026-09-21'];
    store.set(LEAVE, approved({ status: 'pending' }));
    expect((await row()).lopDays).toBe(1);
    store.set(LEAVE, approved());
    expect(await db.attendanceChangedSince(ROW)).toEqual(['leave']);
    expect((await row()).lopDays).toBe(0);
    expect(await db.attendanceChangedSince(ROW)).toEqual([]);
  });

  it.each([
    ['approval taken back', { status: 'rejected' }],
    ['other dates', { fromDate: '2026-09-22', toDate: '2026-09-22' }],
    ['a longer stretch', { toDate: '2026-09-22' }],
    ['another type', { type: 'LOP', leaveType: 'LOP' }],
    ['half day', { halfDaySession: 'First Half' }],
  ])('%s counts as changed', async (_, patch) => {
    store.set(LEAVE, approved());
    await row();
    store.set(LEAVE, approved(patch));
    expect(await db.attendanceChangedSince(ROW)).toEqual(['leave']);
  });

  it('a leave record filed under the uid only, approved later, is seen', async () => {
    store.set(LEAVE, { ...approved({ status: 'pending', userId: 'u-a' }), employeeId: undefined });
    await row();
    store.set(LEAVE, { ...approved({ userId: 'u-a' }), employeeId: undefined });
    expect(await db.attendanceChangedSince(ROW)).toEqual(['leave']);
  });

  it('nothing that decides pay moved: no block', async () => {
    store.set(LEAVE, approved({ adminRemark: 'ok' }));
    await row();
    store.set(LEAVE, approved({ adminRemark: 'reworded', updatedAt: 'later' }));
    store.set('leaveRequests/L2', approved({ status: 'pending', fromDate: '2026-09-22', toDate: '2026-09-22' })); // nobody approved it
    store.set('leaveRequests/L3', approved({ fromDate: '2026-11-10', toDate: '2026-11-10' })); // another cycle
    store.set('leaveRequests/L4', approved({ employeeId: 'AMB-999', fromDate: '2026-09-23', toDate: '2026-09-23' })); // someone else
    expect(await db.attendanceChangedSince(ROW)).toEqual([]);
  });

  it('this payment\'s own autoleave records are not a change, while they stand or once gone', async () => {
    away = ['2026-09-21', '2026-09-22'];
    await pay(await row());
    const own = `leaveRequests/autoleave_${EMP}_2026-09-21_monthly`;
    expect(store.get(own)).toBeTruthy();
    expect(await db.attendanceChangedSince(ROW)).toEqual([]);
    store.delete(`hrms_payroll/${ROW}`); // owed again with the record still on file, so the next basis is worked out with it
    await row();
    store.delete(own);
    expect(await db.attendanceChangedSince(ROW)).toEqual([]);
  });

  it('a failed leave read stops the payment', async () => {
    await row();
    leaveDown.on = true;
    await expect(db.attendanceChangedSince(ROW)).rejects.toThrow('leave offline');
  });
});

describe('Mark Paid and Undo', () => {
  it('uses the leave, files it, freezes the row and moves on to the running cycle', async () => {
    away = ['2026-09-21', '2026-09-22'];
    await pay(await row());
    expect(empDoc().leaveBalance.casual).toBe(1); // the monthly quota leaves the old balance alone
    const leave = store.get(`leaveRequests/autoleave_${EMP}_2026-09-21_monthly`);
    expect(leave).toMatchObject({ status: 'approved', type: 'CL', source: 'absent-conversion', employeeId: EMP, days: 1 });
    expect(store.get(`hrms_payslips/${EMP}_2026-10`)).toMatchObject({ payMethod: 'Cash', netPay: 25000 });
    const next = await row();
    expect([next.cycleStartDate, next.cycleState, next.status]).toEqual(['2026-10-19', 'running', 'Pending']);
    expect(next.lopDeduction).toBe(0);
  });

  it('a paid cycle does not change when attendance is corrected later', async () => {
    vi.setSystemTime(new Date(2026, 9, 15, 10, 0, 0)); // while that cycle is still the row
    store.set(`hrms_payroll/pay-${EMP}`, { employeeId: EMP, cycle: 'Current Cycle', cycleStartDate: '2026-09-19', cycleEndDate: '2026-10-18', status: 'Paid', paidDate: '2026-10-15', lopDeduction: 1000, lopManual: false, lopDays: 1, absentDays: 2 });
    expect(await row()).toMatchObject({ status: 'Paid', lopDeduction: 1000, lopDays: 1, absentDays: 2 });
  });

  it('Undo gives the leave back, removes its record, the payslip and the proof, and the cut is live again', async () => {
    away = ['2026-09-21', '2026-09-22'];
    const r = await row();
    await pay(r, { paymentProof: { path: 'hrms_payment_proofs/AMB-001/x.png' }, paidBy: 'hr@x.com' });
    await db.undoPayment({ id: r.id, patch: { status: 'Pending', paidDate: null, txnId: null, payMethod: null, cycleStartDate: r.cycleStartDate, cycleEndDate: r.cycleEndDate }, payslip: { ...r, netPay: 25000 }, employeeDocId: EMP });
    expect(store.get(`leaveRequests/autoleave_${EMP}_2026-09-21_monthly`)).toBeUndefined();
    expect(store.get(`hrms_payslips/${EMP}_2026-10`)).toBeUndefined();
    expect(deleted).toEqual(['hrms_payment_proofs/AMB-001/x.png']);
    expect(await row()).toMatchObject({ status: 'Pending', cycleState: 'finished', coveredDays: 1, lopDeduction: 1000 });
  });

  it('a second Mark Paid is refused and uses no more leave', async () => {
    away = ['2026-09-21'];
    const r = await row();
    await pay(r);
    await expect(pay(r)).rejects.toThrow(/Already paid/);
    expect(store.get(`leaveRequests/autoleave_${EMP}_2026-09-21_monthly`)).toBeTruthy();
  });
});
