// web/src/modules/hrms/services/hrmsAccountUtils.js
// Classification and normalization engine for Ambrits HRMS accounts.
// Strictly enforces active employees roster vs Institute Owner and System accounts.

/**
 * The Director/owner, Rasshad Ahmed (EMP001). He has two login accounts (EMP001 and EMP001-ALT) that must show as ONE person.
 * Identify him ONLY by explicit identity: employee id, email, auth uid or his exact full name. Never by a name fragment
 * ("Rashad Khan" is someone else) and never by a generic `role === 'admin'` (every future admin would be swallowed).
 */
export const OWNER = Object.freeze({
  employeeId: 'EMP001',
  name: 'RASSHAD AHMED',
  email: 'ambritstrainninginstitute@gmail.com',
  uid: 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2',
  hikvisionId: '1',
  department: 'Administration',
  designation: 'Director & Founder',
  phone: '9515155541',
});
const OWNER_IDS = [OWNER.employeeId, 'EMP001-ALT'];
const OWNER_EMAILS = [OWNER.email, 'ambritstraininghub@gmail.com', 'rashad123@gmail.com'];
const OWNER_UIDS = [OWNER.uid, 'gSiLql452MgtRTIXsYMeZa50RZ13'];
const OWNER_NAMES = ['rasshad ahmed', 'rashad ahmed'];

export function isOwnerAccount(emp) {
  if (!emp) return false;
  const name = (emp.name || emp.displayName || emp.employeeName || emp.userName || '').toLowerCase().trim();
  const email = (emp.email || emp.userEmail || '').toLowerCase().trim();
  const empId = String(emp.employeeId || emp.userId || emp.id || '').toUpperCase().trim();
  return (
    OWNER_IDS.includes(empId) ||
    OWNER_EMAILS.includes(email) ||
    OWNER_NAMES.includes(name) ||
    [emp.id, emp.uid, emp.attendanceUid, emp.authUid].some((v) => OWNER_UIDS.includes(v))
  );
}

// One row for the owner: keep the first owner record, drop his later duplicates. Everyone else is untouched.
export function keepSingleOwner(list) {
  let seen = false;
  return list.filter((e) => {
    if (!isOwnerAccount(e)) return true;
    if (seen) return false;
    seen = true;
    return true;
  });
}

/**
 * Identify if an account represents Rashad Ahmed (Owner/Director) or ambrits (system account).
 * Both must be excluded from employee list, active staff roster, and payroll.
 */
export function isExcludedAccount(emp) {
  if (!emp) return true;
  const name = (emp.name || emp.displayName || emp.employeeName || emp.userName || '').toLowerCase().trim();
  const email = (emp.email || emp.userEmail || '').toLowerCase().trim();
  const empId = (emp.employeeId || emp.userId || emp.id || '').toUpperCase().trim();
  const role = (emp.role || '').toLowerCase().trim();

  // 1. Rasshad Ahmed - Director & Admin (EMP001): included, so his attendance is tracked and he appears in the Employee section
  if (isOwnerAccount(emp)) return false;

  // 2. ambrits - System / automation account (AMB-QZT8, aim12@gmail.com)
  if (
    email === 'aim12@gmail.com' ||
    empId === 'AMB-QZT8' ||
    empId === 'AMB-SYSTEM' ||
    name === 'ambrits' ||
    name === 'ambrits qzt8' ||
    name === 'ambrits amb-qzt8' ||
    name.includes('ambrits training')
  ) {
    return true;
  }

  // 3. Generic system/admin seeds.
  if (
    name === 'seed admin' ||
    name === 'admin system' ||
    name === 'system admin' ||
    email.includes('seed_admin') ||
    email.endsWith('@system.internal') ||
    email.endsWith('@system.local') ||
    role === 'super_admin' ||
    (role === 'admin' && empId !== 'EMP001')
  ) {
    return true;
  }

  return false;
}

/**
 * Exclude Director / Owner accounts from faculty/staff salary payroll processing
 */
export function isExcludedFromPayroll(emp) {
  if (!emp) return true;
  const name = (emp.name || emp.displayName || emp.employeeName || '').toLowerCase().trim();
  const email = (emp.email || emp.userEmail || '').toLowerCase().trim();
  const empId = (emp.employeeId || emp.userId || emp.id || '').toUpperCase().trim();
  const role = (emp.role || '').toLowerCase().trim();

  return (
    isOwnerAccount(emp) ||
    role === 'owner' ||
    role === 'director'
  );
}

