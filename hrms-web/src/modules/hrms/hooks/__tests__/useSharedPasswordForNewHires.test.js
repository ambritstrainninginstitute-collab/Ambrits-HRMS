// [regression] Every employee shares one password. New hires the biometric machine creates get a different one from the cloud
// function, so HRMS sets the shared one on them. Firebase is mocked; nothing real is called.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const callable = vi.fn(() => Promise.resolve({ data: { success: true } }));
const updateDoc = vi.fn(() => Promise.resolve());
vi.mock('../../../../config/firebase', () => ({ firestore: 'FS', functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: vi.fn(() => callable) }));
vi.mock('firebase/firestore', () => ({ collection: vi.fn(), query: vi.fn(), where: vi.fn(), onSnapshot: vi.fn(), doc: vi.fn((_f, c, id) => `${c}/${id}`), updateDoc: (...a) => updateDoc(...a) }));

import { httpsCallable } from 'firebase/functions';
import { handleNewHires, SHARED_EMPLOYEE_PASSWORD } from '../useSharedPasswordForNewHires';

const d = (id, data) => ({ id, data: () => data });
const flush = () => new Promise((r) => setTimeout(r, 0));
beforeEach(() => { vi.clearAllMocks(); callable.mockImplementation(() => Promise.resolve({ data: {} })); });

describe('handleNewHires', () => {
  it('sets the shared password on a new hire and records that it was done', async () => {
    const onApplied = vi.fn();
    handleNewHires([d('u1', { name: 'Zainab' })], new Set(), { onApplied });
    await flush();
    expect(httpsCallable).toHaveBeenCalledWith('FN', 'resetEmployeePassword');
    expect(callable).toHaveBeenCalledWith({ targetUserId: 'u1', newPassword: SHARED_EMPLOYEE_PASSWORD });
    expect(updateDoc).toHaveBeenCalledWith('users/u1', { sharedPasswordSet: true });
    expect(onApplied).toHaveBeenCalledWith('Zainab');
  });
  it('the shared password is Employee@123', () => expect(SHARED_EMPLOYEE_PASSWORD).toBe('Employee@123'));
  it('skips people already done', async () => {
    handleNewHires([d('u1', { name: 'A', sharedPasswordSet: true })], new Set());
    await flush();
    expect(callable).not.toHaveBeenCalled();
  });
  it('does not repeat for the same person when the list updates again (no loops)', async () => {
    const tried = new Set();
    handleNewHires([d('u1', { name: 'A' })], tried); await flush();
    handleNewHires([d('u1', { name: 'A' })], tried); await flush();
    expect(callable).toHaveBeenCalledTimes(1);
  });
  it('handles several new hires, one call each', async () => {
    handleNewHires([d('u1', { name: 'A' }), d('u2', { name: 'B' })], new Set()); await flush();
    expect(callable.mock.calls.map((c) => c[0].targetUserId)).toEqual(['u1', 'u2']);
  });
  it('[negative] a failure does not mark the person done, reports it, and is not retried in a loop', async () => {
    callable.mockImplementation(() => Promise.reject(new Error('boom')));
    const onFailed = vi.fn(); const tried = new Set();
    handleNewHires([d('u1', { name: 'A' })], tried, { onFailed }); await flush();
    handleNewHires([d('u1', { name: 'A' })], tried, { onFailed }); await flush();
    expect(updateDoc).not.toHaveBeenCalled();
    expect(onFailed).toHaveBeenCalledTimes(1);
    expect(callable).toHaveBeenCalledTimes(1);
  });
});
