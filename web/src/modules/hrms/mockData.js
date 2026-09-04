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

export const initialEmployees = [
  {
    id: 'EMP-001',
    employeeId: 'AMB-101',
    name: 'Sameer Khan',
    role: 'Senior IELTS Trainer',
    department: 'IELTS Faculty',
    email: 'sameer.khan@ambrits.com',
    phone: '9876543210',
    joiningDate: '2024-03-15',
    baseSalary: 65000,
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
    department: 'PTE Faculty',
    email: 'habiba.tariq@ambrits.com',
    phone: '9876543211',
    joiningDate: '2024-06-01',
    baseSalary: 58000,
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
    department: 'Admissions & Front Office',
    email: 'hannan@ambrits.com',
    phone: '9876543212',
    joiningDate: '2025-01-10',
    baseSalary: 42000,
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=100&auto=format&fit=crop&q=80',
    assignedAssets: ['Institute Smartphone (Samsung A15)'],
    leaveBalance: { casual: 10, sick: 6, unpaid: 0 },
  },
  {
    id: 'EMP-004',
    employeeId: 'AMB-104',
    name: 'Zameer Ahmed',
    role: 'Junior Trainer & Lab Coordinator',
    department: 'IT & Lab',
    email: 'zameer@ambrits.com',
    phone: '9876543213',
    joiningDate: '2025-04-12',
    baseSalary: 35000,
    status: 'On Notice', // Testing 60-day notice period
    noticeStartDate: '2026-08-15',
    expectedExitDate: '2026-10-15',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=100&auto=format&fit=crop&q=80',
    assignedAssets: ['Lab Key Card #03', 'Headphones Set #14'],
    leaveBalance: { casual: 2, sick: 2, unpaid: 2 },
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
