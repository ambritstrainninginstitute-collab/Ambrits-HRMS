#!/usr/bin/env node
/**
 * Seeds the LOCAL Firebase emulator with a realistic Ambrits dataset.
 *
 * Deliberately mirrors the five real staff from SettingsService.DEFAULT_STAFF_SCHEDULES
 * — including Habiba's 10-minute grace, which differs from everyone else's 15.
 * A fixture that flattens that to a single global value would certify the exact
 * bug a tester once reported and we nearly "fixed" wrongly.
 *
 * Attendance is synthesised with deliberate edge cases baked in (see EDGE_CASES),
 * so grace, overtime and checkout logic all have something real to bite on.
 *
 * Safe by construction: refuses to run unless FIRESTORE_EMULATOR_HOST is set,
 * so it can never reach the client's live project.
 *
 *   npm run emulator:seed
 */

// `--emulator` opts in to the local default rather than requiring the caller to
// export a var (Windows shells differ). Either route is fine; what matters is
// that the host is ALWAYS a localhost emulator and never a real project.
if (!process.env.FIRESTORE_EMULATOR_HOST && process.argv.includes('--emulator')) {
  process.env.FIRESTORE_EMULATOR_HOST = '127.0.0.1:8080';
}
const host = process.env.FIRESTORE_EMULATOR_HOST || '';
if (!/^(127\.0\.0\.1|localhost|\[::1\]):\d+$/.test(host)) {
  console.error(
    `\nRefusing to run: FIRESTORE_EMULATOR_HOST is "${host || '(unset)'}".\n` +
    'This script only ever seeds a LOCAL emulator, never a real project.\n' +
    '  npm run emulator:seed\n'
  );
  process.exit(1);
}
process.env.FIREBASE_AUTH_EMULATOR_HOST ||= '127.0.0.1:9099';

// firebase-admin v14 uses modular subpath imports (same pattern as the other
// scripts in this folder). No credentials are needed or used — the emulator
// accepts any caller, which is precisely why it cannot reach a real project.
const { initializeApp } = require('firebase-admin/app');
const { getFirestore } = require('firebase-admin/firestore');
const { getAuth } = require('firebase-admin/auth');

const app = initializeApp({ projectId: process.env.GCLOUD_PROJECT || 'ambrits-attendance' });
const db = getFirestore(app);
const auth = getAuth(app);

// ── Staff ────────────────────────────────────────────────────────────────
// hikvisionId is the join key between the biometric device and the app.
const STAFF = [
  {
    // AMB-002, not AMB-01 — AMB-01 and Habiba's AMB-001 are the same number
    // once leading zeros are stripped. Migrated in real Firestore 2026-09-22.
    hik: '3', employeeId: 'AMB-002', name: 'AL Hannan', email: 'alhannan@ambrits.test',
    department: 'Counseling', designation: 'Counselor', baseSalary: 20000, role: 'manager',
    shift: { startHour: 10, startMinute: 0, endHour: 22, endMinute: 0, lateGraceMinutes: 15, minWorkHours: 8, salaryDay: 19 },
  },
  {
    hik: '2', employeeId: 'AMB-001', name: 'Habiba', email: 'habiba@ambrits.test',
    department: 'Counseling', designation: 'Counselor', baseSalary: 18000, role: 'employee',
    // 10 minutes, NOT 15. The whole point of this fixture.
    shift: { startHour: 8, startMinute: 0, endHour: 17, endMinute: 0, lateGraceMinutes: 10, minWorkHours: 8, salaryDay: 10 },
  },
  {
    hik: '4', employeeId: 'AMB-003', name: 'Safa Mahveen', email: 'safa@ambrits.test',
    department: 'Trainer', designation: 'Trainer', baseSalary: 25000, role: 'employee',
    shift: { startHour: 8, startMinute: 30, endHour: 18, endMinute: 30, lateGraceMinutes: 15, minWorkHours: 8, salaryDay: 10 },
  },
  {
    hik: '5', employeeId: 'AMB-004', name: 'SYID', email: 'syid@ambrits.test',
    department: 'Overseas', designation: 'Overseas Specialist', baseSalary: 30000, role: 'employee',
    shift: { startHour: 7, startMinute: 0, endHour: 17, endMinute: 30, lateGraceMinutes: 15, minWorkHours: 8, salaryDay: 15 },
  },
  {
    hik: '6', employeeId: 'AMB-005', name: 'Sabita', email: 'sabita@ambrits.test',
    department: 'Housekeeping', designation: 'Maid', baseSalary: 9000, role: 'employee',
    shift: { startHour: 11, startMinute: 0, endHour: 18, endMinute: 0, lateGraceMinutes: 15, minWorkHours: 6, salaryDay: 10 },
  },
];

