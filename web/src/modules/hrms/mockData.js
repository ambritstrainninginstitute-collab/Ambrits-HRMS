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
    baseSalary: 72000,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    salary: {
      baseSalary: 72000,
      structure: 'Fixed + Student Enrollment Incentives',
      lastIncrement: 'Apr 2026 (₹65,000 → ₹72,000)',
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
      { name: 'Master in English & TESOL Transcripts', status: 'Verified' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Verified' },
      { name: 'NDA & Code of Conduct', status: 'Verified' },
      { name: 'Bank Passbook Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Dell Latitude 5420', 'Cambridge IELTS 18 & 19 Master Kits'],
    leaveBalance: { casual: 6, sick: 4, unpaid: 0 },
    performanceScore: 96,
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
    baseSalary: 45000,
    salaryDay: 18,
    cycleCutoffDay: 18,
    workSchedule: { salaryDay: 18 },
    salary: {
      baseSalary: 45000,
      structure: 'Fixed + Admission Incentives (Regular ₹200 / Fast Track ₹500)',
      lastIncrement: 'Jan 2026 (₹40,000 → ₹45,000)',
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
      { name: 'Degree Certificate', status: 'Verified' },
      { name: 'Offer Letter (Counter-Signed)', status: 'Verified' },
      { name: 'NDA & Code of Conduct', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Samsung Galaxy Tab S9 (Counseling Desk)'],
    leaveBalance: { casual: 8, sick: 5, unpaid: 0 },
    performanceScore: 94,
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
    baseSalary: 48000,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    salary: {
      baseSalary: 48000,
      structure: 'Fixed + Mock Test Review Bonus',
      lastIncrement: 'Apr 2026',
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
      { name: 'Post-Graduation Certificate', status: 'Verified' },
      { name: 'Offer Letter (Signed)', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Audio Technica Speaking Test Microphone'],
    leaveBalance: { casual: 7, sick: 4, unpaid: 0 },
    performanceScore: 91,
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
    baseSalary: 55000,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    salary: {
      baseSalary: 55000,
      structure: 'Fixed + Score Achievement Bonus',
      lastIncrement: 'Jan 2026',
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
      { name: 'PTE Pearson Certified Trainer Credential', status: 'Verified' },
      { name: 'Offer Letter (Signed)', status: 'Verified' },
    ],
    status: 'Confirmed',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Pearson PTE Official Question Bank USB', 'Noise-Cancelling Headset'],
    leaveBalance: { casual: 5, sick: 5, unpaid: 0 },
    performanceScore: 93,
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
    baseSalary: 22000,
    salaryDay: 6,
    cycleCutoffDay: 6,
    workSchedule: { salaryDay: 6 },
    salary: {
      baseSalary: 22000,
      structure: 'Fixed',
      lastIncrement: 'Jan 2026 (₹19,000 → ₹22,000)',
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
      { name: 'Bank Passbook Copy', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Campus Master Key Ring #02'],
    leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
    performanceScore: 95,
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
    baseSalary: 42000,
    salaryDay: 10,
    cycleCutoffDay: 10,
    workSchedule: { salaryDay: 10 },
    salary: {
      baseSalary: 42000,
      structure: 'Fixed + Batch Completion Bonus',
      lastIncrement: 'Feb 2026',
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
      { name: 'Degree & CELTA Transcripts', status: 'Verified' },
      { name: 'Offer Letter (Signed)', status: 'Verified' },
    ],
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Cambridge General IELTS Master Set'],
    leaveBalance: { casual: 6, sick: 4, unpaid: 0 },
    performanceScore: 90,
  },
];

// Backward-compatible alias for existing mock imports
export const initialPayrollComponents = {
  'AMB-001': { hra: 12000, allowances: 4000, overtimeHours: 0, overtimeRate: 0, tax: 2500, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-002': { hra: 8000, allowances: 2500, overtimeHours: 0, overtimeRate: 0, tax: 1500, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-003': { hra: 8000, allowances: 2000, overtimeHours: 2, overtimeRate: 350, tax: 1200, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-004': { hra: 9000, allowances: 3000, overtimeHours: 0, overtimeRate: 0, tax: 1800, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-005': { hra: 3000, allowances: 1500, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 1200, loanEmi: 0, advanceRecovered: 0 },
  'AMB-006': { hra: 7000, allowances: 2000, overtimeHours: 0, overtimeRate: 0, tax: 1000, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  // Legacy aliases
  'AMB-101': { hra: 12000, allowances: 4000, overtimeHours: 0, overtimeRate: 0, tax: 2500, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-102': { hra: 9000, allowances: 3000, overtimeHours: 0, overtimeRate: 0, tax: 1800, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-103': { hra: 8000, allowances: 2500, overtimeHours: 0, overtimeRate: 0, tax: 1500, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-104': { hra: 8000, allowances: 2000, overtimeHours: 0, overtimeRate: 0, tax: 1200, pf: 1800, loanEmi: 0, advanceRecovered: 0 },
  'AMB-105': { hra: 3000, allowances: 1500, overtimeHours: 0, overtimeRate: 0, tax: 0, pf: 1200, loanEmi: 0, advanceRecovered: 0 },
};

// Balanced Baseline Payroll Records with dynamic anchor day mapping
export const initialPayrollRecords = [
  {
    id: 'pay-emp-001',
    employeeId: 'AMB-001',
    empDocId: 'emp-001',
    name: 'Habiba Sultana',
    department: 'Academic Faculty & Counseling',
    baseSalary: 72000,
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
    customBonus: 2000, // 0-Leave Perfect Attendance Bonus
    customIncentive: 4500, // Student pass rate & enrollment incentives
    incentiveCount: 9,
    cycleIncentiveCount: 9,
    otherDeduction: 0,
    status: 'Pending',
    paidDate: null,
  },
  {
    id: 'pay-emp-002',
    employeeId: 'AMB-002',
    empDocId: 'emp-002',
    name: 'Al Hannan',
    department: 'Student Counseling & Admissions',
    baseSalary: 45000,
    salaryDay: 18,
    cycleCutoffDay: 18,
    cycleDays: 30,
    cycleStartDate: '2026-08-18',
    cycleEndDate: '2026-09-17',
    cycleWindowLabel: '18 Aug – 17 Sep',
    workingDays: 26,
    daysPresent: 25,
    absentDays: 1,
    lopDeduction: 1731,
    customBonus: 1000,
    customIncentive: 1400, // Student enrollment incentives (Regular + Fast Track)
    incentiveCount: 4,
    cycleIncentiveCount: 4,
    otherDeduction: 0,
    status: 'Pending',
    paidDate: null,
  },
  {
    id: 'pay-emp-003',
    employeeId: 'AMB-003',
    empDocId: 'emp-003',
    name: 'Safa',
    department: 'Academic Faculty',
    baseSalary: 48000,
    salaryDay: 10,
    cycleCutoffDay: 10,
    cycleDays: 30,
    cycleStartDate: '2026-08-10',
    cycleEndDate: '2026-09-09',
    cycleWindowLabel: '10 Aug – 09 Sep',
    workingDays: 26,
    daysPresent: 24,
    absentDays: 2,
    lopDeduction: 3692,
    customBonus: 0,
    customIncentive: 800,
    incentiveCount: 2,
    cycleIncentiveCount: 2,
    otherDeduction: 0,
    status: 'Pending',
    paidDate: null,
  },
  {
    id: 'pay-emp-004',
    employeeId: 'AMB-004',
    empDocId: 'emp-004',
    name: 'Zainab Fatima',
    department: 'PTE Training Faculty',
    baseSalary: 55000,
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
    customBonus: 2000,
    customIncentive: 1200,
    incentiveCount: 3,
    cycleIncentiveCount: 3,
    otherDeduction: 0,
    status: 'Pending',
    paidDate: null,
  },
  {
    id: 'pay-emp-005',
    employeeId: 'AMB-005',
    empDocId: 'emp-005',
    name: 'Sabita',
    department: 'Campus Operations',
    baseSalary: 22000,
    salaryDay: 6,
    cycleCutoffDay: 6,
    cycleDays: 30,
    cycleStartDate: '2026-08-06',
    cycleEndDate: '2026-09-05',
    cycleWindowLabel: '06 Aug – 05 Sep',
    workingDays: 26,
    daysPresent: 25,
    absentDays: 1,
    lopDeduction: 846,
    customBonus: 500,
    customIncentive: 0,
    incentiveCount: 0,
    cycleIncentiveCount: 0,
    otherDeduction: 0,
    status: 'Pending',
    paidDate: null,
  },
  {
    id: 'pay-emp-006',
    employeeId: 'AMB-006',
    empDocId: 'emp-006',
    name: 'Mohammed Irfan',
    department: 'Academic Faculty',
    baseSalary: 42000,
    salaryDay: 10,
    cycleCutoffDay: 10,
    cycleDays: 30,
    cycleStartDate: '2026-08-10',
    cycleEndDate: '2026-09-09',
    cycleWindowLabel: '10 Aug – 09 Sep',
    workingDays: 26,
    daysPresent: 24,
    absentDays: 2,
    lopDeduction: 3231,
    customBonus: 0,
    customIncentive: 600,
    incentiveCount: 1,
    cycleIncentiveCount: 1,
    otherDeduction: 0,
    status: 'Pending',
    paidDate: null,
  },
];

// ═══════════════════════════════════════════════════════════
// RECRUITMENT / ATS PIPELINE (MOCK APPLICANTS FOR HIRING)
// ═══════════════════════════════════════════════════════════
export const initialCandidates = [
  {
    id: 'CAN-101',
    name: 'Priya Sharma',
    position: 'IELTS Speaking Evaluator',
    email: 'priya.sharma92@gmail.com',
    phone: '9849123451',
    source: 'Google Form (Ambrits Careers Form)',
    submittedAt: '2026-09-02T11:30:00',
    status: 'Shortlisted', // Applied | Shortlisted | Interview | Offered | Hired | Rejected
    experienceYears: 4,
    expectedSalary: 50000,
    resumeUrl: '#',
    rating: 4.5,
  },
  {
    id: 'CAN-102',
    name: 'Rahul Verma',
    position: 'PTE Speaking Trainer',
    email: 'rahul.verma.pte@gmail.com',
    phone: '9849123452',
    source: 'Google Form (Ambrits Careers Form)',
    submittedAt: '2026-09-03T14:15:00',
    status: 'Interview Scheduled',
    experienceYears: 3,
    expectedSalary: 45000,
    resumeUrl: '#',
    rating: 4.2,
  },
  {
    id: 'CAN-103',
    name: 'Ananya Deshmukh',
    position: 'Academic Counselor',
    email: 'ananya.deshmukh@gmail.com',
    phone: '9849123453',
    source: 'Google Form (Ambrits Careers Form)',
    submittedAt: '2026-09-04T09:45:00',
    status: 'Applied',
    experienceYears: 2,
    expectedSalary: 38000,
    resumeUrl: '#',
    rating: 3.8,
  },
  {
    id: 'CAN-104',
    name: 'Syed Farhan',
    position: 'Overseas Admissions Advisor',
    email: 'farhan.admissions@gmail.com',
    phone: '9849123454',
    source: 'Referral by Al Hannan',
    submittedAt: '2026-09-05T16:00:00',
    status: 'Shortlisted',
    experienceYears: 3,
    expectedSalary: 42000,
    resumeUrl: '#',
    rating: 4.6,
  },
];

export const initialOpenPositions = [
  { id: 'JOB-01', title: 'IELTS Speaking Evaluator', department: 'Academic Faculty', openings: 1, applicants: 1 },
  { id: 'JOB-02', title: 'PTE Speaking Trainer', department: 'PTE Training Faculty', openings: 2, applicants: 1 },
  { id: 'JOB-03', title: 'Academic Counselor', department: 'Student Counseling & Admissions', openings: 1, applicants: 2 },
  { id: 'JOB-04', title: 'Front Desk & Student Support', department: 'Campus Operations', openings: 1, applicants: 0 },
];

export const initialInterviews = [
  { id: 'INT-01', candidateId: 'CAN-102', candidateName: 'Rahul Verma', position: 'PTE Speaking Trainer', round: 'Round 1 — Teaching Demo', date: '2026-09-10', time: '11:00', mode: 'On-site', interviewer: 'Habiba Sultana', status: 'Scheduled', feedback: null, score: null },
  { id: 'INT-02', candidateId: 'CAN-101', candidateName: 'Priya Sharma', position: 'IELTS Speaking Evaluator', round: 'Round 2 — Director Panel', date: '2026-09-11', time: '15:30', mode: 'On-site', interviewer: 'Ambrits Academic Director', status: 'Scheduled', feedback: null, score: null },
  { id: 'INT-03', candidateId: 'CAN-104', candidateName: 'Syed Farhan', position: 'Overseas Admissions Advisor', round: 'Round 1 — Counseling Roleplay', date: '2026-09-12', time: '10:30', mode: 'On-site', interviewer: 'Al Hannan', status: 'Scheduled', feedback: null, score: null },
];

// ═══════════════════════════════════════════════════════════
// INSTITUTE ASSETS & HARDWARE
// ═══════════════════════════════════════════════════════════
export const initialAssets = [
  { id: 'AST-01', name: 'Dell Latitude 5420 (Core i7, 16GB)', category: 'Hardware', assignedTo: 'Habiba Sultana (AMB-001)', cost: 78000, condition: 'Excellent' },
  { id: 'AST-02', name: 'Samsung Galaxy Tab S9 (Admissions Desk)', category: 'Hardware', assignedTo: 'Al Hannan (AMB-002)', cost: 42000, condition: 'Excellent' },
  { id: 'AST-03', name: 'Audio Technica Speaking Test Microphone & Interface', category: 'Audio', assignedTo: 'Safa (AMB-003)', cost: 18000, condition: 'Good' },
  { id: 'AST-04', name: 'Pearson PTE Official Question Bank USB Key', category: 'Software', assignedTo: 'Zainab Fatima (AMB-004)', cost: 12000, condition: 'Active' },
  { id: 'AST-05', name: 'Cambridge IELTS 18 & 19 Master Kits', category: 'Books', assignedTo: 'Habiba Sultana (AMB-001)', cost: 6500, condition: 'Good' },
  { id: 'AST-06', name: 'Smart Classroom Projector & Wireless Pointer', category: 'Classroom', assignedTo: 'Mohammed Irfan (AMB-006)', cost: 35000, condition: 'Good' },
  { id: 'AST-07', name: 'Campus Facilities Master Key Ring', category: 'Security', assignedTo: 'Sabita (AMB-005)', cost: 1200, condition: 'Active' },
];

// ═══════════════════════════════════════════════════════════
// REAL FACULTY ATTENDANCE & PUNCHES
// ═══════════════════════════════════════════════════════════
export const initialAttendanceToday = [
  { employeeName: 'Habiba Sultana', name: 'Habiba Sultana', employeeId: 'AMB-001', state: 'present', status: 'Present', checkIn: '08:56', inTime: '08:56', punchSource: 'Biometric Device' },
  { employeeName: 'Al Hannan', name: 'Al Hannan', employeeId: 'AMB-002', state: 'present', status: 'Present', checkIn: '09:05', inTime: '09:05', punchSource: 'Biometric Device' },
  { employeeName: 'Safa', name: 'Safa', employeeId: 'AMB-003', state: 'present', status: 'Present', checkIn: '09:12', inTime: '09:12', punchSource: 'Biometric Device' },
  { employeeName: 'Zainab Fatima', name: 'Zainab Fatima', employeeId: 'AMB-004', state: 'present', status: 'Present', checkIn: '08:58', inTime: '08:58', punchSource: 'Biometric Device' },
  { employeeName: 'Sabita', name: 'Sabita', employeeId: 'AMB-005', state: 'present', status: 'Present', checkIn: '08:30', inTime: '08:30', punchSource: 'Biometric Device' },
  { employeeName: 'Mohammed Irfan', name: 'Mohammed Irfan', employeeId: 'AMB-006', state: 'present', status: 'Present', checkIn: '09:15', inTime: '09:15', punchSource: 'Biometric Device' },
  // Backward compatibility aliases
  { employeeId: 'AMB-101', employeeName: 'Habiba Sultana', state: 'present', status: 'Present', checkIn: '08:56', inTime: '08:56' },
  { employeeId: 'AMB-102', employeeName: 'Al Hannan', state: 'present', status: 'Present', checkIn: '09:05', inTime: '09:05' },
  { employeeId: 'AMB-103', employeeName: 'Safa', state: 'present', status: 'Present', checkIn: '09:12', inTime: '09:12' },
];

export const initialAttendanceRegister = [
  { id: 'ATT-01', employeeId: 'AMB-001', name: 'Habiba Sultana', department: 'Academic Faculty & Counseling', shift: 'Morning Shift', date: '2026-09-08', inTime: '08:56', outTime: '18:00', breakMinutes: 45, status: 'Present', punchSource: 'Biometric Device', overtimeMinutes: 0 },
  { id: 'ATT-02', employeeId: 'AMB-002', name: 'Al Hannan', department: 'Student Counseling & Admissions', shift: 'General Shift', date: '2026-09-08', inTime: '09:05', outTime: '18:15', breakMinutes: 45, status: 'Present', punchSource: 'Biometric Device', overtimeMinutes: 15 },
  { id: 'ATT-03', employeeId: 'AMB-003', name: 'Safa', department: 'Academic Faculty', shift: 'General Shift', date: '2026-09-08', inTime: '09:12', outTime: '18:10', breakMinutes: 45, status: 'Present', punchSource: 'Biometric Device', overtimeMinutes: 0 },
  { id: 'ATT-04', employeeId: 'AMB-004', name: 'Zainab Fatima', department: 'PTE Training Faculty', shift: 'Morning Shift', date: '2026-09-08', inTime: '08:58', outTime: '18:00', breakMinutes: 45, status: 'Present', punchSource: 'Biometric Device', overtimeMinutes: 0 },
  { id: 'ATT-05', employeeId: 'AMB-005', name: 'Sabita', department: 'Campus Operations', shift: 'Early Shift', date: '2026-09-08', inTime: '08:30', outTime: '17:30', breakMinutes: 60, status: 'Present', punchSource: 'Biometric Device', overtimeMinutes: 0 },
  { id: 'ATT-06', employeeId: 'AMB-006', name: 'Mohammed Irfan', department: 'Academic Faculty', shift: 'General Shift', date: '2026-09-08', inTime: '09:15', outTime: '18:15', breakMinutes: 45, status: 'Present', punchSource: 'Biometric Device', overtimeMinutes: 0 },
];

export const initialApprovals = [
  { id: 'APR-01', type: 'Student Incentive Settlement', employee: 'Al Hannan', detail: '₹1,400 for 4 students (2 Regular, 2 Fast Track)', submittedAt: '2026-09-08' },
  { id: 'APR-02', type: 'Leave Request', employee: 'Safa', detail: 'Casual leave — 1 day (Family function)', submittedAt: '2026-09-07' },
  { id: 'APR-03', type: 'Expense Claim', employee: 'Habiba Sultana', detail: '₹2,400 — Cambridge Practice Test Booklets', submittedAt: '2026-09-06' },
  { id: 'APR-04', type: 'Classroom Asset Requisition', employee: 'Mohammed Irfan', detail: 'Extra HDMI adapter for presentation screen', submittedAt: '2026-09-05' },
];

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

export const initialSwapRequests = [
  { id: 'SWP-01', requesterId: 'AMB-003', requesterName: 'Safa', targetId: 'AMB-006', targetName: 'Mohammed Irfan', date: '2026-09-15', reason: 'Cover weekend IELTS practice workshop', status: 'Pending', decidedBy: null },
];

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

export const initialLeaveRequests = [
  { id: 'LVE-01', employeeId: 'AMB-002', name: 'Al Hannan', type: 'CL', fromDate: '2026-09-20', toDate: '2026-09-20', days: 1, reason: 'Personal work', status: 'Pending', appliedAt: '2026-09-07', approver: null },
  { id: 'LVE-02', employeeId: 'AMB-003', name: 'Safa', type: 'SL', fromDate: '2026-09-04', toDate: '2026-09-04', days: 1, reason: 'Fever & recovery', status: 'Approved', appliedAt: '2026-09-03', approver: 'Ambrits Academic Director' },
];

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

export const initialNewHires = [
  {
    id: 'NEW-001',
    name: 'Priya Sharma',
    email: 'priya.sharma@ambrits.com',
    phone: '9849123451',
    department: 'Academic Faculty',
    designation: 'IELTS Speaking Evaluator',
    joiningDate: '2026-09-20',
    manager: 'Habiba Sultana',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    salary: 50000,
    status: 'In Progress',
    progress: 8,
    documents: {
      offerLetter: { name: 'Offer_Priya_Sharma.pdf', sent: true, signed: true },
      appointmentLetter: { name: null, sent: false, signed: false },
      cv: { name: 'Priya_Sharma_Resume.pdf', uploaded: true, verified: true },
      aadhaar: { name: 'Aadhaar_Priya_Sharma.pdf', uploaded: true, verified: true },
      cnic: { name: 'Aadhaar_Priya_Sharma.pdf', uploaded: true, verified: true },
      degrees: { name: 'MA_English_Linguistics.pdf', uploaded: true, verified: true },
      photos: { name: 'Passport_Photos.jpg', uploaded: true, verified: true },
      experienceLetter: { name: 'Prior_Institute_Relieving.pdf', uploaded: true, verified: true },
      bankDetails: { bank: 'HDFC Bank — Somajiguda', accountNumber: '•••• 8821', uploaded: true, verified: true },
      taxInfo: { PAN: 'ABCDE1234F', verified: true, uploaded: true },
    },
    itSetup: {
      email: { account: 'priya.sharma@ambrits.com', created: true },
      laptop: { model: 'Dell Latitude 5420', serial: 'DEL-2026-88', allocated: true, date: '2026-09-18' },
      software: ['Zoom', 'PTE Practice Portal', 'Cambridge Classroom'],
      access: { lms: true, drive: true, attendancePortal: true, financePortal: false },
    },
    training: [
      { id: 1, title: 'Ambrits Faculty Orientation', status: 'Scheduled', date: '2026-09-20', duration: '4 hours', trainer: 'Habiba Sultana' },
      { id: 2, title: 'Cambridge IELTS Rubrics Training', status: 'Pending', date: null, duration: '6 hours', trainer: 'Habiba Sultana' },
    ],
    orientation: { scheduled: true, date: '2026-09-20', time: '10:00', venue: 'Main Campus Faculty Lounge', completed: false },
    notes: 'Offer accepted. Hardware and email ready.',
  },
];

// ═══════════════════════════════════════════════════════════
// EMPLOYEE DOCUMENTS & VAULT
// ═══════════════════════════════════════════════════════════
export const DOCUMENT_CATEGORIES = ['Resume', 'Identity', 'Offer Letter', 'Appointment Letter', 'Experience Letter', 'Relieving Letter', 'Salary Documents', 'Certificates', 'Agreements'];

export const initialDocuments = [
  { id: 'DOC-01', employeeId: 'AMB-001', name: 'Habiba Sultana — Verified Credentials.pdf', category: 'Certificates', uploadedAt: '2023-04-10', expiryDate: null, access: 'HR Only', sizeKb: 380 },
  { id: 'DOC-02', employeeId: 'AMB-001', name: 'Aadhaar & PAN Verification.pdf', category: 'Identity', uploadedAt: '2023-04-10', expiryDate: null, access: 'HR Only', sizeKb: 450 },
  { id: 'DOC-03', employeeId: 'AMB-002', name: 'Al Hannan — Degree & Experience Certificate.pdf', category: 'Certificates', uploadedAt: '2023-09-01', expiryDate: null, access: 'HR Only', sizeKb: 320 },
  { id: 'DOC-04', employeeId: 'AMB-003', name: 'Safa — Post Graduation Transcripts.pdf', category: 'Certificates', uploadedAt: '2024-01-15', expiryDate: null, access: 'HR Only', sizeKb: 290 },
  { id: 'DOC-05', employeeId: 'AMB-004', name: 'Zainab Fatima — Pearson Certified Trainer.pdf', category: 'Certificates', uploadedAt: '2023-08-15', expiryDate: '2027-08-15', access: 'HR + Employee', sizeKb: 512 },
];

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

export const initialLetters = [
  { id: 'LTR-01', templateId: 'LT-INC', templateName: 'Increment Letter', employeeId: 'AMB-001', employeeName: 'Habiba Sultana', generatedAt: '2026-04-01', generatedBy: 'Ambrits Academic Director', status: 'Sent' },
  { id: 'LTR-02', templateId: 'LT-OFF', templateName: 'Offer Letter', employeeId: 'CAN-101', employeeName: 'Priya Sharma', generatedAt: '2026-09-05', generatedBy: 'Ambrits Academic Director', status: 'Sent' },
];

// ═══════════════════════════════════════════════════════════
// HELPDESK TICKETS
// ═══════════════════════════════════════════════════════════
export const HELPDESK_CATEGORIES = ['Salary Certificate', 'Student Incentive Verification', 'Attendance Regularization', 'Profile Update', 'Resource Request'];

export const initialHelpdeskTickets = [
  { id: 'HRQ-01', employeeId: 'AMB-002', employeeName: 'Al Hannan', category: 'Student Incentive Verification', subject: 'Verify Fast Track PTE incentive credit', detail: 'Student Afsha Jabeen completed admission on Sep 2nd. Kindly verify ₹500 credit in cycle.', priority: 'Medium', status: 'In Progress', openedAt: '2026-09-05', assignedTo: 'Accounts Team', resolvedAt: null, resolution: null },
  { id: 'HRQ-02', employeeId: 'AMB-001', employeeName: 'Habiba Sultana', category: 'Resource Request', subject: 'New Cambridge IELTS 19 Mock Test papers', detail: 'Need 50 fresh copies of practice listening test booklet for weekend batch.', priority: 'High', status: 'Open', openedAt: '2026-09-08', assignedTo: 'Operations Desk', resolvedAt: null, resolution: null },
  { id: 'HRQ-03', employeeId: 'AMB-003', employeeName: 'Safa', category: 'Salary Certificate', subject: 'Salary certificate for bank documentation', detail: 'Requesting verified salary certificate for home loan processing.', priority: 'Low', status: 'Resolved', openedAt: '2026-08-28', assignedTo: 'HR Desk', resolvedAt: '2026-08-30', resolution: 'Signed certificate handed over to faculty member.' },
];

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
export const initialCorrections = [
  {
    id: 'COR-01',
    name: 'Safa',
    employeeId: 'AMB-003',
    date: '2026-09-03',
    submittedAt: '2026-09-04T10:00:00',
    type: 'Punches Missed',
    detail: 'Biometric device sensor maintenance during morning arrival. Registered manual punch at reception.',
    requestedIn: '09:00',
    requestedOut: '18:00',
    status: 'Approved',
    decidedBy: 'Ambrits Academic Director',
  },
  {
    id: 'COR-02',
    name: 'Mohammed Irfan',
    employeeId: 'AMB-006',
    date: '2026-09-05',
    submittedAt: '2026-09-06T09:30:00',
    type: 'Wrong In-Time',
    detail: 'Arrived at 09:10 for IELTS mock evaluation batch. Recorded as 09:35 due to device queue.',
    requestedIn: '09:10',
    requestedOut: '18:15',
    status: 'Pending',
    decidedBy: null,
  },
];

// Organization Squads & Teams
export const initialTeams = [
  { id: 'TM-01', name: 'IELTS Academic Squad', department: 'Academic Faculty & Counseling', lead: 'AMB-001', members: ['AMB-001', 'AMB-003', 'AMB-006'] },
  { id: 'TM-02', name: 'PTE Master Squad', department: 'PTE Training Faculty', lead: 'AMB-004', members: ['AMB-004'] },
  { id: 'TM-03', name: 'Student Admissions & Counseling', department: 'Student Counseling & Admissions', lead: 'AMB-002', members: ['AMB-002'] },
  { id: 'TM-04', name: 'Campus Facilities & Support', department: 'Campus Operations', lead: 'AMB-005', members: ['AMB-005'] },
];

// Team Performance Goals
export const initialTeamGoals = [
  { id: 'GOAL-01', team: 'IELTS Instruction Pod', title: 'Target 95% Band 7+ student success rate in Sep-Oct batches', dueDate: '2026-10-31', owner: 'Habiba Sultana', progress: 75, status: 'On Track' },
  { id: 'GOAL-02', team: 'IELTS Instruction Pod', title: 'Complete Cambridge 19 curriculum rollout and teacher notes', dueDate: '2026-09-30', owner: 'Habiba Sultana', progress: 90, status: 'On Track' },
  { id: 'GOAL-03', team: 'IELTS Instruction Pod', title: 'Conduct 2 weekend masterclasses on Writing Task 2', dueDate: '2026-10-15', owner: 'Safa', progress: 50, status: 'On Track' },
];

// Team Performance Feedback
export const initialFeedback = [
  { id: 'FB-01', employeeId: 'AMB-003', employeeName: 'Safa', rating: 4.5, note: 'Excellent student engagement and mock test analysis for the evening IELTS cohort.', from: 'Habiba Sultana', date: '2026-09-06' },
  { id: 'FB-02', employeeId: 'AMB-004', employeeName: 'Zainab Fatima', rating: 5, note: 'Outstanding student pass rate in Pearson PTE Academic exam this week.', from: 'Habiba Sultana', date: '2026-09-07' },
];

// Institute Announcements
export const initialAnnouncements = [
  { id: 'ANN-01', title: 'IELTS & PTE Monthly Academic Faculty Meeting', body: 'Monthly coordination and student score review scheduled for Saturday at 4 PM in Banjara Hills Faculty Lounge.', author: 'Ambrits Academic Director', date: '2026-09-08', pinned: true },
  { id: 'ANN-02', title: 'Cambridge IELTS 19 Materials Distributed', body: 'New physical practice test booklets and audio kits are now available at the faculty desks.', author: 'Habiba Sultana', date: '2026-09-05', pinned: false },
];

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
export const initialHeadcountHistory = [
  { month: 'Apr 2026', headcount: 5 },
  { month: 'May 2026', headcount: 5 },
  { month: 'Jun 2026', headcount: 6 },
  { month: 'Jul 2026', headcount: 6 },
  { month: 'Aug 2026', headcount: 6 },
  { month: 'Sep 2026', headcount: 6 },
];

export const initialJoinersExitLog = [
  { name: 'Mohammed Irfan', department: 'Academic Faculty', type: 'Joiner', date: '2024-02-01', note: 'Joined as Academic Trainer for IELTS instruction' },
  { name: 'Safa', department: 'Academic Faculty', type: 'Joiner', date: '2024-01-15', note: 'Joined as Faculty Trainer' },
  { name: 'Al Hannan', department: 'Student Counseling & Admissions', type: 'Joiner', date: '2023-09-01', note: 'Joined as Lead Admissions Counselor' },
  { name: 'Zainab Fatima', department: 'PTE Training Faculty', type: 'Joiner', date: '2023-08-15', note: 'Joined as Senior PTE Master Trainer' },
  { name: 'Habiba Sultana', department: 'Academic Faculty & Counseling', type: 'Joiner', date: '2023-04-10', note: 'Joined as Senior Counselor & Head Trainer' },
  { name: 'Sabita', department: 'Campus Operations', type: 'Joiner', date: '2023-01-10', note: 'Joined Campus Operations' },
];

// Executive Dashboard Metrics
export const initialDashboardMetrics = {
  presentToday: 6,
  onLeave: 0,
  absent: 0,
  openPositions: 4,
  recentActivities: [
    { id: 'ACT-01', type: 'attendance', text: 'Biometric punches synchronized for Banjara Hills & Mehdipatnam terminals', time: '10 mins ago' },
    { id: 'ACT-02', type: 'payroll', text: 'Dynamic 30-day salary cycle initialized for active faculty', time: '1 hour ago' },
    { id: 'ACT-03', type: 'recruitment', text: '4 prospective candidates in ATS recruitment evaluation stage', time: '3 hours ago' },
    { id: 'ACT-04', type: 'hardware', text: 'All 7 institute assets accounted for with active faculty', time: '1 day ago' },
  ],
  upcomingEvents: [
    { id: 'EV-01', title: 'Monthly Academic Review', date: '2026-09-13', type: 'meeting' },
    { id: 'EV-02', title: 'IELTS Speaking Evaluator Demo Interview', date: '2026-09-10', type: 'interview' },
    { id: 'EV-03', title: 'Al Hannan Custom Salary Day (18th)', date: '2026-09-18', type: 'payroll' },
  ],
};

