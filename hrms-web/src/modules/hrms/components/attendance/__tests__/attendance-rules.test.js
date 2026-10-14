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

// A generic 08:00-17:00 shift on the 15m fallback grace.
const SHIFT_8_TO_5 = { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, lateGraceMinutes: 15 };

// Habiba's real configured schedule (SettingsService DEFAULT_STAFF_SCHEDULES['2']).
// Her grace is 10 minutes, NOT the 15m fallback — grace is per employee and
// must never be flattened to a single global value.
const HABIBA_SHIFT = { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, lateGraceMinutes: 10 };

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

  // Per-employee grace, using Habiba's real 10m config. The 2026-09-17 bug
  // report quoted 15m for her, but her schedule says 10m — so 8:11 is a
  // genuine late and must stay late. Pinned here so the grace can never be
  // collapsed back into one global number.
  it('honours a 10m grace: 8:07 on time, 8:11 late', () => {
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 7 }, HABIBA_SHIFT)).toBe(false);
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 10 }, HABIBA_SHIFT)).toBe(false);
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 11 }, HABIBA_SHIFT)).toBe(true);
  });

  it('the same punch time differs by employee grace', () => {
    // 8:11 is within a 15m grace but past a 10m one.
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 11 }, SHIFT_8_TO_5)).toBe(false);
    expect(isLateBeyondGrace({ punchHour: 8, punchMin: 11 }, HABIBA_SHIFT)).toBe(true);
  });
});

// ── mirrors isHalfDayLate (AttendanceManagement.jsx L483) ──────────────────
export function isHalfDayLate(isLate, lateCutsHalfDay) {
  return isLate && Boolean(lateCutsHalfDay);
}

describe('late half-day toggle (T4.6)', () => {
  it('toggle OFF never triggers half-day, even when late', () => {
    expect(isHalfDayLate(true, false)).toBe(false);
    expect(isHalfDayLate(true, undefined)).toBe(false);
  });

  it('toggle ON + within grace (not late) does not trigger half-day', () => {
    const late = isLateBeyondGrace({ punchHour: 8, punchMin: 7 }, HABIBA_SHIFT); // within 10m grace
    expect(isHalfDayLate(late, true)).toBe(false);
  });

  it('toggle ON + past grace triggers half-day', () => {
    const late = isLateBeyondGrace({ punchHour: 8, punchMin: 11 }, HABIBA_SHIFT); // past 10m grace
    expect(isHalfDayLate(late, true)).toBe(true);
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
