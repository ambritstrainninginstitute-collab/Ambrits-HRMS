// [boundary][regression][white-box] Incentives per payroll month, on each counselor's own salary day. TZ is pinned to IST in vitest.config.js.
import { describe, it, expect } from 'vitest';
import { cycleForMonth, calendarMonthInput } from '../incentiveCycles';

// The past-cycles list asks for a cycle by year and month index; these tests write 'YYYY-MM' for readability.
const cycleForMonthInput = (day, ym, items) => { const [y, m] = ym.split('-').map(Number); return cycleForMonth(day, y, m - 1, items); };

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const item = (date, amount = 200) => ({ id: `s-${date}`, date, amount });

describe('cycleForMonthInput: which window a month means', () => {
  it('salary day 10: May 2026 is 10 Apr to 9 May (payroll names a cycle by the month it is paid in)', () => {
    const c = cycleForMonthInput(10, '2026-05', []);
    expect([c.startKey, c.endKey]).toEqual(['2026-04-10', '2026-05-09']);
  });

  it('salary day 20: the same month is a different window, so counselors on other salary days do not share one', () => {
    const c = cycleForMonthInput(20, '2026-05', []);
    expect([c.startKey, c.endKey]).toEqual(['2026-04-20', '2026-05-19']);
  });

  it('crosses the year: January 2026 is 10 Dec 2025 to 9 Jan 2026', () => {
    const c = cycleForMonthInput(10, '2026-01', []);
    expect([c.startKey, c.endKey]).toEqual(['2025-12-10', '2026-01-09']);
  });

  it('salary day 31 clamps in short months instead of rolling over', () => {
    const c = cycleForMonthInput(31, '2026-05', []);
    expect([c.startKey, c.endKey]).toEqual(['2026-04-30', '2026-05-30']);
  });

  it('every month of a year gives contiguous cycles with no gap and no overlap', () => {
    for (const day of [1, 10, 15, 20, 28, 31]) {
      for (let m = 0; m < 11; m++) {
        const a = cycleForMonth(day, 2026, m, []);
        const b = cycleForMonth(day, 2026, m + 1, []);
        const next = new Date(a.end); next.setDate(next.getDate() + 1);
        expect(b.startKey, `day ${day} month ${m}`).toBe(key(next));
      }
    }
  });
});

describe('cycleForMonthInput: which incentives land in it', () => {
  const items = [item('2026-04-09'), item('2026-04-10', 500), item('2026-05-09', 200), item('2026-05-10'), item('2026-04-30', 25)];

  it('includes the first and last day of the window and nothing outside it', () => {
    const c = cycleForMonthInput(10, '2026-05', items);
    expect(c.items.map((i) => i.date).sort()).toEqual(['2026-04-10', '2026-04-30', '2026-05-09']);
  });

  it('adds up the amounts of exactly those items', () => {
    expect(cycleForMonthInput(10, '2026-05', items).total).toBe(725);
  });

  it('the day before the window belongs to the previous month, the day after to the next', () => {
    expect(cycleForMonthInput(10, '2026-04', items).items.map((i) => i.date)).toEqual(['2026-04-09']);
    expect(cycleForMonthInput(10, '2026-06', items).items.map((i) => i.date)).toEqual(['2026-05-10']);
  });

  it('the same items split differently for a counselor on salary day 20', () => {
    expect(cycleForMonthInput(20, '2026-05', items).items.map((i) => i.date).sort()).toEqual(['2026-04-30', '2026-05-09', '2026-05-10']);
  });

  it('a month with nothing in it is an empty cycle with a zero total, not an error', () => {
    const c = cycleForMonthInput(10, '2025-01', items);
    expect(c.items).toEqual([]);
    expect(c.total).toBe(0);
  });

  it('counts enrollments with no date separately instead of putting them in a month', () => {
    const c = cycleForMonthInput(10, '2026-05', [...items, { id: 'x', amount: 200 }]);
    expect(c.undated).toBe(1);
    expect(c.items.some((i) => i.id === 'x')).toBe(false);
  });

  it('treats a missing amount as 0 and a missing list as empty', () => {
    expect(cycleForMonthInput(10, '2026-05', [{ id: 'y', date: '2026-05-01' }]).total).toBe(0);
    expect(cycleForMonthInput(10, '2026-05', undefined).items).toEqual([]);
  });
});

describe('calendarMonthInput: the month itself, 1st to last day (how AIMS counts incentives)', () => {
  it.each([
    ['2026-05', '2026-05-01', '2026-05-31'],
    ['2026-04', '2026-04-01', '2026-04-30'],
    ['2026-02', '2026-02-01', '2026-02-28'],
    ['2028-02', '2028-02-01', '2028-02-29'], // leap year
    ['2026-12', '2026-12-01', '2026-12-31'],
  ])('%s runs %s to %s', (ym, from, to) => {
    const c = calendarMonthInput(ym, []);
    expect([c.startKey, c.endKey]).toEqual([from, to]);
  });

  const items = [item('2026-04-30', 100), item('2026-05-01', 200), item('2026-05-10', 300), item('2026-05-31', 400), item('2026-06-01', 500)];

  it('includes the 1st and the last day of the month and nothing outside it', () => {
    const c = calendarMonthInput('2026-05', items);
    expect(c.items.map((i) => i.date)).toEqual(['2026-05-01', '2026-05-10', '2026-05-31']);
    expect(c.total).toBe(900);
  });

  it('differs from the salary cycle for the same month and the same counselor', () => {
    const month = calendarMonthInput('2026-05', items).items.map((i) => i.date);
    const cycle = cycleForMonthInput(10, '2026-05', items).items.map((i) => i.date);
    expect(month).not.toEqual(cycle);
    expect(cycle).toEqual(['2026-04-30', '2026-05-01']); // 10 Apr to 9 May
  });

  it('equals the salary cycle only for salary day 1', () => {
    expect(calendarMonthInput('2026-05', items).items).toEqual(cycleForMonthInput(1, '2026-06', items).items);
  });

  it('counts undated enrollments separately and ignores a missing list', () => {
    expect(calendarMonthInput('2026-05', [...items, { id: 'x', amount: 5 }]).undated).toBe(1);
    expect(calendarMonthInput('2026-05', undefined).items).toEqual([]);
  });

  it.each(['', undefined, '2026-13', '2026', 'May 2026'])('%s is not a month [negative]', (bad) => {
    expect(calendarMonthInput(bad, [])).toBeNull();
  });
});

describe('bad input [negative]', () => {
  it.each([null, '2026-00', '26-05', '2026-5'])('%s is not a month, so the filter shows everything', (bad) => {
    expect(calendarMonthInput(bad, [])).toBeNull();
  });

  it('a bad salary day falls back to day 10 like payroll does', () => {
    const c = cycleForMonthInput('abc', '2026-05', []);
    expect([c.startKey, c.endKey]).toEqual(['2026-04-10', '2026-05-09']);
  });
});
