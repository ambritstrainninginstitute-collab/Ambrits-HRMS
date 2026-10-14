import { describe, it, expect } from 'vitest';
import { statusForCheckIn } from '../checkInStatus';

const cfg = { startHour: 9, startMinute: 0, lateGraceMinutes: 15 };

describe('statusForCheckIn', () => {
  it('is present up to and including the grace limit', () => {
    expect(statusForCheckIn('08:45', cfg)).toBe('present');
    expect(statusForCheckIn('09:15', cfg)).toBe('present');
  });

  it('is late one minute after the grace limit', () => {
    expect(statusForCheckIn('09:16', cfg)).toBe('late');
    expect(statusForCheckIn('11:30', cfg)).toBe('late');
  });

  it('follows the employee\'s own shift and grace', () => {
    const custom = { startHour: 10, startMinute: 30, lateGraceMinutes: 10 };
    expect(statusForCheckIn('10:40', custom)).toBe('present');
    expect(statusForCheckIn('10:41', custom)).toBe('late');
  });

  it('is never late on an off day', () => {
    expect(statusForCheckIn('14:00', { ...cfg, isOff: true })).toBe('present');
  });

  it('falls back to a 9:00 shift with 15 minutes grace when the schedule is missing fields', () => {
    expect(statusForCheckIn('09:15', {})).toBe('present');
    expect(statusForCheckIn('09:16', {})).toBe('late');
  });

  it('is present when no schedule is known', () => {
    expect(statusForCheckIn('13:00', null)).toBe('present');
  });
});
