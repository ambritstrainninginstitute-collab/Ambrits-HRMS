// [regression] Permanent delete on the real adapter with an in-memory Firestore: nothing of the candidate stays behind.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { store, files, failOn, bucket } = vi.hoisted(() => ({ store: new Map(), files: [], failOn: { col: '' }, bucket: [] }));
vi.mock('../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: null }, storage: {}, functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: () => async () => ({ data: {} }) }));
vi.mock('firebase/storage', () => ({ ref: (_s, path) => ({ path }), uploadBytes: async () => ({}), getDownloadURL: async () => 'url', deleteObject: async (r) => { files.push(r.path); }, listAll: async (r) => ({ items: bucket.filter((p) => p.startsWith(`${r.path}/`)).map((p) => ({ path: p })) }) }));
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
  store.clear(); files.length = 0; bucket.length = 0; failOn.col = '';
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

describe('deleteCandidate: background verification data', () => {
  beforeEach(() => {
    store.set('hrms_bgv_index/c1', { token: 'tok1' });
    store.set('hrms_bgv/tok1', { candidateId: 'c1', files: { f1: { path: 'bgv_uploads/tok1/aadhaar-1.pdf' }, evil: { path: 'hrms_documents/E1/salary.pdf' } } });
    store.set('hrms_bgv_index/c2', { token: 'tok2' });
    store.set('hrms_bgv/tok2', { candidateId: 'c2', files: { f1: { path: 'bgv_uploads/tok2/pan.pdf' } } });
    // aadhaar-0 was taken off the list by the candidate (the file stays in storage) and must still go
    bucket.push('bgv_uploads/tok1/aadhaar-0.pdf', 'bgv_uploads/tok1/aadhaar-1.pdf', 'bgv_uploads/tok2/pan.pdf', 'hrms_documents/E1/salary.pdf');
  });
  it('removes the case, the link entry and every file in that case folder, and nothing of anyone else', async () => {
    await db.deleteCandidate('c1');
    expect(store.has('hrms_bgv/tok1')).toBe(false);
    expect(store.has('hrms_bgv_index/c1')).toBe(false);
    expect(files.filter((p) => p.startsWith('bgv_uploads/')).sort()).toEqual(['bgv_uploads/tok1/aadhaar-0.pdf', 'bgv_uploads/tok1/aadhaar-1.pdf']);
    expect(files).not.toContain('hrms_documents/E1/salary.pdf'); // a candidate-written path outside the case folder is never followed
    expect(store.has('hrms_bgv/tok2') && store.has('hrms_bgv_index/c2')).toBe(true);
  });
  it('a refused BGV delete keeps the card, so the delete can be run again', async () => {
    failOn.col = 'hrms_bgv/';
    await expect(db.deleteCandidate('c1')).rejects.toThrow('refused');
    expect(store.has('hrms_candidates/c1')).toBe(true);
  });
});