/**
 * TRANSITIONAL identity seed for the five staff who pre-date canonical
 * identity fields being stored on their hrms_employees docs.
 *
 * This exists ONLY to bridge records that have not yet been backfilled by
 * scripts/backfill_employee_identity.cjs. Stored values always win over a
 * seed entry, so once every employee doc carries its own canonical
 * employeeId/hikvisionId/department this table can be deleted outright.
 *
 * Do NOT add new hires here — provisioning assigns their identity fields at
 * creation time, which is what makes the system work without code changes.
 */
export const LEGACY_IDENTITY_SEED = [
  {
    // Canonical id migrated 2026-09-22: 'AMB-01' and Habiba's 'AMB-001' are the
    // same number once leading zeros are stripped, which is exactly the
    // collision the guards elsewhere in this file exist to paper over. The
    // attendance pipeline had already independently settled on 'AMB-002' for
    // him (HikvisionAutoProvisioningService), so hrms_employees, hrms_payroll,
    // leaveRequests, hrms_appraisals and hrms_expenses_outbox were migrated to
    // match it. 'AMB-01' stays as a recognized alias — it's his id on the
    // AIMS side, which this app never writes to.
    employeeId: 'AMB-002', name: 'AL Hannan', email: 'alhannan@ambrits.com', salaryDay: 19,
    department: 'Student Counseling & Admissions', designation: 'Counselor / Admissions',
    hikvisionId: '3',
    match: { names: ['hannan'], emails: ['alhannan'], ids: ['AMB-002', 'AMB-01', 'AMB-02', 'AMB-2'] },
  },
  {
    employeeId: 'AMB-001', name: 'Habiba', email: 'habiba@ambrits.com',
    department: 'Academic Faculty & Counseling', designation: 'Senior Counselor & Faculty Lead',
    hikvisionId: '2',
    match: { names: ['habiba'], emails: ['habiba'], ids: ['AMB-001', 'AMB-QRGM'] },
  },
  {
    employeeId: 'AMB-003', name: 'Safa Mahveen', email: 'safa@ambrits.com',
    department: 'Academic Faculty', designation: 'Faculty Trainer',
    hikvisionId: '4',
    match: { names: ['safa'], emails: ['safa'], ids: ['AMB-M4QR', 'AMB-003', 'AMB-03'] },
  },
  {
    employeeId: 'AMB-005', name: 'Sabita', email: 'sabita@ambrits.com', salaryDay: 6,
    department: 'Campus Operations', designation: 'Campus Facilities & Support',
    hikvisionId: '6',
    match: { names: ['sabita'], emails: ['sabita'], ids: ['AMB-005', 'AMB-05'] },
  },
  {
    employeeId: 'AMB-004', name: 'SYID', email: 'syid@ambrits.com', salaryDay: 15,
    department: 'Overseas & PTE Faculty', designation: 'Overseas Specialist',
    hikvisionId: '5',
    match: { names: ['syid', 'syed'], emails: ['syid'], ids: ['AMB-004', 'AMB-04'] },
  },
];

function findLegacySeed(nameLower, emailLower, empIdUpper) {
  return LEGACY_IDENTITY_SEED.find(({ match }) =>
    match.ids.includes(empIdUpper) ||
    match.emails.some((e) => emailLower.includes(e)) ||
    match.names.some((n) => nameLower.includes(n))
  ) || null;
}

/**
 * Resolve any record (attendance punch, AIMS user, HRMS employee) to a single
 * canonical employeeId so two records for the same person compare equal.
 *
 * Exact identity keys first; the legacy seed only covers staff whose records
 * pre-date canonical ids being stored. Returns '' when identity is unknown,
 * which callers must treat as "no match" rather than guessing.
 */
export function resolveCanonicalEmployeeId(record) {
  if (!record) return '';
  if (record.identityBackfilled && record.employeeId) {
    return String(record.employeeId).toUpperCase().trim();
  }

  const candidateIds = [record.employeeId, record.rawEmployeeId, record.userId, record.id]
    .map((v) => String(v || '').toUpperCase().trim())
    .filter(Boolean);
  const email = String(record.email || record.userEmail || '').toLowerCase().trim();
  const name = String(record.name || record.employeeName || record.displayName || '').toLowerCase().trim();
  const hikvisionId = String(record.hikvisionId || '').trim();

  const seed = LEGACY_IDENTITY_SEED.find(({ match, hikvisionId: seedHik }) =>
    candidateIds.some((id) => match.ids.includes(id)) ||
    (hikvisionId && hikvisionId === seedHik) ||
    (email && match.emails.some((e) => email.includes(e))) ||
    (name && match.names.some((n) => name === n || name.startsWith(`${n} `) || name.endsWith(` ${n}`)))
  );
  if (seed) return seed.employeeId.toUpperCase();

  return candidateIds[0] || '';
}

