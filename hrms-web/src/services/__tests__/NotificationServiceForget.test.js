// Sign-out on a shared phone: the signed-out person's alert token is removed, so the next person never gets their alerts.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const m = vi.hoisted(() => ({
  getToken: vi.fn(async () => 'TOKEN-1'), deleteToken: vi.fn(async () => true), onMessage: vi.fn(() => () => {}),
  setDoc: vi.fn(async () => {}), updateDoc: vi.fn(async () => {}), deleteDoc: vi.fn(async () => {}),
}));
vi.mock('firebase/messaging', () => ({ getToken: m.getToken, deleteToken: m.deleteToken, onMessage: m.onMessage }));
vi.mock('firebase/firestore', () => ({
  doc: (...p) => p.filter((x) => typeof x === 'string').join('/'), collection: (...p) => p.filter((x) => typeof x === 'string').join('/'),
  setDoc: m.setDoc, updateDoc: m.updateDoc, deleteDoc: m.deleteDoc, serverTimestamp: () => 'TS',
}));
vi.mock('../../config/firebase', () => ({ getMessagingInstance: async () => ({}), firestore: {}, VAPID_KEY: 'V' }));
vi.mock('../../config/constants', () => ({ COLLECTIONS: { USERS: 'users' } }));
import svc from '../NotificationService';

describe('NotificationService.forget', () => {
  beforeEach(() => {
    Object.values(m).forEach((f) => f.mockClear());
    window.Notification = { requestPermission: async () => 'granted' };
    Object.defineProperty(navigator, 'serviceWorker', { value: { ready: Promise.resolve({}) }, configurable: true });
  });

  it('removes the token saved for that login and unsubscribes this phone', async () => {
    await svc.init('U1');
    expect(m.setDoc).toHaveBeenCalledWith('users/U1/fcmTokens/TOKEN-1', expect.objectContaining({ token: 'TOKEN-1', platform: 'web' }));
    await svc.forget();
    expect(m.deleteDoc).toHaveBeenCalledWith('users/U1/fcmTokens/TOKEN-1');
    expect(m.deleteToken).toHaveBeenCalledTimes(1);
    await svc.forget(); // second sign-out click: nothing left to remove
    expect(m.deleteDoc).toHaveBeenCalledTimes(1);
  });

  it('never turned on: nothing to remove, no error', async () => {
    await svc.forget();
    expect(m.deleteDoc).not.toHaveBeenCalled();
  });

  it('a hanging network never holds up sign-out past 3 s', async () => {
    await svc.init('U2');
    m.deleteDoc.mockImplementationOnce(() => new Promise(() => {}));
    vi.useFakeTimers();
    const done = svc.forget();
    await vi.advanceTimersByTimeAsync(3000);
    await expect(done).resolves.toBeUndefined();
    vi.useRealTimers();
  });
});
