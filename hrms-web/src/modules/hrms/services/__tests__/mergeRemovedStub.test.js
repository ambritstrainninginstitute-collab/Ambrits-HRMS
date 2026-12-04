// [regression] Humaira vanished from the staff list: an old removed AIMS stub (hrms_employees/<aims uid>, deleted: true)
// shares her AIMS id, was merged into her row and carried "deleted" onto her. The face-machine check then kept re-creating
// her (AMB-009..015, pay 0). A removed side record must never hide a live person; a person's own removed record still does.
import { describe, it, expect } from 'vitest';
import { mergeEmployeeRows } from '../HrmsFirestoreAdapter';

const login = (o) => ({ role: 'employee', ...o });

describe('mergeEmployeeRows and removed records', () => {
  it('a removed AIMS stub never hides the live person', () => {
    const raw = [login({ id: 'U7', name: 'HUMAIRA KHANAM ANJUM', employeeId: 'AMB-007', aimsUid: 'A7', email: 'h@x.com' })];
    const own = { id: 'U7', uid: 'U7', name: 'HUMAIRA KHANAM ANJUM', employeeId: 'AMB-007', aimsUid: 'A7', baseSalary: 27000 };
    const stub = { id: 'A7', uid: 'A7', aimsUid: 'A7', deleted: true };
    const overrides = { U7: own, A7: stub };
    const out = mergeEmployeeRows(raw, [own, stub], overrides);
    const h = out.find((e) => e.name === 'HUMAIRA KHANAM ANJUM');
    expect(h).toBeTruthy();
    expect(h.deleted).toBeFalsy();
  });

  it('the person\'s own removed record still removes them (Sabita)', () => {
    const raw = [login({ id: 'U5', name: 'SABITA', employeeId: 'AMB-005' })];
    const own = { id: 'U5', uid: 'U5', name: 'Sabita', employeeId: 'AMB-005', deleted: true };
    const out = mergeEmployeeRows(raw, [own], { U5: own });
    expect(out.find((e) => /sabita/i.test(e.name)).deleted).toBe(true);
  });
});
