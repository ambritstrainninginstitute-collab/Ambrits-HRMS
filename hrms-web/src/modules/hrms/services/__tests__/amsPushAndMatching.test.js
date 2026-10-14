// [regression][negative][data-mapping] Whose punch is it, and what does the monthly AMS push say.
// Synthetic fixtures only. Nothing here reads or writes real data (AttendanceService is mocked).
import { describe, it, expect, vi } from 'vitest';

vi.mock('../../../../services/AttendanceService.js', () => ({
  default: { getRecordsInRange: vi.fn() },
}));
import AttendanceService from '../../../../services/AttendanceService.js';
import { computeMonthStats } from '../AmsAttendancePushService';
import { recordMatchesEmployee } from '../hrmsAccountUtils';

describe('recordMatchesEmployee', () => {
  const emp = { id: 'uid-1', employeeId: 'AMB-010', name: 'Asha Rao', email: 'asha@example.test', hikvisionId: 7 };
  it.each([
    ['employee id (case and spaces ignored)', { employeeId: ' amb-010 ' }],
    ['user id', { userId: 'uid-1' }],
    ['hikvision id', { hikvisionId: '7' }],
    ['email', { userEmail: 'ASHA@example.test' }],
    ['exact name', { employeeName: 'asha rao' }],
  ])('matches by %s', (_, rec) => expect(recordMatchesEmployee(emp, rec)).toBe(true));

  it('does NOT match on a shared name fragment (two staff, one first name)', () => {
    expect(recordMatchesEmployee(emp, { employeeName: 'Asha Rao Kumar' })).toBe(false);
    expect(recordMatchesEmployee(emp, { employeeName: 'Asha' })).toBe(false);
  });
  it('does not match an empty or unrelated record', () => {
    expect(recordMatchesEmployee(emp, {})).toBe(false);
    expect(recordMatchesEmployee(emp, { employeeId: 'AMB-011', userId: 'uid-2', employeeName: 'Ravi' })).toBe(false);
  });
  it('an employee with no identity fields matches nothing (no accidental empty === empty)', () => {
    expect(recordMatchesEmployee({}, {})).toBe(false);
    expect(recordMatchesEmployee({}, { employeeId: '', userId: '' })).toBe(false);
  });
});

describe('computeMonthStats (October 2026: 31 days, 4 Sundays = 27 business days)', () => {
  const emp = { id: 'uid-1', employeeId: 'AMB-010', name: 'Asha Rao' };
  const day = (date, extra) => [date, [{ employeeId: 'AMB-010', status: 'present', workMinutes: 480, ...extra }, { employeeId: 'AMB-999', status: 'present', workMinutes: 480 }]];

  it('counts only this employee, includes the 1st, and does not call everyone absent', async () => {
    AttendanceService.getRecordsInRange.mockResolvedValue(Object.fromEntries([
      day('2026-10-01'), day('2026-10-02', { status: 'late' }), day('2026-10-31'),
    ]));
    const s = await computeMonthStats(emp, 2026, 10);
    expect(AttendanceService.getRecordsInRange).toHaveBeenCalledWith('2026-10-01', '2026-10-31'); // local keys, not 09-30
    expect(s.totalDays).toBe(27);
    expect(s.presentDays).toBe(3);
    expect(s.lateDays).toBe(1);
    expect(s.absentDays).toBe(24);
  });

  it('[negative] a failed read throws, so the push reports an error instead of writing an all-absent month', async () => {
    AttendanceService.getRecordsInRange.mockRejectedValue(new Error('offline'));
    await expect(computeMonthStats(emp, 2026, 10)).rejects.toThrow('offline');
  });

  it('February in a leap year has 29 days', async () => {
    AttendanceService.getRecordsInRange.mockResolvedValue({});
    expect((await computeMonthStats(emp, 2028, 2)).totalDays).toBe(25); // 29 days - 4 Sundays
    expect(AttendanceService.getRecordsInRange).toHaveBeenLastCalledWith('2028-02-01', '2028-02-29');
  });
});
