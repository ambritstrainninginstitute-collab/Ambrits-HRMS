import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, cleanup, waitFor, act } from '@testing-library/react';
import { AuthProvider, useAuth } from '../AuthContext';

const h = vi.hoisted(() => ({
  auth: { currentUser: null }, onAuth: null, snapErr: null,
  getDoc: vi.fn(), signOut: vi.fn(async () => {}), toastError: vi.fn(),
}));

vi.mock('firebase/auth', () => ({
  signInWithEmailAndPassword: vi.fn(), createUserWithEmailAndPassword: vi.fn(),
  signOut: (...a) => h.signOut(...a),
  onAuthStateChanged: (_a, cb) => { h.onAuth = cb; return () => {}; },
}));
vi.mock('firebase/firestore', () => ({
  doc: () => 'ref', getDoc: (...a) => h.getDoc(...a),
  onSnapshot: (_r, _ok, err) => { h.snapErr = err; return () => {}; },
  setDoc: vi.fn(), collection: vi.fn(), query: vi.fn(), where: vi.fn(), orderBy: vi.fn(), limit: vi.fn(),
  getDocs: vi.fn(), serverTimestamp: vi.fn(), runTransaction: vi.fn(),
}));
vi.mock('../../config/firebase', () => ({ auth: h.auth, firestore: {} }));
vi.mock('../../config/constants', () => ({ COLLECTIONS: { USERS: 'users' } }));
vi.mock('../../services/NotificationService', () => ({ default: {} }));
vi.mock('../../services/payDayStore', () => ({ clearPayDays: vi.fn() }));
vi.mock('../../components/Toast', () => ({ toast: { error: (...a) => h.toastError(...a) } }));

const Probe = () => {
  const { user, profile, loading } = useAuth();
  return <div data-testid="p">{JSON.stringify({ uid: user?.uid, role: profile?.role, loading })}</div>;
};
const state = () => JSON.parse(screen.getByTestId('p').textContent);
const signedIn = () => {
  render(<AuthProvider><Probe /></AuthProvider>);
  h.auth.currentUser = { uid: 'u1' };
  act(() => h.onAuth({ uid: 'u1', email: 'a@x.com' }));
};
const denied = { code: 'permission-denied' };

beforeEach(() => {
  h.getDoc.mockReset(); h.signOut.mockClear(); h.toastError.mockClear();
  sessionStorage.clear();
});
afterEach(cleanup);

describe('session end', () => {
  it('a login whose record is gone is signed out, with a message, not left on an empty portal', async () => {
    h.getDoc.mockRejectedValue(denied);
    signedIn();
    act(() => h.snapErr(denied));
    await waitFor(() => expect(h.signOut).toHaveBeenCalledTimes(1), { timeout: 3000 });
    expect(h.toastError).toHaveBeenCalledTimes(1);
  });

  it('a refusal the second read does not repeat (token race) keeps the person signed in', async () => {
    h.getDoc.mockResolvedValue({ exists: () => true, id: 'u1', data: () => ({ role: 'employee' }) });
    signedIn();
    act(() => h.snapErr(denied));
    await waitFor(() => expect(state().role).toBe('employee'), { timeout: 3000 });
    expect(state().loading).toBe(false);
    expect(h.signOut).not.toHaveBeenCalled();
  });

  it('a network failure never signs anyone out', () => {
    signedIn();
    act(() => h.snapErr({ code: 'unavailable' }));
    expect(state().loading).toBe(false);
    expect(h.getDoc).not.toHaveBeenCalled();
    expect(h.signOut).not.toHaveBeenCalled();
  });

  it('someone who signed out meanwhile gets no second sign-out or message', async () => {
    h.getDoc.mockRejectedValue(denied);
    signedIn();
    act(() => h.snapErr(denied));
    h.auth.currentUser = null;
    await new Promise((r) => setTimeout(r, 1700));
    expect(h.signOut).not.toHaveBeenCalled();
    expect(h.toastError).not.toHaveBeenCalled();
  });

  it("a session ended elsewhere leaves no staff list for the tab's next login, and keeps the reload guard", () => {
    sessionStorage.setItem('ambrits_employees_cache', '[{"baseSalary":90000}]');
    sessionStorage.setItem('ambrits_emp_history_x', '[]');
    sessionStorage.setItem('chunkReload', '1');
    render(<AuthProvider><Probe /></AuthProvider>);
    act(() => h.onAuth(null));
    expect(sessionStorage.getItem('ambrits_employees_cache')).toBeNull();
    expect(sessionStorage.getItem('ambrits_emp_history_x')).toBeNull();
    expect(sessionStorage.getItem('chunkReload')).toBe('1');
  });
});