export const DEFAULT_SALARY_DAY = 10;

/**
 * Salary cycle cutoff day for an employee whose own record doesn't specify one.
 * Falls back to the legacy seed for not-yet-backfilled staff, else the default.
 */
export function resolveLegacySalaryDay(employeeId) {
  const seed = LEGACY_IDENTITY_SEED.find(
    ({ employeeId: id, match }) =>
      id === employeeId || match.ids.includes(String(employeeId || '').toUpperCase())
  );
  return seed?.salaryDay || DEFAULT_SALARY_DAY;
}

function normalizeDepartmentName(department) {
  if (!department) return department;
  const d = department.toLowerCase();
  if (d.includes('counsel') || d.includes('admiss')) return 'Student Counseling & Admissions';
  if (d.includes('pte') || d.includes('overseas')) return 'Overseas & PTE Faculty';
  if (d.includes('maid') || d.includes('facility') || d.includes('operations')) return 'Campus Operations';
  if (d.includes('trainer') || d.includes('academic') || d.includes('faculty')) return 'Academic Faculty';
  return department;
}

/**
 * Standardize employee details, employeeId, and department.
 * Works for any employee: stored canonical fields are used as-is, and the
 * legacy seed only fills gaps for not-yet-backfilled records.
 */
export function normalizeEmployeeData(emp) {
  if (!emp) return {};
  const nameLower = (emp.name || emp.displayName || emp.employeeName || '').toLowerCase().trim();
  const emailLower = (emp.email || emp.userEmail || '').toLowerCase().trim();
  const empIdUpper = (emp.employeeId || emp.userId || emp.id || '').toUpperCase().trim();

  // A record that already carries its own canonical identity needs no seed.
  const seed = emp.identityBackfilled ? null : findLegacySeed(nameLower, emailLower, empIdUpper);

  const name = emp.name || emp.displayName || seed?.name || 'Faculty Member';
  const employeeId = emp.employeeId || seed?.employeeId || emp.id;
  const email = (emp.email || emp.userEmail || seed?.email || '').trim().toLowerCase();
  const department = normalizeDepartmentName(emp.department || seed?.department);
  const designation = emp.designation || emp.jobTitle || emp.role || seed?.designation || 'Faculty Trainer';
  const role = emp.jobTitle || emp.role || emp.designation || seed?.designation || 'Faculty Trainer';

  let hikvisionId = (emp.hikvisionId && String(emp.hikvisionId).length <= 5) ? String(emp.hikvisionId) : '';
  if (!hikvisionId && seed?.hikvisionId) {
    hikvisionId = seed.hikvisionId;
    emp.hikvisionId = seed.hikvisionId;
  }

  return { name, employeeId, department, role, designation, email, hikvisionId };
}

/**
 * Universal multi-signal employee matcher for existing and future staff.
 * Matches records across Attendance Firestore, AIMS Firestore, and HRMS Overrides.
 * MAANG standard: Multi-pass deterministic identity resolution.
 */
