import { describe, it, expect, vi, beforeEach } from 'vitest';

// Firestore stub: users/<uid> exists, no hrms_employees doc, no field matches.
const store = { users: new Set(['bio-uid']) };
const writes = [];
vi.mock('firebase/firestore', async (orig) => {
  const actual = await orig();
  return {
    ...actual,
    doc: (_fs, col, id) => ({ col, id }),
    collection: (_fs, col) => ({ col }),
    query: (c) => c, where: () => null, limit: () => null,
    getDoc: async (ref) => ({ exists: () => Boolean(store[ref.col]?.has(ref.id)), data: () => ({}) }),
    updateDoc: async (ref, data) => { writes.push({ ref, data }); },
    getDocs: async (q) => (q?.col === 'users' && store.loginFor ? { empty: false, docs: [{ id: store.loginFor }] } : { empty: true, docs: [] }),
    setDoc: async (ref, data) => { writes.push({ ref, data }); },
    addDoc: async () => ({ id: 'audit' }),
    serverTimestamp: () => 'ts',
    onSnapshot: () => () => {}, orderBy: () => null, getCountFromServer: async () => ({ data: () => ({ count: 0 }) }),
  };
});

vi.mock('../AimsAdapter', async (orig) => ({ ...(await orig()), getAimsStaffUsers: async () => [{ id: 'aims-uid' }] }));

const { db } = await import('../HrmsFirestoreAdapter');

describe('updateEmployee for a biometric (login-only) joiner', () => {
  beforeEach(() => { writes.length = 0; });

  it('creates hrms_employees/<uid> linked by uid instead of failing', async () => {
    await db.updateEmployee('bio-uid', { status: 'Confirmed' });
    const w = writes.find(x => x.ref.col === 'hrms_employees');
    expect(w.ref.id).toBe('bio-uid');
    expect(w.data).toMatchObject({ status: 'Confirmed', uid: 'bio-uid' });
  });

  it('delete is a soft flag on the same doc', async () => {
    await db.updateEmployee('bio-uid', { deleted: true });
    expect(writes.find(x => x.ref.col === 'hrms_employees').data.deleted).toBe(true);
  });

  it('an AIMS-only staff member can be deleted (doc keyed by the AIMS uid)', async () => {
    await db.updateEmployee('aims-uid', { deleted: true });
    expect(writes.find(x => x.ref.col === 'hrms_employees')).toMatchObject({ ref: { id: 'aims-uid' }, data: { deleted: true, aimsUid: 'aims-uid' } });
  });

  it('a salary day change reaches the login record too', async () => {
    await db.updateEmployee('bio-uid', { salaryDay: 15 });
    expect(writes.find(x => x.ref.col === 'users')).toMatchObject({ ref: { id: 'bio-uid' }, data: { 'workSchedule.salaryDay': 15 } });
  });

  it('probation over: moves to Confirmed by itself; still in probation: untouched', async () => {
    await db.checkDueNotifications([
      { id: 'bio-uid', employeeId: 'bio-uid', name: 'A', status: 'Probation', probationEndDate: '2020-01-01' },
      { id: 'bio-uid', employeeId: 'bio-uid', name: 'B', status: 'Probation', probationEndDate: '2999-01-01' },
    ]);
    const moved = writes.filter(x => x.ref.col === 'hrms_employees');
    expect(moved).toHaveLength(1);
    expect(moved[0].data.status).toBe('Confirmed');
  });

  it('a login-only person saved by their employee id (AMB-007) is filed under their login, not refused', async () => {
    store.loginFor = 'login-uid';
    try {
      await db.updateEmployee('AMB-007', { status: 'Probation' });
      expect(writes.find(x => x.ref.col === 'hrms_employees')).toMatchObject({ ref: { id: 'login-uid' }, data: { status: 'Probation', uid: 'login-uid', employeeId: 'AMB-007' } });
    } finally { store.loginFor = null; }
  });

  it('a profile save never writes access fields (the rules refuse them on an HR record)', async () => {
    await db.updateEmployee('bio-uid', { name: 'A', role: 'employee', moduleAccess: ['x'], canManageAttendance: true });
    const d = writes.find(x => x.ref.col === 'hrms_employees').data;
    expect(d.name).toBe('A');
    expect(d).not.toHaveProperty('role'); expect(d).not.toHaveProperty('moduleAccess'); expect(d).not.toHaveProperty('canManageAttendance');
  });

  it('still refuses an id with no login and no HR doc', async () => {
    await expect(db.updateEmployee('nobody', { status: 'x' })).rejects.toThrow('refusing to create one');
    expect(writes.filter(x => x.ref.col === 'hrms_employees')).toHaveLength(0);
  });
});
