import { vi, describe, it, expect, beforeEach } from 'vitest';

const firestoreMocks = vi.hoisted(() => ({
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  updateDoc: vi.fn(),
  addDoc: vi.fn(),
  runTransaction: vi.fn(),
}));

vi.mock('../../../../config/firebase', () => ({
  firestore: 'MOCK_FS',
  auth: { currentUser: { email: 'admin@test.local' } },
  storage: {},
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((db, ...p) => ({ path: p.join('/') })),
  doc: vi.fn((db, ...p) => ({ path: p.join('/'), id: p[p.length - 1] })),
  getDoc: firestoreMocks.getDoc,
  getDocs: firestoreMocks.getDocs,
  updateDoc: firestoreMocks.updateDoc,
  setDoc: vi.fn(),
  addDoc: firestoreMocks.addDoc,
  deleteDoc: vi.fn(),
  onSnapshot: vi.fn(),
  query: vi.fn((ref, ...c) => ({ ref, c })),
  where: vi.fn(),
  orderBy: vi.fn(),
  limit: vi.fn(),
  serverTimestamp: vi.fn(() => 'TS'),
  runTransaction: firestoreMocks.runTransaction,
}));

vi.mock('../AimsAdapter', () => ({
  getAimsIncentivesSummary: vi.fn(async () => ({})),
  getAimsStaffUsers: vi.fn(async () => []),
  getAimsMonthlyEnrollmentCount: vi.fn(async () => 0),
}));

vi.mock('../../../../services/AttendanceService', () => ({ default: {} }));
vi.mock('../../../../services/SettingsService', () => ({ default: {} }));

const { resolveBalanceField, DEFAULT_LEAVE_BALANCE, db } =
  await import('../HrmsFirestoreAdapter');
const { updateLeaveRequestStatus, addLeaveRequest, withdrawLeaveRequest } = db;
const { validateLeaveRequest } = await import('../leaveLedger');
const { correctionPatch } = await import('../attendanceCorrection');
const { advanceBlock, stageCase, computeFnF } = await import('../../components/lifecycle/offboardingRules');

/**
 * Run the transaction callback against fake docs, capturing the balance write.
 * `leave` is what the transaction reads for the request (the stored status
 * that decides); the employee doc holds `existingBalance`.
 */
function stubTransaction(existingBalance, leave = {}) {
  const captured = {};
  firestoreMocks.runTransaction.mockImplementation(async (_fs, cb) => cb({
    get: async (ref) => (ref.path.startsWith('leaveRequests')
      ? { exists: () => true, data: () => leave }
      : { exists: () => true, data: () => ({ leaveBalance: existingBalance }) }),
    update: (_ref, payload) => { if (payload.leaveBalance) Object.assign(captured, payload); },
  }));
  return captured;
}

const L = (o) => ({ fromDate: '2026-11-02', toDate: '2026-11-03', days: 2, ...o });
const live = (o) => ({ status: 'approved', fromDate: '2026-11-03', toDate: '2026-11-05', ...o });

describe('A1-A5 validateLeaveRequest', () => {
  it('A1 end<start rejected', () => expect(() => validateLeaveRequest(L({ fromDate: '2026-11-05', toDate: '2026-11-01' }))).toThrow(/End date/));
  it('A2 days 0/NaN/negative/inflated rejected', () => {
    for (const days of [0, -3, NaN, 'x', 40]) expect(() => validateLeaveRequest(L({ days }))).toThrow(/days/i);
  });
  it('A3 half day on a multi-day range rejected', () => expect(() => validateLeaveRequest(L({ days: 0.5, halfDaySession: 'First' }))).toThrow(/single date/));
  it('A4 overlap with approved or pending leave rejected; rejected/cancelled ignored; adjacent ok', () => {
    expect(() => validateLeaveRequest(L(), [live()])).toThrow(/Overlaps/);
    expect(() => validateLeaveRequest(L(), [live({ status: 'Pending_Manager' })])).toThrow(/Overlaps/);
    expect(() => validateLeaveRequest(L(), [live({ status: 'rejected' }), live({ status: 'Cancelled' })])).not.toThrow();
    expect(() => validateLeaveRequest(L(), [live({ fromDate: '2026-11-04', toDate: '2026-11-04' })])).not.toThrow();
  });
  it('A5 cross-year range and the other half of a half-day are valid', () => {
    expect(() => validateLeaveRequest(L({ fromDate: '2026-12-30', toDate: '2027-01-02', days: 4 }))).not.toThrow();
    const one = { fromDate: '2026-11-02', toDate: '2026-11-02', days: 0.5 };
    expect(() => validateLeaveRequest({ ...one, halfDaySession: 'Second' }, [live({ ...one, halfDaySession: 'First' })])).not.toThrow();
    expect(() => validateLeaveRequest({ ...one, halfDaySession: 'First' }, [live({ ...one, halfDaySession: 'First' })])).toThrow(/Overlaps/);
  });
});

