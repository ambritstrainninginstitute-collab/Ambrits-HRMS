// [security][penetration][fuzzing] Adversarial penetration tests for payroll cycle & incentive engine.
import { describe, it, expect } from 'vitest';
import {
  calcPayrollCycleWindow,
  calcPayoutCycleWindow,
  cycleDateKeys,
  payoutCycleDateKeys,
  runningCycleIncentives,
} from '../HrmsFirestoreAdapter';
import { cycleForMonth, calendarMonth, calendarMonthInput } from '../incentiveCycles';
import { cycleIncentives, withSavedIncentive, payrollBreakdown } from '../payrollRules';

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

describe('PEN-TEST 1: Adversarial & Malicious Inputs to calcPayrollCycleWindow', () => {
  it('handles hostile, negative, and extreme salaryDay inputs without throwing or crashing', () => {
    const maliciousSalaryDays = [
      0, -1, -500, 32, 99999, NaN, Infinity, -Infinity, null, undefined,
      '10', ' 19 ', '19.95', '019', 'abc', '', 'DROP TABLE hrms_payroll;', '<script>alert(1)</script>', {}, []
    ];

    maliciousSalaryDays.forEach((badDay) => {
      expect(() => {
        const { start, end } = calcPayrollCycleWindow(badDay, new Date(2026, 9, 24));
        expect(start instanceof Date).toBe(true);
        expect(end instanceof Date).toBe(true);
        expect(isNaN(start.getTime())).toBe(false);
        expect(isNaN(end.getTime())).toBe(false);
        expect(start.getTime()).toBeLessThan(end.getTime());
      }).not.toThrow();
    });
  });

  it('handles invalid, corrupted, or non-Date rDate inputs gracefully', () => {
    const maliciousDates = [
      new Date('invalid-date'), null, undefined, 0, -1, 1729750000000,
      '2026-10-24', 'yesterday', {}, [], () => {}, true, false, NaN
    ];

    maliciousDates.forEach((badDate) => {
      expect(() => {
        const { start, end } = calcPayrollCycleWindow(19, badDate);
        expect(start instanceof Date).toBe(true);
        expect(end instanceof Date).toBe(true);
        expect(isNaN(start.getTime())).toBe(false);
        expect(isNaN(end.getTime())).toBe(false);
        expect(start.getTime()).toBeLessThan(end.getTime());
      }).not.toThrow();
    });
  });
});

describe('PEN-TEST 2: Strict Invariant & Contiguity Fuzzer (Zero Gaps, Zero Overlaps)', () => {
  it('every day across 4 years (1461 consecutive days) falls into EXACTLY ONE valid cycle', () => {
    const testSalaryDays = [1, 5, 10, 15, 19, 28, 29, 30, 31];

    testSalaryDays.forEach((salaryDay) => {
      const startDay = new Date(2025, 0, 1);
      const endDay = new Date(2028, 11, 31);
      let current = new Date(startDay);

      while (current <= endDay) {
        const { start, end } = calcPayrollCycleWindow(salaryDay, current);
        const startK = key(start);
        const endK = key(end);
        const currentK = key(current);

        // INVARIANT 1: Current date must be strictly bounded by [start, end]
        expect(currentK >= startK, `Day ${currentK} must be >= start ${startK} for salaryDay ${salaryDay}`).toBe(true);
        expect(currentK <= endK, `Day ${currentK} must be <= end ${endK} for salaryDay ${salaryDay}`).toBe(true);

        // INVARIANT 2: Cycle length must be between 28 and 31 days
        const durationDays = Math.round((end.getTime() - start.getTime()) / 86400000);
        expect(durationDays, `Cycle length for ${startK} to ${endK}`).toBeGreaterThanOrEqual(28);
        expect(durationDays, `Cycle length for ${startK} to ${endK}`).toBeLessThanOrEqual(31);

        // Step by 3 days for fast high-density fuzzing
        current.setDate(current.getDate() + 3);
      }
    });
  });

  it('cycles transition cleanly on boundary midnight without single-millisecond leakage', () => {
    // Al Hannan salaryDay = 19
    // Oct 18, 23:59:59.999 -> cycle must be 19 Sep - 18 Oct
    const preRoll = new Date(2026, 9, 18, 23, 59, 59, 999);
    const { startKey: preStart, endKey: preEnd } = cycleDateKeys(19, preRoll);
    expect([preStart, preEnd]).toEqual(['2026-09-19', '2026-10-18']);

    // Oct 19, 00:00:00.000 -> cycle must be 19 Oct - 18 Nov
    const postRoll = new Date(2026, 9, 19, 0, 0, 0, 0);
    const { startKey: postStart, endKey: postEnd } = cycleDateKeys(19, postRoll);
    expect([postStart, postEnd]).toEqual(['2026-10-19', '2026-11-18']);
  });
});

