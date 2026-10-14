/**
 * hrDashboardFixtures.js — static snapshot mirroring the REAL HR Dashboard
 * screen (seed_emulator.cjs data + live Firestore state the user sees at
 * localhost:3000/hrms/hrdashboard). Content only — nothing is fetched.
 *
 * Real roster: AMB-001..005 with short department names (Counseling, Trainer,
 * Overseas, Housekeeping), joining 1 Jan, seed salaries. Attendance snapshot:
 * no punches recorded today on the live screen (biometric yet to see anyone)
 * → Present 0 / Left 0 / ABSENT 5, every row labeled ABSENT, Attendance
 * Health 0% — exactly as HRDashboard.jsx computes from the empty register.
 */

export const ROSTER = [
  { employeeId: 'AMB-001', name: 'Habiba', department: 'Counseling', designation: 'Counselor', baseSalary: 18000, joiningDate: '2024-01-01', dateOfBirth: null, status: 'Active' },
  { employeeId: 'AMB-002', name: 'AL Hannan', department: 'Counseling', designation: 'Counselor', baseSalary: 20000, joiningDate: '2024-01-01', dateOfBirth: null, status: 'Active' },
  { employeeId: 'AMB-003', name: 'Safa Mahveen', department: 'Trainer', designation: 'Trainer', baseSalary: 25000, joiningDate: '2024-01-01', dateOfBirth: null, status: 'Active' },
  { employeeId: 'AMB-004', name: 'SYID', department: 'Overseas', designation: 'Overseas Specialist', baseSalary: 30000, joiningDate: '2023-06-01', dateOfBirth: null, status: 'Active' },
  { employeeId: 'AMB-005', name: 'Sabita', department: 'Housekeeping', designation: 'Maid', baseSalary: 9000, joiningDate: '2024-01-01', dateOfBirth: null, status: 'Active' },
];

/** Today's punch snapshot: nobody has punched — all 5 show ABSENT (real screen). */
export const attendanceSnapshot = [
  { employeeId: 'AMB-002', name: 'AL Hannan', department: 'Counseling', state: 'absent', label: 'ABSENT' },
  { employeeId: 'AMB-001', name: 'Habiba', department: 'Counseling', state: 'absent', label: 'ABSENT' },
  { employeeId: 'AMB-005', name: 'Sabita', department: 'Housekeeping', state: 'absent', label: 'ABSENT' },
  { employeeId: 'AMB-003', name: 'Safa Mahveen', department: 'Trainer', state: 'absent', label: 'ABSENT' },
  { employeeId: 'AMB-004', name: 'SYID', department: 'Overseas', state: 'absent', label: 'ABSENT' },
];

export const positionsSnapshot = [
  { id: 'JOB-01', title: 'IELTS Speaking Evaluator', department: 'Academic Faculty & Counseling', openings: 1, applicants: '' },
  { id: 'JOB-02', title: 'Academic Counselor', department: 'Student Counseling & Admissions', openings: 1, applicants: '' },
];

/** All 5 pending — mirrors the real 0/5 payroll status. Net total ₹1,17,300. */
export const payrollSnapshot = [
  { employeeId: 'AMB-002', name: 'AL Hannan', department: 'Counseling', base: 20000, bonus: 5000, status: 'PENDING' },
  { employeeId: 'AMB-001', name: 'Habiba', department: 'Counseling', base: 18000, bonus: 3000, status: 'PENDING' },
  { employeeId: 'AMB-005', name: 'Sabita', department: 'Housekeeping', base: 9000, bonus: 1800, status: 'PENDING' },
  { employeeId: 'AMB-003', name: 'Safa Mahveen', department: 'Trainer', base: 25000, bonus: 2500, status: 'PENDING' },
  { employeeId: 'AMB-004', name: 'SYID', department: 'Overseas', base: 30000, bonus: 3000, status: 'PENDING' },
];

export const announcementsSnapshot = [
  { id: 'ANN-01', title: 'Welcome to Ambrits HRMS', body: 'All leave requests, payslips and helpdesk tickets are now managed here.', pinned: true },
  { id: 'ANN-02', title: 'Reminder: Submit timesheets by Friday', body: '', pinned: false },
];

export const pendingApprovalsSnapshot = [];

/** 20000+5000 + 18000+3000 + 25000+2500 + 30000+3000 + 9000+1800 = 117300 */
export const netThisCycle = payrollSnapshot.reduce((s, r) => s + r.base + r.bonus, 0);
