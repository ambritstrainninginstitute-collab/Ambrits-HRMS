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
  getAimsStaffSalaries: vi.fn(async () => ({})),
  getAimsIncentivesSummary: vi.fn(async () => ({})),
  getAimsStaffUsers: vi.fn(async () => []),
  getAimsMonthlyEnrollmentCount: vi.fn(async () => 0),
}));

vi.mock('../../../../services/AttendanceService', () => ({ default: {} }));
vi.mock('../../../../services/SettingsService', () => ({ default: {} }));

const { resolveBalanceField, DEFAULT_LEAVE_BALANCE, db } =
  await import('../HrmsFirestoreAdapter');
const { updateLeaveRequestStatus, addLeaveRequest } = db;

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

describe('resolveBalanceField', () => {
  it('maps both admin codes and employee-facing names to the same bucket', () => {
    expect(resolveBalanceField('CL')).toBe('casual');
    expect(resolveBalanceField('casual')).toBe('casual');
    expect(resolveBalanceField('SL')).toBe('sick');
    expect(resolveBalanceField('sick')).toBe('sick');
    expect(resolveBalanceField('EL')).toBe('earned');
  });

  it('is case and whitespace insensitive', () => {
    expect(resolveBalanceField('  cL ')).toBe('casual');
  });

  it('falls back to unpaid for unknown types rather than a real entitlement', () => {
    expect(resolveBalanceField('SOMETHING_NEW')).toBe('unpaid');
    expect(resolveBalanceField(undefined)).toBe('unpaid');
  });
});

describe('updateLeaveRequestStatus leave-balance accounting', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firestoreMocks.getDocs.mockResolvedValue({ empty: true, docs: [] });
  });

  // getDoc #1 = pre-read of the request (employeeId), #2 = employee doc lookup.
  const preRead = (leave) => firestoreMocks.getDoc
    .mockResolvedValueOnce({ exists: () => true, data: () => leave })
    .mockResolvedValueOnce({ exists: () => true });

  it('deducts balance when a pending request is approved', async () => {
    const leave = { status: 'Pending', employeeId: 'AMB-001', leaveType: 'CL', totalDays: 2 };
    preRead(leave);
    const captured = stubTransaction({ casual: 6, sick: 6, earned: 0, unpaid: 0 }, leave);

    await updateLeaveRequestStatus('leave1', { status: 'Approved' });

    expect(captured.leaveBalance.casual).toBe(4);
    expect(captured.leaveBalance.sick).toBe(6);
  });

  it('restores balance when a previously approved request is rejected', async () => {
    const leave = { status: 'approved', employeeId: 'AMB-001', leaveType: 'SL', totalDays: 3 };
    preRead(leave);
    const captured = stubTransaction({ casual: 6, sick: 3, earned: 0, unpaid: 0 }, leave);

    await updateLeaveRequestStatus('leave1', { status: 'Rejected' });

    expect(captured.leaveBalance.sick).toBe(6);
  });

  it('does not double-deduct when an already-approved request is approved again', async () => {
    const leave = { status: 'approved', employeeId: 'AMB-001', leaveType: 'CL', totalDays: 2 };
    preRead(leave);
    const captured = stubTransaction({ casual: 4, sick: 6, earned: 0, unpaid: 0 }, leave);

    await updateLeaveRequestStatus('leave1', { status: 'Approved' });

    expect(captured.leaveBalance).toBeUndefined();
  });

  it('two HR approving at once deduct once: the loser re-reads approved inside the transaction', async () => {
    // Pre-read (outside the transaction) still says Pending — the stale view
    // both approvers had. Only the transaction's own read may decide.
    preRead({ status: 'Pending', employeeId: 'AMB-001', leaveType: 'CL', totalDays: 2 });
    const captured = stubTransaction({ casual: 4, sick: 6, earned: 0, unpaid: 0 },
      { status: 'approved', employeeId: 'AMB-001', leaveType: 'CL', totalDays: 2 });

    await updateLeaveRequestStatus('leave1', { status: 'Approved' });

    expect(captured.leaveBalance).toBeUndefined();
  });

  it('does not touch balance for a pending-to-rejected transition', async () => {
    const leave = { status: 'Pending', employeeId: 'AMB-001', leaveType: 'CL', totalDays: 2 };
    preRead(leave);
    const captured = stubTransaction({ casual: 6, sick: 6, earned: 0, unpaid: 0 }, leave);

    await updateLeaveRequestStatus('leave1', { status: 'Rejected' });

    expect(captured.leaveBalance).toBeUndefined();
  });
});

describe('addLeaveRequest direct admin grant', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    firestoreMocks.addDoc.mockResolvedValue({ id: 'new1' });
    firestoreMocks.getDocs.mockResolvedValue({ empty: true, docs: [] });
  });

  it('deducts balance when leave is created already approved', async () => {
    firestoreMocks.getDoc.mockResolvedValueOnce({ exists: () => true });
    const captured = stubTransaction({ ...DEFAULT_LEAVE_BALANCE });

    await addLeaveRequest({
      employeeId: 'AMB-001', type: 'CL', days: 2, status: 'Approved',
      fromDate: '2026-02-01', toDate: '2026-02-02',
    });

    expect(captured.leaveBalance.casual).toBe(4);
  });

  it('does not deduct for a request created as pending', async () => {
    await addLeaveRequest({
      employeeId: 'AMB-001', type: 'CL', days: 2, status: 'Pending_Manager',
      fromDate: '2026-02-01', toDate: '2026-02-02',
    });

    expect(firestoreMocks.runTransaction).not.toHaveBeenCalled();
  });
});
