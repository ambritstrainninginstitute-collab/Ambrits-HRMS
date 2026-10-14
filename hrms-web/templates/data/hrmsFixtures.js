/**
 * hrmsFixtures.js — realistic sample data for the templates, using the EXACT
 * shapes from web/src/modules/hrms/mockData.js (real Ambrits staff, INR
 * amounts, Hikvision sources, real department names). Static fixtures only:
 * nothing here is fetched, computed or submitted anywhere.
 */
import { getRelativeDate } from './hrmsTypesHelpers';
import { HOLIDAYS_2026 } from './hrmsTypes';

// ── Employees (Employee shape — see hrmsTypes.js) ───────────────────────
export const employees = [
  { employeeId: 'AMB-001', employeeName: 'Habiba', department: 'Academic Faculty & Counseling', designation: 'Senior Counselor & Faculty Lead', email: 'habiba@ambrits.test', personalEmail: '', phone: '9391993919', manager: 'Rashad Ahmed', joiningDate: '2026-01-12', employmentType: 'Full-Time', workLocation: 'Main Campus — Hyderabad', allowWFH: false, baseSalary: 72000, cycleCutoffDay: 28, salaryStructure: 'Standard Faculty', bankName: 'HDFC Bank', accountHolder: 'Habiba', accountNumber: '50100234567890', ifsc: 'HDFC0001234', status: 'Active', hikvisionId: '2' },
  { employeeId: 'AMB-002', employeeName: 'AL Hannan', department: 'Student Counseling & Admissions', designation: 'Counselor / Admissions', email: 'alhannan@ambrits.test', phone: '9391993920', manager: 'Rashad Ahmed', joiningDate: '2026-03-03', employmentType: 'Full-Time', workLocation: 'Main Campus — Hyderabad', allowWFH: true, baseSalary: 48000, cycleCutoffDay: 28, salaryStructure: 'Counseling', bankName: 'ICICI Bank', accountHolder: 'AL Hannan', accountNumber: '002401567890', ifsc: 'ICIC0000024', status: 'Active', hikvisionId: '3' },
  { employeeId: 'AMB-003', employeeName: 'Safa Mahveen', department: 'Academic Faculty & Counseling', designation: 'Faculty Trainer', email: 'safa@ambrits.test', phone: '—', manager: 'Habiba', joiningDate: '2026-06-27', employmentType: 'Full-Time', workLocation: 'Ambrits Tech Center — Mehdipatnam', allowWFH: false, baseSalary: 42000, cycleCutoffDay: 28, salaryStructure: 'Standard Faculty', bankName: 'SBI', accountHolder: 'Safa Mahveen', accountNumber: '38492011223', ifsc: 'SBIN0003849', status: 'Active', hikvisionId: '4' },
  { employeeId: 'AMB-004', employeeName: 'SYID', department: 'Overseas & PTE Faculty', designation: 'Overseas Specialist', email: 'syid@ambrits.test', phone: '—', manager: 'Rashad Ahmed', joiningDate: '2026-02-15', employmentType: 'Full-Time', workLocation: 'Main Campus — Hyderabad', allowWFH: true, baseSalary: 55000, cycleCutoffDay: 28, salaryStructure: 'Overseas', bankName: 'Axis Bank', accountHolder: 'SYID', accountNumber: '918022334455', ifsc: 'UTIB0000918', status: 'Active', hikvisionId: '5' },
  { employeeId: 'AMB-005', employeeName: 'Sabita', department: 'Campus Operations', designation: 'Campus Facilities & Support', email: 'sabita@ambrits.test', phone: '9391993922', manager: 'Rashad Ahmed', joiningDate: '2025-08-15', employmentType: 'Full-Time', workLocation: 'Main Campus — Hyderabad', allowWFH: false, baseSalary: 24000, cycleCutoffDay: 28, salaryStructure: 'Support', bankName: 'SBI', accountHolder: 'Sabita', accountNumber: '38492019987', ifsc: 'SBIN0003849', status: 'Active', hikvisionId: '6' },
];

export const employeeById = (id) => employees.find((e) => e.employeeId === id);

