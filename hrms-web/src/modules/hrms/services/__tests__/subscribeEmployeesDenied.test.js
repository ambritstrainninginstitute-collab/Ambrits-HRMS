// [regression] Employee portal: users-list listener denied -> must fall back to own profile, not throw "Uncaught Error in snapshot listener".
import { describe, it, expect, vi } from 'vitest';
const errCode = { v: 'permission-denied' };

vi.mock('../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: { uid: 'u1', email: 'e@x.com' } }, storage: {}, functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: () => async () => ({ data: {} }) }));
vi.mock('firebase/storage', () => ({}));
vi.mock('../../../../services/AttendanceService', () => ({ default: {} }));
vi.mock('../../../../services/SettingsService', () => ({ default: { _resolveKnownStaffSchedule: () => null } }));
vi.mock('firebase/firestore', async (orig) => ({
  ...(await orig()),
  collection: (_fs, col) => ({ col }),
  query: (q) => q, where: () => ({}),
  doc: (_fs, col, id) => ({ path: `${col}/${id}` }),
  getDocs: async (q) => { if (q.col === 'users') throw Object.assign(new Error('denied'), { code: 'permission-denied' }); return { docs: [], forEach: () => {} }; },
  getDoc: async (r) => ({ id: 'u1', exists: () => r.path === 'users/u1', data: () => ({ name: 'Safa', email: 'e@x.com', role: 'employee' }) }),
  onSnapshot: (_q, _next, onError) => { onError(Object.assign(new Error('x'), { code: errCode.v })); return () => {}; },
}));
import { db } from '../HrmsFirestoreAdapter';

describe('subscribeEmployees when users list is denied', () => {
  it('falls back to the caller own profile', async () => {
    const list = await new Promise((resolve) => db.subscribeEmployees(resolve));
    expect(list.map((e) => e.id)).toEqual(['u1']);
  });
});

describe('subscribeEmployees on other listener errors', () => {
  it('does not replace the live list with a one-off read (e.g. network blip)', async () => {
    errCode.v = 'unavailable';
    let called = false;
    db.subscribeEmployees(() => { called = true; });
    await new Promise((r) => setTimeout(r, 50));
    expect(called).toBe(false);
  });
});