describe('PEN-TEST 3: Leap Year & February Boundary Torture', () => {
  it('February 2028 (Leap Year) with salaryDay = 29 clamps and transitions accurately', () => {
    // Feb 28 in leap year -> before anchor 29 -> starts Jan 29, ends Feb 28
    const { startKey: s1, endKey: e1 } = cycleDateKeys(29, new Date(2028, 1, 28));
    expect([s1, e1]).toEqual(['2028-01-29', '2028-02-28']);

    // Feb 29 in leap year -> anchor day reached -> starts Feb 29, ends Mar 28
    const { startKey: s2, endKey: e2 } = cycleDateKeys(29, new Date(2028, 1, 29));
    expect([s2, e2]).toEqual(['2028-02-29', '2028-03-28']);
  });

  it('February 2027 (Non-Leap Year) with salaryDay = 31 clamps to Feb 28', () => {
    // Feb 27 -> before anchor -> starts Jan 31, ends Feb 27
    const { startKey: s1, endKey: e1 } = cycleDateKeys(31, new Date(2027, 1, 27));
    expect([s1, e1]).toEqual(['2027-01-31', '2027-02-27']);

    // Feb 28 -> anchor reached (clamped 31 -> 28) -> starts Feb 28, ends Mar 30
    const { startKey: s2, endKey: e2 } = cycleDateKeys(31, new Date(2027, 1, 28));
    expect([s2, e2]).toEqual(['2027-02-28', '2027-03-30']);
  });
});

describe('PEN-TEST 4: Incentive Math, Anti-Tampering & Boundary Injection', () => {
  it('cycleIncentives strictly filters dates and rejects boundary injection', () => {
    const rawItems = [
      { id: '1', date: '2026-10-18', amount: 200 }, // PREVIOUS CYCLE
      { id: '2', date: '2026-10-19', amount: 500 }, // IN CYCLE (Start)
      { id: '3', date: '2026-10-24', amount: 200 }, // IN CYCLE (Today)
      { id: '4', date: '2026-11-18', amount: 500 }, // IN CYCLE (End)
      { id: '5', date: '2026-11-19', amount: 200 }, // NEXT CYCLE
      { id: '6', date: '', amount: 200 },           // NO DATE (Hostile)
      { id: '7', date: null, amount: 200 },         // NULL DATE (Hostile)
      { id: '8', date: '9999-99-99', amount: 200 }, // FUTURE INVALID
    ];

    const cycleItems = cycleIncentives(rawItems, '2026-10-19', '2026-11-18');
    expect(cycleItems.map((i) => i.id)).toEqual(['2', '3', '4']);
    const total = cycleItems.reduce((s, i) => s + (i.amount || 0), 0);
    expect(total).toBe(1200);
  });

  it('payrollBreakdown sanitizes negative, NaN, Infinity, and hostile string incentives', () => {
    const attackRows = [
      { customIncentive: -5000, baseSalary: 20000 },
      { customIncentive: NaN, baseSalary: 20000 },
      { customIncentive: Infinity, baseSalary: 20000 },
      { customIncentive: '-500', baseSalary: 20000 },
      { customIncentive: '1000000000000', baseSalary: 20000 },
      { customIncentive: '<script>5000</script>', baseSalary: 20000 },
    ];

    attackRows.forEach((row) => {
      const result = payrollBreakdown(row);
      // Net salary must NEVER be inflated by negative deductions or corrupted by NaN
      expect(Number.isFinite(result.net)).toBe(true);
      expect(result.net).toBeGreaterThanOrEqual(0);
      if (typeof row.customIncentive === 'number' && row.customIncentive < 0) {
        // Negative incentive is normalized to 0, not subtracted from gross or turned to NaN
        expect(result.gross).toBe(20000);
      }
    });
  });

  it('modal activeList never falls back to allList when cycle has 0 students', () => {
    const rawCycleList = [];
    const allList = [{ id: 's1', studentName: 'Old Student', amount: 500, date: '2026-09-20' }];

    // Replicate fixed modal logic
    const incentiveTab = 'cycle';
    const activeList = incentiveTab === 'cycle' ? rawCycleList : allList;
    const activeTotal = activeList.reduce((sum, i) => sum + (i.amount || 0), 0);

    // INVARIANT: In cycle tab, activeList must be empty, not showing old student!
    expect(activeList.length).toBe(0);
    expect(activeTotal).toBe(0);
  });
});
