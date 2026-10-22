import { describe, it, expect, vi, beforeEach } from 'vitest';
import fs from 'fs';
import path from 'path';

// AIMS opens only with the HRMS admin's own login, handed over at sign-in. No AIMS password ships in the app.
const auth = { currentUser: null, authStateReady: vi.fn(async () => {}) };
const signIn = vi.fn();
const signOut = vi.fn(async () => { auth.currentUser = null; });
const getDocs = vi.fn(async () => ({ docs: [] }));
vi.mock('firebase/app', () => ({ initializeApp: vi.fn(() => ({ name: 'aimsApp' })), getApps: () => [] }));
vi.mock('firebase/auth', () => ({
  getAuth: () => auth, initializeAuth: () => auth, browserLocalPersistence: {},
  signInWithEmailAndPassword: (...a) => signIn(...a), signOut: (...a) => signOut(...a),
}));
vi.mock('firebase/firestore', () => ({
  getFirestore: () => ({}), collection: (_db, n) => n, query: vi.fn(), where: vi.fn(),
  getDocs: (...a) => getDocs(...a), onSnapshot: vi.fn(),
}));
vi.stubEnv('VITE_AIMS_FIREBASE_API_KEY', 'k');
vi.stubEnv('VITE_AIMS_FIREBASE_PROJECT_ID', 'p');

const load = () => import('../AimsAdapter');

describe('AIMS login handoff', () => {
  beforeEach(() => { auth.currentUser = null; signIn.mockReset(); signOut.mockClear(); getDocs.mockClear(); });

  it('the app source holds no AIMS login', () => {
    const src = fs.readFileSync(path.resolve(__dirname, '../AimsAdapter.js'), 'utf8');
    expect(src).not.toMatch(/VITE_AIMS_AUTH_(EMAIL|PASSWORD)/);
  });

  it('not connected (employee): no AIMS sign-in, readers return empty without reading AIMS', async () => {
    const m = await load();
    await m.connectAims(Promise.resolve(null));
    expect(signIn).not.toHaveBeenCalled();
    expect(await m.ensureAimsAuth()).toBeNull();
    m.invalidateAimsCache();
    expect(await m.getAimsStaffUsers()).toEqual([]);
    expect(await m.getAimsIncentivesSummary()).toEqual({});
    expect(await m.getAimsMonthlyEnrollmentCount()).toBeNull();
    expect(getDocs).not.toHaveBeenCalled();
  });

  it('admin: reads started before the handoff finishes wait for it, then use the session', async () => {
    const m = await load();
    let release;
    signIn.mockImplementation(() => new Promise((r) => { release = () => { auth.currentUser = { uid: 'a1' }; r({ user: auth.currentUser }); }; }));
    m.connectAims({ email: 'admin@x.com', password: 'typed-at-login' });
    const waiting = m.ensureAimsAuth();
    await vi.waitFor(() => expect(signIn).toHaveBeenCalledWith(auth, 'admin@x.com', 'typed-at-login'));
    release();
    expect(await waiting).toEqual({ uid: 'a1' });
  });

  it('wrong AIMS password: stays disconnected, no throw', async () => {
    const m = await load();
    signIn.mockRejectedValue(Object.assign(new Error('bad'), { code: 'auth/invalid-credential' }));
    expect(await m.connectAims({ email: 'a@x.com', password: 'nope' })).toBeNull();
    expect(await m.ensureAimsAuth()).toBeNull();
  });

  it('disconnect signs a kept session out, and is a no-op when none', async () => {
    const m = await load();
    auth.currentUser = { uid: 'old' };
    await m.disconnectAims();
    expect(signOut).toHaveBeenCalledTimes(1);
    await m.disconnectAims();
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
