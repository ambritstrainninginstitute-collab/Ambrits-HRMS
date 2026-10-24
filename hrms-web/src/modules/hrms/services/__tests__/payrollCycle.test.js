// [boundary][regression][white-box] Payroll cycle windows. TZ is pinned to IST in vitest.config.js.
import { describe, it, expect } from 'vitest';
import { calcPayrollCycleWindow, cycleDateKeys, calcPayoutCycleWindow, payoutCycleDateKeys } from '../HrmsFirestoreAdapter';

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const keys = (day, y, m, d = 5) => { const w = calcPayrollCycleWindow(day, new Date(y, m, d)); return [key(w.start), key(w.end)]; };

describe('calcPayrollCycleWindow: active cycles and rollover', () => {
  it('salary day 10 on Oct 5 (before anchor) runs 10 Sep to 9 Oct', () => {
    expect(keys(10, 2026, 9, 5)).toEqual(['2026-09-10', '2026-10-09']);
  });
  it('salary day 10 on Oct 15 (after anchor) rolls over to 10 Oct to 9 Nov', () => {
    expect(keys(10, 2026, 9, 15)).toEqual(['2026-10-10', '2026-11-09']);
  });
  it('counselor Al Hannan (day 19): on 18 Oct is Sep 19-Oct 18; on 19 Oct & 24 Oct rolls to Oct 19-Nov 18', () => {
    expect(keys(19, 2026, 9, 18)).toEqual(['2026-09-19', '2026-10-18']);
    expect(keys(19, 2026, 9, 19)).toEqual(['2026-10-19', '2026-11-18']);
    expect(keys(19, 2026, 9, 24)).toEqual(['2026-10-19', '2026-11-18']);
  });
  it('crosses the year boundary (Jan 5 with day 10 is Dec 10 to Jan 9)', () => {
    expect(keys(10, 2026, 0, 5)).toEqual(['2025-12-10', '2026-01-09']);
  });
  it('salary day 1 on Oct 15 is the whole current month Oct 1 to Oct 31', () => {
    expect(keys(1, 2026, 9, 15)).toEqual(['2026-10-01', '2026-10-31']);
  });
  it('the end is the last millisecond of its day', () => {
    const { end } = calcPayrollCycleWindow(10, new Date(2026, 9, 15));
    expect([end.getHours(), end.getMinutes(), end.getSeconds()]).toEqual([23, 59, 59]);
  });
});

describe('calcPayoutCycleWindow & payoutCycleDateKeys (historical cycles)', () => {
  it('salary day 10 for Oct 2026 payout is 10 Sep to 9 Oct', () => {
    const { startKey, endKey } = payoutCycleDateKeys(10, 2026, 9);
    expect([startKey, endKey]).toEqual(['2026-09-10', '2026-10-09']);
  });
  it('salary day 19 for Oct 2026 payout is 19 Sep to 18 Oct', () => {
    const { startKey, endKey } = payoutCycleDateKeys(19, 2026, 9);
    expect([startKey, endKey]).toEqual(['2026-09-19', '2026-10-18']);
  });
});

describe('calcPayrollCycleWindow: short months (salary day 29/30/31 must clamp, not roll over)', () => {
  it('day 31 in May: starts 30 Apr (Apr has 30 days), ends 30 May', () => expect(keys(31, 2026, 4, 15)).toEqual(['2026-04-30', '2026-05-30']));
  it('day 30 in March 2026: starts 28 Feb, ends 29 Mar', () => expect(keys(30, 2026, 2, 15)).toEqual(['2026-02-28', '2026-03-29']));
  it('day 29 in March 2027 (not a leap year): starts 28 Feb', () => expect(keys(29, 2027, 2, 15)[0]).toBe('2027-02-28'));
  it('day 29 in March 2028 (leap year): starts 29 Feb', () => expect(keys(29, 2028, 2, 15)[0]).toBe('2028-02-29'));
  it('day 31 in March: starts 28 Feb', () => expect(keys(31, 2026, 2, 15)[0]).toBe('2026-02-28'));
});

describe('calcPayrollCycleWindow: property, every salary day over 4 years', () => {
  it('cycles are contiguous (no gap, no overlap) and 28-31 days long', () => {
    for (let day = 1; day <= 31; day++) {
      for (let i = 0; i < 48; i++) {
        const a = calcPayrollCycleWindow(day, new Date(2026, i, day));
        const b = calcPayrollCycleWindow(day, new Date(2026, i + 1, day));
        const next = new Date(a.end); next.setDate(next.getDate() + 1);
        expect(key(b.start), `day ${day}, month +${i}`).toBe(key(next));
        const len = Math.round((new Date(key(a.end)) - new Date(key(a.start))) / 86400000) + 1;
        expect(len, `day ${day}, month +${i}`).toBeGreaterThanOrEqual(28);
        expect(len, `day ${day}, month +${i}`).toBeLessThanOrEqual(31);
      }
    }
  });
});

describe('calcPayrollCycleWindow: bad input [negative]', () => {
  it.each([0, -5, 45, NaN, 'abc', null, undefined])('salary day %s falls back to day 10', (bad) => {
    expect(keys(bad, 2026, 9, 5)).toEqual(['2026-09-10', '2026-10-09']);
  });
  it('a non-Date reference falls back to now instead of throwing', () => {
    expect(() => calcPayrollCycleWindow(10, 'not a date')).not.toThrow();
  });
});

describe('cycleDateKeys [regression: IST off-by-one]', () => {
  // toISOString() on local midnight in IST gives the PREVIOUS day, so a cycle that starts on the 10th
  // used to include the 9th: attendance and incentives for one extra day were counted.
  it('startKey is the local start date, not the UTC one', () => {
    const { startKey, endKey } = cycleDateKeys(10, new Date(2026, 9, 1));
    expect([startKey, endKey]).toEqual(['2026-09-10', '2026-10-09']);
    expect(calcPayrollCycleWindow(10, new Date(2026, 9, 1)).start.toISOString().split('T')[0]).toBe('2026-09-09'); // the trap, pinned
  });
});
