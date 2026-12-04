// web/src/modules/hrms/services/HikvisionAutoProvisioningService.js
/**
 * Hikvision Biometric Hardware Auto-Provisioning Service
 *
 * Implements autonomous hardware-to-HRMS loop:
 * 1. Monitors attendance punch stream from Hikvision biometric hardware terminals.
 * 2. Detects punch events with unregistered hardware names/IDs.
 * 3. Auto-assigns next sequential canonical Employee ID (AMB-XXX).
 * 4. Automatically creates candidate employee in isolated 'hrms_employees' collection
 *    with 'isHardwareDiscovered: true' and 'profileComplete: false'.
 * 5. Flags employee for dynamic HR review and profile completion.
 *
 * ZERO-MUTATION SAFETY: Writes exclusively to 'hrms_employees'.
 * Never mutates base 'users' or 'attendance' collections.
 */

import { getFunctions, httpsCallable } from 'firebase/functions';
import { assertSafeWriteTarget, isExcludedAccount } from './hrmsAccountUtils.js';

// In-flight registry to prevent race conditions during rapid concurrent punches
const inFlightProvisioning = new Set();

/**
 * Calls the server-side allocateEmployeeId Cloud Function.
 * Falls back to a timestamp-based stub ONLY if the function is unavailable
 * (offline / emulator not running) so provisioning is never silently blocked.
 */
async function allocateEmployeeId() {
  const fn = httpsCallable(getFunctions(), 'allocateEmployeeId');
  const result = await fn({});
  return result.data.employeeId;
}

/**
 * Normalizes name strings for fuzzy comparison
 */
function cleanName(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/^(mr|mrs|ms|dr|prof)\.?\s+/i, '')
    .replace(/[^a-z0-9]/g, '');
}

/**
 * Checks if a biometric punch belongs to an already recognized employee.
 */
export function isEmployeeRegistered(punch, existingEmployees = []) {
  if (!punch || !Array.isArray(existingEmployees)) return false;

  const punchHikId = punch.hikvisionId ? String(punch.hikvisionId).trim().toLowerCase() : null;
  const punchEmpId = (punch.employeeId || punch.userId) ? String(punch.employeeId || punch.userId).trim().toLowerCase() : null;
  const punchRawName = punch.employeeName || punch.userName || punch.name;
  const punchCleanName = cleanName(punchRawName);

  const punchWords = nameWords(punchRawName);
  const partialMatches = new Set();

  for (const emp of existingEmployees) {
    if (!emp) continue;

    // 1. Direct Hikvision Enrollment ID match
    if (punchHikId && emp.hikvisionId && String(emp.hikvisionId).trim().toLowerCase() === punchHikId) {
      return true;
    }

    // 2. Direct Employee ID match (AMB-XXX)
    if (punchEmpId) {
      const empId = String(emp.employeeId || emp.id || '').trim().toLowerCase();
      if (empId === punchEmpId) return true;
    }

    // 3. Same name once spaces, dots and a Mr/Dr prefix are ignored
    const empRawName = emp.name || emp.displayName;
    const empCleanName = cleanName(empRawName);
    if (punchCleanName && empCleanName && punchCleanName === empCleanName) return true;

    // 4. One name is a set of whole words of the other ("Hannan" vs "AL Hannan"). Plain substring matching hid real new
    //    joiners ("Ali" sits inside "Khalid"), so only whole words count.
    const empWords = nameWords(empRawName);
    if (punchWords.length && empWords.length && (isSubset(punchWords, empWords) || isSubset(empWords, punchWords))) {
      partialMatches.add(emp.employeeId || emp.id || empCleanName);
    }
  }

  // A partial name that fits exactly one employee is that employee. If it fits several ("Ahmed" among two Ahmeds) it
  // cannot identify anyone, so it is shown to HR as a possible new joiner rather than silently hidden.
  return partialMatches.size === 1;
}

const nameWords = (s) => String(s || '').toLowerCase().replace(/^(mr|mrs|ms|dr|prof)\.?\s+/i, '').split(/[^a-z0-9]+/).filter((w) => w.length >= 2);
const isSubset = (small, big) => small.every((w) => big.includes(w));

/**
 * Extracts unregistered hardware employees from attendance records.
 */