const OWNER = { employeeId: 'AMB-000', name: 'Rasshad Ahmed', email: 'admin@ambrits.test', role: 'admin', department: 'Administration', designation: 'Director' };

const DEFAULT_LEAVE_BALANCE = { casual: 6, sick: 6, earned: 0, unpaid: 0 };

const pad = (n) => String(n).padStart(2, '0');
const hhmm = (h, m) => `${pad(h)}:${pad(m)}`;
// LOCAL date, not toISOString(): the app keys attendance with date-fns
// format(new Date(),'yyyy-MM-dd'), which is local. Between 00:00 and 05:30 IST
// the UTC date is still yesterday, so a UTC key seeds a day the app never
// reads — the whole "today" fixture silently went missing overnight.
const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/**
 * Edge cases, keyed by how many days back from today.
 * Each one exists to make a specific rule falsifiable:
 *   withinGrace   — 7 min late on a 10-min grace: must read as PRESENT (Habiba)
 *   atGraceLimit  — exactly on the limit: must read as PRESENT
 *   justPastGrace — 1 min past: must read as LATE
 *   forgotCheckout— no checkout: midnight auto-checkout + HR alert path
 *   normalDay     — 8h56m on a 9h shift: must read as ZERO overtime
 *   realOvertime  — genuinely long day: must read as real overtime
 */
const EDGE_CASES = {
  1: 'withinGrace',
  2: 'atGraceLimit',
  3: 'justPastGrace',
  4: 'forgotCheckout',
  5: 'normalDay',
  6: 'realOvertime',
};

/**
 * Today is seeded per-employee rather than uniformly, so the live dashboard
 * has a genuinely mixed population to count: someone still working, someone
 * who left, someone within grace (device says late, app must say present) and
 * someone properly late. A uniform today would make the present/late/left
 * counters agree by accident.
 */
const TODAY_BY_EMPLOYEE = {
  'AMB-001': 'withinGrace',    // Habiba — 10-min grace, device says late, app must say PRESENT
  'AMB-002': 'stillWorking',   // AL Hannan — checked in, no checkout yet
  'AMB-003': 'justPastGrace',  // Safa — genuinely late
  'AMB-004': 'leftEarly',      // SYID — already checked out
  'AMB-005': 'onTime',         // Sabita — clean on-time day
};

function buildRecord(staff, date, kind) {
  const { startHour, startMinute, endHour, endMinute, lateGraceMinutes } = staff.shift;
  // A real biometric punch essentially never lands exactly on the shift
  // boundary. Defaulting checkout a few minutes short (rather than to
  // endMinute verbatim) is what most fixtures below want anyway, and keeps
  // "grace period" fixtures — which only mean to vary check-IN — from
  // looking auto-assigned by stamping checkout at the exact scheduled end.
  let inH = startHour, inM = startMinute, outH = endHour, outM = endMinute - 4;
  let checkOut = true;

  switch (kind) {
    case 'withinGrace':   inM = startMinute + Math.max(1, lateGraceMinutes - 3); break;
    case 'atGraceLimit':  inM = startMinute + lateGraceMinutes; break;
    case 'justPastGrace': inM = startMinute + lateGraceMinutes + 1; break;
    case 'forgotCheckout': checkOut = false; break;
    case 'normalDay':     break;                          // a few minutes short of a full shift (the default above)
    case 'realOvertime':  outH = endHour + 2; outM = endMinute; break;     // two genuine extra hours
    case 'stillWorking':  checkOut = false; break;       // mid-shift right now
    case 'leftEarly':     outH = endHour - 1; outM = endMinute; break;
    case 'onTime':        outM = endMinute; break;       // exactly on schedule
    default: break;
  }
  while (inM >= 60) { inM -= 60; inH += 1; }
  while (outM < 0) { outM += 60; outH -= 1; }
  while (outM >= 60) { outM -= 60; outH += 1; }
  // 'realOvertime' can push outH to 24+ (endHour + 2 on a late shift) — an
  // hour value a Date parser doesn't accept. Records are single-calendar-day,
  // so clamp to the last minute of that day instead of rolling into tomorrow.
  if (outH >= 24) { outH = 23; outM = 59; }

  // The device stamps 'late' on ANY punch after shift start — it knows nothing
  // about grace. The app is what must re-derive lateness. Seeding the raw
  // device behaviour keeps that distinction testable.
  const isAfterStart = inH > startHour || (inH === startHour && inM > startMinute);

  return {
    userId: staff.employeeId,
    userName: staff.name,
    employeeId: staff.employeeId,
    hikvisionId: staff.hik,
    date,
    checkInTime: `${date}T${hhmm(inH, inM)}:00`,
    checkOutTime: checkOut ? `${date}T${hhmm(outH, outM)}:00` : null,
    inTimeStr: hhmm(inH, inM),
    outTimeStr: checkOut ? hhmm(outH, outM) : null,
    status: isAfterStart ? 'late' : 'present',
    // No checkout means still 'working' — that is exactly what the device
    // leaves behind both for someone mid-shift and for someone who forgot to
    // punch out. The midnight auto-checkout job is what distinguishes them.
    workStatus: checkOut ? 'completed' : 'working',
    source: 'hikvision',
    _fixture: kind,
  };
}