export function areEmployeesSamePerson(empA, empB, overridesMap = {}) {
  if (!empA || !empB) return false;
  if (empA === empB) return true;

  // Direct Firestore UID match
  if (empA.id && empB.id && empA.id === empB.id) return true;
  if (empA.uid && empB.uid && empA.uid === empB.uid) return true;

  // Check explicit XRef bindings in overrides (hrms_employees)
  const ovA = overridesMap[empA.id] || overridesMap[empA.employeeId] || {};
  const ovB = overridesMap[empB.id] || overridesMap[empB.employeeId] || {};
  if (ovA.aimsUid && (ovA.aimsUid === empB.id || ovA.aimsUid === empB.uid)) return true;
  if (ovB.aimsUid && (ovB.aimsUid === empA.id || ovB.aimsUid === empA.uid)) return true;
  if (ovA.attendanceUid && (ovA.attendanceUid === empB.id || ovA.attendanceUid === empB.uid)) return true;
  if (ovB.attendanceUid && (ovB.attendanceUid === empA.id || ovB.attendanceUid === empA.uid)) return true;

  // Normalize fields
  const normA = normalizeEmployeeData(empA);
  const normB = normalizeEmployeeData(empB);

  // Rasshad Ahmed / Admin canonical deduplication across multiple accounts/emails
  const isRashadA = (empA.employeeId === 'EMP001' || empA.employeeId === 'EMP001-ALT' || empA.id === 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2' || empA.id === 'gSiLql452MgtRTIXsYMeZa50RZ13' || (normA.name || '').toLowerCase().includes('rashad') || (normA.name || '').toLowerCase().includes('rasshad') || (normA.email || '').includes('ambritstrainninginstitute') || (normA.email || '').includes('rashad123'));
  const isRashadB = (empB.employeeId === 'EMP001' || empB.employeeId === 'EMP001-ALT' || empB.id === 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2' || empB.id === 'gSiLql452MgtRTIXsYMeZa50RZ13' || (normB.name || '').toLowerCase().includes('rashad') || (normB.name || '').toLowerCase().includes('rasshad') || (normB.email || '').includes('ambritstrainninginstitute') || (normB.email || '').includes('rashad123'));
  if (isRashadA && isRashadB) return true;

  // 1. Matched by canonical or raw employeeId
  const idA = (normA.employeeId || empA.employeeId || empA.rawEmployeeId || '').toUpperCase().trim();
  const idB = (normB.employeeId || empB.employeeId || empB.rawEmployeeId || '').toUpperCase().trim();
  if (idA && idB && !idA.startsWith('EMP_') && !idB.startsWith('EMP_')) {
    if (idA === idB) return true;
    // Canonical format: AMB-01 == AMB-001 == AMB-1 ONLY if name doesn't conflict
    const cleanNumA = idA.replace(/^AMB-?0*/i, '');
    const cleanNumB = idB.replace(/^AMB-?0*/i, '');
    if (cleanNumA && cleanNumB && cleanNumA === cleanNumB) {
      const nameA = (normA.name || empA.name || '').toLowerCase().trim();
      const nameB = (normB.name || empB.name || '').toLowerCase().trim();
      if (!nameA || !nameB || nameA === nameB || nameA.includes(nameB) || nameB.includes(nameA)) {
        return true;
      }
    }
  }

  // 2. Exact email match (case-insensitive)
  const emailA = (empA.email || normA.email || '').toLowerCase().trim();
  const emailB = (empB.email || normB.email || '').toLowerCase().trim();
  if (emailA && emailB && emailA === emailB) return true;

  // 3. User prefix email match on ambrits domain (e.g. habiba22@ambrits.com <-> habiba@ambrits.com)
  if (emailA && emailB) {
    const [userA, domA] = emailA.split('@');
    const [userB, domB] = emailB.split('@');
    if (domA === 'ambrits.com' && domB === 'ambrits.com') {
      const cleanUserA = userA.replace(/\d+/g, '');
      const cleanUserB = userB.replace(/\d+/g, '');
      if (cleanUserA && cleanUserB && cleanUserA === cleanUserB) return true;
    }
  }

  // 4. Normalized Full Name Match
  const nameA = (normA.name || empA.name || empA.displayName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const nameB = (normB.name || empB.name || empB.displayName || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (nameA && nameB && nameA.length >= 3 && nameB.length >= 3) {
    if (nameA === nameB) return true;
    if (nameA.includes(nameB) || nameB.includes(nameA)) {
      // Confirmed if department or email username shares roots
      if (
        (normA.department && normB.department && normA.department === normB.department) ||
        (emailA && emailB && emailA.slice(0, 3) === emailB.slice(0, 3))
      ) {
        return true;
      }
    }
  }

  return false;
}

// Pre-computed canonical alias dictionary for active Ambrits faculty
const KNOWN_FACULTY_ALIASES = [
  {
    key: 'alhannan',
    ids: ['AMB-01', 'AMB-002', 'AMB-02', 'AMB-2', 'emp-hannan', 'emp_3', 'BDHWmaB6bKhtQJLRyMid4DJiwgn2', 'bl8mMKOiOcapZn40zCJcjVJ61iI2', '101'],
    hikvisionIds: ['3'],
    names: ['al hannan', 'alhannan', 'hannan'],
    emails: ['alhannan@ambrits.com', 'alhannan2327@gmail.com']
  },
  {
    key: 'habiba',
    ids: ['AMB-001', 'AMB-QRGM', 'emp-habiba', 'emp_2', 'juuJlyDdd2RFh18q8mfNBnCk8H63', 'qrgmT9wSnbMz65TVSkxLErJ25vr1', '102'],
    hikvisionIds: ['2'],
    names: ['habiba', 'habiba sultana', 'habiba tariq'],
    emails: ['habiba@ambrits.com', 'habiba22@ambrits.com']
  },
  {
    key: 'safa',
    ids: ['AMB-003', 'AMB-03', 'AMB-3', 'AMB-M4QR', 'emp-safa', 'emp_4', 'pSdrBo4NowNiBlhgMoGLSw2DFHm1', 'M4QrPPPRGbcm4Amxi2HIICtHL5n2', '103'],
    hikvisionIds: ['4'],
    names: ['safa', 'safa mahveen', 'safamahveen'],
    emails: ['safa@ambrits.com']
  },
  {
    key: 'syid',
    ids: ['AMB-004', 'AMB-04', 'AMB-4', 'emp-syid', 'emp_5', 'bDLyxizJcienCUwhQ4w6DwfvgsY2', '104'],
    hikvisionIds: ['5'],
    names: ['syid', 'syed'],
    emails: ['syid@ambrits.com']
  },
  {
    key: 'sabita',
    ids: ['AMB-005', 'AMB-05', 'AMB-5', 'emp-sabita', 'emp_6', 'qZDutFIlk8dGs7s6hERU7F5X6hd2', '105'],
    hikvisionIds: ['6'],
    names: ['sabita'],
    emails: ['sabita@ambrits.com']
  },
  {
    key: 'rasshad',
    ids: ['EMP001', 'EMP-001', 'EMP001-ALT', 'hVQmxGvDlLSX6QkVJ9zvlcxdqez2', 'gSiLql452MgtRTIXsYMeZa50RZ13', '1'],
    hikvisionIds: ['1'],
    names: ['rasshad ahmed', 'rashad ahmed', 'rasshad', 'rashad'],
    emails: ['ambritstrainninginstitute@gmail.com', 'admin@ambrits.com']
  }
];

/**
 * The ids an employee's own records are filed under, for an employee-scoped
 * Firestore query: the business employeeId (web) and the auth uid (the mobile
 * app files leave under the uid). Deliberately NOT getEmployeeIdentityTokens —
 * names and emails are not ids, and the security rules reject any `in` value
 * that is not provably the caller's own.
 */
/** Recipient id for notifications addressed to the HR team, not one person. */
// Local yyyy-MM-dd. toISOString() is UTC: local midnight in IST (UTC+5:30) is still the PREVIOUS day there.
export const localDateKey = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

// ── Separation ────────────────────────────────────────────────────────────────────────────────────────────────────────
// Effective-dated: a person is gone FROM their separation date, not from the click. Someone serving notice (or with a
// future-dated exit) is still working, so they stay on the roster, in attendance and in the dashboards until that day.
const SEPARATED_STATUSES = ['Separated', 'Relieved', 'Absconded'];

export function isSeparatedEmployee(emp, today = localDateKey(new Date())) {
  if (!emp) return false;
  const gone = SEPARATED_STATUSES.includes(emp.status) || Boolean(emp.separatedAt);
  if (!gone) return false;
  if (emp.status === 'Separated' && emp.separationDate && String(emp.separationDate) > today) return false;
  return true;
}

// "Not on the team": what every roster, dashboard and attendance list must skip. (Withdrawn = an auto-created employee
// undone when a hire was dragged back in the ATS.)
export const isInactiveEmployee = (emp, today) => !emp || emp.status === 'Withdrawn' || isSeparatedEmployee(emp, today);

// The status written when HR separates someone. Serving notice is NOT separation: it keeps the existing "Notice Period"
// status (the person still works), so they do not vanish from attendance while still coming in.
export const separationStatusFor = (category) => {
  if (category === 'Absconded / Did Not Report') return 'Absconded';
  if (category === 'On Notice Period') return 'Notice Period';
  return 'Separated';
};

/**
 * Does this attendance record belong to this employee? Exact identity keys only: the only matches that
 * stay safe as headcount grows. Substring name matching is deliberately absent, it silently misattributes
 * attendance once two staff share a name fragment. One rule, used by payroll and the AMS push so the
 * two cannot disagree about whose punch it is.
 */
export function recordMatchesEmployee(emp, r) {
  const rEid = (r.employeeId || r.empId || '').toUpperCase().trim();
  const rUid = (r.userId || r.id || '').trim();
  const rEmail = (r.userEmail || r.email || '').toLowerCase().trim();
  const rName = (r.employeeName || r.name || '').toLowerCase().trim();

  const eEid = (emp.employeeId || emp.rawEmployeeId || '').toUpperCase().trim();
  const eRawEid = (emp.rawEmployeeId || '').toUpperCase().trim();
  const eId = (emp.id || emp.attendanceUid || '').trim();
  const eEmail = (emp.email || '').toLowerCase().trim();
  const eName = (emp.name || '').toLowerCase().trim();

  if (rEid && (rEid === eEid || rEid === eRawEid || rEid === eId)) return true;
  if (rUid && (rUid === eId || rUid === eEid || rUid === eRawEid || (emp.attendanceUid && rUid === emp.attendanceUid))) return true;
  const rHik = r.hikvisionId !== undefined && r.hikvisionId !== null ? String(r.hikvisionId) : (r.hik !== undefined && r.hik !== null ? String(r.hik) : '');
  const eHik = emp.hikvisionId !== undefined && emp.hikvisionId !== null ? String(emp.hikvisionId) : '';
  if (rHik && eHik && rHik === eHik) return true;
  if (rEmail && eEmail && rEmail === eEmail) return true;
  if (rName && eName && rName === eName) return true;

  // Canonical-id resolution covers records that pre-date stored identity fields.
  const rCanonical = resolveCanonicalEmployeeId(r);
  const eCanonical = resolveCanonicalEmployeeId(emp);
  return Boolean(rCanonical && eCanonical && rCanonical === eCanonical);
}

export const HR_INBOX = 'HR';

export const ownIds = (emp) =>
  [...new Set([emp?.employeeId, emp?.uid, emp?.authUid].filter(Boolean))];

/**
 * Universal token extractor for any employee (active faculty or dynamic future hire).
 * Produces an idSet and nameTokens set for O(1) attendance record matching.
 */
export function getEmployeeIdentityTokens(empOrId) {
  const idSet = new Set();
  const nameTokens = new Set();
  const emailSet = new Set();

  if (!empOrId) return { idSet, nameTokens, emailSet, matchesRecord: () => false };

  const isObj = typeof empOrId === 'object' && empOrId !== null;
  const rawId = isObj ? (empOrId.id || empOrId.uid || empOrId.rawId || empOrId.attendanceUid || empOrId.aimsUid) : String(empOrId);
  const rawEmpId = isObj ? (empOrId.employeeId || empOrId.rawEmployeeId) : String(empOrId);
  const rawName = isObj ? (empOrId.name || empOrId.displayName || empOrId.employeeName || '') : '';
  const rawEmail = isObj ? (empOrId.email || empOrId.aimsEmail || empOrId.userEmail || '') : '';
  const rawHik = isObj ? String(empOrId.hikvisionId || '') : '';

  const isTargetHannan = rawName.toLowerCase().includes('hannan') || rawEmail.toLowerCase().includes('alhannan') || rawEmpId === 'AMB-01' || rawEmpId === 'AMB-002' || rawEmpId === 'AMB-02' || rawId === 'BDHWmaB6bKhtQJLRyMid4DJiwgn2';
  const isTargetHabiba = rawName.toLowerCase().includes('habiba') || rawEmail.toLowerCase().includes('habiba') || rawEmpId === 'AMB-001' || rawEmpId === 'AMB-QRGM' || rawId === 'juuJlyDdd2RFh18q8mfNBnCk8H63';

  [rawId, rawEmpId, rawHik].forEach(val => {
    if (val && typeof val === 'string' && val.trim()) {
      // Guard: Hannan canonical EID from AIMS is 'AMB-01'. Never expand to Habiba's AMB-001!
      if (isTargetHannan && (val.toUpperCase() === 'AMB-01' || val.toUpperCase() === 'AMB-1' || val.toUpperCase() === 'AMB-002')) {
        idSet.add('AMB-01');
        idSet.add('AMB-002');
        idSet.add('AMB-02');
        idSet.add('AMB-2');
        return;
      }
      idSet.add(val.trim());
      idSet.add(val.trim().toUpperCase());
      idSet.add(val.trim().toLowerCase());
    }
  });

  if (rawEmail && typeof rawEmail === 'string' && rawEmail.trim()) {
    const em = rawEmail.trim().toLowerCase();
    emailSet.add(em);
    idSet.add(em);
  }

  if (rawName && typeof rawName === 'string' && rawName.trim()) {
    const n = rawName.trim().toLowerCase();
    nameTokens.add(n);
    nameTokens.add(n.replace(/[^a-z0-9]/g, ''));
    const firstWord = n.split(/\s+/)[0];
    if (firstWord && firstWord.length >= 2) nameTokens.add(firstWord);
  }

  // Canonical AMB-XXX numeric expansion: AMB-003 -> AMB-03, AMB-3 (DO NOT add bare numbers to avoid Hikvision ID collision)
  [rawId, rawEmpId].forEach(val => {
    if (!val) return;
    const match = String(val).match(/^AMB-?0*(\d+)/i);
    if (match && match[1]) {
      const num = match[1];
      // CRITICAL GUARD: If employee is Al Hannan, 'AMB-01' is his AIMS EID.
      // NEVER expand 'AMB-01' into 'AMB-001' (which belongs to Habiba!)
      if (num === '1' && isTargetHannan) {
        idSet.add('AMB-01');
        idSet.add('AMB-002');
        idSet.add('AMB-02');
        idSet.add('AMB-2');
        return;
      }
      idSet.add(`AMB-00${num}`);
      idSet.add(`AMB-0${num}`);
      idSet.add(`AMB-${num}`);
    }
  });

  // Check known faculty aliases to add complete cross-system bindings
  let matchedAlias = null;

  // PRIORITY 1: Match by Email or Name first (deterministic identity)
  for (const alias of KNOWN_FACULTY_ALIASES) {
    if (rawEmail && alias.emails.some(em => rawEmail.toLowerCase().includes(em.toLowerCase()) || em.toLowerCase().includes(rawEmail.toLowerCase()))) {
      matchedAlias = alias;
      break;
    }
    if (rawName) {
      const cleanRaw = rawName.toLowerCase().replace(/[^a-z]/g, '');
      if (alias.names.some(aname => {
        const cleanA = aname.replace(/[^a-z]/g, '');
        return cleanRaw.includes(cleanA) || cleanA.includes(cleanRaw);
      })) {
        matchedAlias = alias;
        break;
      }
    }
  }

  // PRIORITY 2: Match by exact specific ID/UID if no name/email match
  if (!matchedAlias) {
    for (const alias of KNOWN_FACULTY_ALIASES) {
      for (const aid of alias.ids) {
        if (idSet.has(aid) || idSet.has(aid.toUpperCase()) || idSet.has(aid.toLowerCase())) {
          matchedAlias = alias;
          break;
        }
      }
      if (matchedAlias) break;
    }
  }

  // PRIORITY 3: Match by Hikvision ID if provided
  if (!matchedAlias && rawHik) {
    matchedAlias = KNOWN_FACULTY_ALIASES.find(a => a.hikvisionIds && a.hikvisionIds.includes(String(rawHik)));
  }

  if (matchedAlias) {
    matchedAlias.ids.forEach(aid => {
      idSet.add(aid);
      idSet.add(aid.toUpperCase());
      idSet.add(aid.toLowerCase());
    });
    if (matchedAlias.hikvisionIds) {
      matchedAlias.hikvisionIds.forEach(hid => idSet.add(hid));
    }
    matchedAlias.names.forEach(aname => {
      nameTokens.add(aname);
      nameTokens.add(aname.replace(/[^a-z0-9]/g, ''));
    });
    matchedAlias.emails.forEach(aemail => {
      emailSet.add(aemail);
      idSet.add(aemail);
    });
  }

  const matchesRecord = (record) => {
    if (!record) return false;
    const recId = record.id;
    const recDocId = record.docId;
    const recEmpId = record.employeeId || record.empId;
    const recUserId = record.userId;
    const recHik = record.hikvisionId !== undefined && record.hikvisionId !== null ? String(record.hikvisionId) : (record.hik !== undefined && record.hik !== null ? String(record.hik) : '');
    const recEmail = (record.userEmail || record.email || '').trim().toLowerCase();
    const recName = (record.employeeName || record.userName || record.name || '').trim().toLowerCase();

    // STRICT IDENTITY PARTITION: Prevent Hannan <-> Habiba crossover
    if (isTargetHannan) {
      if (
        recName.includes('habiba') ||
        recEmail.includes('habiba') ||
        recEmpId === 'AMB-001' ||
        recEmpId === 'AMB-QRGM' ||
        recUserId === 'juuJlyDdd2RFh18q8mfNBnCk8H63' ||
        recId === 'juuJlyDdd2RFh18q8mfNBnCk8H63' ||
        recHik === '2'
      ) {
        return false;
      }
    }

    if (isTargetHabiba) {
      if (
        recName.includes('hannan') ||
        recEmail.includes('alhannan') ||
        recEmpId === 'AMB-01' ||
        recEmpId === 'AMB-002' ||
        recEmpId === 'AMB-02' ||
        recUserId === 'BDHWmaB6bKhtQJLRyMid4DJiwgn2' ||
        recId === 'BDHWmaB6bKhtQJLRyMid4DJiwgn2' ||
        recHik === '3'
      ) {
        return false;
      }
    }

    // 1. Direct ID / UID / Hikvision ID check
    if (
      (recId && idSet.has(recId)) ||
      (recDocId && idSet.has(recDocId)) ||
      (recEmpId && (idSet.has(recEmpId) || idSet.has(recEmpId.toUpperCase()) || idSet.has(recEmpId.toLowerCase()))) ||
      (recUserId && idSet.has(recUserId)) ||
      (recHik && idSet.has(recHik)) ||
      (recEmail && idSet.has(recEmail))
    ) {
      return true;
    }

    // 2. Name token matching
    if (recName) {
      const cleanRec = recName.replace(/[^a-z0-9]/g, '');
      const recFirst = recName.split(/\s+/)[0];
      if (nameTokens.has(recName) || (cleanRec && nameTokens.has(cleanRec))) return true;
      if (recFirst && recFirst.length >= 3 && nameTokens.has(recFirst)) return true;

      for (const t of nameTokens) {
        if (t.length >= 3 && (recName.includes(t) || t.includes(recName))) {
          return true;
        }
      }
    }

    return false;
  };

  return { idSet, nameTokens, emailSet, matchesRecord };
}

/**
 * Single source of truth for "is this employee present / late / left / on
 * leave / absent right now" — used by the Attendance page, HR Dashboard,
 * and Executive Dashboard so all three always agree. Checkout always wins:
 * an employee who has already clocked out is 'left', never 'late' or
 * 'present', regardless of how their check-in was tagged.
 *
 * @param {object|null} record - today's attendance record for this employee (or null/undefined if none)
 * @param {boolean} hasApprovedLeaveToday
 * @returns {'left'|'on_leave'|'late'|'present'|'absent'}
 */
export function computeAttendanceState(record, hasApprovedLeaveToday) {
  if (hasApprovedLeaveToday) return 'on_leave';
  if (!record) return 'absent';

  const isOut = Boolean(record.checkOutTime || record.checkOutTimeMs || record.outTimeStr);
  if (isOut) return 'left';

  const rawStatus = (record.status || record.state || '').toLowerCase();
  if (rawStatus === 'late') return 'late';

  const rawWork = (record.workStatus || '').toLowerCase();
  const hasCheckIn = Boolean(record.checkInTime || record.checkInTimeMs || record.inTime || record.checkIn);
  if (rawStatus === 'present' || rawWork === 'working' || rawWork === 'client_visit' || rawWork === 'on_break' || hasCheckIn) {
    return 'present';
  }

  return 'absent';
}

// ── MAANG Safety Invariant: Absolute Prohibited Write Collections ──────────
export const FORBIDDEN_WRITE_COLLECTIONS = ['users', 'attendance', 'config', 'expenses', 'reports', 'settings'];

export const ALLOWED_WRITE_COLLECTIONS = new Set([
  'hrms_employees',
  'hrms_payroll',
  'hrms_candidates',
  'hrms_assets',
  'hrms_settings',
  'hrms_audit_logs',
  'hrms_audit_log',
  'hrms_expenses_outbox',
  'hrms_onboarding',
  'hrms_offboarding',
  'hrms_documents',
  'hrms_interviews',
  'hrms_expenses',
  'hrms_performance_goals',
  'hrms_appraisals',
  'hrms_helpdesk',
  'leaveRequests',
  'hrms_leave_requests',
]);

export function assertSafeWriteTarget(collectionName) {
  const normalized = (collectionName || '').toLowerCase().trim();
  if (
    FORBIDDEN_WRITE_COLLECTIONS.includes(normalized) ||
    normalized.startsWith('attendance/') ||
    normalized.startsWith('users/') ||
    normalized.startsWith('config/') ||
    normalized.startsWith('expenses/')
  ) {
    throw new Error(`[CRITICAL SECURITY VIOLATION] Target collection '${collectionName}' is strictly protected. Client production data cannot be written directly. Direct all writes to 'hrms_*' namespaces.`);
  }

  const baseCol = normalized.split('/')[0];
  if (!ALLOWED_WRITE_COLLECTIONS.has(baseCol) && !baseCol.startsWith('hrms_')) {
    throw new Error(`[CRITICAL SECURITY VIOLATION] Target collection '${collectionName}' is not in approved HRMS write allowlist.`);
  }
}

/**
 * Layers an hrms_employees record over the users/ record for the same person.
 * The record in hrms_employees wins for HR fields, but NOT for workSchedule: that
 * is written to users/{uid} by the schedule editor and is what the Attendance app
 * reads too. The same goes for allowWFH: the Attendance app decides whether to show "WFH Check In" from users/{uid}.allowWFH, so
 * the HRMS screens must show that value, not an old copy in hrms_employees. A stale copy of it in hrms_employees (saved by an earlier assign-shift
 * or profile edit that spread the whole employee) would otherwise overwrite every
 * schedule change, so the saved grace period and timings never showed up.
 */
export function layerHrmsOverride(base, hrmsRecord) {
  const merged = { ...base, ...hrmsRecord };
  if (base && base.workSchedule) merged.workSchedule = base.workSchedule;
  if (base && typeof base.allowWFH === 'boolean') merged.allowWFH = base.allowWFH;
  return merged;
}
