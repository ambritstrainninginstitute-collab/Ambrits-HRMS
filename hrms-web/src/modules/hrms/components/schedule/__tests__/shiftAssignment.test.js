// [regression][data-mapping] Shift cards all said "0 assigned": staff pointed at a default shift id that is not in the catalogue.
import { describe, it, expect } from 'vitest';
import { resolveShiftId, deriveAssignments } from '../shiftAssignment';

const shifts = [
  { id: 'SHF-HABIBA', name: 'Senior Faculty & Ops (Habiba)', type: 'Custom', assignedStaff: 'Habiba' },
  { id: 'SHF-HANNAN', name: 'Counseling (AL Hannan)', type: 'Custom', assignedStaff: 'AL Hannan' },
  { id: 'SHF-GEN', name: 'General Faculty Shift', type: 'General', isDefault: true },
];

describe('resolveShiftId', () => {
  it('uses the shift saved on the employee when it exists in the catalogue (workSchedule first)', () => {
    expect(resolveShiftId({ name: 'X', workSchedule: { shiftId: 'SHF-GEN' }, shiftId: 'SHF-HABIBA' }, shifts)).toBe('SHF-GEN');
    expect(resolveShiftId({ name: 'X', shiftId: 'SHF-HANNAN' }, shifts)).toBe('SHF-HANNAN');
  });
  it('[regression] a saved id that is not in the catalogue is ignored, not shown as 0 assigned', () => {
    expect(resolveShiftId({ name: 'Nobody', shiftId: 'SHF-01' }, shifts)).toBe('SHF-GEN');
  });
  it('finds the per-person shift named for the employee', () => {
    expect(resolveShiftId({ name: 'Habiba' }, shifts)).toBe('SHF-HABIBA');
    expect(resolveShiftId({ name: 'Al Hannan' }, shifts)).toBe('SHF-HANNAN');
  });
  it('falls back to the default (general) shift, then to the first general one', () => {
    expect(resolveShiftId({ name: 'New Joiner' }, shifts)).toBe('SHF-GEN');
    expect(resolveShiftId({ name: 'New Joiner' }, [{ id: 'G2', type: 'General' }])).toBe('G2');
  });
  it('[boundary] an empty catalogue gives null, never a made-up id', () => {
    expect(resolveShiftId({ name: 'Habiba' }, [])).toBeNull();
    expect(resolveShiftId({}, undefined)).toBeNull();
  });
  it('a short word inside another name does not match ("Ali" vs "Khalid Noor")', () => {
    expect(resolveShiftId({ name: 'Ali' }, [{ id: 'S', type: 'Custom', assignedStaff: 'Khalid Noor' }, ...shifts.slice(2)])).toBe('SHF-GEN');
  });
});

describe('deriveAssignments', () => {
  it('assigns every active employee, skips relieved ones, and counts per shift', () => {
    const emps = [{ employeeId: 'A1', name: 'Habiba' }, { employeeId: 'A2', name: 'AL Hannan' }, { employeeId: 'A3', name: 'New' }, { employeeId: 'A4', name: 'Gone', status: 'Relieved' }];
    const a = deriveAssignments(emps, shifts);
    expect(a.map((x) => [x.employeeId, x.shiftId])).toEqual([['A1', 'SHF-HABIBA'], ['A2', 'SHF-HANNAN'], ['A3', 'SHF-GEN']]);
  });
});
