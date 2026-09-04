// web/src/modules/hrms/mockData.js
// Comprehensive Ambrits Training Institute HRMS dataset.
// Currency: Indian Rupee (₹ / INR). Context: IELTS & PTE Coaching Institute.

export const initialOfficeSettings = {
  instituteName: 'Ambrits IELTS & PTE Training Institute',
  allowManualWebPunch: false,
  currency: 'INR',
  currencySymbol: '₹',
  gracePeriodMinutes: 15,
  workingDaysPerMonth: 26,
  standardWorkingHours: 8.5,
  currentCycle: 'August 2026'
};

export const initialEmployees = [
  {
    id: 'emp-101',
    employeeId: 'AMB-01',
    name: 'Habiba Sultana',
    role: 'Head IELTS Academic Lead',
    department: 'IELTS Academic Faculty',
    email: 'habiba@ambrits.com',
    phone: '9848012345',
    joiningDate: '2023-04-10',
    baseSalary: 72000,
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Dell Latitude 5420', 'Cambridge IELTS 18 Teacher Kit'],
    leaveBalance: { casual: 6, sick: 4, unpaid: 0 },
    performanceScore: 96
  },
  {
    id: 'emp-102',
    employeeId: 'AMB-02',
    name: 'Zainab Fatima',
    role: 'Senior PTE Master Trainer',
    department: 'PTE Training Faculty',
    email: 'zainab@ambrits.com',
    phone: '9848012346',
    joiningDate: '2023-08-15',
    baseSalary: 65000,
    status: 'Confirmed',
    avatar: 'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Pearson PTE Official Question Bank USB', 'Noise Cancelling Headset'],
    leaveBalance: { casual: 5, sick: 5, unpaid: 0 },
    performanceScore: 92
  },
  {
    id: 'emp-103',
    employeeId: 'AMB-03',
    name: 'Mohammed Irfan',
    role: 'IELTS General Trainer',
    department: 'IELTS General Faculty',
    email: 'irfan@ambrits.com',
    phone: '9848012347',
    joiningDate: '2024-02-01',
    baseSalary: 52000,
    status: 'Active',
    avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Cambridge Grammar Guide Vol 1-4'],
    leaveBalance: { casual: 3, sick: 4, unpaid: 0 },
    performanceScore: 88
  },
  {
    id: 'emp-104',
    employeeId: 'AMB-04',
    name: 'Syed Sameer',
    role: 'Admissions & Student Counselor',
    department: 'Student Counseling & Admissions',
    email: 'sameer@ambrits.com',
    phone: '9848012348',
    joiningDate: '2024-06-15',
    baseSalary: 45000,
    status: 'Probation',
    avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Samsung Tab A7 (Admissions)'],
    leaveBalance: { casual: 1, sick: 2, unpaid: 0 },
    performanceScore: 84
  },
  {
    id: 'emp-105',
    employeeId: 'AMB-05',
    name: 'Amina Khatoon',
    role: 'Front Desk & Student Coordinator',
    department: 'Administration & Front Desk',
    email: 'amina@ambrits.com',
    phone: '9848012349',
    joiningDate: '2022-11-01',
    baseSalary: 38000,
    status: 'Notice Period',
    noticeStartDate: '2026-08-15',
    expectedExitDate: '2026-10-15',
    avatar: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80',
    assignedAssets: ['Front Desk Key Card', 'Institute Landline Terminal'],
    leaveBalance: { casual: 0, sick: 1, unpaid: 0 },
    performanceScore: 78
  },
  {
    id: 'emp-106',
    employeeId: 'AMB-06',
    name: 'Farhan Siddiqui',
    role: 'Senior IELTS Speaking Assessor',
    department: 'IELTS Academic Faculty',
    email: 'farhan@ambrits.com',
    phone: '9848012350',
    joiningDate: '2022-03-10',
    baseSalary: 68000,
    status: 'Relieved',
    avatar: 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?w=150&auto=format&fit=crop&q=80',
    assignedAssets: [],
    leaveBalance: { casual: 0, sick: 0, unpaid: 0 },
    performanceScore: 90
  }
];

