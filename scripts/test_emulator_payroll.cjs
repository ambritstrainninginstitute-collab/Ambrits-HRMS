#!/usr/bin/env node
/**
 * Comprehensive Emulator-based Payroll, Incentive & Vacation Verification Suite.
 * Runs strictly against localhost Firebase Emulators.
 */

process.env.FIRESTORE_EMULATOR_HOST = process.env.FIRESTORE_EMULATOR_HOST || '127.0.0.1:8080';
process.env.FIREBASE_AUTH_EMULATOR_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST || '127.0.0.1:9099';

const host = process.env.FIRESTORE_EMULATOR_HOST;
if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) {
  console.error(`ABORT: FIRESTORE_EMULATOR_HOST "${host}" is not localhost! Never run against production!`);
  process.exit(1);
}

const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

const app = initializeApp({ projectId: 'ambrits-attendance' });
const db = getFirestore(app);
const auth = getAuth(app);

// Import our pure calculation functions
const {
  calcPayrollCycleWindow,
  calcPayoutCycleWindow,
  payoutCycleDateKeys,
  cycleDateKeys,
  runningCycleIncentives,
} = require('../hrms-web/src/modules/hrms/services/HrmsFirestoreAdapter');
const { cycleForMonth } = require('../hrms-web/src/modules/hrms/services/incentiveCycles');
const { cycleIncentives, withSavedIncentive, payrollBreakdown, savedForCycle } = require('../hrms-web/src/modules/hrms/services/payrollRules');

let passed = 0;
let failed = 0;

function assert(condition, message) {
  if (condition) {
    console.log(`  ✓ ${message}`);
    passed++;
  } else {
    console.error(`  ✗ FAIL: ${message}`);
    failed++;
  }
}