describe('A6-A9 adapter leave lifecycle', () => {
  beforeEach(() => { vi.clearAllMocks(); firestoreMocks.getDocs.mockResolvedValue({ empty: true, docs: [] }); });

  it('A6 addLeaveRequest refuses an overlapping request and writes nothing', async () => {
    firestoreMocks.getDocs.mockResolvedValue({ empty: false, docs: [{ data: () => live({ employeeId: 'AMB-001' }) }] });
    await expect(addLeaveRequest({ employeeId: 'AMB-001', ...L(), status: 'Pending_Manager' })).rejects.toThrow(/Overlaps/);
    expect(firestoreMocks.addDoc).not.toHaveBeenCalled();
  });
  it('A7 approve after withdraw is refused: no status or balance write', async () => {
    const leave = { status: 'Cancelled', employeeId: 'AMB-001', leaveType: 'CL', totalDays: 2 };
    firestoreMocks.getDoc.mockResolvedValueOnce({ exists: () => true, data: () => leave }).mockResolvedValueOnce({ exists: () => true });
    const captured = stubTransaction({ casual: 6, sick: 6, earned: 0, unpaid: 0 }, leave);
    await expect(updateLeaveRequestStatus('l1', { status: 'Approved' })).rejects.toThrow(/withdrawn/);
    expect(captured.leaveBalance).toBeUndefined();
  });
  it('A8 withdraw after approve is refused', async () => {
    firestoreMocks.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ status: 'approved' }) });
    await expect(withdrawLeaveRequest('l1')).rejects.toThrow(/pending/);
    expect(firestoreMocks.updateDoc).not.toHaveBeenCalled();
  });
  it('A9 withdraw of a pending leave still works', async () => {
    firestoreMocks.getDoc.mockResolvedValue({ exists: () => true, data: () => ({ status: 'Pending_Manager' }) });
    await expect(withdrawLeaveRequest('l1')).resolves.toMatchObject({ success: true });
    expect(firestoreMocks.updateDoc).toHaveBeenCalledTimes(1);
  });
});

describe('A10-A11 attendance correction', () => {
  it('A10 future date rejected, today accepted', () => {
    const d = (n) => new Date(Date.now() + n * 86400000).toLocaleDateString('en-CA');
    expect(() => correctionPatch({ date: d(3), inTime: '09:00', outTime: '18:00' })).toThrow(/future/);
    expect(correctionPatch({ date: d(0), inTime: '09:00', outTime: '18:00' }).checkInTime).toBeTruthy();
  });
  it('A11 out<=in and malformed times rejected (already safe)', () => {
    expect(() => correctionPatch({ date: '2026-01-05', inTime: '18:00', outTime: '09:00' })).toThrow();
    expect(() => correctionPatch({ date: '2026-01-05', inTime: '9:00', outTime: '18:00' })).toThrow();
  });
});

describe('A12-A15 offboarding / F&F', () => {
  const c = { currentStage: 'F&F Settlement', assets: [], lastWorkingDate: '2026-11-30' };
  it('A12 NaN / non-numeric F&F amount cannot unlock the relieving letter', () => {
    for (const fnfAmount of [NaN, '', 'abc', undefined, null]) expect(advanceBlock({ ...c, fnfAmount })).toMatch(/F&F/);
    expect(advanceBlock({ ...c, fnfAmount: 0 })).toBeNull();
  });
  it('A13 repeat advance on Relieving Letter keeps the original pre-exit status', () => {
    const first = stageCase({ ...c, currentStage: 'F&F Settlement', fnfAmount: 1 }, 'Relieving Letter', 'On Notice');
    expect(first.employeeStatusBefore).toBe('On Notice');
    const again = stageCase(first, 'Relieving Letter', 'Relieved');
    expect(again.employeeStatusBefore).toBe('On Notice');
  });
  it('A14 garbage dates give finite F&F figures', () => {
    const f = computeFnF({ baseSalary: 26000, joiningDate: 'nope' }, { resignationDate: 'bad', lastWorkingDate: 'worse' }, { noticePeriodDays: 30 });
    for (const k of ['noticeShortfallDeduction', 'finalMonthSalary', 'finalMonthPayableDays', 'gratuityAmount']) expect(Number.isFinite(f[k])).toBe(true);
    expect(f.tenureYears).toBeNull();
  });
  it('A15 two approvers on one balance deduct once (already safe, see leaveBalance.test.js)', async () => {
    vi.clearAllMocks();
    firestoreMocks.getDocs.mockResolvedValue({ empty: true, docs: [] });
    firestoreMocks.getDoc.mockResolvedValueOnce({ exists: () => true, data: () => ({ status: 'Pending', employeeId: 'AMB-001' }) }).mockResolvedValueOnce({ exists: () => true });
    const cap = stubTransaction({ casual: 4 }, { status: 'approved', employeeId: 'AMB-001', leaveType: 'CL', totalDays: 2 });
    await updateLeaveRequestStatus('l1', { status: 'Approved' });
    expect(cap.leaveBalance).toBeUndefined();
  });
});
