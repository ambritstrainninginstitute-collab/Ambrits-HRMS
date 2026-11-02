import { describe, it, expect } from 'vitest';
import { devicePunchesToday } from '../attendanceRules';

const at = (t) => new Date(`2026-10-05T${t}:00`).getTime();

describe('devicePunchesToday', () => {
  it('counts the machine only: a web check-in is not a punch', () => {
    const records = [{ platform: 'web', checkInTimeMs: at('10:00') }, { devicePunch: true, checkInTimeMs: at('09:00'), checkOutTimeMs: at('09:30') }];
    expect(devicePunchesToday(records)).toEqual({ punchesToday: 1, lastPunchMs: at('09:30') });
  });

  it('says nothing arrived when nothing did, and a midnight close is not a punch', () => {
    expect(devicePunchesToday([{ platform: 'web', checkInTimeMs: at('10:00') }])).toEqual({ punchesToday: 0, lastPunchMs: null });
    expect(devicePunchesToday([{ platform: 'biometric', checkInTimeMs: at('09:00'), checkOutTimeMs: at('23:59'), autoCheckedOut: true }]).lastPunchMs).toBe(at('09:00'));
  });
});
