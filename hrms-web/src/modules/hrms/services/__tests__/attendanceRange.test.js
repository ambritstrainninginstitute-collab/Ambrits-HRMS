// [boundary][regression][white-box] Dates behind the staff attendance popup. TZ is pinned to IST in vitest.config.js.
import { describe, it, expect } from 'vitest';
import { attendanceRange, RANGE_TABS } from '../attendanceRange';
import { calcPayrollCycleWindow } from '../HrmsFirestoreAdapter';

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const span = (type, emp, now) => { const r = attendanceRange(type, emp, now); return [key(r.start), key(r.end), r.label]; };
const OCT2 = new Date(2026, 9, 2, 14, 30);

describe('Last 30 Days [regression: was a fixed 14th to 14th]', () => {
  it('is the 30 days ending today, inclusive', () => {
    const [s, e] = span('last_30', {}, OCT2);
    expect([s, e]).toEqual(['2026-09-03', '2026-10-02']);
  });
  it('crosses the year boundary', () => expect(span('last_30', {}, new Date(2026, 0, 5)).slice(0, 2)).toEqual(['2025-12-07', '2026-01-05']));
  it('heading shows the same dates the numbers use', () => expect(span('last_30', {}, OCT2)[2]).toBe('Last 30 Days (03/09/2026 – 02/10/2026)'));
  it('shows the year on both ends when it crosses a year', () => expect(span('last_30', {}, new Date(2026, 0, 5))[2]).toContain('07/12/2025 – 05/01/2026'));
});

describe('Last 60 Days', () => {
  it('is 60 days inclusive', () => expect(span('all', {}, OCT2).slice(0, 2)).toEqual(['2026-08-04', '2026-10-02']));
});

describe('Salary Cycle [regression: heading was typed text, button said 11th-10th for everyone]', () => {
  it('uses the person\'s own salary day, same window as payroll', () => {
    for (const day of [6, 10, 15, 19, 29, 30, 31]) {
      const w = calcPayrollCycleWindow(day, OCT2);
      const r = attendanceRange('salary_cycle', { salaryDay: day }, OCT2);
      expect(key(r.start)).toBe(key(w.start));
    }
  });
  it('reads the salary day from workSchedule or cycleCutoffDay when salaryDay is missing', () => {
    expect(span('salary_cycle', { workSchedule: { salaryDay: 19 } }, OCT2)[0]).toBe('2026-09-19');
    expect(span('salary_cycle', { cycleCutoffDay: 15 }, OCT2)[0]).toBe('2026-09-15');
  });
  it('falls back to day 10 for missing or nonsense input', () => {
    expect(span('salary_cycle', {}, OCT2)[0]).toBe('2026-09-10');
    expect(span('salary_cycle', { salaryDay: 99 }, OCT2)[0]).toBe('2026-09-10');
  });
  it('the heading names the whole cycle and says so far while it is still running', () => {
    const [, end, label] = span('salary_cycle', { salaryDay: 10 }, OCT2);
    expect(end).toBe('2026-10-02');
    expect(label).toBe('Salary Cycle (10/09/2026 – 09/10/2026, so far)');
  });
});

describe('This Month', () => {
  it('runs from the 1st to today, headed with the month name', () => {
    const [s, e, label] = span('this_month', {}, OCT2);
    expect([s, e]).toEqual(['2026-10-01', '2026-10-02']);
    expect(label).toContain('October 2026');
  });
});

describe('every range', () => {
  it('never ends after today and never starts after it ends', () => {
    for (const t of RANGE_TABS.map((x) => x.id)) {
      for (const now of [OCT2, new Date(2026, 1, 28), new Date(2028, 1, 29), new Date(2026, 11, 31, 23, 59)]) {
        const r = attendanceRange(t, { salaryDay: 31 }, now);
        expect(r.end.getTime()).toBeLessThanOrEqual(new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999).getTime());
        expect(r.start.getTime()).toBeLessThanOrEqual(r.end.getTime());
      }
    }
  });
  it('the four tab names are plain and carry no hand-typed dates', () => {
    expect(RANGE_TABS.map((t) => t.label).join(' ')).not.toMatch(/\d+(st|nd|rd|th)|Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec/);
  });
});

describe('past salary cycles and 90 days', () => {
  it('steps back one whole cycle at a time, with no gap or overlap', () => {
    const at = (n) => { const r = attendanceRange('salary_cycle', { salaryDay: 10 }, OCT2, n); return [key(r.start), key(r.end)]; };
    expect(at(1)).toEqual(['2026-08-10', '2026-09-09']);
    expect(at(2)).toEqual(['2026-07-10', '2026-08-09']);
    expect(attendanceRange('salary_cycle', {}, OCT2, 1).label).toMatch(/^Past Salary Cycle/);
  });
  it('salary day 31 through a short February stays contiguous', () => {
    const at = (n) => { const r = attendanceRange('salary_cycle', { salaryDay: 31 }, new Date(2026, 2, 15), n); return [key(r.start), key(r.end)]; };
    expect(at(0)[0]).toBe('2026-02-28');
    expect(at(1)).toEqual(['2026-01-31', '2026-02-27']);
  });
  it('Last 90 Days is the 90 days ending today', () => {
    expect(span('last_90', {}, OCT2).slice(0, 2)).toEqual(['2026-07-05', '2026-10-02']);
  });
});