// These collections start empty by design and nothing else in this script
// writes to them — the app (or a grey-box suite) creates docs in them only
// as a side effect of user actions. A prior run, or a debugging session
// against the same long-lived emulator, can leave docs behind, so a suite
// that assumes a clean baseline after reseed() is only correct on a
// freshly-started emulator. Clear them explicitly so reseed() means what its
// name says. Add a collection here whenever a new suite starts writing to one.
const TEST_WRITTEN_COLLECTIONS = ['hrms_payroll', 'leaveRequests', 'hrms_documents', 'hrms_expenses', 'hrms_appraisals', 'hrms_notifications', 'hrms_job_postings',
  'hrms_candidates', 'hrms_application_answers', 'hrms_application_files', 'hrms_interviews', 'hrms_helpdesk', 'hrms_assets', 'hrms_letters', 'hrms_performance_goals', 'hrms_onboarding', 'hrms_offboarding',
  'hrms_announcements',
  'hrms_employees']; // a hire adds an employee; the seed below rewrites the real five
async function clearCollection(name) {
  const snap = await db.collection(name).get();
  if (snap.empty) return;
  const batch = db.batch();
  snap.docs.forEach(d => batch.delete(d.ref));
  await batch.commit();
}

async function main() {
  console.log('Seeding emulator…');

  await Promise.all(TEST_WRITTEN_COLLECTIONS.map(clearCollection));

  // ── Auth users ─────────────────────────────────────────────────────────
  const people = [OWNER, ...STAFF];
  const uidByEmail = {};
  for (const p of people) {
    const password = p.role === 'admin' ? 'TestAdmin123!' : 'TestEmp123!';
    try {
      const u = await auth.createUser({ email: p.email, password, displayName: p.name });
      uidByEmail[p.email] = u.uid;
    } catch (e) {
      if (e.code === 'auth/email-already-exists') {
        uidByEmail[p.email] = (await auth.getUserByEmail(p.email)).uid;
      } else throw e;
    }
  }
  console.log(`  auth users: ${people.length}`);

  // ── users (canonical) + hrms_employees (override layer) ────────────────
  // Both are seeded because the app merges them, and the legacy /admin screens
  // read `users` directly. Seeding only one reproduces a drift bug that isn't real.
  let batch = db.batch();
  for (const p of people) {
    const uid = uidByEmail[p.email];
    const shared = {
      employeeId: p.employeeId, name: p.name, displayName: p.name, email: p.email,
      role: p.role, department: p.department, designation: p.designation,
      status: 'Active', hikvisionId: p.hik || null,
    };
    batch.set(db.collection('users').doc(uid), {
      ...shared,
      workSchedule: p.shift ? { useCustomSchedule: true, ...p.shift } : null,
    });
    batch.set(db.collection('hrms_employees').doc(p.employeeId), {
      ...shared,
      uid,
      baseSalary: p.baseSalary || 0,
      leaveBalance: { ...DEFAULT_LEAVE_BALANCE },
      dateOfJoining: '2024-01-01',
      workLocation: 'Banjara Hills',
    });
  }
  await batch.commit();
  console.log(`  users + hrms_employees: ${people.length} each`);

  // ── Attendance: 30 days, edge cases on the most recent ones ────────────
  const today = new Date();
  let recordCount = 0;
  batch = db.batch();
  // back = 0 is today. Seeding it matters: every "Today's Attendance" screen,
  // the live KPI counts and the present/late/left breakdown all read today's
  // date, and an empty today makes those look broken rather than tested.
  for (let back = 0; back <= 30; back++) {
    const d = new Date(today);
    d.setDate(d.getDate() - back);
    // Sunday is off for everyone — except today. Every "Today's Attendance"
    // screen and the present/late/left counters read today's date, and the
    // suites assert against them, so skipping today on a Sunday made the
    // attendance suite fail one day in seven for no app reason.
    if (back !== 0 && d.getDay() === 0) continue;
    const dateKey = iso(d);
    for (const s of STAFF) {
      const kind = back === 0
        ? (TODAY_BY_EMPLOYEE[s.employeeId] || 'onTime')
        : (EDGE_CASES[back] || 'normalDay');
      const rec = buildRecord(s, dateKey, kind);
      batch.set(db.collection('attendance').doc(dateKey).collection('records').doc(`${s.employeeId}_${dateKey}`), rec);
      recordCount++;
      if (recordCount % 400 === 0) { await batch.commit(); batch = db.batch(); }
    }
  }
  await batch.commit();
  console.log(`  attendance records: ${recordCount} (edge cases on the last 6 working days)`);

  // ── Org structure + settings ───────────────────────────────────────────
  batch = db.batch();
  for (const name of ['Counseling', 'Trainer', 'Overseas', 'Housekeeping']) {
    batch.set(db.collection('hrms_departments').doc(name.toLowerCase()), { id: name.toLowerCase(), name, head: '' });
  }
  batch.set(db.collection('hrms_settings').doc('config'), {
    lateGraceMinutes: 15,          // fallback only; per-employee shift wins
    workingDaysPerMonth: 26,
    overtimeMultiplier: 1.5,
    pfContributionPercent: 12,
    esiThresholdINR: 21000,
    allowManualWebPunch: false,
  });
  await batch.commit();
  console.log('  departments + settings');

  // ── Job postings ───────────────────────────────────────────────────────
  // One published and one draft, so the demo shows the careers-page split.
  batch = db.batch();
  batch.set(db.collection('hrms_job_postings').doc('JOB-DEMO-01'), {
    title: 'IELTS Speaking Evaluator',
    department: 'Academic Faculty & Counseling',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    openings: 1,
    experience: '3-5 Years',
    salaryBand: '₹45,000 – ₹55,000 / month',
    hiringManager: 'Habiba',
    priority: 'High Priority',
    description: 'Lead one-on-one speaking evaluations and prepare candidates for IELTS Academic.',
    responsibilities: ['Conduct daily speaking mock tests', 'Give Band 7–9 diagnostic feedback'],
    requirements: ['MA English or equivalent', 'IELTS Band 8.0+'],
    benefits: ['Provident Fund', 'Paid leave'],
    status: 'published',
    screeningSet: 'trainer',
    postedDate: iso(new Date()),
  });
  batch.set(db.collection('hrms_job_postings').doc('JOB-DEMO-02'), {
    title: 'Academic Counselor',
    department: 'Student Counseling & Admissions',
    location: 'Main Campus — Hyderabad',
    employmentType: 'Full-Time',
    openings: 1,
    experience: '2+ Years',
    hiringManager: 'AL Hannan',
    priority: 'Active',
    description: 'Guide walk-in students through course selection and admissions.',
    responsibilities: ['Counsel walk-in enquiries'],
    requirements: ['Graduate, 2 years counseling experience'],
    benefits: [],
    status: 'draft',
    screeningSet: 'admin_counselor',
    postedDate: iso(new Date()),
  });
  await batch.commit();
  console.log('  job postings (1 published, 1 draft)');

  // ── Pre-screening question sets (scripts/screening_sets.cjs) ──────────
  const { SCREENING_SETS } = require('./screening_sets.cjs');
  batch = db.batch();
  for (const set of Object.values(SCREENING_SETS)) batch.set(db.collection('hrms_screening_sets').doc(set.id), set);
  await batch.commit();
  console.log('  screening sets: ' + Object.keys(SCREENING_SETS).join(', '));

  // ── Demo careers-site applications (same shape the careers page writes) ──
  // One application = card + answers doc with the same id (files doc only when uploads exist).
  batch = db.batch();
  const application = (id, name, phone, answers) => {
    const email = `${name.split(' ')[0].toLowerCase()}@example.com`;
    const at = new Date();
    batch.set(db.collection('hrms_candidates').doc(id), {
      name, email, phone, position: 'IELTS Speaking Evaluator', jobId: 'JOB-DEMO-01', screeningSet: 'trainer',
      documents: [], status: 'Applied', source: 'Careers Site', submittedAt: at,
    });
    const all = { fullName: name, whatsapp: phone, email, ...answers };
    batch.set(db.collection('hrms_application_answers').doc(id), {
      applicationId: id, jobId: 'JOB-DEMO-01', submittedAt: at,
      responses: Object.entries(all).map(([questionId, answer]) => ({ questionId, section: '', question: questionId, answer })),
    });
  };
  application('APP-DEMO-01', 'Asha Rao (demo)', '9876500001', {
    location: 'Hyderabad', age: '29', qualification: 'MA English', certifications: ['CELTA'],
    tookTestSelf: 'Yes, IELTS', ownScore: '8.0', totalExperience: '3 - 5 years',
    specialisation: ['IELTS Training', 'Spoken English Training'], workedInInstitute: 'Yes',
    grammar: 5, speaking: 5, adultStudents: 4, expectedSalary: '45,000', noticePeriod: '30 Days', declaration: true,
  });
  application('APP-DEMO-02', 'Imran Khan (demo)', '9876500002', {
    location: 'Secunderabad', age: '24', qualification: 'BA English', certifications: ['None of the above'],
    tookTestSelf: 'None of the above', ownScore: 'N/A', totalExperience: '0 - 1 year',
    specialisation: ['Spoken English Training'], workedInInstitute: 'No',
    grammar: 3, speaking: 4, adultStudents: 3, expectedSalary: '25,000', noticePeriod: 'Immediately available', declaration: true,
  });
  await batch.commit();
  console.log('  demo applications: 2 (JOB-DEMO-01)');

  // Announcements
  const annRef = db.collection('hrms_announcements');
  await annRef.doc('ANN-DEMO-01').set({
    title: 'Welcome to Ambrits HRMS', body: 'All leave requests, payslips and helpdesk tickets are now managed here.', author: 'HR', pinned: true, active: true, createdAt: new Date(),
  });
  await annRef.doc('ANN-DEMO-02').set({
    title: 'Reminder: Submit timesheets by Friday', body: '', author: 'HR', pinned: false, active: true, createdAt: new Date(Date.now() - 86400000),
  });
  console.log('  announcements: 2 (ANN-DEMO-01, ANN-DEMO-02)');

  // One pending leave request + one unread alert, so the Requests screen
  // (approve/reject buttons, alert dismiss button) has something real to
  // render instead of an empty list — e2e specs assert against these.
  await db.collection('leaveRequests').doc('LV-DEMO-01').set({
    employeeId: 'AMB-001', employeeName: 'Habiba', leaveType: 'Casual Leave',
    status: 'pending', fromDate: '2026-10-06', toDate: '2026-10-06', totalDays: 1,
    reason: 'Personal work (demo)', createdAt: new Date(),
  });
  await db.collection('adminAlerts').doc('ALT-DEMO-01').set({
    type: 'forgot_checkout', message: 'Habiba forgot to check out yesterday.',
    employeeId: 'AMB-001', read: false, createdAt: new Date(),
  });
  console.log('  requests screen fixtures: 1 pending leave request, 1 unread alert');

  console.log('\nDone. Logins (emulator only):');
  console.log('  admin@ambrits.test / TestAdmin123!');
  console.log('  habiba@ambrits.test / TestEmp123!   (10-min grace)');
  console.log('  alhannan@ambrits.test / TestEmp123! (manager)');
}

main().then(() => process.exit(0)).catch((e) => { console.error(e); process.exit(1); });
