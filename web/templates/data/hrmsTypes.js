/**
 * hrmsTypes.js — mirror of the real HRMS data contracts for template work.
 *
 * IMPORTANT: this file must NEVER be imported by /src. It documents — via
 * JSDoc typedefs and plain constants — the exact shapes used by
 * web/src/modules/hrms (HrmsDataAdapter facade, mockData.js master store,
 * hrmsSchemas.js Zod schemas, seed_emulator.cjs) so the templates render
 * integration-realistic UI. No functions, no API calls, no business logic.
 *
 * @typedef {Object} Employee
 * @property {string}  employeeId     e.g. 'AMB-001' (some legacy ids like 'AMB-QRGM')
 * @property {string}  employeeName
 * @property {string}  department     one of DEPARTMENTS
 * @property {string}  designation
 * @property {string}  email          work email
 * @property {string=} personalEmail
 * @property {string=} phone          10-digit IN or '—'
 * @property {string=} dateOfBirth    ISO date
 * @property {string=} panNumber      /^[A-Z]{5}[0-9]{4}[A-Z]$/
 * @property {string=} address
 * @property {string=} manager
 * @property {string=} joiningDate    ISO date
 * @property {string=} employmentType 'Full-Time' | 'Part-Time' | 'Intern'
 * @property {string=} workLocation   a location name
 * @property {boolean=} allowWFH
 * @property {number}  baseSalary     monthly gross base, INR
 * @property {number}  cycleCutoffDay 1..28
 * @property {string=} salaryStructure
 * @property {string=} bankName / accountHolder / accountNumber / ifsc
 * @property {string}  status         'Active' | 'On Leave' | 'Resigned' | ...
 * @property {string=} hikvisionId    biometric enrollment number
 *
 * @typedef {Object} AttendanceRecord — one punch day
 * @property {string}  id
 * @property {string}  employeeId
 * @property {string}  employeeName
 * @property {string}  department
 * @property {string}  shift          '09:00 - 18:00'
 * @property {string=} inTimeStr      '08:48 AM'
 * @property {string=} outTimeStr
 * @property {string}  workStatus     'working'|'on_break'|'client_visit'|'on_leave'|'left'|'offline'
 * @property {string}  status         'present'|'late'|'absent'|'leave'
 * @property {string}  source         e.g. 'Hikvision DS-K1T341AMF (Banjara Hills)'
 * @property {string}  date           ISO date key
 * @property {number}  grossHours
 * @property {number}  totalHours
 *
 * @typedef {Object} PayrollRecord — MODULE 7: Gross − Deductions = Net
 * @property {string}  id
 * @property {string}  employeeId
 * @property {string}  name
 * @property {string}  department
 * @property {number}  baseSalary            editable in the real table
 * @property {number=} appraisalPercentage  e.g. 8 → increment = base × pct/100
 * @property {number=} daysPresent
 * @property {number=} leavesTaken
 * @property {number}  workingDays           e.g. 26 (workingDaysPerMonth)
 * @property {number=} lopDeduction
 * @property {number=} otherDeduction
 * @property {number=} customBonus / customIncentive / customHra / customAllowances
 * @property {number=} customTax / customPf / customPt / customEsi / customLoanEmi / customAdvance
 * @property {number=} overtimeHours / overtimeRate
 * @property {('Draft'|'Reviewed'|'Approved'|'Paid')} status
 * @property {boolean=} notInAims          AIMS sync warning flag
 *
 * @typedef {Object} Candidate
 * @property {string} id / name / email / phone / position / department
 * @property {number} experienceYears
 * @property {number} expectedSalary
 * @property {string} status      'Applied'|'Shortlisted'|'Interview Scheduled'|'Offered'|'Hired'|'Rejected'
 * @property {string} pipelineStage 'Applied'|'Shortlisted'|'Interview'|'Offer'|'Joined'
 * @property {string} appliedDate / source / resume / qualification
 * @property {number} rating       0..5
 *
 * @typedef {Object} ExpenseClaim
 * @property {string} id / employeeId / employeeName / department / title
 * @property {string} category     'Travel & Fuel'|'Training Supplies'|'Office & Stationery'|...
 * @property {number} amount       INR
 * @property {string} incurredDate / merchant / description
 * @property {('Pending_Manager'|'Pending_Finance'|'Approved'|'Reimbursed'|'Rejected')} status
 * @property {Array<{action:string, actorName:string, actorRole:string, timestamp:string, comments:string}>} approvalHistory
 */

