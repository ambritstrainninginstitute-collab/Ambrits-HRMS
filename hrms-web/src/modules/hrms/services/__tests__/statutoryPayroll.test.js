import { describe, it, expect } from 'vitest';
import {
  calculatePF,
  calculateESI,
  calculatePT,
  calculateEstimatedTDS,
  calculateStatutoryBreakdown,
  STATUTORY_CONFIG,
} from '../StatutoryPayrollCalculator';

/**
 * Statutory payroll — the highest-blast-radius logic in the product.
 * A defect here underpays or overpays a real person and creates a compliance
 * liability, so these assert against Indian statutory law rather than against
 * whatever the implementation happens to return.
 *
 * Reference values (FY 2025-26, New Tax Regime):
 *   EPF  — 12% employee + 12% employer, wage ceiling ₹15,000 → ₹1,800 cap
 *   ESI  — 0.75% employee + 3.25% employer, gross ceiling ₹21,000.
 *          Section 2(22): overtime is EXCLUDED when testing the ceiling,
 *          but INCLUDED in the contribution once eligible.
 *   PT   — Telangana slabs: ≤15,000 nil · 15,001-20,000 ₹150 · >20,000 ₹200
 *   TDS  — standard deduction ₹75,000; §87A rebate to ₹7,00,000 taxable,
 *          plus marginal relief; 4% health & education cess on top.
 */

describe('EPF (calculatePF)', () => {
  it('takes 12% of basic below the wage ceiling', () => {
    expect(calculatePF(10000)).toEqual({ employeePf: 1200, employerPf: 1200 });
  });

  it('caps at ₹1,800 once basic exceeds the ₹15,000 ceiling', () => {
    // The legal cap, and the single most commonly mis-implemented rule in
    // Indian payroll: 12% of 50,000 would be 6,000, but the ceiling binds.
    expect(calculatePF(50000).employeePf).toBe(1800);
    expect(calculatePF(50000).employerPf).toBe(1800);
  });

  it('is exact at the ceiling boundary', () => {
    expect(calculatePF(15000).employeePf).toBe(1800);
    expect(calculatePF(15001).employeePf).toBe(1800);
    expect(calculatePF(14999).employeePf).toBe(1800); // 14999 * 0.12 = 1799.88 → 1800
  });

  it('can compute uncapped when the client opts out of the ceiling', () => {
    expect(calculatePF(50000, false).employeePf).toBe(6000);
  });

  it('returns zero for zero, negative and non-numeric basic', () => {
    for (const bad of [0, -5000, null, undefined, 'abc']) {
      expect(calculatePF(bad)).toEqual({ employeePf: 0, employerPf: 0 });
    }
  });
});

describe('ESI (calculateESI)', () => {
  it('applies 0.75% / 3.25% below the ceiling', () => {
    // 20,000 → 150 employee, 650 employer
    expect(calculateESI(20000)).toEqual({ employeeEsi: 150, employerEsi: 650, isEligible: true });
  });

  it('is eligible exactly at the ₹21,000 ceiling', () => {
    expect(calculateESI(21000).isEligible).toBe(true);
  });

  it('drops out one rupee above the ceiling', () => {
    expect(calculateESI(21001)).toEqual({ employeeEsi: 0, employerEsi: 0, isEligible: false });
  });

  it('excludes overtime when testing the ceiling — Section 2(22)', () => {
    // Gross 22,000 of which 2,000 is overtime. Wage for eligibility is
    // 20,000, so the employee STAYS eligible. Getting this wrong silently
    // strips ESI cover from someone who worked extra hours.
    const r = calculateESI(22000, 2000);
    expect(r.isEligible).toBe(true);
  });

  it('but contributes on the full gross once eligible', () => {
    // Eligibility and contribution use different bases — a subtle rule.
    const r = calculateESI(22000, 2000);
    expect(r.employeeEsi).toBe(Math.round(22000 * 0.0075)); // 165, not 150
    expect(r.employerEsi).toBe(Math.round(22000 * 0.0325)); // 715
  });

  it('stays ineligible when overtime does not bring wages under the ceiling', () => {
    expect(calculateESI(30000, 2000).isEligible).toBe(false);
  });

  it('returns zero for zero gross', () => {
    expect(calculateESI(0)).toEqual({ employeeEsi: 0, employerEsi: 0, isEligible: false });
  });
});

describe('Professional Tax (calculatePT)', () => {
  it('is nil up to ₹15,000', () => {
    expect(calculatePT(0)).toBe(0);
    expect(calculatePT(15000)).toBe(0);
  });

  it('is ₹150 in the middle slab', () => {
    expect(calculatePT(15001)).toBe(150);
    expect(calculatePT(20000)).toBe(150);
  });

  it('is ₹200 above ₹20,000', () => {
    expect(calculatePT(20001)).toBe(200);
    expect(calculatePT(100000)).toBe(200);
  });

  it('has no gap at the slab boundaries', () => {
    // Closed intervals — a float gap here would return undefined for a real salary.
    for (const g of [14999, 15000, 15001, 19999, 20000, 20001]) {
      expect(typeof calculatePT(g)).toBe('number');
    }
  });
});

