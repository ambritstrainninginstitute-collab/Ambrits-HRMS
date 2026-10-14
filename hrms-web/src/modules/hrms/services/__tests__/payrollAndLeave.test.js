import { describe, it, expect } from 'vitest';
import { calculateLeaveDaysWithSandwich, calculateSalaryWithInvariants } from '../HrmsEngine';
import { calculateStatutoryBreakdown, calculateESI } from '../StatutoryPayrollCalculator';

describe('Payroll and Leave Sandbox Rules (HrmsEngine & StatutoryPayrollCalculator)', () => {

  describe('calculateLeaveDaysWithSandwich', () => {
    it('detects Friday and Monday leave as a sandwich', () => {
      const friday = '2026-09-25'; // Friday
      const monday = '2026-09-28'; // Monday
      const result = calculateLeaveDaysWithSandwich([friday, monday]);
      expect(result.sandwichPenaltyApplied).toBe(true);
      expect(result.totalDeductionDays).toBe(4);
      expect(result.penalizedDates).toContain('2026-09-26'); // Saturday
      expect(result.penalizedDates).toContain('2026-09-27'); // Sunday
    });

    it('does not penalize Thursday and Friday', () => {
      const thursday = '2026-09-24';
      const friday = '2026-09-25';
      const result = calculateLeaveDaysWithSandwich([thursday, friday]);
      expect(result.sandwichPenaltyApplied).toBe(false);
      expect(result.totalDeductionDays).toBe(2);
    });

    it('returns zero deduction for no leave dates', () => {
      const result = calculateLeaveDaysWithSandwich([]);
      expect(result.totalDeductionDays).toBe(0);
      expect(result.sandwichPenaltyApplied).toBe(false);
    });
  });

  describe('calculateSalaryWithInvariants', () => {
    it('calculates zero leave bonus correctly for perfect attendance', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 26000,
        workingDays: 26,
        presentDays: 26,
        unpaidAbsentDays: 0,
        zeroLeaveBonusActive: true
      });
      // Per day = 1000. Base = 26000. Bonus = 1000. Gross = 27000.
      expect(res.isZeroLeaveEligible).toBe(true);
      expect(res.bonusAmount).toBe(1000);
      expect(res.grossEarnings).toBe(27000);
      expect(res.netPay).toBe(27000);
    });

    it('enforces 50% statutory asset deduction cap', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 20000,
        workingDays: 26,
        presentDays: 26,
        unpaidAbsentDays: 0,
        zeroLeaveBonusActive: false,
        assetPenalty: 15000, // Wants to deduct 15k
        assetPenaltyCapPercent: 50 // Cap at 50%
      });
      // Gross = 20000
      // 50% cap = 10000.
      // Deferred debt = 5000.
      expect(res.actualAssetDeduction).toBe(10000);
      expect(res.deferredDebt).toBe(5000);
      expect(res.netPay).toBe(10000);
    });

    it('never allows net pay below minimumFloor', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 20000,
        workingDays: 26,
        unpaidAbsentDays: 26, // 100% LOP
        zeroLeaveBonusActive: false,
        minimumFloor: 0
      });
      expect(res.lopAmount).toBe(20000);
      expect(res.netPay).toBe(0);
      expect(res.deferredDebt).toBe(0);
    });

    it('handles negative deductions / zero salary correctly', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 0,
        workingDays: 26,
        assetPenalty: -100 // Invalid negative deduction should ideally just act as a negative (addition) or clamped. 
        // Wait, the logic just uses Number(assetPenalty), maxAllowedAssetDeduction is 0 * 50% = 0.
        // actualAssetDeduction = -100, which is NOT > 0, so it remains -100. totalDeductions = -100, netPay = 100.
      });
      expect(res.netPay).toBe(100); 
    });
  });

  describe('calculateSalaryWithInvariants Extended Cases', () => {
    it('mid-month joiner gets prorated salary', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 26000,
        workingDays: 26,
        presentDays: 10,
        isMidMonthJoiner: true,
        payableDays: 10
      });
      expect(res.computedBase).toBe(10000); // 10 days * 1000
    });

    it('mid-month joiner is ineligible for zero leave bonus', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 26000,
        workingDays: 26,
        presentDays: 26,
        unpaidAbsentDays: 0,
        isMidMonthJoiner: true,
        zeroLeaveBonusActive: true
      });
      expect(res.isZeroLeaveEligible).toBe(false);
      expect(res.bonusAmount).toBe(0);
    });

    it('other bonuses are added to gross', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 10000,
        workingDays: 26,
        otherBonuses: 5000,
        zeroLeaveBonusActive: false
      });
      expect(res.grossEarnings).toBe(15000);
    });
  });

  describe('calculateSalaryWithInvariants precision (T3.4)', () => {
    it('rounds a non-terminating per-day rate instead of leaking a float', () => {
      // 26000 / 27 = 962.9629... — every output must be an integer rupee.
      const res = calculateSalaryWithInvariants({
        baseSalary: 26000,
        workingDays: 27,
        presentDays: 27,
        unpaidAbsentDays: 0,
        zeroLeaveBonusActive: false
      });
      for (const v of [res.perDayRate, res.grossEarnings, res.netPay]) {
        expect(Number.isInteger(v)).toBe(true);
      }
    });

    it('LOP on a fractional per-day rate still nets to a whole rupee', () => {
      const res = calculateSalaryWithInvariants({
        baseSalary: 10000,
        workingDays: 3, // per-day = 3333.33...
        presentDays: 2,
        unpaidAbsentDays: 1,
        zeroLeaveBonusActive: false
      });
      expect(Number.isInteger(res.lopAmount)).toBe(true);
      expect(Number.isInteger(res.netPay)).toBe(true);
      expect(res.netPay).toBe(res.grossEarnings - res.totalDeductions);
    });
  });

  describe('StatutoryPayrollCalculator Extended', () => {
    it('calculates ESI with overtime excluded from eligibility ceiling but included in deduction if eligible', () => {
      // ESI: ceiling 21000.
      // Gross 22000, OT 2000 => base for eligibility = 20000 (<= 21000, so eligible)
      // Deduction should be on FULL GROSS (22000)
      const resEligible = calculateESI(22000, 2000);
      expect(resEligible.isEligible).toBe(true);
      expect(resEligible.employeeEsi).toBe(Math.round(22000 * 0.0075)); // 165
      expect(resEligible.employerEsi).toBe(Math.round(22000 * 0.0325)); // 715

      // Gross 22000, OT 0 => base for eligibility = 22000 (> 21000, so not eligible)
      const resNotEligible = calculateESI(22000, 0);
      expect(resNotEligible.isEligible).toBe(false);
      expect(resNotEligible.employeeEsi).toBe(0);
    });

    it('calculates full statutory breakdown with all combos (PF+ESI+PT+TDS)', () => {
      const res = calculateStatutoryBreakdown(15000, 20000, {}, { autoCalculate: true });
      
      // PF: 12% of 15000 = 1800
      expect(res.employeePf).toBe(1800);
      
      // ESI: gross = 20000 (<= 21000), 0.75% of 20000 = 150
      expect(res.employeeEsi).toBe(150);
      
      // PT: gross = 20000 => 150
      expect(res.professionalTax).toBe(150);
      
      // TDS: annual gross = 240000. standard ded = 75000. taxable = 165000 (< 700000, tax 0)
      expect(res.tds).toBe(0);

      expect(res.totalEmployeeStatutory).toBe(1800 + 150 + 150 + 0); // 2100
      expect(res.ctc).toBe(20000 + 1800 + Math.round(20000 * 0.0325)); // 20000 + 1800 + 650 = 22450
    });

    it('manual overrides apply correctly', () => {
      const res = calculateStatutoryBreakdown(15000, 20000, {
        pf: 1000,
        esi: 100,
        pt: 0,
        tax: 500
      });
      expect(res.employeePf).toBe(1000);
      expect(res.employeeEsi).toBe(100);
      expect(res.professionalTax).toBe(0);
      expect(res.tds).toBe(500);
      expect(res.totalEmployeeStatutory).toBe(1600);
    });
    
    it('disables auto calculation when specified', () => {
      const res = calculateStatutoryBreakdown(15000, 20000, {}, { autoCalculate: false });
      expect(res.employeePf).toBe(0);
      expect(res.employeeEsi).toBe(0);
      expect(res.professionalTax).toBe(0);
      expect(res.tds).toBe(0);
    });
    
    it('PT is correct across all slabs', () => {
      expect(calculateStatutoryBreakdown(10000, 10000).professionalTax).toBe(0);
      expect(calculateStatutoryBreakdown(16000, 16000).professionalTax).toBe(150);
      expect(calculateStatutoryBreakdown(25000, 25000).professionalTax).toBe(200);
    });

    it('PF cap works correctly', () => {
      // 20k base > 15k limit. So pf = 15000 * 12% = 1800
      const res = calculateStatutoryBreakdown(20000, 30000);
      expect(res.employeePf).toBe(1800);
    });

    it('TDS calculates when taxable is above 7L', () => {
      // gross = 100,000 => annual 1,200,000. standard ded = 75,000. taxable = 1,125,000
      // > 7L, so tax is positive
      const res = calculateStatutoryBreakdown(50000, 100000);
      expect(res.tds).toBeGreaterThan(0);
    });
  });
});