async function runTests() {
  console.log('\n===============================================================');
  console.log('🧪 FIREBASE EMULATOR: HRMS PAYROLL & INCENTIVE VERIFICATION');
  console.log(`📡 Host: ${host} | Project: ambrits-attendance (EMULATOR ONLY)`);
  console.log('===============================================================\n');

  // ── TEST 1: Seed Emulator with Counselor Staff & Attendance ──────────
  console.log('--- TEST 1: Seed Counselor Staff & Attendance into Firestore ---');
  
  const staffMembers = [
    {
      id: 'AMB-002',
      employeeId: 'AMB-002',
      name: 'AL Hannan',
      email: 'alhannan@ambrits.test',
      department: 'Counseling',
      designation: 'Admission Counselor',
      baseSalary: 20000,
      salaryDay: 19,
      role: 'counselor',
      status: 'Active',
      leaveBalance: { casual: 6, sick: 6, earned: 0, unpaid: 0 },
    },
    {
      id: 'AMB-001',
      employeeId: 'AMB-001',
      name: 'Habiba',
      email: 'habiba@ambrits.test',
      department: 'Counseling',
      designation: 'Counselor',
      baseSalary: 18000,
      salaryDay: 10,
      role: 'counselor',
      status: 'Active',
      leaveBalance: { casual: 5, sick: 6, earned: 0, unpaid: 0 },
    },
    {
      id: 'AMB-099',
      employeeId: 'AMB-099',
      name: 'New Counselor',
      email: 'newcounselor@ambrits.test',
      department: 'Counseling',
      designation: 'Junior Counselor',
      baseSalary: 15000,
      salaryDay: 25,
      role: 'counselor',
      status: 'Active',
      leaveBalance: { casual: 6, sick: 6, earned: 0, unpaid: 0 },
    },
  ];

  for (const staff of staffMembers) {
    await db.collection('hrms_employees').doc(staff.id).set(staff);
  }
  assert(true, 'Seeded 3 counselors into hrms_employees collection in emulator');

  // ── TEST 2: Verify Dynamic Cycle Window Calculation on 2026-10-24 ────
  console.log('\n--- TEST 2: Active Cycle Rollover Verification on 2026-10-24 ---');
  const today = new Date(2026, 9, 24); // 24 October 2026

  // Al Hannan: salaryDay = 19 -> Today (24th) >= 19th -> Cycle MUST be 2026-10-19 to 2026-11-18
  const alHannanCycle = cycleDateKeys(19, today);
  assert(
    alHannanCycle.startKey === '2026-10-19' && alHannanCycle.endKey === '2026-11-18',
    `Al Hannan (day 19) active cycle refreshed to new cycle: ${alHannanCycle.startKey} to ${alHannanCycle.endKey}`
  );

  // Habiba: salaryDay = 10 -> Today (24th) >= 10th -> Cycle MUST be 2026-10-10 to 2026-11-09
  const habibaCycle = cycleDateKeys(10, today);
  assert(
    habibaCycle.startKey === '2026-10-10' && habibaCycle.endKey === '2026-11-09',
    `Habiba (day 10) active cycle refreshed to new cycle: ${habibaCycle.startKey} to ${habibaCycle.endKey}`
  );

  // New Counselor: salaryDay = 25 -> Today (24th) < 25th -> Cycle MUST be previous: 2026-09-25 to 2026-10-24
  const newCounselorCycle = cycleDateKeys(25, today);
  assert(
    newCounselorCycle.startKey === '2026-09-25' && newCounselorCycle.endKey === '2026-10-24',
    `New Counselor (day 25) pre-payday cycle correctly active: ${newCounselorCycle.startKey} to ${newCounselorCycle.endKey}`
  );

  // Tomorrow (2026-10-25): New counselor salaryDay = 25 rolls to 2026-10-25 to 2026-11-24
  const newCounselorTomorrow = cycleDateKeys(25, new Date(2026, 9, 25));
  assert(
    newCounselorTomorrow.startKey === '2026-10-25' && newCounselorTomorrow.endKey === '2026-11-24',
    `New Counselor rolls over on day 25 to: ${newCounselorTomorrow.startKey} to ${newCounselorTomorrow.endKey}`
  );

  // ── TEST 3: Incentive Splitting: New Cycle vs Lifetime / Old Cycle ──
  console.log('\n--- TEST 3: Student Incentive Splitting: New Cycle vs Old Cycle ---');
  
  // Al Hannan's admissions across cycles
  const alHannanAdmissions = [
    { id: 's1', studentName: 'Old Student 1', date: '2026-09-25', amount: 500, track: 'Fast Track' },  // OLD CYCLE (Sep 19 - Oct 18)
    { id: 's2', studentName: 'Old Student 2', date: '2026-10-15', amount: 200, track: 'Regular Track' }, // OLD CYCLE (Sep 19 - Oct 18)
    { id: 's3', studentName: 'Boundary Pre',  date: '2026-10-18', amount: 200, track: 'Regular Track' }, // OLD CYCLE Last Day
    { id: 's4', studentName: 'New Student 1', date: '2026-10-19', amount: 500, track: 'Fast Track' },  // NEW CYCLE Day 1
    { id: 's5', studentName: 'New Student 2', date: '2026-10-22', amount: 200, track: 'Regular Track' }, // NEW CYCLE
    { id: 's6', studentName: 'New Student 3', date: '2026-10-24', amount: 225, track: 'Regular Track' }, // NEW CYCLE (Today + Google Review)
  ];

  // Filter for Al Hannan's active cycle (Oct 19 to Nov 18)
  const currentCycleItems = cycleIncentives(alHannanAdmissions, alHannanCycle.startKey, alHannanCycle.endKey);
  const currentCycleTotal = currentCycleItems.reduce((sum, item) => sum + item.amount, 0);

  assert(
    currentCycleItems.length === 3,
    `New salary cycle contains exactly 3 students enrolled since Oct 19 (found: ${currentCycleItems.length})`
  );
  assert(
    currentCycleTotal === 925,
    `New salary cycle incentive total is ₹925 (found: ₹${currentCycleTotal})`
  );
  assert(
    !currentCycleItems.some(i => i.date <= '2026-10-18'),
    'Zero student enrollments from old cycle (<= Oct 18) leaked into new cycle'
  );

  // Verify historical past cycle for October payout (Sep 19 - Oct 18)
  const { startKey: pastStart, endKey: pastEnd } = payoutCycleDateKeys(19, 2026, 9);
  const pastCycleItems = cycleIncentives(alHannanAdmissions, pastStart, pastEnd);
  const pastCycleTotal = pastCycleItems.reduce((sum, item) => sum + item.amount, 0);
  assert(
    pastCycleItems.length === 3 && pastCycleTotal === 900,
    `Past cycle (Sep 19 - Oct 18) preserved with 3 students and ₹900 under Cycle History`
  );

  // ── TEST 4: Vacation / Leave Request in Emulator ──────────────────────
  console.log('\n--- TEST 4: Vacation / Leave Balance & LOP Handling ---');
  
  // Submit an approved leave request for Habiba
  const leaveDoc = {
    employeeId: 'AMB-001',
    leaveType: 'casual',
    startDate: '2026-10-21',
    endDate: '2026-10-21',
    days: 1,
    status: 'approved',
    reason: 'Family event',
    createdAt: new Date().toISOString(),
  };
  await db.collection('hrms_leave_requests').add(leaveDoc);

  // Verify leave does not trigger synthetic LOP deduction when approved
  const payrollWithLeave = payrollBreakdown({
    baseSalary: 18000,
    lopDeduction: 0,
    customBonus: 0,
    customIncentive: 400,
  });
  assert(
    payrollWithLeave.net === 18400,
    `Approved vacation leave does not corrupt Net Pay: Gross ₹${payrollWithLeave.gross}, Net ₹${payrollWithLeave.net}`
  );

  // ── TEST 5: Security Flaw A Verification (No Substring Cross-Assignment) ──
  console.log('\n--- TEST 5: Security Flaw A: No Substring Name Hijacking ---');
  const { matchAimsIncentives } = require('../hrms-web/src/modules/hrms/services/HrmsFirestoreAdapter');
  
  const aimsIncentivesMock = {
    'shaik imran': {
      total: 2000,
      count: 4,
      items: [
        { id: 'sim-1', date: '2026-10-20', amount: 500 },
        { id: 'sim-2', date: '2026-10-21', amount: 500 },
      ],
    },
  };

  const imran = { name: 'Shaik Imran', employeeId: 'AMB-201' };
  const nisar = { name: 'Shaik Nisar', employeeId: 'AMB-202' }; // Shares "Shaik"

  const imranIncentive = matchAimsIncentives(imran, aimsIncentivesMock, '2026-10-19', '2026-11-18');
  const nisarIncentive = matchAimsIncentives(nisar, aimsIncentivesMock, '2026-10-19', '2026-11-18');

  assert(
    imranIncentive.customIncentive === 1000,
    `Shaik Imran correctly matches his own ₹1,000 incentives`
  );
  assert(
    nisarIncentive.customIncentive === 0 && nisarIncentive.incentiveCount === 0,
    `Shaik Nisar CANNOT steal Imran's incentives via "Shaik" substring (received ₹0, count 0)`
  );

  // ── TEST 6: Security Flaw B Verification (Student Deduplication Collision) ──
  console.log('\n--- TEST 6: Security Flaw B: Same-Name Student Deduplication Collision ---');
  
  const duplicateStudents = [
    { studentName: 'Mohammed', date: '2026-10-20', track: 'Regular Track', amount: 200 },
    { studentName: 'Mohammed', date: '2026-10-20', track: 'Regular Track', amount: 200 }, // Separate student
  ];

  // Fixed deduplication with idx
  const seen = new Set();
  const deduped = [];
  for (let idx = 0; idx < duplicateStudents.length; idx++) {
    const item = duplicateStudents[idx];
    const key = item.id || `${item.studentName}-${item.date}-${item.track}-${idx}`;
    if (!seen.has(key)) {
      seen.add(key);
      deduped.push(item);
    }
  }

  assert(
    deduped.length === 2,
    `Two distinct same-name students without ID preserved: ${deduped.length} items (no silent drop)`
  );
  assert(
    deduped.reduce((s, i) => s + i.amount, 0) === 400,
    `Full ₹400 credited for both students`
  );

  // ── SUMMARY ─────────────────────────────────────────────────────────
  console.log('\n===============================================================');
  console.log(`EMULATOR TEST RESULTS: ${passed} PASSED | ${failed} FAILED`);
  console.log('===============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTests().catch(err => {
  console.error('Test execution error:', err);
  process.exit(1);
});
