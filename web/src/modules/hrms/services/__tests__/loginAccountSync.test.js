// [regression] the HRMS profile's WFH permission must reach the login record the employee app reads
import { describe, it, expect, vi, beforeEach } from 'vitest';

const users = {}; // uid -> data
const updateDoc = vi.fn(async () => {});
vi.mock('../../../../config/firebase', () => ({ firestore: 'FS' }));
vi.mock('firebase/firestore', () => ({
  doc: (_f, c, id) => ({ id, c }),
  getDoc: async (ref) => ({ exists: () => ref.id in users }),
  collection: () => 'users',
  where: (field, _op, val) => ({ field, val }),
  limit: () => null,
  query: (_c, w) => w,
  getDocs: async (w) => { const hit = Object.entries(users).find(([, d]) => d[w.field] === w.val); return { empty: !hit, docs: hit ? [{ id: hit[0], ref: { id: hit[0] } }] : [] }; },
  updateDoc: (ref, data) => updateDoc(ref, data),
}));
import { syncWfhToLogin } from '../loginAccountSync';

beforeEach(() => { Object.keys(users).forEach((k) => delete users[k]); updateDoc.mockClear(); });

describe('syncWfhToLogin', () => {
  it('updates the login found by an id the HRMS entry carries', async () => {
    users.u1 = { employeeId: 'AMB-001' };
    expect(await syncWfhToLogin({ attendanceUid: 'u1' }, false)).toBe('u1');
    expect(updateDoc).toHaveBeenCalledWith({ id: 'u1', c: 'users' }, { allowWFH: false });
  });
  it('falls back to the employee id, then the email', async () => {
    users.u2 = { employeeId: 'AMB-002' }; users.u3 = { email: 'x@y.z' };
    expect(await syncWfhToLogin({ id: 'nope', employeeId: 'AMB-002' }, true)).toBe('u2');
    expect(await syncWfhToLogin({ id: 'nope', employeeId: 'AMB-9', email: ' X@Y.Z ' }, true)).toBe('u3');
  });
  it('[negative] a person with no login is left alone (null), nothing is created or written', async () => {
    expect(await syncWfhToLogin({ id: 'ghost', employeeId: 'AMB-77', email: 'a@b.c' }, true)).toBeNull();
    expect(await syncWfhToLogin({}, true)).toBeNull();
    expect(updateDoc).not.toHaveBeenCalled();
  });
});