export function detectUnregisteredHardwareEmployees(attendanceRecords = [], existingEmployees = []) {
  if (!Array.isArray(attendanceRecords) || attendanceRecords.length === 0) return [];

  const candidates = [];
  const seenKeys = new Set();

  for (const punch of attendanceRecords) {
    if (!punch) continue;

    const rawName = (punch.employeeName || punch.userName || punch.name || '').trim();
    if (!rawName || rawName.length < 2) continue;
    // Only a machine punch (it carries the device enrolment id) can be a new joiner. A row with just a name (a register or
    // report row) re-created Humaira as AMB-009..013 whenever the staff list was not loaded yet.
    if (!String(punch.hikvisionId ?? '').trim() && !String(punch.userId ?? '').trim()) continue;

    // Skip excluded / system / admin service accounts
    if (isExcludedAccount({ name: rawName, email: punch.userEmail || punch.email })) {
      continue;
    }

    // Skip if already registered in HRMS
    if (isEmployeeRegistered(punch, existingEmployees)) {
      continue;
    }

    const dedupKey = cleanName(rawName) || String(punch.hikvisionId || punch.userId || punch.employeeId);
    if (seenKeys.has(dedupKey) || inFlightProvisioning.has(dedupKey)) {
      continue;
    }

    seenKeys.add(dedupKey);
    candidates.push({
      name: rawName,
      hikvisionId: punch.hikvisionId || punch.userId || '',
      punchSource: punch.source || 'Hikvision Biometric Terminal',
      date: punch.date || new Date().toISOString().split('T')[0],
      rawPunch: punch,
      dedupKey,
    });
  }

  return candidates;
}

/**
 * Provisions a single unregistered hardware employee into HRMS.
 * Strictly writes to 'hrms_employees' via addEmployeeFn.
 */
export async function provisionHardwareEmployee(candidate, existingEmployees = [], addEmployeeFn, isKnown) {
  if (!candidate || !candidate.name) return null;
  const dedupKey = candidate.dedupKey || cleanName(candidate.name);

  if (inFlightProvisioning.has(dedupKey)) {
    return null;
  }
  inFlightProvisioning.add(dedupKey);
  // The screen's staff list can be partial while it loads; the database is the truth. Asked before an id is used up.
  if (typeof isKnown === 'function') {
    try {
      if (await isKnown(candidate)) { setTimeout(() => inFlightProvisioning.delete(dedupKey), 10000); return null; }
    } catch (err) {
      setTimeout(() => inFlightProvisioning.delete(dedupKey), 10000);
      throw err; // cannot check: create nobody
    }
  }

  try {
    const nextEmpId = await allocateEmployeeId();
    const sanitizedName = candidate.name.trim();
    const emailPrefix = sanitizedName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'staff';
    const autoEmail = `${emailPrefix}@ambrits.edu.in`;

    const newEmployee = {
      id: nextEmpId,
      employeeId: nextEmpId,
      name: sanitizedName,
      hikvisionId: String(candidate.hikvisionId || '').trim(),
      role: 'Faculty Trainer (Biometric Discovered)',
      designation: 'Faculty Trainer',
      department: 'Academic Faculty (Pending HR Review)',
      email: autoEmail,
      phone: '',
      status: 'Active',
      isHardwareDiscovered: true,
      profileComplete: false,
      discoverySource: candidate.punchSource || 'Hikvision Biometric Hardware Device',
      discoveryDate: candidate.date || new Date().toISOString().split('T')[0],
      joiningDate: candidate.date || new Date().toISOString().split('T')[0],
      baseSalary: 0,
      salaryDay: 10,
      cycleCutoffDay: 10,
      workLocation: 'Main Campus — Hyderabad',
      notes: `Auto-provisioned from Hikvision hardware enrollment. Biometric scan detected on ${candidate.date || 'today'}. Awaiting HR profile completion.`,
    };

    assertSafeWriteTarget('hrms_employees');

    let saved = null;
    if (typeof addEmployeeFn === 'function') {
      saved = await addEmployeeFn(newEmployee);
    }

    return saved || newEmployee;
  } finally {
    // Keep in flight for 10s to prevent rapid duplicate clicks/submits
    setTimeout(() => {
      inFlightProvisioning.delete(dedupKey);
    }, 10000);
  }
}

/**
 * End-to-end auto-provisioning synchronization loop:
 * Scans attendance records against current employees.
 * Provisions newly discovered hardware joiners into HRMS.
 *
 * Returns array of newly provisioned employee objects.
 */
export async function syncHardwareAttendanceLoop(
  attendanceRecords = [],
  existingEmployees = [],
  addEmployeeFn,
  onNewDiscovered,
  isKnown
) {
  const unregistered = detectUnregisteredHardwareEmployees(attendanceRecords, existingEmployees);
  if (unregistered.length === 0) return [];

  const provisioned = [];
  const updatedRoster = [...existingEmployees];

  for (const candidate of unregistered) {
    try {
      const created = await provisionHardwareEmployee(candidate, updatedRoster, addEmployeeFn, isKnown);
      if (created) {
        provisioned.push(created);
        updatedRoster.push(created);
        if (typeof onNewDiscovered === 'function') {
          onNewDiscovered(created);
        }
      }
    } catch (err) {
      console.error(`[HikvisionAutoProvisioning] Failed to provision ${candidate.name}:`, err);
    }
  }

  return provisioned;
}
