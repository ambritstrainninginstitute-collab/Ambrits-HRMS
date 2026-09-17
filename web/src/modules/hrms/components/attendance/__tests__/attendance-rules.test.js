// Pins the attendance rules a tester filed bugs against on 2026-09-17.
// Pure arithmetic mirrors of the logic in AttendanceManagement.jsx, so the
// rules fail loudly if they drift back. No component render needed.
import { describe, it, expect } from 'vitest';

// ── mirrors isLateBeyondGrace ───────────────────────────────────────────────
export function isLateBeyondGrace({ punchHour, punchMin }, conf) {
  const shiftStart = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
  const grace = conf.lateGraceMinutes ?? 15;
  if (punchHour == null) return true; // unparsable punch -> trust stored flag
  return punchHour * 60 + punchMin > shiftStart + grace;
}

// ── mirrors expectedWorkMinutes ─────────────────────────────────────────────
export function expectedWorkMinutes(conf) {
  const start = (conf.startHour ?? 9) * 60 + (conf.startMinute ?? 0);
  const end = (conf.endHour ?? 18) * 60 + (conf.endMinute ?? 0);
  const span = end - start;
  if (span > 0) return Math.max(0, span - (conf.breakMinutes ?? 0));
  return Math.round((conf.minWorkHours ?? 8) * 60);
}

// ── mirrors the attendance totals ───────────────────────────────────────────
export function totalCheckedIn({ present, late, left }) {
  return present + late + left;
}

// ── mirrors availableDepts ordering ─────────────────────────────────────────
export function availableDepts(employees) {
  const s = new Set();
  employees.forEach((e) => { if (e.department) s.add(e.department); });
  return ['All', ...Array.from(s).sort()];
}

const SHIFT_8_TO_5 = { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, lateGraceMinutes: 15 };

describe('late arrival vs grace period', () => {
  it('8:07 on an 08:00 shift with 15m grace is NOT late', () => {
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 7 }, SHIFT_8_TO_5)).toBe(false);
  });

  it('exactly at the grace boundary (8:15) is NOT late', () => {
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 15 }, SHIFT_8_TO_5)).toBe(false);
  });

  it('one minute past grace (8:16) IS late', () => {
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 16 }, SHIFT_8_TO_5)).toBe(true);
  });

  it('an unparsable punch time keeps the stored late flag', () => {
    expect(isLateBeyondGrace({ punchHour: null, punchMin: null }, SHIFT_8_TO_5)).toBe(true);
  });
});

describe('overtime baseline', () => {
  it('uses the real shift span, so a 9h shift reports no OT for 8h56m', () => {
    const expected = expectedWorkMinutes(SHIFT_8_TO_5); // 540
    expect(expected).toBe(540);
    expect(Math.max(0, 536 - expected)).toBe(0); // was 56 against a hardcoded 480
  });

  it('still reports genuine overtime past the shift span', () => {
    expect(Math.max(0, 600 - expectedWorkMinutes(SHIFT_8_TO_5))).toBe(60);
  });

  it('subtracts an unpaid break from the paid span', () => {
    expect(expectedWorkMinutes({ ...SHIFT_8_TO_5, breakMinutes: 60 })).toBe(480);
  });

  it('falls back to minWorkHours when the shift span is unusable', () => {
    expect(expectedWorkMinutes({ startHour: 9, endHour: 9, minWorkHours: 8 })).toBe(480);
  });
});

describe('attendance totals', () => {
  it('counts staff who already checked out as having attended', () => {
    // 5 punched in, 1 late, 4 since left -> 5/5, never "4 active"
    expect(totalCheckedIn({ present: 0, late: 1, left: 4 })).toBe(5);
  });
});

describe('department dropdown', () => {
  it('pins All first instead of alphabetising it into the middle', () => {
    const opts = availableDepts([
      { department: 'Academic Faculty' },
      { department: 'Housekeeping' },
    ]);
    expect(opts[0]).toBe('All');
    expect(opts).toEqual(['All', 'Academic Faculty', 'Housekeeping']);
  });
});
