// Ambrits HRMS — Master Mock Data Store (INR / ₹ Standard)
// Safe for local development & intern sandbox without touching live Firebase.

export const initialOfficeSettings = {
  allowManualWebPunch: false, // Emergency fallback toggle controlled by Admin
  instituteName: 'Ambrits IELTS & PTE Training Institute',
  currency: 'INR',
  currencySymbol: '₹',
  gracePeriodMinutes: 15,
  workingDaysPerMonth: 26,
  standardWorkingHours: 9,
};

// Lifecycle stages (Probation → Confirmed → Active → Notice Period → Resigned → Relieved)
// are defined once in components/employee/LifecycleTracker.jsx (exported LIFECYCLE_STAGES).

export const initialEmployees = [
  {
    id: 'EMP-001',
    employeeId: 'AMB-101',
    name: 'Sameer Khan',
    role: 'Senior IELTS Trainer',
    designation: 'Senior IELTS Trainer',
    department: 'IELTS Faculty',
    email: 'sameer.khan@ambrits.com',
    phone: '9876543210',
    dateOfBirth: '1992-08-14',
    address: 'House #12, Street 4, Model Town, Lahore',
    emergencyContact: { name: 'Ayesha Khan', relation: 'Spouse', phone: '9876000011' },
    manager: 'Dr. Farooq Ahmed (Principal)',
    joiningDate: '2024-03-15',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Gulberg',
    baseSalary: 65000,
    salary: {
      baseSalary: 65000,
      structure: 'Fixed + Performance Incentive',
      lastIncrement: 'Apr 2026 (₹58,000 → ₹65,000)',
      payDay: 'Last working day of month',
    },
    bank: {
      accountHolder: 'Sameer Khan',
      bankName: 'HBL — Gulberg Branch',
      accountNumber: '•••• 4821',
      ifsc: 'HBLPKKA0012',
    },
    documents: [
      { name: 'National ID (CNIC) Copy', status: 'Verified' },
      { name: 'Degree & Transcripts', status: 'Verified' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Verified' },
      { name: 'NDA & Code of Conduct', status: 'Verified' },
      { name: 'Bank Passbook Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
    assignedAssets: ['Cambridge IELTS Book 18 (Unit 12)', 'Dell Latitude 5540'],
    leaveBalance: { casual: 8, sick: 4, unpaid: 0 },
  },
  {
    id: 'EMP-002',
    employeeId: 'AMB-102',
    name: 'Habiba Tariq',
    role: 'PTE Master Trainer',
    designation: 'PTE Master Trainer',
    department: 'PTE Faculty',
    email: 'habiba.tariq@ambrits.com',
    phone: '9876543211',
    dateOfBirth: '1995-02-27',
    address: 'Flat 3B, Moonlight Residency, DHA Phase 5, Lahore',
    emergencyContact: { name: 'Imran Tariq', relation: 'Brother', phone: '9876000022' },
    manager: 'Dr. Farooq Ahmed (Principal)',
    joiningDate: '2024-06-01',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Gulberg',
    baseSalary: 58000,
    salary: {
      baseSalary: 58000,
      structure: 'Fixed + Student Pass-Rate Bonus',
      lastIncrement: 'Jul 2025 (₹52,000 → ₹58,000)',
      payDay: 'Last working day of month',
    },
    bank: {
      accountHolder: 'Habiba Tariq',
      bankName: 'Meezan Bank — DHA Branch',
      accountNumber: '•••• 9034',
      ifsc: 'MEZN0001105',
    },
    documents: [
      { name: 'National ID (CNIC) Copy', status: 'Verified' },
      { name: 'Degree & Transcripts', status: 'Verified' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Verified' },
      { name: 'NDA & Code of Conduct', status: 'Verified' },
      { name: 'Bank Passbook Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=100&auto=format&fit=crop&q=80',
    assignedAssets: ['Pearson PTE Official Guide (Unit 04)', 'Ambrits Faculty T-Shirt (M)'],
    leaveBalance: { casual: 6, sick: 5, unpaid: 1 },
  },
  {
    id: 'EMP-003',
    employeeId: 'AMB-103',
    name: 'Al Hannan',
    role: 'Academic Counselor',
    designation: 'Academic Counselor',
    department: 'Admissions & Front Office',
    email: 'hannan@ambrits.com',
    phone: '9876543212',
    dateOfBirth: '1998-11-03',
    address: 'Street 7, Faisal Town, Lahore',
    emergencyContact: { name: 'Sadia Hannan', relation: 'Mother', phone: '9876000034' },
    manager: 'Mariam Ansari (Head of Admissions)',
    joiningDate: '2025-01-10',
    employmentType: 'Full-Time',
    workLocation: 'Branch Campus — Johar Town',
    baseSalary: 42000,
    salary: {
      baseSalary: 42000,
      structure: 'Fixed + Admission-Link Bonus',
      lastIncrement: 'Jan 2026 (₹38,000 → ₹42,000)',
      payDay: 'Last working day of month',
    },
    bank: {
      accountHolder: 'Al Hannan',
      bankName: 'UBL — Johar Town Branch',
      accountNumber: '•••• 7741',
      ifsc: 'UNILPKKA077',
    },
    documents: [
      { name: 'National ID (CNIC) Copy', status: 'Verified' },
      { name: 'Degree & Transcripts', status: 'Verified' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Verified' },
      { name: 'NDA & Code of Conduct', status: 'Pending' },
      { name: 'Bank Passbook Copy', status: 'Verified' },
    ],
    status: 'Confirmed',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    assignedAssets: ['Institute Smartphone (Samsung A15)'],
    leaveBalance: { casual: 10, sick: 6, unpaid: 0 },
  },
  {
    id: 'EMP-004',
    employeeId: 'AMB-104',
    name: 'Zameer Ahmed',
    role: 'Junior Trainer & Lab Coordinator',
    designation: 'Junior Trainer & Lab Coordinator',
    department: 'IT & Lab',
    email: 'zameer@ambrits.com',
    phone: '9876543213',
    dateOfBirth: '1999-06-19',
    address: 'House 89, Green Town, Lahore',
    emergencyContact: { name: 'Shahid Ahmed', relation: 'Father', phone: '9876000045' },
    manager: 'Kashif Raza (IT Head)',
    joiningDate: '2025-04-12',
    employmentType: 'Full-Time',
    workLocation: 'IT Lab — Main Campus',
    baseSalary: 35000,
    salary: {
      baseSalary: 35000,
      structure: 'Fixed (Entry Level)',
      lastIncrement: 'None (joined Apr 2025)',
      payDay: 'Last working day of month',
    },
    bank: {
      accountHolder: 'Zameer Ahmed',
      bankName: 'Allied Bank — Green Town Branch',
      accountNumber: '•••• 2210',
      ifsc: 'ABPKKARB08',
    },
    documents: [
      { name: 'National ID (CNIC) Copy', status: 'Verified' },
      { name: 'Degree & Transcripts', status: 'Verified' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Verified' },
      { name: 'NDA & Code of Conduct', status: 'Verified' },
      { name: 'Bank Passbook Copy', status: 'Verified' },
    ],
    status: 'Notice Period', // Testing 60-day notice period
    noticeStartDate: '2026-08-15',
    expectedExitDate: '2026-10-15',
    resignedDate: '2026-08-15',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    assignedAssets: ['Lab Key Card #03', 'Headphones Set #14'],
    leaveBalance: { casual: 2, sick: 2, unpaid: 2 },
  },
  {
    id: 'EMP-005',
    employeeId: 'AMB-105',
    name: 'Nimra Yousaf',
    role: 'IELTS Speaking Coach',
    designation: 'IELTS Speaking Coach',
    department: 'IELTS Faculty',
    email: 'nimra.yousaf@ambrits.com',
    phone: '9876543214',
    dateOfBirth: '2000-04-09',
    address: 'Flat 2A, Liberty Apartments, Gulberg III, Lahore',
    emergencyContact: { name: 'Yousaf Ahmed', relation: 'Father', phone: '9876000056' },
    manager: 'Sameer Khan (Senior IELTS Trainer)',
    joiningDate: '2026-08-01',
    employmentType: 'Probation (3 Months)',
    workLocation: 'Main Campus — Gulberg',
    baseSalary: 32000,
    salary: {
      baseSalary: 32000,
      structure: 'Fixed — Probationary',
      lastIncrement: 'Review at probation end (Oct 2026)',
      payDay: 'Last working day of month',
    },
    bank: {
      accountHolder: 'Nimra Yousaf',
      bankName: 'HBL — Liberty Market Branch',
      accountNumber: '•••• 6608',
      ifsc: 'HBLPKKA0045',
    },
    documents: [
      { name: 'National ID (CNIC) Copy', status: 'Verified' },
      { name: 'Degree & Transcripts', status: 'Pending' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Pending' },
      { name: 'NDA & Code of Conduct', status: 'Pending' },
      { name: 'Bank Passbook Copy', status: 'Missing' },
    ],
    status: 'Probation',
    probationEndDate: '2026-10-31',
    avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=100&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 3, sick: 2, unpaid: 0 },
  },
  {
    id: 'EMP-006',
    employeeId: 'AMB-106',
    name: 'Rania Malik',
    role: 'Front Desk Executive',
    designation: 'Front Desk Executive',
    department: 'Admissions & Front Office',
    email: 'rania.malik@ambrits.com',
    phone: '9876543215',
    dateOfBirth: '1997-12-05',
    address: 'House 3, Iqbal Avenue, Lahore',
    emergencyContact: { name: 'Zafar Malik', relation: 'Father', phone: '9876000067' },
    manager: 'Mariam Ansari (Head of Admissions)',
    joiningDate: '2024-01-15',
    employmentType: 'Full-Time (Ex-Staff)',
    workLocation: 'Main Campus — Gulberg',
    baseSalary: 30000,
    salary: {
      baseSalary: 30000,
      structure: 'Fixed',
      lastIncrement: 'Jan 2025 (₹27,000 → ₹30,000)',
      payDay: 'FnF settled 30 Jun 2026',
    },
    bank: {
      accountHolder: 'Rania Malik',
      bankName: 'Bank Alfalah — Iqbal Avenue',
      accountNumber: '•••• 1195',
      ifsc: 'ALFHPKKA11',
    },
    documents: [
      { name: 'National ID (CNIC) Copy', status: 'Verified' },
      { name: 'Degree & Transcripts', status: 'Verified' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Verified' },
      { name: 'NDA & Code of Conduct', status: 'Verified' },
      { name: 'Exit Clearance Certificate', status: 'Verified' },
    ],
    status: 'Relieved',
    relievedDate: '2026-06-30',
    exitReason: 'Career move — joined a multinational',
    fnfSettled: true,
    avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?w=100&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 0, sick: 0, unpaid: 0 },
  },
];

// Balanced Payroll Sheet Data with pre-calculated drafts & editable fields
export const initialPayrollRecords = [
  {
    id: 'PAY-2026-08-01',
    employeeId: 'AMB-101',
    name: 'Sameer Khan',
    department: 'IELTS Faculty',
    baseSalary: 65000,
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    lopDeduction: 0,       // Editable by HR
    customBonus: 3000,     // Editable by HR (e.g. 0-Leave Perfect Attendance Bonus)
    customIncentive: 2500, // Editable by HR (Student pass rate bonus)
    otherDeduction: 0,     // Editable by HR (Asset penalty, etc.)
    status: 'Draft',       // Draft | Approved | Paid
    paidDate: null,
  },
  {
    id: 'PAY-2026-08-02',
    employeeId: 'AMB-102',
    name: 'Habiba Tariq',
    department: 'PTE Faculty',
    baseSalary: 58000,
    workingDays: 26,
    daysPresent: 24,
    absentDays: 2,
    lopDeduction: 4462,    // Pre-calculated: (58000/26)*2. Editable by HR.
    customBonus: 0,
    customIncentive: 1500,
    otherDeduction: 0,
    status: 'Draft',
    paidDate: null,
  },
  {
    id: 'PAY-2026-08-03',
    employeeId: 'AMB-103',
    name: 'Al Hannan',
    department: 'Admissions & Front Office',
    baseSalary: 42000,
    workingDays: 26,
    daysPresent: 25,
    absentDays: 1,
    lopDeduction: 1615,    // Pre-calculated: (42000/26)*1
    customBonus: 1000,
    customIncentive: 0,
    otherDeduction: 500,   // Late deduction or loan EMI
    status: 'Draft',
    paidDate: null,
  },
  {
    id: 'PAY-2026-08-04',
    employeeId: 'AMB-104',
    name: 'Zameer Ahmed',
    department: 'IT & Lab',
    baseSalary: 35000,
    workingDays: 26,
    daysPresent: 23,
    absentDays: 3,
    lopDeduction: 4038,
    customBonus: 0,
    customIncentive: 0,
    otherDeduction: 1500,  // Lost headphone penalty
    status: 'Draft',
    paidDate: null,
  },
];

// Candidates from Google Form Ingestion (ATS Pipeline)
export const initialCandidates = [
  {
    id: 'CAN-101',
    name: 'Farhan Zaidi',
    position: 'IELTS Speaking Evaluator',
    email: 'farhan.zaidi@gmail.com',
    phone: '923001234567',
    source: 'Google Form (Ambrits Careers Form)',
    submittedAt: '2026-09-02T11:30:00',
    status: 'Shortlisted', // Applied | Shortlisted | Interview | Offered | Hired | Rejected
    experienceYears: 4,
    expectedSalary: 55000,
    resumeUrl: '#',
    rating: 4.5,
  },
  {
    id: 'CAN-102',
    name: 'Sana Bilal',
    position: 'PTE Speaking Trainer',
    email: 'sana.b@outlook.com',
    phone: '923219876543',
    source: 'Google Form (Ambrits Careers Form)',
    submittedAt: '2026-09-03T14:15:00',
    status: 'Interview Scheduled',
    experienceYears: 2,
    expectedSalary: 45000,
    resumeUrl: '#',
    rating: 4.0,
  },
  {
    id: 'CAN-103',
    name: 'Kashif Mehmood',
    position: 'Academic Counselor',
    email: 'kashif.m@gmail.com',
    phone: '923334567890',
    source: 'Google Form (Ambrits Careers Form)',
    submittedAt: '2026-09-04T09:45:00',
    status: 'Applied',
    experienceYears: 1,
    expectedSalary: 35000,
    resumeUrl: '#',
    rating: 3.5,
  },
];

// Institute Assets
export const initialAssets = [
  { id: 'AST-01', name: 'Cambridge IELTS Book 18 (Batch Copy #12)', category: 'Books', assignedTo: 'AMB-101', cost: 1800, condition: 'Good' },
  { id: 'AST-02', name: 'Dell Latitude 5540 (Service Tag #89F2)', category: 'Hardware', assignedTo: 'AMB-101', cost: 75000, condition: 'Excellent' },
  { id: 'AST-03', name: 'Pearson PTE Official Guide (Unit 04)', category: 'Books', assignedTo: 'AMB-102', cost: 2200, condition: 'Good' },
  { id: 'AST-04', name: 'Lab Key Card #03', category: 'Security', assignedTo: 'AMB-104', cost: 500, condition: 'Active' },
  { id: 'AST-05', name: 'Sony Studio Headphones Set #14', category: 'Audio', assignedTo: 'AMB-104', cost: 1500, condition: 'Lost (Billed)' },
];

// ── HR Dashboard: today's attendance, approvals & celebrations ──
// Attendance rows live in a per-employee daily map so the dashboard can
// present present/absent/on-leave/late without touching lifecycle status.
export const initialAttendanceToday = [
  { employeeName: 'Al Hannan', name: 'Al Hannan', employeeId: 'AMB-002', state: 'present', status: 'Present', checkIn: '09:02', inTime: '09:02' },
  { employeeName: 'Habiba', name: 'Habiba', employeeId: 'AMB-001', state: 'present', status: 'Present', checkIn: '08:56', inTime: '08:56' },
  { employeeName: 'Safa', name: 'Safa', employeeId: 'AMB-004', state: 'late', status: 'Late', checkIn: '10:24', inTime: '10:24' },
  { employeeName: 'Sabita', name: 'Sabita', employeeId: 'AMB-003', state: 'on-leave', status: 'On Leave', checkIn: null, inTime: null },
  { employeeName: 'Syid', name: 'Syid', employeeId: 'AMB-005', state: 'absent', status: 'Absent', checkIn: null, inTime: null },
  // Backward compatibility with legacy mock IDs
  { employeeId: 'AMB-101', employeeName: 'Sameer Khan', state: 'present', status: 'Present', checkIn: '09:02', inTime: '09:02' },
  { employeeId: 'AMB-102', employeeName: 'Habiba Tariq', state: 'present', status: 'Present', checkIn: '08:56', inTime: '08:56' },
  { employeeId: 'AMB-103', employeeName: 'Al Hannan', state: 'late', status: 'Late', checkIn: '10:24', inTime: '10:24' },
  { employeeId: 'AMB-104', employeeName: 'Kashif Raza', state: 'on-leave', status: 'On Leave', checkIn: null, inTime: null },
  { employeeId: 'AMB-105', employeeName: 'Nimra Yousaf', state: 'absent', status: 'Absent', checkIn: null, inTime: null },
];

export const initialApprovals = [
  { id: 'APR-01', type: 'Leave Request', employee: 'Zameer Ahmed', detail: 'Casual leave — 1 day', submittedAt: '2026-09-05' },
  { id: 'APR-02', type: 'Regularization', employee: 'Al Hannan', detail: 'Missed biometric punch', submittedAt: '2026-09-05' },
  { id: 'APR-03', type: 'Leave Request', employee: 'Nimra Yousaf', detail: 'Sick leave — 2 days', submittedAt: '2026-09-04' },
  { id: 'APR-04', type: 'Probation Review', employee: 'Nimra Yousaf', detail: 'Due 31 Oct 2026', submittedAt: '2026-09-01' },
  { id: 'APR-05', type: 'Exit Clearance', employee: 'Zameer Ahmed', detail: 'Asset return pending', submittedAt: '2026-08-30' },
  { id: 'APR-06', type: 'Expense Claim', employee: 'Habiba Tariq', detail: '₹1,200 — class materials', submittedAt: '2026-08-29' },
  { id: 'APR-07', type: 'Expense Claim', employee: 'Sameer Khan', detail: '₹3,400 — mock-test papers', submittedAt: '2026-08-28' },
  { id: 'APR-08', type: 'Leave Request', employee: 'Al Hannan', detail: 'Unpaid leave — half day', submittedAt: '2026-08-27' },
];

// Open job positions for the dashboard's "Open Positions" panel.
export const initialOpenPositions = [
  { id: 'JOB-01', title: 'IELTS Speaking Evaluator', department: 'IELTS Faculty', openings: 1, applicants: 1 },
  { id: 'JOB-02', title: 'PTE Speaking Trainer', department: 'PTE Faculty', openings: 2, applicants: 1 },
  { id: 'JOB-03', title: 'Academic Counselor', department: 'Admissions & Front Office', openings: 1, applicants: 1 },
  { id: 'JOB-04', title: 'Front Desk Executive (Evening)', department: 'Admissions & Front Office', openings: 1, applicants: 0 },
];

// ═══════════════════════════════════════════════════════════════
// ORGANIZATION MANAGEMENT — structure of the institute
// Departments, teams, designations, job titles, managers,
// locations/branches & the reporting hierarchy (org chart).
// ═══════════════════════════════════════════════════════════════

// Branch & campus locations (workLocation values on employees map to these).
export const initialLocations = [
  { id: 'LOC-01', name: 'Main Campus — Gulberg',    type: 'Head Office', address: '12-C Main Boulevard, Gulberg III, Lahore', city: 'Lahore', manager: 'Dr. Farooq Ahmed', headcount: 4 },
  { id: 'LOC-02', name: 'Branch Campus — Johar Town', type: 'Branch',    address: 'Plot 22, Khayaban-e-Johar, Johar Town, Lahore', city: 'Lahore', manager: 'Mariam Ansari', headcount: 1 },
  { id: 'LOC-03', name: 'IT Lab — Main Campus',     type: 'Facility',    address: 'Block B, Main Campus, Gulberg III, Lahore', city: 'Lahore', manager: 'Kashif Raza', headcount: 1 },
];

// Departments. `head` is the employeeId of the department head;
// `parent` builds the example tree Company → HR → Finance → ….
export const initialDepartments = [
  { id: 'DEP-01', name: 'IELTS Faculty',            parent: null,      head: 'AMB-101', costCenter: 'CC-IELTS', headcount: 2, budget: '₹12,00,000', established: '2019-04-01' },
  { id: 'DEP-02', name: 'PTE Faculty',              parent: null,      head: 'AMB-102', costCenter: 'CC-PTE',   headcount: 1, budget: '₹9,00,000',  established: '2021-02-15' },
  { id: 'DEP-03', name: 'Admissions & Front Office', parent: null,     head: 'AMB-103', costCenter: 'CC-ADM',   headcount: 1, budget: '₹6,50,000',  established: '2019-04-01' },
  { id: 'DEP-04', name: 'IT & Lab',                 parent: null,      head: 'AMB-104', costCenter: 'CC-IT',    headcount: 1, budget: '₹4,20,000',  established: '2020-08-10' },
];

// Teams inside departments (department → team → members).
export const initialTeams = [
  { id: 'TEAM-01', name: 'IELTS Instruction Pod',   department: 'IELTS Faculty',             lead: 'AMB-101', members: ['AMB-101', 'AMB-105'] },
  { id: 'TEAM-02', name: 'Speaking Lab Squad',      department: 'IELTS Faculty',             lead: 'AMB-105', members: ['AMB-105'] },
  { id: 'TEAM-03', name: 'Admissions Desk',         department: 'Admissions & Front Office', lead: 'AMB-103', members: ['AMB-103'] },
  { id: 'TEAM-04', name: 'Campus IT Support',       department: 'IT & Lab',                  lead: 'AMB-104', members: ['AMB-104'] },
];

// Designations & job titles with grade bands (salary figures in ₹).
export const initialDesignations = [
  { id: 'DES-01', title: 'Senior IELTS Trainer',        department: 'IELTS Faculty',             grade: 'G5 — Senior',      level: 'Senior',  band: '₹60,000 – ₹75,000' },
  { id: 'DES-02', title: 'PTE Master Trainer',          department: 'PTE Faculty',               grade: 'G5 — Senior',      level: 'Senior',  band: '₹55,000 – ₹70,000' },
  { id: 'DES-03', title: 'IELTS Speaking Coach',        department: 'IELTS Faculty',             grade: 'G3 — Associate',   level: 'Associate', band: '₹28,000 – ₹40,000' },
  { id: 'DES-04', title: 'Academic Counselor',          department: 'Admissions & Front Office', grade: 'G4 — Specialist',  level: 'Specialist', band: '₹38,000 – ₹50,000' },
  { id: 'DES-05', title: 'Front Desk Executive',        department: 'Admissions & Front Office', grade: 'G2 — Executive',   level: 'Executive', band: '₹25,000 – ₹34,000' },
  { id: 'DES-06', title: 'Junior Trainer & Lab Coordinator', department: 'IT & Lab',             grade: 'G3 — Associate',   level: 'Associate', band: '₹30,000 – ₹42,000' },
];

// Reporting hierarchy for the Organization Chart (CEO → Head → Manager → Employees).
// `employeeId` cross-references initialEmployees; `children` nests reports.
export const initialOrgHierarchy = {
  id: 'ORG-CEO',
  employeeId: null,
  name: 'Ambrits IELTS & PTE Training Institute',
  role: 'Company',
  tag: 'CEO / Governing Body',
  location: 'Main Campus — Gulberg',
  children: [
    {
      id: 'ORG-HR',
      employeeId: 'AMB-102',
      name: 'Habiba Tariq',
      role: 'Head of PTE Faculty',
      tag: 'Department Head',
      department: 'PTE Faculty',
      location: 'Main Campus — Gulberg',
      children: [
        {
          id: 'ORG-MGR-PTE',
          employeeId: 'AMB-103',
          name: 'Al Hannan',
          role: 'PTE Lab Manager',
          tag: 'Manager',
          department: 'PTE Faculty',
          location: 'Main Campus — Gulberg',
          children: [],
        },
      ],
    },
    {
      id: 'ORG-IELTS',
      employeeId: 'AMB-101',
      name: 'Sameer Khan',
      role: 'Head of IELTS Faculty',
      tag: 'Department Head',
      department: 'IELTS Faculty',
      location: 'Main Campus — Gulberg',
      children: [
        {
          id: 'ORG-MGR-IELTS',
          employeeId: 'AMB-105',
          name: 'Nimra Yousaf',
          role: 'Speaking Lab Coordinator',
          tag: 'Manager',
          department: 'IELTS Faculty',
          location: 'Main Campus — Gulberg',
          children: [],
        },
      ],
    },
    {
      id: 'ORG-ADM',
      employeeId: 'AMB-103',
      name: 'Al Hannan',
      role: 'Head of Admissions',
      tag: 'Department Head',
      department: 'Admissions & Front Office',
      location: 'Branch Campus — Johar Town',
      children: [],
    },
    {
      id: 'ORG-IT',
      employeeId: 'AMB-104',
      name: 'Zameer Ahmed',
      role: 'IT & Lab Head',
      tag: 'Department Head',
      department: 'IT & Lab',
      location: 'IT Lab — Main Campus',
      children: [],
    },
  ],
};

// ═══════════════════════════════════════════════════════════════
// ATTENDANCE & TIME MANAGEMENT — daily punch register, shifts,
// biometric device fleet & the correction (regularization) queue.
// ═══════════════════════════════════════════════════════════════

// ═══════════════════════════════════════════════════════════
// MODULE 5 — SHIFT & WORK SCHEDULE
// General / Morning / Night / Rotational / Flexible shifts,
// per-employee assignment, weekly offs & the swap queue.
// ═══════════════════════════════════════════════════════════
export const initialShifts = [
  { id: 'SHF-01', name: 'General Shift',   start: '09:00', end: '18:00', graceMinutes: 15, workingHours: 9, weeklyOff: 'Sunday', type: 'General' },
  { id: 'SHF-04', name: 'Late Morning',    start: '10:00', end: '19:00', graceMinutes: 15, workingHours: 9, weeklyOff: 'Sunday', type: 'Morning' },
  { id: 'SHF-03', name: 'Night Shift',     start: '18:00', end: '03:00', graceMinutes: 10, workingHours: 9, weeklyOff: 'Sunday', type: 'Night', nightAllowance: 500 },
  { id: 'SHF-05', name: 'Rotational Shift', start: null,   end: null,    graceMinutes: 15, workingHours: 8, weeklyOff: 'Rotational', type: 'Rotational', rotationPattern: 'Weekly rotation: Morning → Evening → Night' },
  { id: 'SHF-06', name: 'Flexible Hours',  start: null,    end: null,    graceMinutes: 0,  workingHours: 8, weeklyOff: 'Sunday', type: 'Flexible', coreHours: '11:00 – 16:00 (core), flex around it' },
  { id: 'SHF-02', name: 'Evening Shift',   start: '14:00', end: '22:00', graceMinutes: 15, workingHours: 8, weeklyOff: 'Sunday', type: 'Evening' },
];

// Employee → shift assignment (MODULE 5)
export const initialShiftAssignments = [
  { id: 'ASG-01', employeeId: 'AMB-101', name: 'Sameer Khan',   shiftId: 'SHF-01', effectiveFrom: '2024-03-15' },
  { id: 'ASG-02', employeeId: 'AMB-102', name: 'Habiba Tariq',  shiftId: 'SHF-04', effectiveFrom: '2024-06-01' },
  { id: 'ASG-03', employeeId: 'AMB-103', name: 'Al Hannan',     shiftId: 'SHF-01', effectiveFrom: '2025-01-10' },
  { id: 'ASG-04', employeeId: 'AMB-104', name: 'Zameer Ahmed',  shiftId: 'SHF-03', effectiveFrom: '2026-06-01' },
  { id: 'ASG-05', employeeId: 'AMB-105', name: 'Nimra Yousaf',  shiftId: 'SHF-06', effectiveFrom: '2026-08-01' },
];

// Shift-swap requests (MODULE 5)
export const initialShiftSwaps = [
  { id: 'SWP-01', requesterId: 'AMB-105', requesterName: 'Nimra Yousaf',  targetId: 'AMB-101', targetName: 'Sameer Khan',  date: '2026-09-12', reason: 'Family wedding — Saturday cover',      status: 'Pending', decidedBy: null },
  { id: 'SWP-02', requesterId: 'AMB-103', requesterName: 'Al Hannan',     targetId: 'AMB-102', targetName: 'Habiba Tariq', date: '2026-09-09', reason: 'Bank visit — morning handover',        status: 'Approved', decidedBy: 'Dr. Farooq Ahmed' },
  { id: 'SWP-03', requesterId: 'AMB-104', requesterName: 'Zameer Ahmed',  targetId: 'AMB-101', targetName: 'Sameer Khan',  date: '2026-08-29', reason: 'Medical appointment',                  status: 'Rejected', decidedBy: 'Dr. Farooq Ahmed' },
];

// ═══════════════════════════════════════════════════════════
// MODULE 6 — LEAVE MANAGEMENT
// 8 leave types, applications with approval workflow,
// balances & the institute holiday calendar.
// ═══════════════════════════════════════════════════════════
export const initialLeaveTypes = [
  { id: 'CL',   name: 'Casual Leave',    quota: 12,      carryForward: false, paid: true,  color: '#2563eb' },
  { id: 'SL',   name: 'Sick Leave',      quota: 8,       carryForward: false, paid: true,  color: '#dc2626' },
  { id: 'EL',   name: 'Earned Leave',    quota: 15,      carryForward: true,  paid: true,  color: '#16a34a' },
  { id: 'AL',   name: 'Annual Leave',    quota: 15,      carryForward: true,  paid: true,  color: '#0d9488' },
  { id: 'ML',   name: 'Maternity Leave', quota: 84,      carryForward: false, paid: true,  color: '#c026d3' },
  { id: 'PL',   name: 'Paternity Leave', quota: 7,       carryForward: false, paid: true,  color: '#7c3aed' },
  { id: 'LOP',  name: 'Loss of Pay',     quota: null,    carryForward: false, paid: false, color: '#64748b' },
  { id: 'COMP', name: 'Compensatory Off', quota: null,   carryForward: false, paid: true,  color: '#ea580c' },
];

// Leave applications — workflow: Employee → Apply → Manager → Approve/Reject → Balance Updated
export const initialLeaveRequests = [
  { id: 'LVE-01', employeeId: 'AMB-104', name: 'Zameer Ahmed', type: 'CL',   fromDate: '2026-09-07', toDate: '2026-09-07', days: 1,   reason: 'Family errand at home',              status: 'Pending',  appliedAt: '2026-09-05', approver: null },
  { id: 'LVE-02', employeeId: 'AMB-105', name: 'Nimra Yousaf', type: 'SL',   fromDate: '2026-09-04', toDate: '2026-09-05', days: 2,   reason: 'Fever & throat infection',           status: 'Pending',  appliedAt: '2026-09-04', approver: null },
  { id: 'LVE-03', employeeId: 'AMB-102', name: 'Habiba Tariq', type: 'COMP', fromDate: '2026-09-11', toDate: '2026-09-11', days: 1,   reason: 'Comp off — Aug 30 weekend camp duty', status: 'Approved', appliedAt: '2026-09-01', approver: 'Dr. Farooq Ahmed' },
  { id: 'LVE-04', employeeId: 'AMB-103', name: 'Al Hannan',    type: 'LOP',  fromDate: '2026-08-27', toDate: '2026-08-27', days: 0.5, reason: 'Half day — personal',                status: 'Approved', appliedAt: '2026-08-27', approver: 'Mariam Ansari' },
  { id: 'LVE-05', employeeId: 'AMB-101', name: 'Sameer Khan',  type: 'EL',   fromDate: '2026-10-12', toDate: '2026-10-14', days: 3,   reason: 'Planned family trip',                status: 'Pending',  appliedAt: '2026-09-03', approver: null },
  { id: 'LVE-06', employeeId: 'AMB-104', name: 'Zameer Ahmed', type: 'SL',   fromDate: '2026-08-03', toDate: '2026-08-04', days: 2,   reason: 'Food poisoning',                     status: 'Approved', appliedAt: '2026-08-03', approver: 'Kashif Raza' },
  { id: 'LVE-07', employeeId: 'AMB-106', name: 'Rania Malik',  type: 'ML',   fromDate: '2025-11-01', toDate: '2026-01-23', days: 84,  reason: 'Maternity leave — full term',        status: 'Approved', appliedAt: '2025-10-10', approver: 'Dr. Farooq Ahmed' },
];

// Institute holiday calendar (weekly off: Sunday)
export const initialHolidays = [
  { id: 'HOL-01', date: '2026-02-05', name: 'Kashmir Day' },
  { id: 'HOL-02', date: '2026-03-21', name: 'Eid ul-Fitr (Day 1)' },
  { id: 'HOL-03', date: '2026-03-22', name: 'Eid ul-Fitr (Day 2)' },
  { id: 'HOL-04', date: '2026-05-01', name: 'Labour Day' },
  { id: 'HOL-05', date: '2026-08-14', name: 'Independence Day' },
  { id: 'HOL-06', date: '2026-11-09', name: 'Iqbal Day' },
  { id: 'HOL-07', date: '2026-12-25', name: 'Quaid-e-Azam Day' },
];

// Biometric device fleet — hardware health for the dashboard.
export const initialBiometricDevices = [
  { id: 'DEV-01', name: 'Main Campus — Reception', model: 'ZKTeco K40', location: 'Main Campus — Gulberg', status: 'Online', lastSync: '2026-09-06T08:58:00', punchesToday: 9 },
  { id: 'DEV-02', name: 'IT Lab — Entrance', model: 'ZKTeco LX50', location: 'IT Lab — Main Campus', status: 'Online', lastSync: '2026-09-06T09:05:00', punchesToday: 3 },
  { id: 'DEV-03', name: 'Branch Campus — Front Desk', model: 'Hikvision DS-K1T341', location: 'Branch Campus — Johar Town', status: 'Offline', lastSync: '2026-09-05T18:41:00', punchesToday: 0 },
];

// Today's punch register. Times are 24h "HH:MM" or null for missing punches.
// punchSource: Biometric | Web Punch | Mobile GPS | —
// Late arrival / early departure / missing punch are derived in the UI
// by comparing against the employee's shift window.
export const initialAttendanceRegister = [
  { id: 'ATT-01', employeeId: 'AMB-101', name: 'Sameer Khan', department: 'IELTS Faculty', shift: 'Morning Shift', date: '2026-09-06', inTime: '09:02', outTime: '18:10', breakMinutes: 45, status: 'Present', punchSource: 'Biometric', overtimeMinutes: 10, correctionStatus: null },
  { id: 'ATT-02', employeeId: 'AMB-102', name: 'Habiba Tariq', department: 'PTE Faculty', shift: 'Morning Shift', date: '2026-09-06', inTime: '08:56', outTime: '18:00', breakMinutes: 45, status: 'Present', punchSource: 'Biometric', overtimeMinutes: 0, correctionStatus: null },
  { id: 'ATT-03', employeeId: 'AMB-103', name: 'Al Hannan', department: 'Admissions & Front Office', shift: 'Morning Shift', date: '2026-09-06', inTime: '10:24', outTime: '18:32', breakMinutes: 30, status: 'Late', punchSource: 'Web Punch', overtimeMinutes: 32, correctionStatus: 'Pending Review', correctionReason: 'Missed biometric punch — web fallback used' },
  { id: 'ATT-04', employeeId: 'AMB-104', name: 'Zameer Ahmed', department: 'IT & Lab', shift: 'Morning Shift', date: '2026-09-06', inTime: null, outTime: null, breakMinutes: 0, status: 'On Leave', punchSource: '—', overtimeMinutes: 0, correctionStatus: null },
  { id: 'ATT-05', employeeId: 'AMB-105', name: 'Nimra Yousaf', department: 'IELTS Faculty', shift: 'Morning Shift', date: '2026-09-06', inTime: '09:14', outTime: null, breakMinutes: 0, status: 'Present', punchSource: 'Mobile GPS', overtimeMinutes: 0, correctionStatus: null },
  // ── Previous day (2026-09-05) so the header calendar can filter between dates ──
  { id: 'ATT-06', employeeId: 'AMB-101', name: 'Sameer Khan', department: 'IELTS Faculty', shift: 'Morning Shift', date: '2026-09-05', inTime: '08:58', outTime: '18:05', breakMinutes: 45, status: 'Present', punchSource: 'Biometric', overtimeMinutes: 5, correctionStatus: null },
  { id: 'ATT-07', employeeId: 'AMB-102', name: 'Habiba Tariq', department: 'PTE Faculty', shift: 'Morning Shift', date: '2026-09-05', inTime: '09:21', outTime: '18:00', breakMinutes: 45, status: 'Late', punchSource: 'Biometric', overtimeMinutes: 0, correctionStatus: null },
  { id: 'ATT-08', employeeId: 'AMB-103', name: 'Al Hannan', department: 'Admissions & Front Office', shift: 'Morning Shift', date: '2026-09-05', inTime: '09:05', outTime: '16:10', breakMinutes: 30, status: 'Present', punchSource: 'Biometric', overtimeMinutes: 0, correctionStatus: null },
  { id: 'ATT-09', employeeId: 'AMB-105', name: 'Nimra Yousaf', department: 'IELTS Faculty', shift: 'Morning Shift', date: '2026-09-05', inTime: null, outTime: null, breakMinutes: 0, status: 'Absent', punchSource: '—', overtimeMinutes: 0, correctionStatus: null },
];

// Historical correction (attendance regularization) requests.
export const initialCorrections = [
  { id: 'COR-01', employeeId: 'AMB-103', name: 'Al Hannan', date: '2026-09-05', type: 'Missing Punch', detail: 'Evening punch missed — left for family emergency', requestedIn: '09:05', requestedOut: '18:30', status: 'Pending', submittedAt: '2026-09-05T20:10:00', decidedBy: null },
  { id: 'COR-02', employeeId: 'AMB-102', name: 'Habiba Tariq', date: '2026-09-03', type: 'Late Arrival', detail: 'Metro bus strike — 40 min delay', requestedIn: '09:40', requestedOut: '18:00', status: 'Approved', submittedAt: '2026-09-03T10:02:00', decidedBy: 'Dr. Farooq Ahmed' },
  { id: 'COR-03', employeeId: 'AMB-105', name: 'Nimra Yousaf', date: '2026-09-02', type: 'Missing Punch', detail: 'Forgot to punch out after speaking-lab session', requestedIn: '09:10', requestedOut: '17:45', status: 'Pending', submittedAt: '2026-09-02T18:22:00', decidedBy: null },
  { id: 'COR-04', employeeId: 'AMB-101', name: 'Sameer Khan', date: '2026-08-28', type: 'Early Departure', detail: 'Medical appointment', requestedIn: '09:00', requestedOut: '16:30', status: 'Rejected', submittedAt: '2026-08-28T09:15:00', decidedBy: 'Dr. Farooq Ahmed' },
];

// ═══════════════════════════════════════════════════════════
// MODULE 7 — PAYROLL (salary components per the HRMS spec)
// Gross Salary − Deductions = Net Salary.
// Workflow: Attendance → Calculation → Review → Approval → Payslip → Payment
// ═══════════════════════════════════════════════════════════
export const PAYROLL_CYCLE = 'August 2026';

// Per-employee structured earnings/deductions layered on top of the
// balanced payroll sheet (baseSalary, LOP, bonus, incentive, deduction).
export const initialPayrollComponents = {
  'AMB-101': { hra: 12000, allowances: 4000, overtimeHours: 2, overtimeRate: 350, tax: 6200, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-102': { hra: 10500, allowances: 3500, overtimeHours: 0, overtimeRate: 320, tax: 5400, pf: 1800, loanEmi: 2500, advanceRecovered: 0 },
  'AMB-103': { hra: 7600,  allowances: 2500, overtimeHours: 4, overtimeRate: 220, tax: 3100, pf: 1260, loanEmi: 1500, advanceRecovered: 3000 },
  'AMB-104': { hra: 6200,  allowances: 2000, overtimeHours: 0, overtimeRate: 200, tax: 2200, pf: 1050, loanEmi: 0, advanceRecovered: 0 },
  'AMB-105': { hra: 5600,  allowances: 1800, overtimeHours: 0, overtimeRate: 200, tax: 1600, pf: 960,  loanEmi: 0, advanceRecovered: 0 },
};

// ═══════════════════════════════════════════════════════════
// MODULE 8 — EMPLOYEE SELF-SERVICE (ESS)
// The signed-in employee persona for the portal demo.
// ═══════════════════════════════════════════════════════════
export const ESS_EMPLOYEE_ID = 'AMB-101'; // Sameer Khan is the logged-in persona

export const initialAnnouncements = [
  { id: 'ANN-01', title: 'September Mock-Test Series Schedule', body: 'The weekend mock-test series for IELTS batches moves to the IT Lab. Faculty please update room allocations on the shared sheet.', date: '2026-09-05', author: 'Dr. Farooq Ahmed', pinned: true },
  { id: 'ANN-02', title: 'Independence Day Holiday Confirmation', body: 'The institute remains closed on 14 August. Makeup sessions for Friday batches are scheduled for 15 August evening.', date: '2026-08-12', author: 'Admin Office', pinned: false },
  { id: 'ANN-03', title: 'Biometric Device Maintenance — IT Lab', body: 'The IT Lab entrance device will be offline on Sunday 09:00–12:00 for firmware upgrade. Use web punch fallback if needed.', date: '2026-08-28', author: 'Kashif Raza', pinned: false },
];

// ═══════════════════════════════════════════════════════════
// MODULE 9 — MANAGER / TEAM MANAGEMENT
// Team view (members, attendance, leave, approvals) + goals & feedback.
// ═══════════════════════════════════════════════════════════
export const MANAGER_ID = 'AMB-101'; // Sameer Khan manages the IELTS pod

export const initialTeamGoals = [
  { id: 'GOAL-01', team: 'IELTS Instruction Pod', title: 'Maintain ≥ 85% student pass rate',        dueDate: '2026-12-15', owner: 'AMB-101', progress: 78, status: 'On Track' },
  { id: 'GOAL-02', team: 'IELTS Instruction Pod', title: 'Publish updated speaking rubric pack',    dueDate: '2026-09-30', owner: 'AMB-105', progress: 40, status: 'On Track' },
  { id: 'GOAL-03', team: 'IELTS Instruction Pod', title: 'Zero pending speaking-lab corrections',   dueDate: '2026-09-15', owner: 'AMB-105', progress: 25, status: 'At Risk' },
  { id: 'GOAL-04', team: 'IELTS Instruction Pod', title: 'Train 2 substitute trainers for peak batch', dueDate: '2026-11-01', owner: 'AMB-101', progress: 60, status: 'On Track' },
];

export const initialFeedback = [
  { id: 'FBK-01', employeeId: 'AMB-105', employeeName: 'Nimra Yousaf', from: 'Sameer Khan', date: '2026-09-01', rating: 4.5, note: 'Excellent rapport with speaking-lab students; keep pushing rubric consistency.' },
  { id: 'FBK-02', employeeId: 'AMB-105', employeeName: 'Nimra Yousaf', from: 'Dr. Farooq Ahmed', date: '2026-08-15', rating: 4.0, note: 'Strong probation start. Documentation pending — close KYC items this month.' },
];

// ═══════════════════════════════════════════════════════════
// MODULE 10 — RECRUITMENT / ATS (extended pipeline)
// Requirement → Job Opening → Applications → Screening → Interview →
// Selection → Offer → Joining; interview scheduling & feedback.
// ═══════════════════════════════════════════════════════════
// 7-stage pipeline (document's candidate pipeline). The portal's candidate
// status values map onto these:
//   Applied → Screening → Shortlisted → Interview → Selected → Offer → Joined
export const ATS_STAGES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];export const initialJobDescriptions = {
  'IELTS Speaking Evaluator': {
    department: 'IELTS Faculty',
    employmentType: 'Full-Time',
    location: 'Main Campus — Gulberg',
    experience: '3–5 years',
    salaryBand: '₹45,000 – ₹60,000',
    openings: 1,
    postedDate: '2026-08-18',
    hiringManager: 'Dr. Farooq Ahmed',
    priority: 'High Priority',
    description: 'Evaluate speaking modules against Cambridge band descriptors, maintain evaluation-quality audits, and coordinate with trainers on student speaking remediation.',
    responsibilities: [
      'Evaluate live and recorded speaking tests using Cambridge band descriptors',
      'Run weekly evaluation-quality audits and calibration sessions',
      'Coordinate with trainers on student speaking remediation plans',
      'Maintain band-score records and feedback reports in the LMS',
      'Support mock-test days and speaking-lab scheduling',
    ],
    requirements: [
      'Cambridge examiner certification preferred',
      'CEFR-level assessment experience',
      'Excellent band-descriptor command',
      '3–5 years of IELTS speaking evaluation',
      'Strong written feedback skills',
    ],
    benefits: [
      'Competitive salary with pass-rate bonuses',
      'Paid Cambridge training & certification',
      'Health insurance after probation',
      'Annual increment & promotion track',
      'Institute holiday calendar + comp-offs',
    ],
  },
  'PTE Speaking Trainer': {
    department: 'PTE Faculty',
    employmentType: 'Full-Time',
    location: 'Main Campus — Gulberg',
    experience: '2–4 years',
    salaryBand: '₹38,000 – ₹52,000',
    openings: 2,
    postedDate: '2026-08-25',
    hiringManager: 'Habiba Tariq',
    priority: 'Active',
    description: 'Deliver Pearson PTE speaking coaching with scoring-software drills; own batch-wise pass-rate targets and weekly mock analysis.',
    responsibilities: [
      'Deliver PTE speaking classes with scoring-software drills',
      'Own batch-wise pass-rate targets (79+ bands)',
      'Run weekly mock analyses and score-improvement reports',
      'Maintain the speaking question bank and templates',
      'Give one-to-one remediation to struggling students',
    ],
    requirements: [
      'Pearson-certified trainer (preferred)',
      'PTE Academic score 79+',
      'Batch-management experience',
      'Comfortable with scoring software & LMS tools',
      'Evening-shift availability',
    ],
    benefits: [
      'Performance bonuses per passing batch',
      'Pearson certification sponsorship',
      'Health insurance after probation',
      'Flexible scheduling around batches',
      'Learning & development budget',
    ],
  },
  'Academic Counselor': {
    department: 'Admissions & Front Office',
    employmentType: 'Full-Time',
    location: 'Branch Campus — Johar Town',
    experience: '1–3 years',
    salaryBand: '₹30,000 – ₹42,000',
    openings: 1,
    postedDate: '2026-09-01',
    hiringManager: 'Mariam Ansari',
    priority: 'Active',
    description: 'Convert walk-in and digital leads into enrollments, counsel students on IELTS/PTE pathways, and maintain CRM follow-ups.',
    responsibilities: [
      'Counsel walk-in and digital leads on IELTS/PTE pathways',
      'Convert inquiries into enrollments against monthly targets',
      'Maintain CRM follow-ups and lead pipelines',
      'Handle fee structuring conversations and batch placement',
      'Coordinate with faculty on student progress updates',
    ],
    requirements: [
      'Strong communication in EN/UR',
      'CRM familiarity',
      'Target-oriented mindset',
      '1–3 years of counseling or ed-sales experience',
      'Weekend availability (peak walk-in days)',
    ],
    benefits: [
      'Base salary + enrollment incentives',
      'Mobile & transport allowance',
      'Health insurance after probation',
      'Quarterly best-counselor award',
      'Growth path to Senior Counselor',
    ],
  },
};

export const initialInterviews = [
  { id: 'INT-01', candidateId: 'CAN-102', candidateName: 'Sana Bilal',    position: 'PTE Speaking Trainer',      round: 'Round 1 — Teaching Demo',   date: '2026-09-08', time: '11:00', mode: 'On-site', interviewer: 'Habiba Tariq',  status: 'Scheduled', feedback: null, score: null },
  { id: 'INT-02', candidateId: 'CAN-101', candidateName: 'Farhan Zaidi',  position: 'IELTS Speaking Evaluator', round: 'Round 2 — Panel',           date: '2026-09-06', time: '15:30', mode: 'Video Call', interviewer: 'Dr. Farooq Ahmed', status: 'Completed', feedback: 'Outstanding descriptor command; panel recommends offer.', score: 4.6 },
  { id: 'INT-03', candidateId: 'CAN-103', candidateName: 'Kashif Mehmood', position: 'Academic Counselor',      round: 'Round 1 — Screening Call', date: '2026-09-07', time: '10:00', mode: 'Phone',  interviewer: 'Mariam Ansari', status: 'Scheduled', feedback: null, score: null },
];

// ═══════════════════════════════════════════════════════════
// MODULE 11 — ONBOARDING (rich new-hire model per reference UI)
// Dashboard KPIs, Onboarding Progress bars, upcoming joining dates
// and expandable new-hire cards with Checklist / Documents /
// IT Setup / Training sub-tabs.
// ═══════════════════════════════════════════════════════════
export const ONBOARDING_STEPS = [
  { id: 'OB-1',  label: 'Offer / Appointment Letter',    category: 'Documents', key: 'offerLetter' },
  { id: 'OB-2',  label: 'CV / Resume',                   category: 'Documents', key: 'cv' },
  { id: 'OB-3',  label: 'CNIC / ID Verification',        category: 'Documents', key: 'cnic' },
  { id: 'OB-4',  label: 'Educational Certificates',      category: 'Documents', key: 'degrees' },
  { id: 'OB-5',  label: 'Passport Size Photos',          category: 'Documents', key: 'photos' },
  { id: 'OB-6',  label: 'Experience Letter',             category: 'Documents', key: 'experienceLetter' },
  { id: 'OB-7',  label: 'Bank Account Details',          category: 'Financial', key: 'bankDetails' },
  { id: 'OB-8',  label: 'Tax Information (NTN)',         category: 'Financial', key: 'taxInfo' },
  { id: 'OB-9',  label: 'Email Account Created',         category: 'IT Setup',  key: 'email' },
  { id: 'OB-10', label: 'Laptop / Equipment Allocated',  category: 'IT Setup',  key: 'laptop' },
  { id: 'OB-11', label: 'Manager Assigned',              category: 'HR',        key: 'manager' },
  { id: 'OB-12', label: 'Orientation Completed',         category: 'HR',        key: 'orientation' },
  { id: 'OB-13', label: 'Training Assigned',             category: 'Training',  key: 'training' },
  { id: 'OB-14', label: 'Ready to Start Work',           category: 'Final',     key: 'ready' },
];

// New-hire onboarding records (independent of initialEmployees so any
// joining candidate can be tracked before their employee record exists).
export const initialNewHires = [
  {
    id: 'NEW-001', name: 'Nimra Yousaf', email: 'nimra.yousaf@ambrits.com', phone: '9876543214',
    department: 'IELTS Faculty', designation: 'IELTS Speaking Coach', joiningDate: '2026-08-01',
    manager: 'Sameer Khan', location: 'Main Campus — Gulberg', employmentType: 'Full-Time', salary: 32000,
    status: 'In Progress', progress: 10,
    documents: {
      offerLetter: { name: 'Offer_Nimra_Yousaf.pdf', sent: true, signed: true },
      appointmentLetter: { name: null, sent: false, signed: false },
      cv: { name: 'Nimra_Yousaf_CV.pdf', uploaded: true, verified: true },
      cnic: { name: 'Nimra_Yousaf_CNIC.pdf', uploaded: true, verified: true },
      degrees: { name: 'MA_English_Linguistics.pdf', uploaded: true, verified: true },
      photos: { name: 'Passport_Photos.zip', uploaded: true, verified: true },
      experienceLetter: { name: 'Prev_Academy_Letter.pdf', uploaded: true, verified: false },
      bankDetails: { bank: 'HBL — Liberty Market', accountNumber: '****6608', uploaded: true, verified: true },
      taxInfo: { NTN: null, filer: false, uploaded: false, verified: false },
    },
    itSetup: {
      email: { account: 'nimra.yousaf@ambrits.com', created: true },
      laptop: { model: null, serial: null, allocated: false, date: null },
      software: ['Zoom', 'Google Classroom', 'MS Teams'],
      access: { lms: true, drive: true, attendancePortal: true, financePortal: false },
    },
    training: [
      { id: 1, title: 'Company Orientation',        status: 'Completed', date: '2026-08-03', duration: '4 hours', trainer: 'Dr. Farooq Ahmed' },
      { id: 2, title: 'IELTS Faculty Onboarding',   status: 'Completed', date: '2026-08-04', duration: '8 hours', trainer: 'Sameer Khan' },
      { id: 3, title: 'Speaking Lab Equipment',     status: 'Scheduled', date: '2026-09-08', duration: '2 hours', trainer: 'Kashif Raza' },
      { id: 4, title: 'Cambridge Rubric Workshop',  status: 'Pending',   date: null,         duration: '3 hours', trainer: 'Sameer Khan' },
    ],
    orientation: { scheduled: true, date: '2026-08-03', time: '09:00', venue: 'Conference Room A', completed: true },
    notes: 'Strong probation start. Laptop procurement pending — chase IT this week.',
  },
  {
    id: 'NEW-002', name: 'Farhan Zaidi', email: null, phone: '923001234567',
    department: 'IELTS Faculty', designation: 'IELTS Speaking Evaluator', joiningDate: '2026-09-14',
    manager: 'Dr. Farooq Ahmed', location: 'Main Campus — Gulberg', employmentType: 'Full-Time', salary: 55000,
    status: 'Not Started', progress: 3,
    documents: {
      offerLetter: { name: 'Offer_Farhan_Zaidi.pdf', sent: true, signed: true },
      appointmentLetter: { name: null, sent: false, signed: false },
      cv: { name: 'Farhan_Zaidi_CV.pdf', uploaded: true, verified: true },
      cnic: { name: 'Farhan_Zaidi_CNIC.pdf', uploaded: true, verified: false },
      degrees: { name: 'MA_TESOL.pdf', uploaded: true, verified: true },
      photos: { name: null, uploaded: false, verified: false },
      experienceLetter: { name: null, uploaded: false, verified: false },
      bankDetails: { bank: null, accountNumber: null, uploaded: false, verified: false },
      taxInfo: { NTN: null, filer: false, uploaded: false, verified: false },
    },
    itSetup: {
      email: { account: null, created: false },
      laptop: { model: null, serial: null, allocated: false, date: null },
      software: [],
      access: { lms: false, drive: false, attendancePortal: false, financePortal: false },
    },
    training: [
      { id: 1, title: 'Company Orientation',       status: 'Scheduled', date: '2026-09-14', duration: '4 hours', trainer: 'Dr. Farooq Ahmed' },
      { id: 2, title: 'Band Descriptor Workshop',  status: 'Pending',   date: null,         duration: '6 hours', trainer: 'Sameer Khan' },
      { id: 3, title: 'Evaluation Quality Audit',  status: 'Pending',   date: null,         duration: '2 hours', trainer: 'Habiba Tariq' },
    ],
    orientation: { scheduled: true, date: '2026-09-14', time: '09:30', venue: 'Conference Room A', completed: false },
    notes: 'Joins after offer acceptance from ATS pipeline (CAN-101). Pending CNIC verification and bank details.',
  },
  {
    id: 'NEW-003', name: 'Sana Bilal', email: null, phone: '923219876543',
    department: 'PTE Faculty', designation: 'PTE Speaking Trainer', joiningDate: '2026-09-21',
    manager: 'Habiba Tariq', location: 'Main Campus — Gulberg', employmentType: 'Full-Time', salary: 45000,
    status: 'Not Started', progress: 2,
    documents: {
      offerLetter: { name: 'Offer_Sana_Bilal.pdf', sent: true, signed: false },
      appointmentLetter: { name: null, sent: false, signed: false },
      cv: { name: 'Sana_Bilal_CV.pdf', uploaded: true, verified: true },
      cnic: { name: 'Sana_Bilal_CNIC.pdf', uploaded: true, verified: true },
      degrees: { name: 'BS_English.pdf', uploaded: true, verified: false },
      photos: { name: null, uploaded: false, verified: false },
      experienceLetter: { name: null, uploaded: false, verified: false },
      bankDetails: { bank: null, accountNumber: null, uploaded: false, verified: false },
      taxInfo: { NTN: null, filer: false, uploaded: false, verified: false },
    },
    itSetup: {
      email: { account: null, created: false },
      laptop: { model: null, serial: null, allocated: false, date: null },
      software: [],
      access: { lms: false, drive: false, attendancePortal: false, financePortal: false },
    },
    training: [
      { id: 1, title: 'Company Orientation',          status: 'Pending', date: null, duration: '4 hours', trainer: 'Dr. Farooq Ahmed' },
      { id: 2, title: 'PTE Software & Scoring Tools', status: 'Pending', date: null, duration: '6 hours', trainer: 'Habiba Tariq' },
      { id: 3, title: 'Mock Analysis Process',        status: 'Pending', date: null, duration: '2 hours', trainer: 'Habiba Tariq' },
    ],
    orientation: { scheduled: false, date: null, time: null, venue: null, completed: false },
    notes: 'Offer letter sent, awaiting signature. Interview round 2 passed with 4.6★.',
  },
];

// Legacy per-step onboarding rows kept for the initialEmployees-based view.
export const initialOnboarding = [
  { employeeId: 'AMB-105', stepId: 'OB-1', done: true,  completedAt: '2026-07-28', note: 'Signed offer scanned; bank form pending passbook copy' },
  { employeeId: 'AMB-105', stepId: 'OB-2', done: true,  completedAt: '2026-07-30', note: 'ID & degree verified' },
  { employeeId: 'AMB-105', stepId: 'OB-3', done: true,  completedAt: '2026-08-01', note: 'nimra.yousaf@ambrits.com created' },
  { employeeId: 'AMB-105', stepId: 'OB-4', done: false, completedAt: null,         note: 'Laptop procurement in progress' },
  { employeeId: 'AMB-105', stepId: 'OB-5', done: true,  completedAt: '2026-08-01', note: 'Reports to Sameer Khan' },
  { employeeId: 'AMB-105', stepId: 'OB-6', done: true,  completedAt: '2026-08-03', note: 'Orientation done; speaking-lab batches assigned' },
  { employeeId: 'AMB-105', stepId: 'OB-7', done: false, completedAt: null,         note: 'Start-work sign-off pending laptop handover' },
  // Recently completed onboarding: Al Hannan (all steps done)
  { employeeId: 'AMB-103', stepId: 'OB-1', done: true, completedAt: '2025-01-06', note: 'Documents collected' },
  { employeeId: 'AMB-103', stepId: 'OB-2', done: true, completedAt: '2025-01-07', note: 'Verified' },
  { employeeId: 'AMB-103', stepId: 'OB-3', done: true, completedAt: '2025-01-08', note: 'hannan@ambrits.com created' },
  { employeeId: 'AMB-103', stepId: 'OB-4', done: true, completedAt: '2025-01-08', note: 'Institute smartphone issued' },
  { employeeId: 'AMB-103', stepId: 'OB-5', done: true, completedAt: '2025-01-09', note: 'Reports to Mariam Ansari' },
  { employeeId: 'AMB-103', stepId: 'OB-6', done: true, completedAt: '2025-01-10', note: 'Orientation complete' },
  { employeeId: 'AMB-103', stepId: 'OB-7', done: true, completedAt: '2025-01-10', note: 'Started at Johar Town branch' },
];

// ═══════════════════════════════════════════════════════════
// MODULE 12 — EMPLOYEE DOCUMENTS (digital document store)
// ═══════════════════════════════════════════════════════════
export const DOCUMENT_CATEGORIES = ['Resume', 'Identity', 'Offer Letter', 'Appointment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Documents', 'Certificates', 'Agreements'];

export const initialEmployeeDocuments = [
  { id: 'DOC-01', employeeId: 'AMB-101', name: 'Resume — Sameer Khan 2026.pdf',        category: 'Resume',             uploadedAt: '2024-03-10', expiryDate: null,      access: 'HR Only',        sizeKb: 240 },
  { id: 'DOC-02', employeeId: 'AMB-101', name: 'CNIC Front & Back.pdf',               category: 'Identity',           uploadedAt: '2024-03-10', expiryDate: '2031-08-14', access: 'HR Only',     sizeKb: 512 },
  { id: 'DOC-03', employeeId: 'AMB-101', name: 'Offer Letter (Signed).pdf',           category: 'Offer Letter',       uploadedAt: '2024-03-12', expiryDate: null,      access: 'HR + Employee',  sizeKb: 180 },
  { id: 'DOC-04', employeeId: 'AMB-101', name: 'IELTS Examiner Certificate.pdf',      category: 'Certificates',       uploadedAt: '2024-03-11', expiryDate: '2027-03-11', access: 'HR + Employee', sizeKb: 640 },
  { id: 'DOC-05', employeeId: 'AMB-102', name: 'Pearson Trainer Certification.pdf',   category: 'Certificates',       uploadedAt: '2024-05-28', expiryDate: '2026-12-31', access: 'HR + Employee', sizeKb: 430 },
  { id: 'DOC-06', employeeId: 'AMB-102', name: 'Employment Agreement 2024.pdf',       category: 'Agreements',         uploadedAt: '2024-06-01', expiryDate: null,      access: 'HR Only',        sizeKb: 210 },
  { id: 'DOC-07', employeeId: 'AMB-103', name: 'Experience Letter — Prev Employer.pdf', category: 'Experience Letter', uploadedAt: '2025-01-05', expiryDate: null,      access: 'HR Only',        sizeKb: 150 },
  { id: 'DOC-08', employeeId: 'AMB-103', name: 'Appointment Letter.pdf',              category: 'Appointment Letter', uploadedAt: '2025-01-08', expiryDate: null,      access: 'HR + Employee',  sizeKb: 165 },
  { id: 'DOC-09', employeeId: 'AMB-104', name: 'CNIC Copy.pdf',                       category: 'Identity',           uploadedAt: '2025-04-08', expiryDate: '2029-06-19', access: 'HR Only',     sizeKb: 498 },
  { id: 'DOC-10', employeeId: 'AMB-104', name: 'Relieving Letter — Internship.pdf',   category: 'Relieving Letter',   uploadedAt: '2025-04-08', expiryDate: null,      access: 'HR Only',        sizeKb: 120 },
  { id: 'DOC-11', employeeId: 'AMB-105', name: 'Offer Letter — Probation.pdf',        category: 'Offer Letter',       uploadedAt: '2026-07-28', expiryDate: null,      access: 'HR + Employee',  sizeKb: 172 },
  { id: 'DOC-12', employeeId: 'AMB-106', name: 'Relieving Letter — Ambrits.pdf',      category: 'Relieving Letter',   uploadedAt: '2026-06-30', expiryDate: null,      access: 'HR + Employee',  sizeKb: 130 },
];

// ═══════════════════════════════════════════════════════════
// MODULE 13 — HR LETTERS & DOCUMENT GENERATION
// Employee → Document Type → Generate → Download/Send
// ═══════════════════════════════════════════════════════════
export const LETTER_TEMPLATES = [
  { id: 'LT-OFF',  name: 'Offer Letter',           icon: 'fileText',   fields: ['position', 'salary', 'joiningDate', 'location'] },
  { id: 'LT-APT',  name: 'Appointment Letter',     icon: 'idCard',     fields: ['position', 'salary', 'joiningDate', 'probationMonths'] },
  { id: 'LT-PRO',  name: 'Promotion Letter',       icon: 'trendUp',    fields: ['newPosition', 'newSalary', 'effectiveDate'] },
  { id: 'LT-INC',  name: 'Increment Letter',       icon: 'banknote',   fields: ['oldSalary', 'newSalary', 'effectiveDate'] },
  { id: 'LT-EXP',  name: 'Experience Letter',      icon: 'fileText',   fields: ['lastWorkingDate', 'position'] },
  { id: 'LT-REL',  name: 'Relieving Letter',       icon: 'logout',     fields: ['lastWorkingDate', 'position'] },
  { id: 'LT-SAL',  name: 'Salary Certificate',     icon: 'wallet',     fields: ['salary', 'purpose'] },
  { id: 'LT-EMP',  name: 'Employment Certificate', icon: 'shieldCheck', fields: ['position', 'purpose'] },
];

export const initialGeneratedLetters = [
  { id: 'LTR-01', templateId: 'LT-REL', templateName: 'Relieving Letter',   employeeId: 'AMB-106', employeeName: 'Rania Malik', generatedAt: '2026-06-30', generatedBy: 'Dr. Farooq Ahmed', status: 'Sent' },
  { id: 'LTR-02', templateId: 'LT-OFF', templateName: 'Offer Letter',       employeeId: 'AMB-105', employeeName: 'Nimra Yousaf', generatedAt: '2026-07-25', generatedBy: 'Dr. Farooq Ahmed', status: 'Sent' },
  { id: 'LTR-03', templateId: 'LT-EXP', templateName: 'Experience Letter',  employeeId: null,      employeeName: 'Farhan Zaidi (Candidate)', generatedAt: '2026-09-04', generatedBy: 'HR Desk', status: 'Downloaded' },
];

// ═══════════════════════════════════════════════════════════
// MODULE 14 — EMPLOYEE REQUESTS / HR HELPDESK
// Employee → Request → HR → Process → Completed
// ═══════════════════════════════════════════════════════════
export const HELPDESK_CATEGORIES = ['Salary Certificate', 'Experience Letter', 'ID Card', 'Attendance Correction', 'Payroll Issue', 'Profile Correction', 'Leave Issue', 'Document Request'];

export const initialHelpdeskTickets = [
  { id: 'HRQ-01', employeeId: 'AMB-102', employeeName: 'Habiba Tariq',  category: 'Salary Certificate',   subject: 'Salary certificate for visa application',   detail: 'Embassy needs a salary certificate on letterhead for August.', priority: 'High',   status: 'In Progress', openedAt: '2026-09-04', assignedTo: 'HR Desk', resolvedAt: null, resolution: null },
  { id: 'HRQ-02', employeeId: 'AMB-103', employeeName: 'Al Hannan',     category: 'Attendance Correction', subject: 'Missing evening punch on Sep 5',            detail: 'Correction request COR-01 filed; needs HR processing.',     priority: 'Medium', status: 'Open',        openedAt: '2026-09-05', assignedTo: null, resolvedAt: null, resolution: null },
  { id: 'HRQ-03', employeeId: 'AMB-104', employeeName: 'Zameer Ahmed',  category: 'ID Card',              subject: 'Replacement ID card (lost)',                detail: 'Lab key card also blocked; new card photo attached.',       priority: 'Low',    status: 'Resolved',    openedAt: '2026-08-26', assignedTo: 'Admin Office', resolvedAt: '2026-08-29', resolution: 'New ID card issued (ID-2214).' },
  { id: 'HRQ-04', employeeId: 'AMB-105', employeeName: 'Nimra Yousaf',  category: 'Profile Correction',   subject: 'Update emergency contact number',           detail: 'Father\u2019s number changed; profile still shows old one.', priority: 'Medium', status: 'Resolved',    openedAt: '2026-08-30', assignedTo: 'HR Desk', resolvedAt: '2026-08-31', resolution: 'Emergency contact updated.' },
  { id: 'HRQ-05', employeeId: 'AMB-101', employeeName: 'Sameer Khan',   category: 'Document Request',     subject: 'Copy of employment agreement',              detail: 'Need a signed copy for personal records.',                  priority: 'Low',    status: 'Open',        openedAt: '2026-09-06', assignedTo: null, resolvedAt: null, resolution: null },
];

// ═══════════════════════════════════════════════════════════
// MODULE 15 — EMPLOYEE EXIT / OFFBOARDING
// Resignation → Notice Period → Handover → Clearance → Asset
// Return → F&F → Relieving Letter.
// ═══════════════════════════════════════════════════════════
export const OFFBOARDING_STAGES = ['Resignation', 'Notice Period', 'Handover', 'Clearance', 'Asset Return', 'F&F Settlement', 'Relieving Letter'];export const initialExitCases = [
  { id: 'EXT-01', employeeId: 'AMB-104', employeeName: 'Zameer Ahmed', department: 'IT & Lab', resignationDate: '2026-08-15', noticeDays: 60, lastWorkingDate: '2026-10-15', currentStage: 'Notice Period', reason: 'Higher studies abroad', exitInterviewDone: false, assetReturnDone: false, hrClearance: false, financeClearance: false, fnfAmount: 41362, fnfStatus: 'Pending', relievingLetterIssued: false, handoverTo: 'Kashif Raza (IT Head)',
    assets: [
      { item: 'Dell Latitude 5540 (IT Lab)', serial: 'LT-2025-088', status: 'Pending', returnedDate: null },
      { item: 'Lab Key Card #03', serial: 'KC-AMB-003', status: 'Pending', returnedDate: null },
      { item: 'Sony Studio Headphones Set #14', serial: 'HP-014', status: 'Lost (Billed)', returnedDate: null },
      { item: 'Institute ID Card', serial: 'ID-AMB104', status: 'Pending', returnedDate: null },
    ],
    notes: 'Headphones lost — ₹1,500 recovery applied in final payroll. Laptop and key card due on or before the last working day.',
  },
  { id: 'EXT-02', employeeId: 'AMB-106', employeeName: 'Rania Malik', department: 'Admissions & Front Office', resignationDate: '2026-05-01', noticeDays: 60, lastWorkingDate: '2026-06-30', currentStage: 'Relieving Letter', reason: 'Career move — joined a multinational', exitInterviewDone: true, assetReturnDone: true, hrClearance: true, financeClearance: true, fnfAmount: 45800, fnfStatus: 'Settled', relievingLetterIssued: true, handoverTo: 'Mariam Ansari (Head of Admissions)',
    assets: [
      { item: 'Institute Smartphone (Samsung A15)', serial: 'SM-2024-117', status: 'Returned', returnedDate: '2026-06-27' },
      { item: 'Front Desk Access Card', serial: 'KC-AMB-011', status: 'Returned', returnedDate: '2026-06-27' },
      { item: 'Institute ID Card', serial: 'ID-AMB106', status: 'Returned', returnedDate: '2026-06-27' },
    ],
    notes: 'Smooth handover to Admissions desk. FnF settled 30 Jun 2026; relieving letter issued same day.',
  },
];

// ═══════════════════════════════════════════════════════════
// MODULE 16 — HR REPORTS
// Headcount, department-wise, attendance, leave, payroll, joiners,
// resignations, turnover, recruitment & employee status.
// ═══════════════════════════════════════════════════════════
export const initialHeadcountHistory = [
  { month: 'Mar 2026', headcount: 7 },
  { month: 'Apr 2026', headcount: 7 },
  { month: 'May 2026', headcount: 8 },
  { month: 'Jun 2026', headcount: 7 }, // Rania relieved
  { month: 'Jul 2026', headcount: 6 },
  { month: 'Aug 2026', headcount: 6 }, // Nimra joined, net flat
  { month: 'Sep 2026', headcount: 6 },
];

export const initialJoinersExitLog = [
  { id: 'MOV-01', name: 'Nimra Yousaf',  department: 'IELTS Faculty',             type: 'Joiner',     date: '2026-08-01', note: 'IELTS Speaking Coach — probation' },
  { id: 'MOV-02', name: 'Rania Malik',   department: 'Admissions & Front Office', type: 'Exit',       date: '2026-06-30', note: 'Career move; FnF settled' },
  { id: 'MOV-03', name: 'Hira Shahid',   department: 'PTE Faculty',               type: 'Exit',       date: '2026-07-18', note: 'Relocated to Islamabad' },
  { id: 'MOV-04', name: 'Bilal Chaudhry', department: 'Admissions & Front Office', type: 'Joiner',    date: '2026-05-12', note: 'Counselor — exited within probation' },
  { id: 'MOV-05', name: 'Zameer Ahmed',  department: 'IT & Lab',                  type: 'Resignation', date: '2026-08-15', note: '60-day notice, LWD 15 Oct 2026' },
];