// ── Hardware auto-provisioning joiners (isHardwareDiscovered && !profileComplete) ──
// Punch scan captured an unregistered staffer at the terminal; Employee ID
// auto-assigned, HR profile completion pending. Not yet part of the active roster.
export const hardwareJoiners = [
  { employeeId: 'AMB-H6', employeeName: 'Abdul Rahman', department: '', designation: 'Pending HR Profile', email: '', phone: '—', manager: '', joiningDate: getRelativeDate(0), employmentType: 'Full-Time', workLocation: 'Main Campus — Hyderabad', baseSalary: 0, cycleCutoffDay: 28, status: 'Active', isHardwareDiscovered: true, profileComplete: false, hikvisionId: '7' },
];

// ── Today's attendance roster (AttendanceRecord shape) ──────────────────
const today = getRelativeDate(0);
export const attendanceToday = [
  { id: 'rec_today_habiba', employeeId: 'AMB-001', employeeName: 'Habiba', department: 'Academic Faculty & Counseling', shift: '08:00 - 17:00', inTimeStr: '08:07 AM', outTimeStr: null, workStatus: 'working', status: 'present', source: 'Hikvision DS-K1T341AMF (Banjara Hills)', hikvisionId: '2', date: today, grossHours: 8.2, totalHours: 8.2 },
  { id: 'rec_today_sabita', employeeId: 'AMB-005', employeeName: 'Sabita', department: 'Campus Operations', shift: '11:00 - 18:00', inTimeStr: '08:28 AM', outTimeStr: null, workStatus: 'working', status: 'present', source: 'Hikvision DS-K1T341AMF (Banjara Hills)', hikvisionId: '6', date: today, grossHours: 8.5, totalHours: 8.5 },
  { id: 'rec_today_safa', employeeId: 'AMB-003', employeeName: 'Safa Mahveen', department: 'Academic Faculty & Counseling', shift: '08:30 - 18:30', inTimeStr: '09:22 AM', outTimeStr: null, workStatus: 'working', status: 'late', source: 'Hikvision DS-K1T341AMF (Mehdipatnam)', hikvisionId: '4', date: today, grossHours: 7.6, totalHours: 7.6 },
  { id: 'rec_today_syid', employeeId: 'AMB-004', employeeName: 'SYID', department: 'Overseas & PTE Faculty', shift: '07:00 - 17:30', inTimeStr: '09:02 AM', outTimeStr: null, workStatus: 'client_visit', status: 'present', source: 'Mobile GPS Check-in (Client Visit)', hikvisionId: '5', date: today, grossHours: 8.0, totalHours: 8.0 },
];

// AL Hannan absent today — matches the real roster note
export const absenteesToday = [
  { employeeId: 'AMB-002', employeeName: 'AL Hannan', department: 'Student Counseling & Admissions', shift: '10:00 - 22:00', reason: 'Not checked in', status: 'absent' },
];

// ── Shifts (initialShifts shape) ────────────────────────────────────────
export const shifts = [
  { id: 'SHF-GEN', name: 'General Faculty Shift', type: 'General', startTime: '09:00', endTime: '18:00', gracePeriodMinutes: 15, workingHours: 9, breakDurationMinutes: 45, weeklyOff: 'Sunday', isDefault: true },
  { id: 'SHF-HABIBA', name: 'Senior Faculty & Ops (Habiba)', type: 'Custom', startTime: '08:00', endTime: '17:00', gracePeriodMinutes: 10, workingHours: 9, breakDurationMinutes: 60, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'Habiba', saturdayShift: '10:00 – 18:00' },
  { id: 'SHF-HANNAN', name: 'Counseling & Admissions (AL Hannan)', type: 'Custom', startTime: '10:00', endTime: '22:00', gracePeriodMinutes: 15, workingHours: 12, breakDurationMinutes: 60, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'AL Hannan' },
  { id: 'SHF-SAFA', name: 'Academic Faculty (Safa Mahveen)', type: 'Custom', startTime: '08:30', endTime: '18:30', gracePeriodMinutes: 15, workingHours: 10, breakDurationMinutes: 60, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'Safa Mahveen', saturdayShift: '10:00 – 16:00' },
  { id: 'SHF-SYID', name: 'Overseas & PTE Faculty (SYID)', type: 'Custom', startTime: '07:00', endTime: '17:30', gracePeriodMinutes: 15, workingHours: 10.5, breakDurationMinutes: 60, weeklyOff: 'Saturday, Sunday', isDefault: false, assignedStaff: 'SYID' },
  { id: 'SHF-SABITA', name: 'Campus Operations (Sabita)', type: 'Custom', startTime: '11:00', endTime: '18:00', gracePeriodMinutes: 15, workingHours: 7, breakDurationMinutes: 45, weeklyOff: 'Sunday', isDefault: false, assignedStaff: 'Sabita', coverLateTime: true },
];