export const initialPayrollRecords = [
  {
    id: 'pay-001',
    employeeId: 'AMB-01',
    name: 'Habiba Sultana',
    department: 'IELTS Academic Faculty',
    baseSalary: 72000,
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    leavesTaken: 0,
    lopDeduction: 0,
    customBonus: 5000,
    customIncentive: 2769, // 0-leave bonus (72000/26)
    otherDeduction: 0,
    status: 'Approved',
    paidDate: null
  },
  {
    id: 'pay-002',
    employeeId: 'AMB-02',
    name: 'Zainab Fatima',
    department: 'PTE Training Faculty',
    baseSalary: 65000,
    workingDays: 26,
    daysPresent: 25,
    absentDays: 1,
    leavesTaken: 1,
    lopDeduction: 2500, // 65000/26 * 1
    customBonus: 2000,
    customIncentive: 0,
    otherDeduction: 0,
    status: 'Approved',
    paidDate: null
  },
  {
    id: 'pay-003',
    employeeId: 'AMB-03',
    name: 'Mohammed Irfan',
    department: 'IELTS General Faculty',
    baseSalary: 52000,
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    leavesTaken: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 2000, // 0-leave bonus (52000/26)
    otherDeduction: 0,
    status: 'Paid',
    paidDate: '2026-09-01'
  },
  {
    id: 'pay-004',
    employeeId: 'AMB-04',
    name: 'Syed Sameer',
    department: 'Student Counseling & Admissions',
    baseSalary: 45000,
    workingDays: 26,
    daysPresent: 24,
    absentDays: 2,
    leavesTaken: 2,
    lopDeduction: 3462, // 45000/26 * 2
    customBonus: 1500,
    customIncentive: 0,
    otherDeduction: 500,
    status: 'Draft',
    paidDate: null
  },
  {
    id: 'pay-005',
    employeeId: 'AMB-05',
    name: 'Amina Khatoon',
    department: 'Administration & Front Desk',
    baseSalary: 38000,
    workingDays: 26,
    daysPresent: 26,
    absentDays: 0,
    leavesTaken: 0,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 1462,
    otherDeduction: 0,
    status: 'Draft',
    paidDate: null
  }
];

export const initialCandidates = [
  {
    id: 'cand-01',
    name: 'Nida Parveen',
    position: 'IELTS Academic Writing Specialist',
    email: 'nida.p@gmail.com',
    phone: '9848098765',
    source: 'Google Form Application',
    submittedAt: '2026-09-02T10:30:00Z',
    status: 'Shortlisted',
    experienceYears: 4,
    expectedSalary: 55000,
    rating: 4.8
  },
  {
    id: 'cand-02',
    name: 'Shoaib Akhtar',
    position: 'PTE Speaking & Pronunciation Coach',
    email: 'shoaib.a@gmail.com',
    phone: '9848098766',
    source: 'Faculty Referral',
    submittedAt: '2026-09-01T14:15:00Z',
    status: 'Interview Scheduled',
    experienceYears: 5,
    expectedSalary: 62000,
    rating: 4.5
  },
  {
    id: 'cand-03',
    name: 'Asma Khan',
    position: 'Overseas Student Visa Counselor',
    email: 'asma.k@gmail.com',
    phone: '9848098767',
    source: 'LinkedIn',
    submittedAt: '2026-09-03T16:00:00Z',
    status: 'Applied',
    experienceYears: 2,
    expectedSalary: 42000,
    rating: 4.0
  },
  {
    id: 'cand-04',
    name: 'Raza Ali',
    position: 'Junior English Grammar Tutor',
    email: 'raza.ali@gmail.com',
    phone: '9848098768',
    source: 'Walk-in Inquiry',
    submittedAt: '2026-08-28T11:00:00Z',
    status: 'Offered',
    experienceYears: 3,
    expectedSalary: 40000,
    rating: 4.9
  }
];

export const initialAssets = [
  {
    id: 'ast-01',
    name: 'Cambridge IELTS 14-18 Master Teacher Library (10 Sets)',
    category: 'Curriculum Books',
    assignedTo: 'Habiba Sultana',
    cost: 35000,
    condition: 'Excellent'
  },
  {
    id: 'ast-02',
    name: 'Dell Latitude 5420 Instructor Laptop',
    category: 'IT Hardware',
    assignedTo: 'Habiba Sultana',
    cost: 65000,
    condition: 'Good'
  },
  {
    id: 'ast-03',
    name: 'Sennheiser SC 60 USB ML Stereo Headsets (15 Units)',
    category: 'Audio Equipment',
    assignedTo: 'Zainab Fatima',
    cost: 42000,
    condition: 'Good'
  },
  {
    id: 'ast-04',
    name: 'Samsung Galaxy Tab A7 (Student Admissions)',
    category: 'Tablets',
    assignedTo: 'Syed Sameer',
    cost: 18000,
    condition: 'Minor Scratches'
  }
];

export const initialDashboardMetrics = {
  totalEmployees: 15,
  presentToday: 13,
  onLeave: 1,
  absent: 1,
  pendingApprovals: 3,
  openPositions: 4,
  monthlyGrossPayroll: 272000,
  recentActivities: [
    { text: 'Habiba Sultana approved IELTS Speaking Mock Schedule', time: '1 hour ago' },
    { text: 'Amina Khatoon submitted 60-day resignation notice', time: '1 day ago' },
    { text: 'Raza Ali accepted offer letter for Junior Grammar Tutor', time: '2 days ago' },
    { text: 'Zainab Fatima requested 1-day casual leave for PTE workshop', time: '3 days ago' }
  ],
  upcomingEvents: [
    { title: 'IELTS Monthly Mock Exam Day', date: 'Sep 12, 2026' },
    { title: 'Faculty Training & Cambridge Standards Workshop', date: 'Sep 18, 2026' }
  ]
};
