// web/src/modules/hrms/config/hrmsDefaults.js
// ALL HRMS numeric constants & institutional configurations.
// Client (Hakim Sir) edits via Firestore settings doc.

export const HRMS_DEFAULTS = {
  // Institutional Core
  instituteName: 'Ambrits IELTS & PTE Training Institute',
  currency: 'INR',
  currencySymbol: '₹',

  // Calendar & Shifts
  workingDaysPerMonth: 26,
  gracePeriodMinutes: 15,
  standardDailyHours: 8.5,
  noticePeriodDays: 60,
  probationDays: 14,

  // Calculation Divisors
  lopDivisor: 26,             // LOP = baseSalary / 26 * absentDays
  zeroLeaveBonusDivisor: 26,  // Bonus = baseSalary / 26 for 0 leaves in 26 days

  // Financial & Legal Thresholds
  minimumSalaryINR: 32000,
  assetPenaltyCap: 0.50,      // Max 50% deduction of net pay for damaged/lost assets
  assetDepreciationRate: 0.15,// 15% annual asset depreciation

  // Departments (Ambrits specific)
  departments: [
    'IELTS Academic Faculty',
    'IELTS General Faculty',
    'PTE Training Faculty',
    'Student Counseling & Admissions',
    'Administration & Front Desk',
    'Operations & Facilities'
  ],

  // Hiring forms: choices for "Employment type". HR adds and removes them in the form editor.
  employmentTypes: ['Full-Time', 'Part-Time', 'Work From Home', 'Contract', 'Internship'],

  // 6-Stage Employee Lifecycle State Machine
  lifecycleStages: [
    { key: 'Probation', label: 'Probation (14 Days)', color: '#0ea5e9' },
    { key: 'Confirmed', label: 'Confirmed Faculty', color: '#10b981' },
    { key: 'Active', label: 'Active Good Standing', color: '#2563eb' },
    { key: 'Notice Period', label: '60-Day Notice Period', color: '#f59e0b' },
    { key: 'Resigned', label: 'Resignation Submitted', color: '#ef4444' },
    { key: 'Relieved', label: 'Relieved / Full & Final Done', color: '#64748b' }
  ],

  // 7-Step Payroll Workflow Pipeline
  payrollPipelineSteps: [
    { id: 'dashboard', label: 'Dashboard', icon: '📊' },
    { id: 'attendance', label: 'Attendance', icon: '📅' },
    { id: 'calculation', label: 'Calculation', icon: '🧮' },
    { id: 'review', label: 'Review', icon: '📝' },
    { id: 'approval', label: 'Approval', icon: '✅' },
    { id: 'payslip', label: 'Payslip', icon: '📄' },
    { id: 'payment', label: 'Payment', icon: '💳' }
  ],

  // Performance Deductions / Bonuses
  scoreDeductions: {
    lateArrival: -2.5,
    unapprovedLeave: -10.0,
    unexcusedAbsent: -15.0,
    perfectBonus: +5.0,
  }
};

/**
 * Single INR formatter — use everywhere
 */
export const formatINR = (amount) =>
  `₹${Math.round(amount || 0).toLocaleString('en-IN')}`;

/**
 * Performance scoring formula
 */
export const calculatePerformanceScore = (stats, weights = HRMS_DEFAULTS.scoreDeductions) =>
  Math.max(0, Math.min(100,
    100
    + ((stats.lateCount || 0) * weights.lateArrival)
    + ((stats.unapprovedLeaves || 0) * weights.unapprovedLeave)
    + ((stats.unexcusedAbsents || 0) * weights.unexcusedAbsent)
    + (stats.hasPerfectBonus ? weights.perfectBonus : 0)
  ));