// ── Leave (initialLeaveRequests shape) ──────────────────────────────────
export const leaveRequests = [
  { id: 'LV-01', employeeId: 'AMB-002', employeeName: 'AL Hannan', leaveType: 'Casual Leave', fromDate: getRelativeDate(3), toDate: getRelativeDate(4), days: 2, reason: 'Family wedding out of town. Student counseling sessions rescheduled.', status: 'Pending', appliedOn: getRelativeDate(-1) },
  { id: 'LV-02', employeeId: 'AMB-005', employeeName: 'Sabita', leaveType: 'Sick Leave', fromDate: getRelativeDate(-7), toDate: getRelativeDate(-6), days: 2, reason: 'Medical rest per physician prescription.', status: 'Approved', appliedOn: getRelativeDate(-8), approvedBy: 'Habiba' },
];

export const leaveBalances = [
  { employeeId: 'AMB-001', employeeName: 'Habiba', balances: { CL: { used: 4, total: 12 }, SL: { used: 1, total: 8 }, EL: { used: 2, total: 10 }, AL: { used: 0, total: 15 }, COMP: { used: 0, total: 4 } } },
  { employeeId: 'AMB-002', employeeName: 'AL Hannan', balances: { CL: { used: 6, total: 12 }, SL: { used: 0, total: 8 }, EL: { used: 3, total: 10 }, AL: { used: 2, total: 15 }, COMP: { used: 1, total: 4 } } },
  { employeeId: 'AMB-003', employeeName: 'Safa Mahveen', balances: { CL: { used: 2, total: 12 }, SL: { used: 3, total: 8 }, EL: { used: 0, total: 10 }, AL: { used: 0, total: 15 }, COMP: { used: 0, total: 4 } } },
  { employeeId: 'AMB-004', employeeName: 'SYID', balances: { CL: { used: 1, total: 12 }, SL: { used: 0, total: 8 }, EL: { used: 5, total: 10 }, AL: { used: 4, total: 15 }, COMP: { used: 2, total: 4 } } },
  { employeeId: 'AMB-005', employeeName: 'Sabita', balances: { CL: { used: 3, total: 12 }, SL: { used: 5, total: 8 }, EL: { used: 1, total: 10 }, AL: { used: 0, total: 15 }, COMP: { used: 0, total: 4 } } },
];

// ── Corrections / regularization (initialCorrections shape) ─────────────
export const corrections = [
  { id: 'CORR-01', employeeId: 'AMB-M4QR', employeeName: 'Safa Mahveen', department: 'Academic Faculty', date: getRelativeDate(-1), checkInTime: '09:00', checkOutTime: '18:05', type: 'Missed Punch (Out)', reason: 'Biometric device timeout during evening departure.', status: 'Pending', createdAt: `${getRelativeDate(-1)}T18:15:00` },
  { id: 'CORR-02', employeeId: 'AMB-004', employeeName: 'SYID', department: 'Overseas & PTE Faculty', date: getRelativeDate(-2), checkInTime: '09:00', checkOutTime: '18:00', type: 'On Duty / Client Visit', reason: 'On-duty visit to British Council Test Center.', status: 'Approved', createdAt: `${getRelativeDate(-2)}T18:00:00`, decidedBy: 'Ambrits Academic Director' },
];

