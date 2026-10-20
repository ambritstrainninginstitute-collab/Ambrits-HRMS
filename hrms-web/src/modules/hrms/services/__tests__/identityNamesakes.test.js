import { describe, it, expect, vi } from 'vitest';
vi.mock('../../../../config/firebase', () => ({ firestore: {} }));
vi.mock('firebase/firestore', () => ({ doc: vi.fn(() => ({})), collection: vi.fn(() => ({})), getDoc: vi.fn(), getDocs: vi.fn(), onSnapshot: vi.fn(() => () => {}), runTransaction: vi.fn(), setDoc: vi.fn(), query: vi.fn(), where: vi.fn() }));
import { areEmployeesSamePerson, getEmployeeIdentityTokens, OWNER, isSeparatedEmployee } from '../hrmsAccountUtils';
import { DEFAULT_STAFF_SCHEDULES } from '../../../../services/SettingsService';
import settingsService from '../../../../services/SettingsService';

const syid = { id: 'bDLyxizJcienCUwhQ4w6DwfvgsY2', employeeId: 'AMB-004', name: 'SYID', email: 'syid@ambrits.com', hikvisionId: '5' };

describe('namesakes never merge into staff/owner', () => {
  it('"Rashad Khan" (AMB-006) is not the owner', () => {
    expect(areEmployeesSamePerson({ id: 'x6', employeeId: 'AMB-006', name: 'Rashad Khan' }, { ...OWNER, id: OWNER.uid })).toBe(false);
  });
  it('attendance tokens: namesakes do not match, real staff records do', () => {
    const t = getEmployeeIdentityTokens(syid);
    expect(t.matchesRecord({ employeeName: 'Syed Ali', employeeId: 'AMB-009', userId: 'zz' })).toBe(false);
    expect(t.matchesRecord({ employeeId: 'AMB-004' })).toBe(true);
    expect(t.matchesRecord({ hikvisionId: '5', employeeName: 'x' })).toBe(true);
    expect(t.matchesRecord({ userId: 'bDLyxizJcienCUwhQ4w6DwfvgsY2' })).toBe(true);
    const owner = getEmployeeIdentityTokens({ ...OWNER, id: OWNER.uid });
    expect(owner.matchesRecord({ employeeName: 'Rashad Khan', employeeId: 'AMB-006' })).toBe(false);
    const mo = getEmployeeIdentityTokens({ id: 'm1', employeeId: 'AMB-010', name: 'Mohammed Arif' });
    expect(mo.matchesRecord({ employeeName: 'Mohammed Saleem', employeeId: 'AMB-011' })).toBe(false);
    expect(mo.matchesRecord({ employeeId: 'AMB-010' })).toBe(true);
  });
  it('"Syed Ali" gets the default schedule; SYID by id keeps his', () => {
    expect(settingsService._resolveKnownStaffSchedule({ name: 'Syed Ali', employeeId: 'AMB-009', email: 'syed.ali@x.com' })).toBe(null);
    expect(settingsService._resolveKnownStaffSchedule({ hikvisionId: '5' })).toBe(DEFAULT_STAFF_SCHEDULES['5']);
    expect(settingsService._resolveKnownStaffSchedule({ employeeId: 'AMB-004' })).toBe(DEFAULT_STAFF_SCHEDULES['5']);
  });
});

describe('separation effective-dated', () => {
  it('Notice Period counts as separated only from separationDate', () => {
    expect(isSeparatedEmployee({ status: 'Notice Period', separationDate: '2026-10-01' }, '2026-10-20')).toBe(true);
    expect(isSeparatedEmployee({ status: 'Notice Period', separationDate: '2026-11-01' }, '2026-10-20')).toBe(false);
    expect(isSeparatedEmployee({ status: 'Notice Period' }, '2026-10-20')).toBe(false);
  });
  it('Resigned behaves like Separated', () => {
    expect(isSeparatedEmployee({ status: 'Resigned' }, '2026-10-20')).toBe(true);
    expect(isSeparatedEmployee({ status: 'Resigned', separationDate: '2026-11-01' }, '2026-10-20')).toBe(false);
  });
});
