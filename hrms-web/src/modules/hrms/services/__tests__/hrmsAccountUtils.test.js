import { describe, it, expect } from 'vitest';
import { SEPARATION_CATEGORIES } from '../../components/employee/EmployeeSeparationModal';
import {
  isExcludedAccount,
  isExcludedFromPayroll,
  computeAttendanceState,
  getEmployeeIdentityTokens,
  assertSafeWriteTarget,
  areEmployeesSamePerson,
  isOwnerAccount,
  keepSingleOwner,
  OWNER,
  isSeparatedEmployee,
  isInactiveEmployee,
  separationStatusFor
} from '../hrmsAccountUtils';

describe('hrmsAccountUtils', () => {
  describe('computeAttendanceState', () => {
    it('returns on_leave if hasApprovedLeaveToday is true', () => {
      expect(computeAttendanceState(null, true)).toBe('on_leave');
      expect(computeAttendanceState({ status: 'present' }, true)).toBe('on_leave');
    });

    it('returns absent if record is null and no leave', () => {
      expect(computeAttendanceState(null, false)).toBe('absent');
    });

    it('returns left if checkOutTime exists', () => {
      expect(computeAttendanceState({ checkOutTime: '17:00' }, false)).toBe('left');
      expect(computeAttendanceState({ checkOutTimeMs: 12345 }, false)).toBe('left');
      expect(computeAttendanceState({ outTimeStr: '17:00' }, false)).toBe('left');
    });

    it('returns late if status is late', () => {
      expect(computeAttendanceState({ status: 'Late' }, false)).toBe('late');
      expect(computeAttendanceState({ state: 'late' }, false)).toBe('late');
    });

    it('returns present if status is present or workStatus indicates working', () => {
      expect(computeAttendanceState({ status: 'present' }, false)).toBe('present');
      expect(computeAttendanceState({ workStatus: 'client_visit' }, false)).toBe('present');
      expect(computeAttendanceState({ checkInTime: '09:00' }, false)).toBe('present');
      expect(computeAttendanceState({ checkIn: true }, false)).toBe('present');
    });

    it('returns absent for empty or unknown status with no check-in', () => {
      expect(computeAttendanceState({ status: 'unknown' }, false)).toBe('absent');
      expect(computeAttendanceState({}, false)).toBe('absent');
    });
  });

  describe('getEmployeeIdentityTokens', () => {
    it('handles null/undefined gracefully', () => {
      const { idSet, nameTokens, emailSet, matchesRecord } = getEmployeeIdentityTokens(null);
      expect(idSet.size).toBe(0);
      expect(nameTokens.size).toBe(0);
      expect(emailSet.size).toBe(0);
      expect(matchesRecord(null)).toBe(false);
      expect(matchesRecord({ id: '123' })).toBe(false);
    });

    it('extracts tokens from object correctly', () => {
      const emp = {
        id: '123',
        employeeId: 'AMB-05',
        name: 'John Doe',
        email: 'john@ambrits.com',
        hikvisionId: '99'
      };
      const { idSet, nameTokens, emailSet, matchesRecord } = getEmployeeIdentityTokens(emp);
      expect(idSet.has('123')).toBe(true);
      expect(idSet.has('AMB-05')).toBe(true);
      expect(idSet.has('99')).toBe(true);
      expect(emailSet.has('john@ambrits.com')).toBe(true);
      expect(nameTokens.has('john doe')).toBe(true);
      expect(nameTokens.has('johndoe')).toBe(true);
      expect(nameTokens.has('john')).toBe(true);
      
      expect(matchesRecord({ id: '123' })).toBe(true);
      expect(matchesRecord({ employeeId: 'amb-05' })).toBe(true);
      expect(matchesRecord({ name: 'John' })).toBe(false); // first-name namesake must not match
      expect(matchesRecord({ hikvisionId: '99' })).toBe(true);
      expect(matchesRecord({ email: 'john@ambrits.com' })).toBe(true);
    });

    it('handles Habiba and Hannan strictly', () => {
      const habiba = getEmployeeIdentityTokens({ name: 'Habiba', employeeId: 'AMB-001' });
      const hannan = getEmployeeIdentityTokens({ name: 'Al Hannan', employeeId: 'AMB-01' });

      // Habiba should not match Hannan's IDs
      expect(habiba.matchesRecord({ employeeId: 'AMB-01' })).toBe(false);
      expect(habiba.matchesRecord({ name: 'Hannan' })).toBe(false);

      // Hannan should not match Habiba's IDs
      expect(hannan.matchesRecord({ employeeId: 'AMB-001' })).toBe(false);
      expect(hannan.matchesRecord({ name: 'Habiba' })).toBe(false);
    });
  });

  describe('areEmployeesSamePerson', () => {
    it('matches by exact ID or UID', () => {
      expect(areEmployeesSamePerson({ id: '123' }, { id: '123' })).toBe(true);
      expect(areEmployeesSamePerson({ uid: '456' }, { uid: '456' })).toBe(true);
    });

    it('matches by canonical employeeId properly', () => {
      expect(areEmployeesSamePerson({ employeeId: 'AMB-003' }, { employeeId: 'AMB-03' })).toBe(true);
      // Hannan AMB-01 vs Habiba AMB-001 is prevented if names conflict.
      expect(areEmployeesSamePerson(
        { employeeId: 'AMB-01', name: 'Hannan' },
        { employeeId: 'AMB-001', name: 'Habiba' }
      )).toBe(false);
    });

    it('matches by email', () => {
      expect(areEmployeesSamePerson({ email: 'test@ambrits.com' }, { email: 'TEST@ambrits.com' })).toBe(true);
    });

    it('matches by ambrits.com domain alias prefix', () => {
      expect(areEmployeesSamePerson({ email: 'john22@ambrits.com' }, { email: 'john@ambrits.com' })).toBe(true);
      expect(areEmployeesSamePerson({ name: 'Jane', email: 'jane@ambrits.com' }, { name: 'John', email: 'john@ambrits.com' })).toBe(false);
    });
  });

  describe('assertSafeWriteTarget', () => {
    it('allows permitted collections', () => {
      expect(() => assertSafeWriteTarget('hrms_employees')).not.toThrow();
      expect(() => assertSafeWriteTarget('hrms_payroll')).not.toThrow();
      expect(() => assertSafeWriteTarget('hrms_leave_requests')).not.toThrow();
      expect(() => assertSafeWriteTarget('leaveRequests')).not.toThrow(); // HrmsFirestoreAdapter writes leave requests here
    });

    it('blocks forbidden collections', () => {
      expect(() => assertSafeWriteTarget('users')).toThrow(/CRITICAL SECURITY VIOLATION/);
      expect(() => assertSafeWriteTarget('attendance')).toThrow(/CRITICAL SECURITY VIOLATION/);
      expect(() => assertSafeWriteTarget('config')).toThrow(/CRITICAL SECURITY VIOLATION/);
      expect(() => assertSafeWriteTarget('expenses')).toThrow(/CRITICAL SECURITY VIOLATION/);
      expect(() => assertSafeWriteTarget('reports')).toThrow(/CRITICAL SECURITY VIOLATION/);
      expect(() => assertSafeWriteTarget('settings')).toThrow(/CRITICAL SECURITY VIOLATION/);
    });

    it('blocks subcollections of forbidden collections', () => {
      expect(() => assertSafeWriteTarget('attendance/2026-09-24/records')).toThrow(/CRITICAL SECURITY VIOLATION/);
      expect(() => assertSafeWriteTarget('users/123/profile')).toThrow(/CRITICAL SECURITY VIOLATION/);
    });
  });

  describe('Legacy Seed Handling', () => {
    it('uses legacy seed for missing canonical ID', () => {
      // Habiba
      const habiba = getEmployeeIdentityTokens({ email: 'habiba@ambrits.com' });
      expect(habiba.idSet.has('AMB-001')).toBe(true);
    });

    it('falls back to provided ID if no legacy seed', () => {
      const tokens = getEmployeeIdentityTokens({ id: 'custom-id', name: 'Unknown Employee' });
      expect(tokens.idSet.has('custom-id')).toBe(true);
    });
  });

  describe('isExcludedAccount and isExcludedFromPayroll', () => {
    it('includes Rasshad Ahmed (Director/Admin EMP001) in roster & attendance but excludes from payroll', () => {
      expect(isExcludedAccount({ name: 'Rashad Ahmed', employeeId: 'EMP001' })).toBe(false);
      expect(isExcludedAccount({ email: 'ambritstrainninginstitute@gmail.com' })).toBe(false);
      expect(isExcludedFromPayroll({ name: 'Rashad Ahmed', employeeId: 'EMP001' })).toBe(true);
      expect(isExcludedFromPayroll({ email: 'ambritstrainninginstitute@gmail.com' })).toBe(true);
      expect(isExcludedFromPayroll({ role: 'owner' })).toBe(true);
      expect(isExcludedFromPayroll({ role: 'director' })).toBe(true);
    });

    it('excludes ambrits system account', () => {
      expect(isExcludedAccount({ email: 'aim12@gmail.com' })).toBe(true);
      expect(isExcludedAccount({ name: 'ambrits' })).toBe(true);
    });

    it('excludes generic admins', () => {
      expect(isExcludedAccount({ name: 'seed admin' })).toBe(true);
      expect(isExcludedAccount({ email: 'admin@system.local' })).toBe(true);
    });

    it('does not exclude regular employees', () => {
      expect(isExcludedAccount({ name: 'John Doe', email: 'john@ambrits.com', role: 'Faculty' })).toBe(false);
      expect(isExcludedAccount({ employeeId: 'AMB-005', name: 'Sabita' })).toBe(false);
    });

    it('does not vanish a real hire whose email or title merely contains "admin"/"system"', () => {
      // FINDING: a bare .includes('system') / .includes('admin@') dropped any
      // real employee whose name/email happened to contain that substring —
      // e.g. an IT hire emailed sysadmin@ambrits.com, or titled "Ecosystem
      // Manager" — silently out of payroll and the roster, no error shown.
      expect(isExcludedAccount({ name: 'Priya Nair', email: 'sysadmin@ambrits.com', role: 'Faculty' })).toBe(false);
      expect(isExcludedAccount({ name: 'Ecosystem Manager', email: 'x@ambrits.com', role: 'Manager' })).toBe(false);
    });
  });
});

