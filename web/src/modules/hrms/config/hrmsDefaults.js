// web/src/modules/hrms/config/hrmsDefaults.js
// ALL HRMS numeric constants. Client edits via Firestore settings doc.
// NEVER hardcode these values anywhere else in the module.

export const HRMS_DEFAULTS = {
  workingDaysPerMonth:   26,
  gracePeriodMinutes:    15,
  noticePeriodDays:      60,
  probationDays:         14,
  lopDivisor:            26,   // LOP = baseSalary / 26 * absentDays
  zeroLeaveBonusDivisor: 26,   // bonus = baseSalary / 26
  maxLeaveAccrualDays:   22,
  monthlyLeaveAccrual:   1,
  assetPenaltyCap:       0.50, // 50% of net salary max deduction per cycle
  assetDepreciationRate: 0.15, // 15% annual depreciation
  minimumSalaryINR:      32000,
  currency:              'INR',
  currencySymbol:        '₹',
  disbursementCycles: {
    cycleA: { day: 1,  label: 'Senior Faculty & Executive Management' },
    cycleB: { day: 11, label: 'General Staff & Junior Trainers' },
  },
  performanceWeights: {
    attendance:      0.40,
    punctuality:     0.25,
    leaveDiscipline: 0.20,
    tenure:          0.15,
  },
  scoreDeductions: {
    lateArrival:     -2.5,
    unapprovedLeave: -10.0,
    unexcusedAbsent: -15.0,
    perfectBonus:    +5.0,
  },
};

/**
 * Single INR formatter — import and use everywhere, never write inline
 * formatINR(65000)  → "₹65,000"
 * formatINR(125000) → "₹1,25,000"
 */
export const formatINR = (amount) =>
  `₹${Math.round(amount).toLocaleString('en-IN')}`;

/**
 * Calculate performance score (0–100)
 * @param {{ lateCount: number, unapprovedLeaves: number, unexcusedAbsents: number, hasPerfectBonus: boolean }} stats
 */
export const calculatePerformanceScore = (stats, weights = HRMS_DEFAULTS.scoreDeductions) =>
  Math.max(0, Math.min(100,
    100
    + (stats.lateCount        * weights.lateArrival)
    + (stats.unapprovedLeaves * weights.unapprovedLeave)
    + (stats.unexcusedAbsents * weights.unexcusedAbsent)
    + (stats.hasPerfectBonus  ? weights.perfectBonus : 0)
  ));