// ── Office settings (hrms_settings/config — seed_emulator.cjs) ──────────
export const OFFICE_SETTINGS = {
  instituteName: 'Ambrits IELTS & PTE Training Institute',
  currency: 'INR',
  currencySymbol: '₹',
  lateGraceMinutes: 15, // fallback only; per-employee shift wins
  workingDaysPerMonth: 26,
  standardWorkingHours: 9,
  overtimeMultiplier: 1.5,
  pfContributionPercent: 12,
  esiThresholdINR: 21000,
  allowManualWebPunch: false,
};

export const PAYROLL_CYCLE = 'Current 30-Day Cycle';

// ── Real departments (hrms_departments) ─────────────────────────────────
export const DEPARTMENTS = [
  'Academic Faculty & Counseling',
  'Student Counseling & Admissions',
  'Overseas & PTE Faculty',
  'Campus Operations',
];

export const LOCATIONS = [
  'Main Campus — Hyderabad',
  'Ambrits Tech Center — Mehdipatnam',
];

export const EMPLOYMENT_TYPES = ['Full-Time', 'Part-Time', 'Intern'];

export const EMPLOYEE_STATUSES = ['Active', 'On Leave', 'Resigned', 'Notice Period'];

// ── Leave types (initialLeaveTypes) ─────────────────────────────────────
export const LEAVE_TYPES = [
  { id: 'CL', code: 'CL', name: 'Casual Leave', totalPerYear: 12, paid: true, carryForward: false, color: '#3B82F6' },
  { id: 'SL', code: 'SL', name: 'Sick Leave', totalPerYear: 8, paid: true, carryForward: false, color: '#EF4444' },
  { id: 'EL', code: 'EL', name: 'Earned Leave', totalPerYear: 10, paid: true, carryForward: true, color: '#10B981' },
  { id: 'AL', code: 'AL', name: 'Annual Leave', totalPerYear: 15, paid: true, carryForward: true, color: '#0D9488' },
  { id: 'ML', code: 'ML', name: 'Maternity Leave', totalPerYear: 182, paid: true, carryForward: false, color: '#EC4899' },
  { id: 'PL', code: 'PL', name: 'Paternity Leave', totalPerYear: 15, paid: true, carryForward: false, color: '#7C3AED' },
  { id: 'LOP', code: 'LOP', name: 'Loss of Pay (Unpaid)', totalPerYear: 30, paid: false, carryForward: false, color: '#F59E0B' },
  { id: 'COMP', code: 'COMP', name: 'Compensatory Off', totalPerYear: 4, paid: true, carryForward: false, color: '#8B5CF6' },
];

// ── Expense claim categories (ExpenseModule) ────────────────────────────
export const EXPENSE_CATEGORIES = ['Travel & Fuel', 'Training Supplies', 'Office & Stationery', 'Client Entertainment', 'Software & Subscriptions', 'Other'];

export const EXPENSE_STATUSES = ['Pending_Manager', 'Pending_Finance', 'Approved', 'Reimbursed', 'Rejected'];

// ── Helpdesk (helpdeskTicketSchema + HELPDESK_CATEGORIES) ───────────────
export const HELPDESK_CATEGORIES = ['Salary Certificate', 'Student Incentive Verification', 'Attendance Regularization', 'Profile Update', 'Resource Request'];
export const HELPDESK_PRIORITIES = ['Low', 'Medium', 'High', 'Urgent'];

