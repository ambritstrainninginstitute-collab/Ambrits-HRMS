import { describe, it, expect, vi, beforeEach } from 'vitest';

// AL Hannan: hrms_employees/AMB-002 is a nameless stub (pay only); his real record is keyed by his uid.
const docs = { 'AMB-002': { baseSalary: 20000 }, 'real-uid': { name: 'AL Hannan', employeeId: 'AMB-002', uid: 'real-uid' }, 'own-uid': { baseSalary: 5 } };
const writes = [];
vi.mock('firebase/firestore', async (orig) => {
  const actual = await orig();
  return {
    ...actual,
    doc: (_fs, col, id) => ({ col, id }),
    collection: (_fs, col) => ({ col }),
    query: (c, w) => ({ ...c, w }), where: (f, _op, v) => ({ f, v }), limit: () => null,
    getDoc: async (ref) => ({ exists: () => ref.col === 'hrms_employees' && ref.id in docs, data: () => docs[ref.id] || {} }),
    getDocs: async (q) => {
      const hit = q.col === 'hrms_employees' && Object.entries(docs).find(([, d]) => d[q.w?.f] === q.w?.v);
      return hit ? { empty: false, docs: [{ id: hit[0], ref: { col: 'hrms_employees', id: hit[0] }, data: () => hit[1] }] } : { empty: true, docs: [] };
    },
    setDoc: async (ref, data) => { writes.push({ ref, data }); },
    updateDoc: async () => {}, addDoc: async () => ({ id: 'audit' }), serverTimestamp: () => 'ts',
    onSnapshot: () => () => {}, orderBy: () => null, getCountFromServer: async () => ({ data: () => ({ count: 0 }) }),
  };
});

const { db, isStubEmployeeDoc } = await import('../HrmsFirestoreAdapter');

describe('a nameless stub doc never takes a person\'s edits', () => {
  beforeEach(() => { writes.length = 0; });

  it('salary edit by AMB-002 lands on the real record, not the stub', async () => {
    await db.updateEmployee('AMB-002', { baseSalary: 18000 });
    expect(writes.find((w) => w.ref.col === 'hrms_employees').ref.id).toBe('real-uid');
  });

  it('a nameless doc with no better match (uid-keyed override) is still written', async () => {
    await db.updateEmployee('own-uid', { baseSalary: 6 });
    expect(writes.find((w) => w.ref.col === 'hrms_employees').ref.id).toBe('own-uid');
  });

  it('adding someone whose employee id is already on the team is refused (edit them instead)', async () => {
    await expect(db.addEmployee({ employeeId: 'AMB-002', name: 'AL Hannan again' })).rejects.toThrow('already belongs');
    await db.addEmployee({ employeeId: 'AMB-099', name: 'New joiner' });
    expect(writes.find((w) => w.ref.col === 'hrms_employees').ref.id).toBe('AMB-099');
  });

  it('stub = no name, no employeeId, no uid', () => {
    expect(isStubEmployeeDoc({ baseSalary: 1 })).toBe(true);
    expect(isStubEmployeeDoc({ name: 'A' })).toBe(false);
    expect(isStubEmployeeDoc({ employeeId: 'AMB-1' })).toBe(false);
  });
});