describe('TDS (calculateEstimatedTDS)', () => {
  it('is nil for salaries inside the §87A rebate', () => {
    // 60,000/month = 7.2L gross − 75k standard deduction = 6.45L taxable → rebate.
    expect(calculateEstimatedTDS(60000)).toBe(0);
  });

  it('is nil at the rebate boundary', () => {
    // Taxable exactly 7,00,000 → still fully rebated.
    expect(calculateEstimatedTDS((700000 + STATUTORY_CONFIG.standardDeductionAnnual) / 12)).toBe(0);
  });

  it('applies marginal relief just past the rebate threshold', () => {
    // Without §87A marginal relief, crossing 7L taxable by ₹10,000 would jump
    // the tax to ~₹25,000 — more than the extra income earned. Relief caps the
    // tax at that excess, then 4% cess applies on the post-relief figure
    // (confirmed order of operations under the New Tax Regime).
    //
    // Compared as an annual figure with a small tolerance, because the function
    // returns a rounded MONTHLY value and multiplying it back by 12 magnifies
    // that rounding by up to ±12.
    const excess = 10000;
    const monthly = (700000 + excess + STATUTORY_CONFIG.standardDeductionAnnual) / 12;
    const annualTax = calculateEstimatedTDS(monthly) * 12;
    expect(annualTax).toBeLessThanOrEqual(excess * 1.04 + 12);
    // And relief must actually bite — an unrelieved slab calc would be far higher.
    expect(annualTax).toBeLessThan(25000);
  });

  it('taxes a genuinely high salary and includes 4% cess', () => {
    // 2,00,000/month = 24L gross − 75k = 23.25L taxable.
    // Slabs: 4L@5% + 3L@10% + 2L@15% + 3L@20% + 8.25L@30% = 20,000+30,000+30,000+60,000+2,47,500
    const expectedAnnual = (20000 + 30000 + 30000 + 60000 + 247500) * 1.04;
    expect(calculateEstimatedTDS(200000)).toBe(Math.round(expectedAnnual / 12));
  });

  it('never returns a negative or non-finite figure', () => {
    for (const g of [0, -1000, null, undefined]) {
      const t = calculateEstimatedTDS(g);
      expect(Number.isFinite(t)).toBe(true);
      expect(t).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('Full breakdown (calculateStatutoryBreakdown)', () => {
  it('sums employee deductions and adds employer cost to CTC', () => {
    const b = calculateStatutoryBreakdown(15000, 20000);
    expect(b.totalEmployeeStatutory).toBe(b.employeePf + b.employeeEsi + b.professionalTax + b.tds);
    expect(b.totalEmployerStatutory).toBe(b.employerPf + b.employerEsi);
    expect(b.ctc).toBe(20000 + b.totalEmployerStatutory);
  });

  it('honours a manual override instead of the computed value', () => {
    // HR must be able to correct a figure the calculator cannot know about.
    expect(calculateStatutoryBreakdown(15000, 20000, { pf: 0 }).employeePf).toBe(0);
    expect(calculateStatutoryBreakdown(15000, 20000, { tax: 500 }).tds).toBe(500);
  });

  it('treats an explicit zero override as a real value, not as "unset"', () => {
    // A falsy-check bug here would silently reinstate auto-calculated PF for
    // an employee the client deliberately exempted.
    expect(calculateStatutoryBreakdown(50000, 60000, { pf: 0, esi: 0, pt: 0, tax: 0 }))
      .toMatchObject({ employeePf: 0, employeeEsi: 0, professionalTax: 0, tds: 0 });
  });

  it('zeroes everything when auto-calculation is switched off', () => {
    const b = calculateStatutoryBreakdown(50000, 60000, {}, { autoCalculate: false });
    expect(b.employeePf).toBe(0);
    expect(b.employeeEsi).toBe(0);
    expect(b.professionalTax).toBe(0);
    expect(b.tds).toBe(0);
  });

  it('passes overtime through to the ESI eligibility test', () => {
    // Same Section 2(22) rule, exercised through the aggregate entry point
    // the payroll screen actually calls.
    const b = calculateStatutoryBreakdown(15000, 22000, {}, { overtime: 2000 });
    expect(b.employeeEsi).toBeGreaterThan(0);
  });

  it('never produces negative deductions from junk input', () => {
    const b = calculateStatutoryBreakdown(-5000, -10000);
    for (const v of [b.employeePf, b.employeeEsi, b.professionalTax, b.tds, b.ctc]) {
      expect(v).toBeGreaterThanOrEqual(0);
    }
  });

  it('keeps Sabita on the lowest slab — real fixture salary', () => {
    // ₹9,000/month: below every threshold. PT nil, TDS nil, ESI eligible.
    const b = calculateStatutoryBreakdown(9000, 9000);
    expect(b.professionalTax).toBe(0);
    expect(b.tds).toBe(0);
    expect(b.employeeEsi).toBe(Math.round(9000 * 0.0075));
  });
});
