// web/src/modules/hrms/mockData.js
// Ambrits HRMS — Master Production & Fallback Data Store (INR / ₹ Standard)
// Real Active Faculty & Staff + Dynamic 30-Day Salary Cycles + Mock ATS Recruitment Pipeline

export const initialOfficeSettings = {
  allowManualWebPunch: false, // Emergency fallback toggle controlled by Admin
  instituteName: 'Ambrits IELTS & PTE Training Institute',
  currency: 'INR',
  currencySymbol: '₹',
  gracePeriodMinutes: 15,
  workingDaysPerMonth: 26,
  standardWorkingHours: 9,
};

export const PAYROLL_CYCLE = 'Current 30-Day Cycle';

// ═══════════════════════════════════════════════════════════
// REAL ACTIVE AMBRITS EMPLOYEES & FACULTY
// ═══════════════════════════════════════════════════════════
export const initialEmployees = [
  {
    id: 'emp-001',
    employeeId: 'AMB-001',
    name: 'Habiba Sultana',
    role: 'Senior Counselor & Head Trainer',
    designation: 'Senior Counselor & Head Trainer',
    department: 'Academic Faculty & Counseling',
    email: 'habiba@ambrits.com',
    phone: '9848012345',
    dateOfBirth: '1995-02-27',
    address: 'Road No. 12, Banjara Hills, Hyderabad, Telangana 500034',
    emergencyContact: { name: 'Tariq Sultana', relation: 'Father', phone: '9848099001' },
    manager: 'Ambrits Academic Director',
    joiningDate: '2023-04-10',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Hyderabad',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    salary: {
      baseSalary: 0,
      structure: 'Fixed Salary',
      lastIncrement: null,
      payDay: '10th of every month (30-day cycle)',
    },
    bank: {
      accountHolder: 'Habiba Sultana',
      bankName: 'HDFC Bank — Banjara Hills Branch',
      accountNumber: '•••• 9034',
      ifsc: 'HDFC0001245',
    },
    documents: [
      { name: 'Aadhaar Card Copy', status: 'Verified' },
      { name: 'PAN Card Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 100,
  },
  {
    id: 'emp-002',
    employeeId: 'AMB-002',
    name: 'Al Hannan',
    role: 'Lead Admissions Counselor',
    designation: 'Lead Admissions Counselor',
    department: 'Student Counseling & Admissions',
    email: 'alhannan@ambrits.com',
    phone: '9848012346',
    dateOfBirth: '1996-11-14',
    address: 'Pillar 142, Mehdipatnam, Hyderabad, Telangana 500028',
    emergencyContact: { name: 'S. A. Hannan', relation: 'Brother', phone: '9848099002' },
    manager: 'Ambrits Academic Director',
    joiningDate: '2023-09-01',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Hyderabad',
    baseSalary: 0,
    salaryDay: 18,
    cycleCutoffDay: 18,
    workSchedule: { salaryDay: 18 },
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    salary: {
      baseSalary: 0,
      structure: 'Fixed Salary',
      lastIncrement: null,
      payDay: '18th of every month (30-day cycle)',
    },
    bank: {
      accountHolder: 'Al Hannan',
      bankName: 'State Bank of India — Mehdipatnam Branch',
      accountNumber: '•••• 7741',
      ifsc: 'SBIN0004128',
    },
    documents: [
      { name: 'Aadhaar Card Copy', status: 'Verified' },
      { name: 'PAN Card Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 100,
  },
  {
    id: 'emp-003',
    employeeId: 'AMB-003',
    name: 'Safa',
    role: 'Faculty Trainer',
    designation: 'Faculty Trainer',
    department: 'Academic Faculty',
    email: 'safa@ambrits.com',
    phone: '9848012347',
    dateOfBirth: '1997-07-22',
    address: 'Tolichowki Main Road, Hyderabad, Telangana 500008',
    emergencyContact: { name: 'M. Safa', relation: 'Parent', phone: '9848099003' },
    manager: 'Habiba Sultana',
    joiningDate: '2024-01-15',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Hyderabad',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    salary: {
      baseSalary: 0,
      structure: 'Fixed Salary',
      lastIncrement: null,
      payDay: '10th of every month (30-day cycle)',
    },
    bank: {
      accountHolder: 'Safa',
      bankName: 'ICICI Bank — Jubilee Hills Branch',
      accountNumber: '•••• 5521',
      ifsc: 'ICIC0000180',
    },
    documents: [
      { name: 'Aadhaar Card Copy', status: 'Verified' },
      { name: 'PAN Card Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 100,
  },
  {
    id: 'emp-004',
    employeeId: 'AMB-004',
    name: 'Zainab Fatima',
    role: 'Senior PTE Master Trainer',
    designation: 'Senior PTE Master Trainer',
    department: 'PTE Training Faculty',
    email: 'zainab@ambrits.com',
    phone: '9848012348',
    dateOfBirth: '1994-05-19',
    address: 'Somajiguda, Hyderabad, Telangana 500082',
    emergencyContact: { name: 'Syed Fatima', relation: 'Spouse', phone: '9848099004' },
    manager: 'Habiba Sultana',
    joiningDate: '2023-08-15',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Hyderabad',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    salary: {
      baseSalary: 0,
      structure: 'Fixed Salary',
      lastIncrement: null,
      payDay: '10th of every month (30-day cycle)',
    },
    bank: {
      accountHolder: 'Zainab Fatima',
      bankName: 'HDFC Bank — Somajiguda Branch',
      accountNumber: '•••• 3319',
      ifsc: 'HDFC0000021',
    },
    documents: [
      { name: 'Aadhaar Card Copy', status: 'Verified' },
      { name: 'PAN Card Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 100,
  },
  {
    id: 'emp-005',
    employeeId: 'AMB-005',
    name: 'Sabita',
    role: 'Campus Facilities & Support',
    designation: 'Campus Facilities & Support',
    department: 'Campus Operations',
    email: 'sabita@ambrits.com',
    phone: '9848012349',
    dateOfBirth: '1991-03-12',
    address: 'Asif Nagar, Hyderabad, Telangana 500028',
    emergencyContact: { name: 'Raju', relation: 'Spouse', phone: '9848099005' },
    manager: 'Ambrits Academic Director',
    joiningDate: '2023-01-10',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Hyderabad',
    baseSalary: 0,
    salaryDay: 6,
    cycleCutoffDay: 6,
    workSchedule: { salaryDay: 6 },
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    salary: {
      baseSalary: 0,
      structure: 'Fixed Salary',
      lastIncrement: null,
      payDay: '6th of every month (30-day cycle)',
    },
    bank: {
      accountHolder: 'Sabita',
      bankName: 'State Bank of India — Asif Nagar Branch',
      accountNumber: '•••• 1284',
      ifsc: 'SBIN0003502',
    },
    documents: [
      { name: 'Aadhaar Card Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 100,
  },
  {
    id: 'emp-006',
    employeeId: 'AMB-006',
    name: 'Mohammed Irfan',
    role: 'Academic Trainer',
    designation: 'Academic Trainer',
    department: 'Academic Faculty',
    email: 'irfan@ambrits.com',
    phone: '9848012350',
    dateOfBirth: '1996-08-30',
    address: 'Humayun Nagar, Hyderabad, Telangana 500028',
    emergencyContact: { name: 'M. Irfan Sr.', relation: 'Father', phone: '9848099006' },
    manager: 'Habiba Sultana',
    joiningDate: '2024-02-01',
    employmentType: 'Full-Time',
    workLocation: 'Main Campus — Hyderabad',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    salary: {
      baseSalary: 0,
      structure: 'Fixed Salary',
      lastIncrement: null,
      payDay: '10th of every month (30-day cycle)',
    },
    bank: {
      accountHolder: 'Mohammed Irfan',
      bankName: 'HDFC Bank — Mehdipatnam Branch',
      accountNumber: '•••• 4920',
      ifsc: 'HDFC0000452',
    },
    documents: [
      { name: 'Aadhaar Card Copy', status: 'Verified' },
      { name: 'PAN Card Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 100,
  },
];

// Backward-compatible alias for existing mock imports — Lean Ambrits Salary Structure (No phantom HRA/PF/TDS)
export const initialPayrollComponents = {
  'AMB-001': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-002': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-003': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-004': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-005': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-006': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  // Legacy aliases
  'AMB-101': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-102': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-103': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-104': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
  'AMB-105': { hra: 0, allowances: 0, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 0, loanEmi: 0, advanceRecovered: 0 },
};

// Baseline Payroll Records — In production, baseSalary defaults to 0 when not configured in AIMS/HRMS
export const initialPayrollRecords = [
  {
    id: 'pay-emp-001',
    employeeId: 'AMB-001',
    empDocId: 'emp-001',
    name: 'Habiba Sultana',
    department: 'Academic Faculty & Counseling',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    cycleDays: 30,
    cycleStartDate: '2026-08-10',
    cycleEndDate: '2026-09-09',
    cycleWindowLabel: '10 Aug – 09 Sep',
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 3100, // Live AIMS Student Admissions & Score Performance Incentives
    incentiveCount: 7,
    cycleIncentiveCount: 7,
    otherDeduction: 0,
    status: 'Draft',
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    paidDate: null,
  },
  {
    id: 'pay-emp-002',
    employeeId: 'AMB-002',
    empDocId: 'emp-002',
    name: 'Al Hannan',
    department: 'Student Counseling & Admissions',
    baseSalary: 0,
    salaryDay: 18,
    cycleCutoffDay: 18,
    cycleDays: 30,
    cycleStartDate: '2026-08-18',
    cycleEndDate: '2026-09-17',
    cycleWindowLabel: '18 Aug – 17 Sep',
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 11000, // Live AIMS Student Admissions Incentives (Fast Track + Regular)
    incentiveCount: 4,
    cycleIncentiveCount: 4,
    otherDeduction: 0,
    status: 'Draft',
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    paidDate: null,
  },
  {
    id: 'pay-emp-003',
    employeeId: 'AMB-003',
    empDocId: 'emp-003',
    name: 'Safa',
    department: 'Academic Faculty',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    cycleDays: 30,
    cycleStartDate: '2026-08-10',
    cycleEndDate: '2026-09-09',
    cycleWindowLabel: '10 Aug – 09 Sep',
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 0,
    incentiveCount: 0,
    cycleIncentiveCount: 0,
    otherDeduction: 0,
    status: 'Draft',
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    paidDate: null,
  },
  {
    id: 'pay-emp-004',
    employeeId: 'AMB-004',
    empDocId: 'emp-004',
    name: 'Zainab Fatima',
    department: 'PTE Training Faculty',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    cycleDays: 30,
    cycleStartDate: '2026-08-10',
    cycleEndDate: '2026-09-09',
    cycleWindowLabel: '10 Aug – 09 Sep',
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 0,
    incentiveCount: 0,
    cycleIncentiveCount: 0,
    otherDeduction: 0,
    status: 'Draft',
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    paidDate: null,
  },
  {
    id: 'pay-emp-005',
    employeeId: 'AMB-005',
    empDocId: 'emp-005',
    name: 'Sabita',
    department: 'Campus Operations',
    baseSalary: 0,
    salaryDay: 6,
    cycleCutoffDay: 6,
    cycleDays: 30,
    cycleStartDate: '2026-08-06',
    cycleEndDate: '2026-09-05',
    cycleWindowLabel: '06 Aug – 05 Sep',
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 0,
    incentiveCount: 0,
    cycleIncentiveCount: 0,
    otherDeduction: 0,
    status: 'Draft',
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    paidDate: null,
  },
  {
    id: 'pay-emp-006',
    employeeId: 'AMB-006',
    empDocId: 'emp-006',
    name: 'Mohammed Irfan',
    department: 'Academic Faculty',
    baseSalary: 0,
    salaryDay: 10,
    cycleCutoffDay: 10,
    cycleDays: 30,
    cycleStartDate: '2026-08-10',
    cycleEndDate: '2026-09-09',
    cycleWindowLabel: '10 Aug – 09 Sep',
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 0,
    incentiveCount: 0,
    cycleIncentiveCount: 0,
    otherDeduction: 0,
    status: 'Draft',
    notInAims: true,
    aimsWarning: '⚠️ Not in AIMS',
    paidDate: null,
  },
];

// ═══════════════════════════════════════════════════════════
// RECRUITMENT / ATS PIPELINE (MOCK APPLICANTS FOR HIRING)
// ═══════════════════════════════════════════════════════════
// Recruitment ATS — Empty in production until requisitions and applicants are created
export const initialCandidates = [];
export const initialOpenPositions = [];
export const initialInterviews = [];

// Institute Assets — Empty in production until assets are registered and allocated
export const initialAssets = [];

// Live Attendance — Populated via live Firestore / Biometric device synchronization
export const initialAttendanceToday = [];
export const initialAttendanceRegister = [];

// Approvals Queue — Populated via real employee leave / regularization submissions
export const initialApprovals = [];

// ═══════════════════════════════════════════════════════════
// ORGANIZATION & CAMPUS STRUCTURE
// ═══════════════════════════════════════════════════════════
export const initialLocations = [
  { id: 'LOC-01', name: 'Main Campus — Hyderabad', type: 'Head Office', address: 'Plot 45, Road No. 2, Banjara Hills, Hyderabad, Telangana 500034', city: 'Hyderabad', manager: 'Ambrits Academic Director', headcount: 6 },
  { id: 'LOC-02', name: 'Ambrits Tech Center — Mehdipatnam', type: 'Training Center', address: '3rd Floor, Ambrits Complex, Mehdipatnam, Hyderabad 500028', city: 'Hyderabad', manager: 'Habiba Sultana', headcount: 4 },
];

export const initialDepartments = [
  { id: 'DEP-01', name: 'Academic Faculty & Counseling', parent: null, head: 'AMB-001', costCenter: 'CC-ACAD', headcount: 3, budget: '₹18,00,000', established: '2022-01-01' },
  { id: 'DEP-02', name: 'Student Counseling & Admissions', parent: null, head: 'AMB-002', costCenter: 'CC-ADM', headcount: 1, budget: '₹10,00,000', established: '2022-01-01' },
  { id: 'DEP-03', name: 'PTE Training Faculty', parent: null, head: 'AMB-004', costCenter: 'CC-PTE', headcount: 1, budget: '₹8,00,000', established: '2023-01-01' },
  { id: 'DEP-04', name: 'Campus Operations', parent: null, head: 'AMB-005', costCenter: 'CC-OPS', headcount: 1, budget: '₹4,50,000', established: '2022-01-01' },
];

export const initialDesignations = [
  { id: 'DES-01', title: 'Senior Counselor & Head Trainer', department: 'Academic Faculty & Counseling', grade: 'L4 — Lead', level: 'L4', band: '₹65,000 – ₹85,000', minSalary: 65000, maxSalary: 85000, headcount: 1 },
  { id: 'DES-02', title: 'Lead Admissions Counselor', department: 'Student Counseling & Admissions', grade: 'L3 — Senior', level: 'L3', band: '₹40,000 – ₹55,000', minSalary: 40000, maxSalary: 55000, headcount: 1 },
  { id: 'DES-03', title: 'Senior PTE Master Trainer', department: 'PTE Training Faculty', grade: 'L3 — Senior', level: 'L3', band: '₹45,000 – ₹60,000', minSalary: 45000, maxSalary: 60000, headcount: 1 },
  { id: 'DES-04', title: 'Faculty Trainer', department: 'Academic Faculty & Counseling', grade: 'L2 — Faculty', level: 'L2', band: '₹38,000 – ₹50,000', minSalary: 38000, maxSalary: 50000, headcount: 2 },
  { id: 'DES-05', title: 'Campus Facilities & Support', department: 'Campus Operations', grade: 'L1 — Staff', level: 'L1', band: '₹20,000 – ₹28,000', minSalary: 20000, maxSalary: 28000, headcount: 1 },
];

export const initialOrgHierarchy = {
  id: 'ORG-ROOT',
  name: 'Ambrits Academic Director',
  title: 'Director & Academic Head',
  department: 'Executive Board',
  avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
  children: [
    {
      id: 'AMB-001',
      name: 'Habiba Sultana',
      title: 'Senior Counselor & Head Trainer',
      department: 'Academic Faculty & Counseling',
      avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=100&auto=format&fit=crop&q=80',
      children: [
        {
          id: 'AMB-003',
          name: 'Safa',
          title: 'Faculty Trainer',
          department: 'Academic Faculty',
          avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&auto=format&fit=crop&q=80',
          children: [],
        },
        {
          id: 'AMB-004',
          name: 'Zainab Fatima',
          title: 'Senior PTE Master Trainer',
          department: 'PTE Training Faculty',
          avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=100&auto=format&fit=crop&q=80',
          children: [],
        },
        {
          id: 'AMB-006',
          name: 'Mohammed Irfan',
          title: 'Academic Trainer',
          department: 'Academic Faculty',
          avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
          children: [],
        },
      ],
    },
    {
      id: 'AMB-002',
      name: 'Al Hannan',
      title: 'Lead Admissions Counselor',
      department: 'Student Counseling & Admissions',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
      children: [],
    },
    {
      id: 'AMB-005',
      name: 'Sabita',
      title: 'Campus Facilities & Support',
      department: 'Campus Operations',
      avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=100&auto=format&fit=crop&q=80',
      children: [],
    },
  ],
};

// ═══════════════════════════════════════════════════════════
// SHIFTS & WORK SCHEDULES
// ═══════════════════════════════════════════════════════════
export const initialShifts = [
  { id: 'SHF-01', name: 'General Faculty Shift', type: 'General', startTime: '09:00', endTime: '18:00', start: '09:00', end: '18:00', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 9, breakDurationMinutes: 45, weeklyOff: 'Sunday', isDefault: true },
  { id: 'SHF-02', name: 'Morning Early Shift', type: 'Morning', startTime: '08:30', endTime: '17:30', start: '08:30', end: '17:30', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 9, breakDurationMinutes: 60, weeklyOff: 'Sunday', isDefault: false },
  { id: 'SHF-03', name: 'Evening Student Batch Shift', type: 'Evening', startTime: '10:00', endTime: '19:00', start: '10:00', end: '19:00', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 9, breakDurationMinutes: 45, weeklyOff: 'Sunday', isDefault: false },
  { id: 'SHF-04', name: 'Weekend IELTS Intensive', type: 'Rotational', startTime: '09:00', endTime: '17:00', start: '09:00', end: '17:00', gracePeriodMinutes: 15, graceMinutes: 15, workingHours: 8, breakDurationMinutes: 60, weeklyOff: 'Monday', rotationPattern: 'Alternating Weekends', isDefault: false },
  { id: 'SHF-05', name: 'Flexible Academic Hours', type: 'Flexible', startTime: '10:00', endTime: '16:00', start: '10:00', end: '16:00', gracePeriodMinutes: 30, graceMinutes: 30, workingHours: 6, breakDurationMinutes: 30, weeklyOff: 'Sunday', coreHours: '11:00 – 15:00', isDefault: false },
];

export const initialAssignments = [
  { id: 'ASG-01', employeeId: 'AMB-001', name: 'Habiba Sultana', shiftId: 'SHF-01', effectiveFrom: '2023-04-10' },
  { id: 'ASG-02', employeeId: 'AMB-002', name: 'Al Hannan', shiftId: 'SHF-01', effectiveFrom: '2023-09-01' },
  { id: 'ASG-03', employeeId: 'AMB-003', name: 'Safa', shiftId: 'SHF-01', effectiveFrom: '2024-01-15' },
  { id: 'ASG-04', employeeId: 'AMB-004', name: 'Zainab Fatima', shiftId: 'SHF-01', effectiveFrom: '2023-08-15' },
  { id: 'ASG-05', employeeId: 'AMB-005', name: 'Sabita', shiftId: 'SHF-02', effectiveFrom: '2023-01-10' },
  { id: 'ASG-06', employeeId: 'AMB-006', name: 'Mohammed Irfan', shiftId: 'SHF-01', effectiveFrom: '2024-02-01' },
];

export const initialSwapRequests = [];

// ═══════════════════════════════════════════════════════════
// LEAVE POLICIES & REQUESTS
// ═══════════════════════════════════════════════════════════
export const initialLeaveTypes = [
  { id: 'CL', code: 'CL', name: 'Casual Leave', totalPerYear: 12, quota: 12, paid: true, carryForward: false, color: '#3B82F6' },
  { id: 'SL', code: 'SL', name: 'Sick Leave', totalPerYear: 8, quota: 8, paid: true, carryForward: false, color: '#EF4444' },
  { id: 'EL', code: 'EL', name: 'Earned Leave', totalPerYear: 10, quota: 10, paid: true, carryForward: true, color: '#10B981' },
  { id: 'AL', code: 'AL', name: 'Annual Leave', totalPerYear: 15, quota: 15, paid: true, carryForward: true, color: '#0D9488' },
  { id: 'ML', code: 'ML', name: 'Maternity Leave', totalPerYear: 182, quota: 182, paid: true, carryForward: false, color: '#EC4899' },
  { id: 'PL', code: 'PL', name: 'Paternity Leave', totalPerYear: 15, quota: 15, paid: true, carryForward: false, color: '#7C3AED' },
  { id: 'LOP', code: 'LOP', name: 'Loss of Pay (Unpaid)', totalPerYear: 30, quota: 30, paid: false, carryForward: false, color: '#F59E0B' },
  { id: 'COMP', code: 'COMP', name: 'Compensatory Off', totalPerYear: 4, quota: 4, paid: true, carryForward: false, color: '#8B5CF6' },
];

export const initialLeaveRequests = [];

// ═══════════════════════════════════════════════════════════
// ONBOARDING (NEW HIRES FROM ATS)
// ═══════════════════════════════════════════════════════════
export const ONBOARDING_STEPS = [
  { id: 'OB-1', label: 'Offer / Appointment Letter', category: 'Documents', key: 'offerLetter' },
  { id: 'OB-2', label: 'CV / Resume', category: 'Documents', key: 'cv' },
  { id: 'OB-3', label: 'Aadhaar / ID Verification', category: 'Documents', key: 'aadhaar' },
  { id: 'OB-4', label: 'Educational Certificates', category: 'Documents', key: 'degrees' },
  { id: 'OB-5', label: 'Passport Size Photos', category: 'Documents', key: 'photos' },
  { id: 'OB-6', label: 'Experience Letter', category: 'Documents', key: 'experienceLetter' },
  { id: 'OB-7', label: 'Bank Account Details', category: 'Financial', key: 'bankDetails' },
  { id: 'OB-8', label: 'PAN Card Information', category: 'Financial', key: 'taxInfo' },
  { id: 'OB-9', label: 'Institute Email Created', category: 'IT Setup', key: 'email' },
  { id: 'OB-10', label: 'Laptop / Equipment Allocated', category: 'IT Setup', key: 'laptop' },
  { id: 'OB-11', label: 'Manager Assigned', category: 'HR', key: 'manager' },
  { id: 'OB-12', label: 'Orientation Completed', category: 'HR', key: 'orientation' },
  { id: 'OB-13', label: 'Teaching Demo & Training Assigned', category: 'Training', key: 'training' },
  { id: 'OB-14', label: 'Ready to Start Batches', category: 'Final', key: 'ready' },
];

export const initialNewHires = [];

// ═══════════════════════════════════════════════════════════
// EMPLOYEE DOCUMENTS & VAULT
// ═══════════════════════════════════════════════════════════
export const DOCUMENT_CATEGORIES = ['Resume', 'Identity', 'Offer Letter', 'Appointment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Documents', 'Certificates', 'Agreements'];

export const initialDocuments = [];

// ═══════════════════════════════════════════════════════════
// HR LETTERS
// ═══════════════════════════════════════════════════════════
export const LETTER_TEMPLATES = [
  { id: 'LT-OFF', name: 'Offer Letter', icon: 'fileText', fields: ['position', 'salary', 'joiningDate', 'location'] },
  { id: 'LT-APT', name: 'Appointment Letter', icon: 'idCard', fields: ['position', 'salary', 'joiningDate', 'probationMonths'] },
  { id: 'LT-INC', name: 'Increment Letter', icon: 'banknote', fields: ['oldSalary', 'newSalary', 'effectiveDate'] },
  { id: 'LT-EXP', name: 'Experience Letter', icon: 'fileText', fields: ['lastWorkingDate', 'position'] },
  { id: 'LT-REL', name: 'Relieving Letter', icon: 'logout', fields: ['lastWorkingDate', 'position'] },
  { id: 'LT-SAL', name: 'Salary Certificate', icon: 'wallet', fields: ['salary', 'purpose'] },
];

export const initialLetters = [];

// ═══════════════════════════════════════════════════════════
// HELPDESK TICKETS
// ═══════════════════════════════════════════════════════════
export const HELPDESK_CATEGORIES = ['Salary Certificate', 'Student Incentive Verification', 'Attendance Regularization', 'Profile Update', 'Resource Request'];

export const initialHelpdeskTickets = [];

// ═══════════════════════════════════════════════════════════
// OFFBOARDING
// ═══════════════════════════════════════════════════════════
export const OFFBOARDING_STAGES = ['Resignation', 'Notice Period', 'Handover', 'Clearance', 'Asset Return', 'F&F Settlement', 'Relieving Letter'];

export const initialExitCases = [];

export const initialHolidays = [
  { date: '2026-01-26', name: 'Republic Day', type: 'Gazetted' },
  { date: '2026-08-15', name: 'Independence Day', type: 'Gazetted' },
  { date: '2026-10-02', name: 'Gandhi Jayanti', type: 'Gazetted' },
  { date: '2026-11-08', name: 'Diwali', type: 'Festival' },
];

export const ESS_EMPLOYEE_ID = 'AMB-001'; // Default logged-in persona: Habiba Sultana
export const MANAGER_ID = 'AMB-001';      // Habiba Sultana leads faculty

// ═══════════════════════════════════════════════════════════
// COMPATIBILITY ALIASES & COMPONENT DATASETS
// ═══════════════════════════════════════════════════════════
export const initialShiftAssignments = initialAssignments;
export const initialShiftSwaps = initialSwapRequests;
export const initialEmployeeDocuments = initialDocuments;
export const initialGeneratedLetters = initialLetters;

// Biometric Terminals
export const initialBiometricDevices = [
  {
    id: 'DEV-01',
    name: 'Main Entrance Terminal (Banjara Hills)',
    model: 'Hikvision DS-K1T341AMF Face & Fingerprint',
    status: 'Online',
    location: 'Banjara Hills Main Reception',
    lastSync: '2026-09-08T09:15:00',
    punchesToday: 6,
  },
  {
    id: 'DEV-02',
    name: 'Mehdipatnam Training Center Terminal',
    model: 'Hikvision DS-K1T341AMF Face & Fingerprint',
    status: 'Online',
    location: 'Mehdipatnam Campus Entrance',
    lastSync: '2026-09-08T09:12:00',
    punchesToday: 4,
  },
];

// Attendance Regularization & Corrections
export const initialCorrections = [];

// Organization Squads & Teams
export const initialTeams = [
  { id: 'TM-01', name: 'IELTS Academic Squad', department: 'Academic Faculty & Counseling', lead: 'AMB-001', members: ['AMB-001', 'AMB-003', 'AMB-006'] },
  { id: 'TM-02', name: 'PTE Master Squad', department: 'PTE Training Faculty', lead: 'AMB-004', members: ['AMB-004'] },
  { id: 'TM-03', name: 'Student Admissions & Counseling', department: 'Student Counseling & Admissions', lead: 'AMB-002', members: ['AMB-002'] },
  { id: 'TM-04', name: 'Campus Facilities & Support', department: 'Campus Operations', lead: 'AMB-005', members: ['AMB-005'] },
];

// Team Performance Goals
export const initialTeamGoals = [];

// Team Performance Feedback
export const initialFeedback = [];

// Institute Announcements
export const initialAnnouncements = [];

// Recruitment Job Descriptions
export const initialJobDescriptions = {
  'IELTS Speaking Evaluator': {
    priority: 'High Priority',
    department: 'Academic Faculty & Counseling',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹45,000 – ₹55,000 / month',
    postedDate: '2026-09-01',
    description: 'Lead individual speaking evaluations, provide Band 7–9 diagnostic feedback, and prepare candidates for IELTS Academic tests.',
    hiringManager: 'Habiba Sultana',
    openings: 1,
    responsibilities: [
      'Conduct daily one-on-one IELTS speaking mock tests with candidates',
      'Provide granular rubric assessment across Fluency, Lexical Resource, Grammar, and Pronunciation',
      'Maintain candidate progress records and host weekly doubt-clearing sessions',
    ],
    requirements: [
      'Master’s in English Literature, Linguistics, or TESOL certification',
      'Minimum IELTS Speaking Band 8.0 or Cambridge CELTA certified',
      'At least 2 years experience in IELTS test preparation coaching',
    ],
    benefits: [
      'Performance incentives per student qualifying with Band 7.5+',
      'Full access to Cambridge University Press certified training repository',
      'Annual salary increments and health insurance coverage',
    ],
  },
  'PTE Speaking Trainer': {
    priority: 'High Priority',
    department: 'PTE Training Faculty',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹40,000 – ₹50,000 / month',
    postedDate: '2026-09-01',
    description: 'Deliver structured PTE Academic coaching with emphasis on Read Aloud, Repeat Sentence, and Describe Image scoring algorithms.',
    hiringManager: 'Zainab Fatima',
    openings: 2,
    responsibilities: [
      'Train student batches on Pearson PTE algorithm nuances and speech recognition criteria',
      'Monitor AI portal test scores and prescribe corrective speaking drills',
      'Deliver weekly weekend fast-track batches for study-abroad aspirants',
    ],
    requirements: [
      'PTE Academic overall score of 80+ or Pearson Certified Trainer badge',
      'Demonstrated teaching background in international standardized exams',
      'Excellent verbal clarity and accent neutralization guidance',
    ],
    benefits: [
      'Incentives for fast-track batch conversions and student score achievements',
      'Paid access to official Pearson mock test platform vouchers',
    ],
  },
  'Academic Counselor': {
    priority: 'Active',
    department: 'Student Counseling & Admissions',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹35,000 – ₹45,000 / month',
    postedDate: '2026-09-02',
    description: 'Counsel prospective students and parents on IELTS/PTE course selections, exam timelines, and country visa score prerequisites.',
    hiringManager: 'Al Hannan',
    openings: 1,
    responsibilities: [
      'Engage with walk-ins and phone inquiries regarding course offerings',
      'Analyze student initial diagnostic test score to recommend IELTS vs PTE',
      'Facilitate course enrollments and batch timing allocations',
    ],
    requirements: [
      'Bachelor’s degree with strong interpersonal and consultative communication skills',
      'Understanding of university admissions requirements for UK, Australia, Canada, USA',
      'Proficiency in Telugu, Hindi, and English',
    ],
    benefits: [
      'Tiered enrollment incentives (₹200 Regular / ₹500 Fast Track per admission)',
      'Quarterly performance bonuses',
    ],
  },
  'Front Desk & Student Support': {
    priority: 'Active',
    department: 'Campus Operations',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salaryBand: '₹20,000 – ₹28,000 / month',
    postedDate: '2026-09-03',
    description: 'Manage campus reception, biometric visitor tracking, classroom readiness, and administrative logistics.',
    hiringManager: 'Sabita',
    openings: 1,
    responsibilities: [
      'Greet students, manage reception desk, and record visitor entries',
      'Assist students with biometric punching and attendance portal logins',
      'Coordinate classroom materials, audio equipment, and facility support',
    ],
    requirements: [
      'Graduate with good organizational ability and polite demeanor',
      'Basic MS Office, Google Sheets, and computer literacy',
    ],
    benefits: [
      'Clean corporate environment in prime Banjara Hills location',
      'Paid overtime for scheduled weekend exam mock drives',
    ],
  },
};

// Headcount History & Workforce Movement (for HR Reports)
export const initialHeadcountHistory = [];

export const initialJoinersExitLog = [];

// Executive Dashboard Metrics — Real-time computed from live data
export const initialDashboardMetrics = {
  presentToday: 0,
  onLeave: 0,
  absent: 0,
  openPositions: 0,
  recentActivities: [],
  upcomingEvents: [],
};


