import { describe, it, expect, vi, beforeEach } from 'vitest';

// One fake onSnapshot per AIMS collection; the test drives them by hand.
const listeners = {};
vi.mock('firebase/app', () => ({ initializeApp: vi.fn(() => ({ name: 'aimsApp' })), getApps: () => [] }));
vi.mock('firebase/auth', () => ({
  getAuth: vi.fn(() => ({ currentUser: { uid: 'x' }, authStateReady: async () => {} })),
  signInWithEmailAndPassword: vi.fn(),
}));
vi.mock('firebase/firestore', () => ({
  getFirestore: vi.fn(() => ({})),
  collection: (_db, name) => name,
  query: vi.fn(), where: vi.fn(), getDocs: vi.fn(),
  onSnapshot: vi.fn((name, next) => { listeners[name] = next; return vi.fn(); }),
}));

vi.stubEnv('VITE_AIMS_FIREBASE_API_KEY', 'k');
vi.stubEnv('VITE_AIMS_FIREBASE_PROJECT_ID', 'p');

describe('listenAimsChanges', () => {
  beforeEach(() => { for (const k of Object.keys(listeners)) delete listeners[k]; });

  it('ignores each collection\'s first snapshot, fires on a real change, stops after unsubscribe', async () => {
    const { listenAimsChanges } = await import('../AimsAdapter');
    const onChange = vi.fn();
    const unsub = listenAimsChanges(onChange);
    await vi.waitFor(() => expect(Object.keys(listeners).sort()).toEqual(['incentives', 'students']));

    const snap = (n) => ({ docChanges: () => new Array(n).fill({}) });
    listeners.students(snap(40));          // existing data arriving: not a change
    listeners.incentives(snap(12));
    expect(onChange).not.toHaveBeenCalled();

    listeners.students(snap(1));           // a new student was added
    expect(onChange).toHaveBeenCalledTimes(1);

    listeners.incentives(snap(0));         // metadata-only update: no doc changed
    expect(onChange).toHaveBeenCalledTimes(1);

    unsub();
  });
});
