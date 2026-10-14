// web/src/modules/hrms/services/StatutoryPayrollCalculator.js
/**
 * MAANG-grade Indian Statutory Payroll Calculator for Ambrits HRMS.
 * Standard Indian Labor & Tax Laws compliant (FY 2025-2026 / 2026-2027).
 *
 * Statutory Components:
 * 1. Provident Fund (EPF):
 *    - Employee Contribution: 12% of Basic (statutory wage ceiling ₹15,000/mo -> max ₹1,800/mo or actual).
 *    - Employer Contribution: 12% of Basic (3.67% EPF + 8.33% EPS capped at ₹1,250).
 * 2. Employee State Insurance (ESI):
 *    - Applicable only if monthly Gross Salary <= ₹21,000.
 *    - Employee Contribution: 0.75% of Gross.
 *    - Employer Contribution: 3.25% of Gross.
 * 3. Professional Tax (PT):
 *    - Telangana / Andhra Pradesh state standard monthly slab:
 *      <= ₹15,000: ₹0
 *      ₹15,001 - ₹20,000: ₹150
 *      > ₹20,000: ₹200
 * 4. Tax Deducted at Source (TDS):
 *    - Annualized projection under New Tax Regime (Section 115BAC):
 *      Standard deduction: ₹75,000
 *      Up to ₹3,00,000: Nil
 *      ₹3,00,001 - ₹7,00,000: 5% (Section 87A rebate makes tax nil up to ₹7L taxable)
 *      ₹7,00,001 - ₹10,00,000: 10%
 *      ₹10,00,001 - ₹12,00,000: 15%
 *      ₹12,00,001 - ₹15,00,000: 20%
 *      Above ₹15,00,000: 30%
 *      Health & Education Cess: 4% on tax
 */

export const STATUTORY_CONFIG = {
  pfEmployeeRate: 0.12,
  pfEmployerRate: 0.12,
  pfWageCeiling: 15000,
  pfCapApplicable: true, // Cap at ₹1,800 if basic exceeds ceiling

  esiGrossWageCeiling: 21000,
  esiEmployeeRate: 0.0075, // 0.75%
  esiEmployerRate: 0.0325, // 3.25%

  ptSlabs: [
    { min: 0, max: 15000, tax: 0 },
    { min: 15001, max: 20000, tax: 150 },
    { min: 20001, max: Infinity, tax: 200 },
  ],

  standardDeductionAnnual: 75000,
};

/**
 * Calculates Employee Provident Fund (EPF).
 */
export function calculatePF(basicSalary, capAtCeiling = true) {
  const raw = Number(basicSalary);
  const basic = Number.isFinite(raw) ? Math.max(0, raw) : 0;
  if (basic === 0) return { employeePf: 0, employerPf: 0 };

  const eligibleBasic = capAtCeiling ? Math.min(basic, STATUTORY_CONFIG.pfWageCeiling) : basic;
  const employeePf = Math.round(eligibleBasic * STATUTORY_CONFIG.pfEmployeeRate);
  const employerPf = Math.round(eligibleBasic * STATUTORY_CONFIG.pfEmployerRate);

  return { employeePf, employerPf };
}

/**
 * Calculates Employee State Insurance (ESI).
 * Compliant with ESI Act Section 2(22): Overtime wages are excluded when
 * determining the ₹21,000 wage ceiling eligibility threshold.
 */
export function calculateESI(grossSalary, overtime = 0) {
  const gross = Math.max(0, Number(grossSalary) || 0);
  const ot = Math.max(0, Number(overtime) || 0);
  const wageForEligibility = Math.max(0, gross - ot);

  if (gross === 0 || wageForEligibility > STATUTORY_CONFIG.esiGrossWageCeiling) {
    return { employeeEsi: 0, employerEsi: 0, isEligible: false };
  }

  const employeeEsi = Math.round(gross * STATUTORY_CONFIG.esiEmployeeRate);
  const employerEsi = Math.round(gross * STATUTORY_CONFIG.esiEmployerRate);

  return { employeeEsi, employerEsi, isEligible: true };
}

/**
 * Calculates Professional Tax (PT) based on monthly gross.
 * Uses closed intervals: <= 15000: 0, 15001-20000: 150, > 20000: 200.
 * Eliminates float gaps.
 */
export function calculatePT(grossSalary) {
  const gross = Math.max(0, Number(grossSalary) || 0);
  if (gross <= 15000) return 0;
  if (gross <= 20000) return 150;
  return 200;
}

/**
 * Calculates estimated monthly TDS under the New Tax Regime (Section 115BAC).
 * Includes Section 87A rebate & marginal relief for taxable income up to ₹7,27,778.
 */