describe('owner identity (Rasshad Ahmed, EMP001): matched by explicit identity only, never by a name fragment', () => {
  it.each([
    [{ employeeId: 'EMP001' }],
    [{ employeeId: 'emp001-alt' }],
    [{ email: 'ambritstrainninginstitute@gmail.com' }],
    [{ email: ' AmbritsTrainingHub@gmail.com ' }],
    [{ name: 'RASSHAD AHMED' }],
    [{ name: ' Rashad Ahmed ' }],
    [{ id: 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2' }],
    [{ attendanceUid: 'gSiLql452MgtRTIXsYMeZa50RZ13' }],
  ])('%j is the owner', (emp) => {
    expect(isOwnerAccount(emp)).toBe(true);
  });

  it.each([
    [{ name: 'Rashad Khan', employeeId: 'AMB-010' }],
    [{ name: 'Mohammed Rashad' }],
    [{ name: 'Rashad' }],
    [{ name: 'Second Admin', role: 'admin', employeeId: 'AMB-011' }],
    [{ employeeId: 'AMB-003', name: 'Safa Mahveen' }],
    [null],
    [undefined],
  ])('%j is NOT the owner (a namesake or another admin must not be merged into the Director)', (emp) => {
    expect(isOwnerAccount(emp)).toBe(false);
  });

  it('keepSingleOwner collapses the owner\'s duplicate logins but never removes a namesake employee', () => {
    const list = [
      { id: 'a', name: 'Habiba', employeeId: 'AMB-001' },
      { id: 'o1', name: 'RASSHAD AHMED', employeeId: 'EMP001' },
      { id: 'k', name: 'Rashad Khan', employeeId: 'AMB-010' },
      { id: 'o2', name: 'RASSHAD AHMED', employeeId: 'EMP001-ALT', email: 'ambritstraininghub@gmail.com' },
      { id: 's', name: 'Safa Mahveen', employeeId: 'AMB-003' },
    ];
    const copy = JSON.parse(JSON.stringify(list));
    const out = keepSingleOwner(list);
    expect(out.map((e) => e.id)).toEqual(['a', 'o1', 'k', 's']);
    expect(list).toEqual(copy); // input untouched
  });

  it('keepSingleOwner leaves a roster with no owner exactly as it is', () => {
    const list = [{ id: 'a', name: 'Habiba' }, { id: 'k', name: 'Rashad Khan' }];
    expect(keepSingleOwner(list)).toEqual(list);
  });

  it('OWNER carries the display values used in place of hardcoded strings', () => {
    expect(OWNER).toMatchObject({ employeeId: 'EMP001', name: 'RASSHAD AHMED', designation: 'Director & Founder', hikvisionId: '1' });
    expect(Object.isFrozen(OWNER)).toBe(true);
  });
});

describe('separation is effective-dated: a person is gone from their separation date, not from the click', () => {
  const TODAY = '2026-10-20';
  const emp = (status, extra = {}) => ({ id: 'e1', name: 'X', status, ...extra });

  it('Separated / Relieved / Absconded with no future date are separated', () => {
    expect(isSeparatedEmployee(emp('Separated', { separationDate: '2026-10-01' }), TODAY)).toBe(true);
    expect(isSeparatedEmployee(emp('Separated', { separationDate: TODAY }), TODAY)).toBe(true);
    expect(isSeparatedEmployee(emp('Relieved'), TODAY)).toBe(true);
    expect(isSeparatedEmployee(emp('Absconded', { separationDate: '2026-10-19' }), TODAY)).toBe(true);
    expect(isSeparatedEmployee(emp('Active', { separatedAt: '2026-10-01T00:00:00Z' }), TODAY)).toBe(true);
  });
  it('a future separation date means still working (serving notice): not separated yet', () => {
    expect(isSeparatedEmployee(emp('Separated', { separationDate: '2026-10-31' }), TODAY)).toBe(false);
    expect(isInactiveEmployee(emp('Separated', { separationDate: '2026-10-31' }), TODAY)).toBe(false);
  });
  it('working statuses are never separated, including the existing Notice Period status', () => {
    for (const s of ['Active', 'Probation', 'Confirmed', 'Notice Period']) {
      expect(isSeparatedEmployee(emp(s), TODAY)).toBe(false);
      expect(isInactiveEmployee(emp(s), TODAY)).toBe(false);
    }
    expect(isSeparatedEmployee(null, TODAY)).toBe(false);
  });
  it('isInactiveEmployee = separated OR Withdrawn (what every roster, dashboard and attendance list must skip)', () => {
    expect(isInactiveEmployee(emp('Withdrawn'), TODAY)).toBe(true);
    expect(isInactiveEmployee(emp('Relieved'), TODAY)).toBe(true);
    expect(isInactiveEmployee(emp('Separated', { separationDate: '2026-09-30' }), TODAY)).toBe(true);
    expect(isInactiveEmployee(null, TODAY)).toBe(true);
  });
  it('the status chosen at separation: notice stays Notice Period, absconded is immediate, the rest Separated', () => {
    expect(separationStatusFor('On Notice Period')).toBe('Notice Period');
    expect(separationStatusFor('Absconded / Did Not Report')).toBe('Absconded');
    for (const c of ['Resigned (Notice Served)', 'Mutual Separation', 'Contract Concluded']) expect(separationStatusFor(c)).toBe('Separated');
  });
});

describe('restricted_admin logins are not staff', () => {
  const mgr = { name: 'Hiring Manager', email: 'manager@ambrits.com', role: 'restricted_admin', employeeId: 'K3J9X2QA', moduleAccess: ['recruitment'] };
  it('stay out of the roster, attendance, headcount and payroll like an admin login', () => {
    expect(isExcludedAccount(mgr)).toBe(true);
    expect(isExcludedFromPayroll(mgr)).toBe(true);
  });
  it('a real employee is still included', () => {
    expect(isExcludedAccount({ name: 'Habiba', email: 'h@x.com', role: 'employee', employeeId: 'AMB-001' })).toBe(false);
  });
});

describe('auditActor', () => {
  it('the literal role word never hides who acted, or a limited login\'s entry would be refused by the rules', async () => {
    const { auditActor } = await import('../hrmsAccountUtils');
    expect(auditActor('admin', 'mgr@x.com')).toBe('mgr@x.com');
    expect(auditActor(null, 'mgr@x.com')).toBe('mgr@x.com');
    expect(auditActor('system', 'mgr@x.com')).toBe('system');
    expect(auditActor('admin', null)).toBe('admin');
    expect(auditActor(null, null)).toBe('unknown');
  });
});

describe('Terminated separation category', () => {
  it('is offered and maps to Separated (not Notice Period, not Absconded)', () => {
    expect(SEPARATION_CATEGORIES).toContain('Terminated');
    expect(separationStatusFor('Terminated')).toBe('Separated');
  });
});