// ── Payroll (PayrollRecord shape — MODULE 7) ────────────────────────────
export const payrollRecords = [
  { id: 'PR-001', employeeId: 'AMB-001', name: 'Habiba', department: 'Academic Faculty & Counseling', baseSalary: 72000, appraisalPercentage: 8, appraisalIncrement: 5760, daysPresent: 24, leavesTaken: 2, workingDays: 26, lopDeduction: 0, otherDeduction: 0, customBonus: 5000, customIncentive: 6000, customHra: 21600, customAllowances: 8000, customTax: 6500, customPf: 8640, customPt: 200, customEsi: 0, customLoanEmi: 0, customAdvance: 0, overtimeHours: 4, overtimeRate: 350, status: 'Reviewed', notInAims: false },
  { id: 'PR-002', employeeId: 'AMB-002', name: 'AL Hannan', department: 'Student Counseling & Admissions', baseSalary: 48000, appraisalPercentage: 0, daysPresent: 26, leavesTaken: 0, workingDays: 26, lopDeduction: 0, otherDeduction: 500, customBonus: 0, customIncentive: 4500, customHra: 14400, customAllowances: 5000, customTax: 3200, customPf: 5760, customPt: 200, customEsi: 0, customLoanEmi: 2500, customAdvance: 0, overtimeHours: 0, overtimeRate: 0, status: 'Draft', notInAims: false },
  { id: 'PR-003', employeeId: 'AMB-003', name: 'Safa Mahveen', department: 'Academic Faculty & Counseling', baseSalary: 42000, appraisalPercentage: 0, daysPresent: 25, leavesTaken: 1, workingDays: 26, lopDeduction: 1615, otherDeduction: 0, customBonus: 0, customIncentive: 2000, customHra: 12600, customAllowances: 4000, customTax: 2500, customPf: 5040, customPt: 200, customEsi: 0, customLoanEmi: 0, customAdvance: 1000, overtimeHours: 2, overtimeRate: 320, status: 'Reviewed', notInAims: true },
  { id: 'PR-004', employeeId: 'AMB-004', name: 'SYID', department: 'Overseas & PTE Faculty', baseSalary: 55000, appraisalPercentage: 0, daysPresent: 26, leavesTaken: 0, workingDays: 26, lopDeduction: 0, otherDeduction: 0, customBonus: 3000, customIncentive: 7500, customHra: 16500, customAllowances: 5500, customTax: 4800, customPf: 6600, customPt: 200, customEsi: 0, customLoanEmi: 0, customAdvance: 0, overtimeHours: 0, overtimeRate: 0, status: 'Approved', notInAims: false },
  { id: 'PR-005', employeeId: 'AMB-005', name: 'Sabita', department: 'Campus Operations', baseSalary: 24000, appraisalPercentage: 0, daysPresent: 24, leavesTaken: 2, workingDays: 26, lopDeduction: 1846, otherDeduction: 0, customBonus: 0, customIncentive: 0, customHra: 7200, customAllowances: 2000, customTax: 0, customPf: 2880, customPt: 0, customEsi: 138, customLoanEmi: 0, customAdvance: 0, overtimeHours: 0, overtimeRate: 0, status: 'Paid', notInAims: false },
];

// ── Expenses (ExpenseClaim shape) ───────────────────────────────────────
export const expenses = [
  { id: 'EXP-01', employeeId: 'AMB-002', employeeName: 'AL Hannan', department: 'Student Counseling & Admissions', title: 'Uber fare for Overseas Education Expo at HICC', category: 'Travel & Fuel', amount: 1450, incurredDate: '2026-09-04', merchant: 'Uber India', description: 'Travel to HICC Novotel for university partner summit', status: 'Pending_Manager', approvalHistory: [ { action: 'submit', actorName: 'AL Hannan', actorRole: 'Employee', timestamp: '2026-09-04T10:30:00Z', comments: 'Travel to partner meet' } ] },
  { id: 'EXP-02', employeeId: 'AMB-001', employeeName: 'Habiba', department: 'Academic Faculty & Counseling', title: 'Cambridge IELTS Practice Books Vol 19 (Set of 5)', category: 'Training Supplies', amount: 3200, incurredDate: '2026-09-02', merchant: 'Amazon India', description: 'Course materials for fast-track batch', status: 'Pending_Finance', managerApprover: 'Habiba', approvalHistory: [ { action: 'submit', actorName: 'Habiba', actorRole: 'Employee', timestamp: '2026-09-02T14:20:00Z', comments: 'Course books' }, { action: 'approve', actorName: 'Faculty Lead', actorRole: 'Manager', timestamp: '2026-09-03T11:00:00Z', comments: 'Approved for batch' } ] },
  { id: 'EXP-03', employeeId: 'AMB-005', employeeName: 'Sabita', department: 'Campus Operations', title: 'Sanitization & Drinking Water Dispenser Filters', category: 'Office & Stationery', amount: 2100, incurredDate: '2026-08-28', merchant: 'Sri Sai Hardware Banjara Hills', description: 'Monthly filter replacement', status: 'Reimbursed', reimbursedBy: 'Finance Desk', paymentReference: 'TXN-UPI-984218', approvalHistory: [ { action: 'submit', actorName: 'Sabita', actorRole: 'Employee', timestamp: '2026-08-28T09:00:00Z', comments: 'Filters' }, { action: 'approve', actorName: 'Director Rashad', actorRole: 'Director', timestamp: '2026-08-29T10:00:00Z', comments: 'Approved' }, { action: 'reimburse', actorName: 'Finance Desk', actorRole: 'Finance', timestamp: '2026-08-30T16:00:00Z', comments: 'TXN-UPI-984218' } ] },
];

