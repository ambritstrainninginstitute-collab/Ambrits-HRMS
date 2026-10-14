// [boundary][regression] Emergency Web Mode flag. HR's screens wrote it for months but no employee screen read it.
import { describe, it, expect } from 'vitest';
import { isWebPunchOn } from '../emergencyWebPunch';

describe('isWebPunchOn', () => {
  it('is on only when the flag is exactly true', () => {
    expect(isWebPunchOn({ allowManualWebPunch: true })).toBe(true);
    expect(isWebPunchOn({ allowManualWebPunch: false })).toBe(false);
  });
  it('fails closed on missing / odd input', () => {
    for (const v of [undefined, null, {}, { allowManualWebPunch: 'true' }, { allowManualWebPunch: 1 }, { calendarPolicy: {} }]) expect(isWebPunchOn(v)).toBe(false);
  });
  it('the top-level switch (dashboard card) beats the older calendarPolicy copy', () => {
    expect(isWebPunchOn({ allowManualWebPunch: false, calendarPolicy: { allowManualWebPunch: true } })).toBe(false);
    expect(isWebPunchOn({ allowManualWebPunch: true, calendarPolicy: { allowManualWebPunch: false } })).toBe(true);
  });
  it('falls back to the Settings page copy when the top-level flag was never set', () => {
    expect(isWebPunchOn({ calendarPolicy: { allowManualWebPunch: true } })).toBe(true);
  });
});