export function calculateEstimatedTDS(grossMonthly) {
  const gross = Math.max(0, Number(grossMonthly) || 0);
  const annualGross = gross * 12;
  const taxableIncome = Math.max(0, annualGross - STATUTORY_CONFIG.standardDeductionAnnual);

  // Section 87A rebate: zero tax if taxable income <= ₹7,00,000
  if (taxableIncome <= 700000) {
    return 0;
  }

  let tax = 0;
  if (taxableIncome > 1500000) {
    tax += (taxableIncome - 1500000) * 0.30;
    tax += 300000 * 0.20; // 12L-15L
    tax += 200000 * 0.15; // 10L-12L
    tax += 300000 * 0.10; // 7L-10L
    tax += 400000 * 0.05; // 3L-7L
  } else if (taxableIncome > 1200000) {
    tax += (taxableIncome - 1200000) * 0.20;
    tax += 200000 * 0.15;
    tax += 300000 * 0.10;
    tax += 400000 * 0.05;
  } else if (taxableIncome > 1000000) {
    tax += (taxableIncome - 1000000) * 0.15;
    tax += 300000 * 0.10;
    tax += 400000 * 0.05;
  } else if (taxableIncome > 700000) {
    tax += (taxableIncome - 700000) * 0.10;
    tax += 400000 * 0.05;
  } else if (taxableIncome > 300000) {
    tax += (taxableIncome - 300000) * 0.05;
  }

  // Section 87A Marginal Relief under New Tax Regime:
  // Tax payable cannot exceed excess taxable income over ₹7,00,000
  const excessOver7L = taxableIncome - 700000;
  if (excessOver7L > 0 && tax > excessOver7L) {
    tax = excessOver7L;
  }

  const cess = tax * 0.04;
  const annualTotalTax = tax + cess;
  return Math.round(annualTotalTax / 12);
}

/**
 * Full Statutory Breakdown for a Payroll Record.
 *
 * @param {number} baseSalary - Monthly basic salary
 * @param {number} grossSalary - Monthly gross earnings (basic + hra + allowances + bonuses + overtime)
 * @param {object} manualOverrides - Optional overrides for tax, pf, pt, esi
 * @param {object} options - Optional context: { overtime }
 */
export function calculateStatutoryBreakdown(baseSalary = 0, grossSalary = 0, manualOverrides = {}, options = {}) {
  const base = Math.max(0, Number(baseSalary) || 0);
  const gross = Math.max(0, Number(grossSalary) || 0);
  const overtime = Number(options?.overtime || manualOverrides?.overtime) || 0;
  const isAuto = options?.autoCalculate !== false;

  // 1. PF: Default 0 for everyone unless explicitly set by the client
  const autoPf = calculatePF(base, STATUTORY_CONFIG.pfCapApplicable);
  const employeePf = manualOverrides.pf != null && Number(manualOverrides.pf) >= 0
    ? Number(manualOverrides.pf)
    : (isAuto ? autoPf.employeePf : 0);
  const employerPf = manualOverrides.employerPf != null && Number(manualOverrides.employerPf) >= 0
    ? Number(manualOverrides.employerPf)
    : (employeePf > 0 ? (isAuto ? autoPf.employerPf : employeePf) : 0);

  // 2. ESI: Default 0 for everyone unless explicitly set by the client
  const autoEsi = calculateESI(gross, overtime);
  const employeeEsi = manualOverrides.esi != null && Number(manualOverrides.esi) >= 0
    ? Number(manualOverrides.esi)
    : (isAuto ? autoEsi.employeeEsi : 0);
  const employerEsi = manualOverrides.employerEsi != null && Number(manualOverrides.employerEsi) >= 0
    ? Number(manualOverrides.employerEsi)
    : (isAuto ? autoEsi.employerEsi : 0);

  // 3. PT: Default 0 for everyone unless explicitly set by the client
  const autoPt = calculatePT(gross);
  const pt = manualOverrides.pt != null && Number(manualOverrides.pt) >= 0
    ? Number(manualOverrides.pt)
    : (isAuto ? autoPt : 0);

  // 4. TDS: Default 0 for everyone unless explicitly set by the client
  const autoTds = calculateEstimatedTDS(gross);
  const tds = manualOverrides.tax != null && Number(manualOverrides.tax) >= 0
    ? Number(manualOverrides.tax)
    : (isAuto ? autoTds : 0);

  // Total Employee Statutory Deductions
  const totalEmployeeStatutory = employeePf + employeeEsi + pt + tds;

  // Total Employer Statutory Contributions
  const totalEmployerStatutory = employerPf + employerEsi;

  // Cost to Company (CTC)
  const ctc = gross + totalEmployerStatutory;

  return {
    employeePf,
    employerPf,
    employeeEsi,
    employerEsi,
    isEsiEligible: employeeEsi > 0,
    professionalTax: pt,
    tds,
    totalEmployeeStatutory,
    totalEmployerStatutory,
    ctc,
    details: {
      basicWageConsidered: base,
      grossWageConsidered: gross,
      annualProjectedTaxable: Math.max(0, (gross * 12) - STATUTORY_CONFIG.standardDeductionAnnual),
    }
  };
}