// ── Recruitment (initialCandidates / initialOpenPositions shapes) ────────
export const openPositions = [
  { id: 'JOB-01', title: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 1, priority: 'High Priority', postedDate: getRelativeDate(-8), status: 'Active', experience: '3-5 Years' },
  { id: 'JOB-02', title: 'PTE Speaking Trainer', department: 'Overseas & PTE Faculty', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 2, priority: 'High Priority', postedDate: getRelativeDate(-8), status: 'Active', experience: '2-4 Years' },
  { id: 'JOB-03', title: 'Academic Counselor', department: 'Student Counseling & Admissions', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 1, priority: 'Active', postedDate: getRelativeDate(-7), status: 'Active', experience: '2+ Years' },
  { id: 'JOB-04', title: 'Front Desk & Student Support', department: 'Campus Operations', location: 'Main Campus — Hyderabad', type: 'Full-Time', openings: 1, priority: 'Active', postedDate: getRelativeDate(-6), status: 'Active', experience: '1-3 Years' },
];

export const candidates = [
  { id: 'CAND-01', name: 'Mirza Tanveer Baig', email: 'tanveer.baig@gmail.com', phone: '+91 98480 22341', position: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', experienceYears: 4, expectedSalary: 50000, status: 'Applied', pipelineStage: 'Applied', appliedDate: getRelativeDate(-3), source: 'Google Form Applicant', rating: 4.5, resume: 'Resume_Tanveer_Baig_IELTS.pdf', qualification: 'MA English Literature, IELTS Band 8.0' },
  { id: 'CAND-02', name: 'Farhan Azhar', email: 'farhan.azhar@gmail.com', phone: '+91 99887 11223', position: 'PTE Speaking Trainer', department: 'Overseas & PTE Faculty', experienceYears: 3, expectedSalary: 45000, status: 'Shortlisted', pipelineStage: 'Shortlisted', appliedDate: getRelativeDate(-4), source: 'Google Form Applicant', rating: 4.8, resume: 'Resume_Farhan_Azhar_PTE.pdf', qualification: 'Pearson Certified Trainer, PTE 84' },
  { id: 'CAND-03', name: 'Sumera Anjum', email: 'sumera.anjum@gmail.com', phone: '+91 97000 44556', position: 'Academic Counselor', department: 'Student Counseling & Admissions', experienceYears: 5, expectedSalary: 42000, status: 'Interview Scheduled', pipelineStage: 'Interview', appliedDate: getRelativeDate(-5), source: 'Google Form Applicant', rating: 4.6, resume: 'Resume_Sumera_Counselor.pdf', qualification: 'MBA, 5 Yrs Study Abroad Counseling' },
  { id: 'CAND-04', name: 'Ahmad Khan', email: 'ahmad.khan@gmail.com', phone: '+91 91234 56789', position: 'PTE Speaking Trainer', department: 'Overseas & PTE Faculty', experienceYears: 4, expectedSalary: 48000, status: 'Offered', pipelineStage: 'Offer', appliedDate: getRelativeDate(-9), source: 'Google Form Applicant', rating: 4.9, resume: 'Resume_Ahmad_Khan.pdf', qualification: 'CELTA Certified, Pearson PTE Lead' },
  { id: 'CAND-05', name: 'Mohammed Adil', email: 'adil.faculty@ambrits.com', phone: '+91 98490 12345', position: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', experienceYears: 6, expectedSalary: 52000, status: 'Hired', pipelineStage: 'Joined', appliedDate: getRelativeDate(-14), source: 'Direct Portal', rating: 5.0, resume: 'Resume_Adil_IELTS_Lead.pdf', qualification: 'Master of TESOL, IELTS Band 8.5' },
];

export const interviews = [
  { id: 'INT-01', candidateId: 'CAND-03', candidateName: 'Sumera Anjum', position: 'Academic Counselor', round: 'Counseling Mock & Case Evaluation', date: getRelativeDate(1), time: '11:30', mode: 'On-site', interviewer: 'AL Hannan', status: 'Scheduled', feedback: null, score: null },
  { id: 'INT-02', candidateId: 'CAND-02', candidateName: 'Farhan Azhar', position: 'PTE Speaking Trainer', round: 'Teaching Demo & Accent Scoring', date: getRelativeDate(2), time: '14:00', mode: 'On-site', interviewer: 'SYID', status: 'Scheduled', feedback: null, score: null },
];

// ── Onboarding (initialNewHires shape) ──────────────────────────────────
export const newHires = [
  { id: 'NH-01', name: 'Mohammed Adil', email: 'adil.faculty@ambrits.com', phone: '+91 98490 12345', designation: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', location: 'Main Campus — Hyderabad', joiningDate: getRelativeDate(1), salary: '₹52,000 / month', manager: 'Habiba (Senior Counselor & Faculty Lead)', status: 'In Progress', notes: 'Offer accepted. Cambridge IELTS teacher kit and laptop ready at Banjara Hills campus.', completedSteps: ['OB-1', 'OB-2', 'OB-3', 'OB-4', 'OB-5', 'OB-6', 'OB-7', 'OB-9', 'OB-10', 'OB-11'], documents: { offerLetter: { sent: true, signed: true }, cv: { uploaded: true, verified: true }, aadhaar: { uploaded: true, verified: true }, degrees: { uploaded: true, verified: true }, photos: { uploaded: true, verified: true }, experienceLetter: { uploaded: true, verified: true }, bankDetails: { uploaded: true, verified: true }, taxInfo: { uploaded: true, verified: false } }, itSetup: { email: { created: true, account: 'adil.faculty@ambrits.com' }, laptop: { allocated: true, assetId: 'AST-DEL-04', model: 'Dell Latitude 5420' } }, orientation: { scheduled: true, completed: false, date: getRelativeDate(1), time: '10:00 AM' } },
  { id: 'NH-02', name: 'Zainab Mirza', email: 'zainab.counselor@ambrits.com', phone: '+91 97001 88921', designation: 'Academic Counselor', department: 'Student Counseling & Admissions', location: 'Main Campus — Hyderabad', joiningDate: getRelativeDate(1), salary: '₹40,000 / month', manager: 'AL Hannan (Counselor / Admissions Lead)', status: 'In Progress', notes: 'Documentation verified. Orientation batch scheduled with student admissions team.', completedSteps: ['OB-1', 'OB-2', 'OB-3', 'OB-4', 'OB-7', 'OB-8', 'OB-9', 'OB-10', 'OB-11'], documents: { offerLetter: { sent: true, signed: true }, cv: { uploaded: true, verified: true }, aadhaar: { uploaded: true, verified: true }, degrees: { uploaded: true, verified: true }, photos: { uploaded: true, verified: false }, experienceLetter: { uploaded: true, verified: false }, bankDetails: { uploaded: true, verified: true }, taxInfo: { uploaded: true, verified: true } }, itSetup: { email: { created: true, account: 'zainab.counselor@ambrits.com' }, laptop: { allocated: true, assetId: 'AST-MOB-02', model: 'Counselor Workstation & SIM' } }, orientation: { scheduled: true, completed: false, date: getRelativeDate(1), time: '11:30 AM' } },
];

// ── Offboarding (initialExitCases → OFFBOARDING_STAGES pipeline) ────────
export const exitCases = [
  { id: 'EX-01', employeeId: 'AMB-005', employeeName: 'Sabita', designation: 'Campus Facilities & Support', department: 'Campus Operations', resignationDate: getRelativeDate(-20), lastWorkingDate: getRelativeDate(10), reason: 'Relocating to home town', stage: 'Clearance', status: 'Active', noticeDays: 30, handoverTo: 'Habiba', assetsToReturn: ['AST-DEL-07 Dell Laptop'], clearance: { ops: true, it: true, finance: false, hr: false } },
];

// ── Documents vault ─────────────────────────────────────────────────────
export const documents = [
  { id: 'DOC-01', employeeId: 'AMB-001', employeeName: 'Habiba', name: 'OfferLetter_Habiba_2026.pdf', category: 'Offer Letter', size: '214 KB', uploadedOn: '2026-01-10', verified: true },
  { id: 'DOC-02', employeeId: 'AMB-001', employeeName: 'Habiba', name: 'Aadhaar_Habiba.pdf', category: 'Identity', size: '1.1 MB', uploadedOn: '2026-01-10', verified: true },
  { id: 'DOC-03', employeeId: 'AMB-002', employeeName: 'AL Hannan', name: 'Resume_ALHannan.pdf', category: 'Resume', size: '358 KB', uploadedOn: '2026-03-01', verified: true },
  { id: 'DOC-04', employeeId: 'AMB-003', employeeName: 'Safa Mahveen', name: 'DegreeCertificate_Safa.pdf', category: 'Certificates', size: '2.3 MB', uploadedOn: '2026-06-25', verified: false },
  { id: 'DOC-05', employeeId: 'AMB-004', employeeName: 'SYID', name: 'RelievingLetter_Previous.pdf', category: 'Relieving Letter', size: '187 KB', uploadedOn: '2026-02-12', verified: true },
  { id: 'DOC-06', employeeId: 'AMB-005', employeeName: 'Sabita', name: 'AppointmentLetter_Sabita.pdf', category: 'Appointment Letter', size: '201 KB', uploadedOn: '2025-08-14', verified: true },
];

// ── HR Letters ──────────────────────────────────────────────────────────
export const letters = [
  { id: 'LTR-01', templateId: 'LT-APT', templateName: 'Appointment Letter', employeeId: 'AMB-003', employeeName: 'Safa Mahveen', issuedOn: getRelativeDate(-30), status: 'Issued', ref: 'AMB/APT/2026/014' },
  { id: 'LTR-02', templateId: 'LT-INC', templateName: 'Increment Letter', employeeId: 'AMB-001', employeeName: 'Habiba', issuedOn: getRelativeDate(-60), status: 'Issued', ref: 'AMB/INC/2026/006' },
  { id: 'LTR-03', templateId: 'LT-SAL', templateName: 'Salary Certificate', employeeId: 'AMB-002', employeeName: 'AL Hannan', issuedOn: getRelativeDate(-2), status: 'Issued', ref: 'AMB/SAL/2026/021' },
];

// ── Helpdesk (helpdeskTicketSchema shape) ───────────────────────────────
export const helpdeskTickets = [
  { id: 'HD-01', subject: 'Salary Certificate needed for visa application', category: 'Salary Certificate', priority: 'High', employeeName: 'AL Hannan', employeeId: 'AMB-002', detail: 'Required for dependent visa stamping at VFS Hyderabad this week.', status: 'Open', createdAt: getRelativeDate(-1) },
  { id: 'HD-02', subject: 'Regularize 22 Sep evening punch', category: 'Attendance Regularization', priority: 'Medium', employeeName: 'Safa Mahveen', employeeId: 'AMB-M4QR', detail: 'Device timeout at departure — session log attached.', status: 'In Progress', createdAt: getRelativeDate(-2) },
  { id: 'HD-03', subject: 'Update personal phone number', category: 'Profile Update', priority: 'Low', employeeName: 'Sabita', employeeId: 'AMB-005', detail: 'Old number deactivated.', status: 'Resolved', createdAt: getRelativeDate(-6) },
  { id: 'HD-04', subject: 'Verify September student incentive', category: 'Student Incentive Verification', priority: 'Urgent', employeeName: 'AL Hannan', employeeId: 'AMB-002', detail: 'Fast-track admissions incentive not credited in AIMS.', status: 'Open', createdAt: getRelativeDate(0) },
];

// ── Assets (AssetManagement initialFormState shape) ─────────────────────
export const assets = [
  { id: 'AST-DEL-04', name: 'Dell Latitude 5420', category: 'Hardware', serialNumber: 'DL5420-88941', purchaseDate: '2025-11-02', purchaseValue: 62000, condition: 'Good', assignedTo: 'Habiba', assignedToId: 'AMB-001', location: 'Banjara Hills Main Reception', warrantyExpiry: '2028-11-02' },
  { id: 'AST-DEL-07', name: 'Dell Latitude 3520', category: 'Hardware', serialNumber: 'DL3520-40221', purchaseDate: '2024-06-18', purchaseValue: 48000, condition: 'Good', assignedTo: 'Sabita', assignedToId: 'AMB-005', location: 'Main Campus — Hyderabad', warrantyExpiry: '2026-06-18' },
  { id: 'AST-DEV-01', name: 'Hikvision DS-K1T341AMF Face Terminal', category: 'Lab Equipment', serialNumber: 'HKV-341-77120', purchaseDate: '2025-09-01', purchaseValue: 28500, condition: 'Good', assignedTo: '—', assignedToId: null, location: 'Main Entrance (Banjara Hills)', warrantyExpiry: '2027-09-01' },
  { id: 'AST-FRN-03', name: 'Counseling Desk Set', category: 'Furniture', serialNumber: 'FRN-03', purchaseDate: '2024-01-20', purchaseValue: 18500, condition: 'Under Maintenance', assignedTo: 'AL Hannan', assignedToId: 'AMB-002', location: 'Main Campus — Hyderabad', warrantyExpiry: '' },
  { id: 'AST-SW-02', name: 'Pearson PTE Portal — 50 Seats', category: 'Software Licenses', serialNumber: 'PRT-LIC-50', purchaseDate: '2026-04-01', purchaseValue: 96000, condition: 'Good', assignedTo: 'SYID', assignedToId: 'AMB-004', location: 'Main Campus — Hyderabad', warrantyExpiry: '2027-04-01' },
];

// ── Teams (initialTeams shape) ──────────────────────────────────────────
export const teams = [
  { id: 'TM-01', name: 'Academic & Training Squad', department: 'Academic Faculty & Counseling', lead: 'AMB-001', members: ['AMB-001', 'AMB-003'] },
  { id: 'TM-02', name: 'Counseling & Overseas Squad', department: 'Student Counseling & Admissions', lead: 'AMB-002', members: ['AMB-002', 'AMB-004'] },
  { id: 'TM-03', name: 'Campus Facilities & Support', department: 'Campus Operations', lead: 'AMB-005', members: ['AMB-005'] },
];

// ── Performance (goals / feedback / reviews shapes) ─────────────────────
export const performanceGoals = [
  { id: 'GOAL-01', employeeId: 'AMB-003', employeeName: 'Safa Mahveen', title: 'Raise batch avg speaking score to 7.0', category: 'Student Outcomes', targetMetric: 'Avg band ≥ 7.0', progress: 72, dueDate: '2026-10-31', status: 'On Track', weight: 40 },
  { id: 'GOAL-02', employeeId: 'AMB-002', employeeName: 'AL Hannan', title: '30 admissions in September cycle', category: 'Admissions', targetMetric: '30 enrollments', progress: 58, dueDate: '2026-09-30', status: 'At Risk', weight: 50 },
  { id: 'GOAL-03', employeeId: 'AMB-004', employeeName: 'SYID', title: 'PTE 79+ conversions ≥ 12', category: 'Student Outcomes', targetMetric: '12 students', progress: 85, dueDate: '2026-09-30', status: 'On Track', weight: 45 },
  { id: 'GOAL-04', employeeId: 'AMB-001', employeeName: 'Habiba', title: 'Calibrate all trainers to rubric v3', category: 'Academics', targetMetric: '5/5 trainers', progress: 100, dueDate: '2026-08-31', status: 'Completed', weight: 30 },
];

export const performanceFeedback = [
  { id: 'FB-01', from: 'Rashad Ahmed', to: 'Habiba', rating: 5, comment: 'Outstanding batch coordination during the September fast-track.', date: getRelativeDate(-4), public: true },
  { id: 'FB-02', from: 'Habiba', to: 'Safa Mahveen', rating: 4, comment: 'Strong demo session; keep tightening rubric pacing.', date: getRelativeDate(-9), public: false },
];

export const appraisals = [
  { id: 'APR-01', employeeId: 'AMB-001', employeeName: 'Habiba', cycle: 'H1 2026', rating: 4.6, incrementPercent: 8, status: 'Approved', reviewedBy: 'Rashad Ahmed' },
  { id: 'APR-02', employeeId: 'AMB-003', employeeName: 'Safa Mahveen', cycle: 'H1 2026', rating: 4.1, incrementPercent: 6, status: 'Pending', reviewedBy: 'Habiba' },
];

// ── Announcements / notifications ───────────────────────────────────────
export const announcements = [
  { id: 'ANN-DEMO-01', title: 'September payroll cut-off on the 28th', body: 'Submit expense claims and regularization requests before Saturday 6 PM.', priority: 'High', date: getRelativeDate(-1), audience: 'All Staff' },
  { id: 'ANN-DEMO-02', title: 'New Cambridge IELTS Vol 19 kits arrived', body: 'Collected from faculty room; issue via asset register.', priority: 'Normal', date: getRelativeDate(-3), audience: 'Academic Faculty' },
];

// ── Holidays ────────────────────────────────────────────────────────────
export { HOLIDAYS_2026 };