// ── Documents vault ─────────────────────────────────────────────────────
export const DOCUMENT_CATEGORIES = ['Resume', 'Identity', 'Offer Letter', 'Appointment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Documents', 'Certificates', 'Agreements'];

// ── HR Letters (LETTER_TEMPLATES) ───────────────────────────────────────
export const LETTER_TEMPLATES = [
  { id: 'LT-OFF', name: 'Offer Letter', fields: ['position', 'department', 'salary', 'joiningDate', 'location', 'validTill'] },
  { id: 'LT-APT', name: 'Appointment Letter', fields: ['employeeId', 'position', 'department', 'salary', 'joiningDate', 'probationMonths', 'employmentType', 'manager', 'panNumber'] },
  { id: 'LT-INC', name: 'Increment Letter', fields: ['employeeId', 'oldSalary', 'newSalary', 'effectiveDate'] },
  { id: 'LT-EXP', name: 'Experience Letter', fields: ['employeeId', 'joiningDate', 'lastWorkingDate', 'position'] },
  { id: 'LT-REL', name: 'Relieving Letter', fields: ['employeeId', 'joiningDate', 'lastWorkingDate', 'position'] },
  { id: 'LT-SAL', name: 'Salary Certificate', fields: ['employeeId', 'position', 'salary', 'panNumber', 'purpose'] },
];

// ── Onboarding steps (ONBOARDING_STEPS — categories) ────────────────────
export const ONBOARDING_STEPS = [
  { id: 'OB-1', label: 'Offer / Appointment Letter', category: 'Documents' },
  { id: 'OB-2', label: 'CV / Resume', category: 'Documents' },
  { id: 'OB-3', label: 'Aadhaar / ID Verification', category: 'Documents' },
  { id: 'OB-4', label: 'Educational Certificates', category: 'Documents' },
  { id: 'OB-5', label: 'Passport Size Photos', category: 'Documents' },
  { id: 'OB-6', label: 'Experience Letter', category: 'Documents' },
  { id: 'OB-7', label: 'Bank Account Details', category: 'Financial' },
  { id: 'OB-8', label: 'PAN Card Information', category: 'Financial' },
  { id: 'OB-9', label: 'Institute Email Created', category: 'IT Setup' },
  { id: 'OB-10', label: 'Laptop / Equipment Allocated', category: 'IT Setup' },
  { id: 'OB-11', label: 'Manager Assigned', category: 'HR' },
  { id: 'OB-12', label: 'Orientation Completed', category: 'HR' },
  { id: 'OB-13', label: 'Teaching Demo & Training Assigned', category: 'Training' },
  { id: 'OB-14', label: 'Ready to Start Batches', category: 'Final' },
];

// ── Offboarding pipeline (OFFBOARDING_STAGES) ───────────────────────────
export const OFFBOARDING_STAGES = ['Resignation', 'Notice Period', 'Handover', 'Clearance', 'Asset Return', 'F&F Settlement', 'Relieving Letter'];

// ── Asset register (AssetManagement initialFormState) ───────────────────
export const ASSET_CATEGORIES = ['Hardware', 'Furniture', 'Pedagogy Tools', 'Lab Equipment', 'Stationery', 'Software Licenses', 'Vehicles'];
export const ASSET_CONDITIONS = ['Good', 'Under Maintenance', 'Damaged', 'Lost'];

// ── Holidays (initialHolidays) ──────────────────────────────────────────
export const HOLIDAYS_2026 = [
  { date: '2026-01-26', name: 'Republic Day', type: 'Gazetted' },
  { date: '2026-08-15', name: 'Independence Day', type: 'Gazetted' },
  { date: '2026-10-02', name: 'Gandhi Jayanti', type: 'Gazetted' },
  { date: '2026-11-08', name: 'Diwali', type: 'Festival' },
];

/** Format INR exactly like the real app (`₹` + en-IN grouping). */
export const formatINR = (amount) => `₹${(Number(amount) || 0).toLocaleString('en-IN')}`;
