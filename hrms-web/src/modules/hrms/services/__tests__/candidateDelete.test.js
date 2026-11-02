// [regression] Permanent delete on the real adapter with an in-memory Firestore: nothing of the candidate stays behind.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { store, files, failOn } = vi.hoisted(() => ({ store: new Map(), files: [], failOn: { col: '' } }));
vi.mock('../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: null }, storage: {}, functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: () => async () => ({ data: {} }) }));
vi.mock('firebase/storage', () => ({ ref: (_s, path) => ({ path }), uploadBytes: async () => ({}), getDownloadURL: async () => 'url', deleteObject: async (r) => { files.push(r.path); } }));
vi.mock('../../../../services/AttendanceService', () => ({ default: {} }));
vi.mock('../../../../services/SettingsService', () => ({ default: {} }));
vi.mock('firebase/firestore', async (orig) => {
  const snap = (path, v) => ({ id: path.split('/').pop(), ref: { path }, exists: () => v !== undefined, data: () => v });
  return {
    ...(await orig()),
    collection: (_fs, col) => ({ col }),
    query: (q, ...clauses) => ({ col: q.col, clauses }),
    where: (f, op, val) => ({ f, op, val }),
    doc: (_fs, col, id) => ({ path: `${col}/${id}` }),
    getDoc: async (r) => snap(r.path, store.get(r.path)),
    getDocs: async (q) => ({ docs: [...store].filter(([k, v]) => k.startsWith(`${q.col}/`) && q.clauses.every((c) => v[c.f] === c.val)).map(([k, v]) => snap(k, v)) }),
    deleteDoc: async (r) => { if (failOn.col && r.path.startsWith(failOn.col)) throw new Error('refused'); store.delete(r.path); },
    addDoc: async () => ({ id: 'x' }),
    serverTimestamp: () => 'TS',
  };
});
import { db } from '../HrmsFirestoreAdapter';

beforeEach(() => {
  store.clear(); files.length = 0; failOn.col = '';
  store.set('hrms_candidates/c1', { name: 'Asha' });
  store.set('hrms_application_answers/c1', { responses: [] });
  store.set('hrms_application_files/c1', { files: { cv: { path: 'careers_uploads/c1/cv.pdf' }, other: { path: 'careers_uploads/c2/not-mine.pdf' } } });
  store.set('hrms_interviews/i1', { candidateId: 'c1' });
  store.set('hrms_interviews/i2', { candidateId: 'c1' });
  store.set('hrms_interviews/i9', { candidateId: 'c2' });
});

describe('deleteCandidate', () => {
  it('removes the card, answers, file list, own uploads and every interview record of that candidate only', async () => {
    await db.deleteCandidate('c1');
    expect([...store.keys()]).toEqual(['hrms_interviews/i9']);
    expect(files).toEqual(['careers_uploads/c1/cv.pdf']);
  });
  it('a refused interview delete keeps the card, so the delete can be run again', async () => {
    failOn.col = 'hrms_interviews/';
    await expect(db.deleteCandidate('c1')).rejects.toThrow('refused');
    expect(store.has('hrms_candidates/c1')).toBe(true);
  });
});
