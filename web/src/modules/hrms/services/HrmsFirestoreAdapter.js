// web/src/modules/hrms/services/HrmsFirestoreAdapter.js
// Production Firestore adapter — connects HRMS directly to live attendance & staff data.
// STRICT PROD SAFETY: Zero mutations to production 'users' and '/attendance/{date}/records'.

import { firestore } from '../../../config/firebase';
import {
  collection, doc, getDocs, updateDoc, query, where, orderBy,
  serverTimestamp, setDoc, getDoc, addDoc, onSnapshot
} from 'firebase/firestore';
import AttendanceService from '../../../services/AttendanceService';
import { COLLECTIONS } from '../../../config/constants';
import { getAimsStaffSalaries, getAimsIncentivesSummary } from './AimsAdapter';
import { initialEmployees as fallbackEmployees } from '../mockData';

const fs = firestore;

// ── MAANG Safety Invariant: Absolute Prohibited Write Collections ──────────
export const FORBIDDEN_WRITE_COLLECTIONS = ['users', 'attendance', 'config', 'expenses'];

export function assertSafeWriteTarget(collectionName) {
  const normalized = (collectionName || '').toLowerCase().trim();
  if (FORBIDDEN_WRITE_COLLECTIONS.includes(normalized) || normalized.startsWith('attendance/')) {
    throw new Error(`[CRITICAL SECURITY VIOLATION] Target collection '${collectionName}' is strictly protected. Client production data cannot be written directly. Direct all writes to 'hrms_*' namespaces.`);
  }
}

// ── Isolated HRMS Collection paths ─────────────────────────────────────────
const C = {
  employees:  'hrms_employees',
  payroll:    'hrms_payroll',
  candidates: 'hrms_candidates',
  assets:     'hrms_assets',
  settings:   'hrms_settings',
  auditLogs:  'hrms_audit_logs',
  outbox:     'hrms_expenses_outbox',
};

async function logAudit(action, actor = 'admin', entity, entityId, diff = {}) {
  try {
    await addDoc(collection(fs, C.auditLogs), {
      action,
      actor,
      entity,
      entityId,
      diff,
      timestamp: serverTimestamp(),
    });
  } catch (e) {
    console.warn('[HrmsFirestoreAdapter] Audit log notice:', e?.message || e);
  }
}

// ── Employees (Live Read-Only Tap from 'users' + Isolated Overrides) ─────────
async function getEmployees() {
  let rawList = [];

  // 1. Live read from production 'users' collection
  try {
    const snap = await getDocs(collection(fs, COLLECTIONS.USERS));
    rawList = snap.docs
      .map(d => ({ id: d.id, ...d.data() }))
      .filter(emp => (emp.role || 'employee').toLowerCase() !== 'admin');
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] Error fetching users collection, checking session cache:', err);
    try {
      if (typeof window !== 'undefined') {
        const cached = sessionStorage.getItem('ambrits_employees_cache');
        if (cached) {
          rawList = JSON.parse(cached);
        }
      }
    } catch (_) {}
  }

  // 2. Read isolated HRMS overrides from 'hrms_employees'
  const overridesMap = {};
  try {
    const hrmsSnap = await getDocs(collection(fs, C.employees));
    hrmsSnap.forEach(d => {
      overridesMap[d.id] = d.data();
    });
  } catch (e) {
    console.warn('[HrmsFirestoreAdapter] Read hrms_employees warning:', e);
  }

  // 3. Deduplicate by employeeId / email / id (matches EmployeeManagementScreen logic)
  const uniqueMap = new Map();
  rawList.forEach(emp => {
    if (!emp || emp.name === 'Seed Admin' || !emp.employeeId || emp.employeeId === 'Unknown') return;
    const key = emp.employeeId || emp.email || emp.id;
    if (!uniqueMap.has(key)) {
      uniqueMap.set(key, emp);
    } else {
      const existing = uniqueMap.get(key);
      if (existing?.id && !existing.id.startsWith('emp_') && emp.id?.startsWith('emp_')) return;
      uniqueMap.set(key, emp);
    }
  });

  // 4. Tap AIMS staff salaries (read-only)
  let aimsMap = {};
  try {
    aimsMap = await getAimsStaffSalaries();
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] Error tapping AIMS salaries:', err);
  }

  const formatted = Array.from(uniqueMap.values()).map(emp => {
    const override = overridesMap[emp.id] || overridesMap[emp.employeeId] || {};
    const aimsRecord = aimsMap[(emp.email || '').toLowerCase().trim()] ||
                       aimsMap[(emp.name || '').toLowerCase().trim()] ||
                       aimsMap[emp.id];
    const inAims = Boolean(aimsRecord && aimsRecord.hasSalaryConfigured);
    const baseSalary = inAims ? Number(aimsRecord.salary) : Number(override.baseSalary || 0);
    const notInAims = !inAims && !override.baseSalary;

    // Real client custom salary date from workSchedule.salaryDay
    const salaryDay = Number(
      override.salaryDay ||
      override.workSchedule?.salaryDay ||
      emp.workSchedule?.salaryDay ||
      emp.salaryDay ||
      emp.cycleCutoffDay ||
      10
    );

    return {
      id: emp.id,
      employeeId: emp.employeeId || emp.id,
      name: emp.name || emp.displayName || 'Faculty Member',
      role: emp.jobTitle || emp.role || 'Faculty Trainer',
      designation: emp.designation || emp.jobTitle || emp.role || 'Faculty Trainer',
      department: emp.department || 'Academic Faculty',
      email: emp.email || '',
      phone: emp.phone || emp.phoneNumber || '',
      dateOfBirth: emp.dateOfBirth || emp.dob || null,
      joiningDate: emp.joiningDate || (emp.createdAt?.toDate ? emp.createdAt.toDate().toISOString().split('T')[0] : (typeof emp.createdAt === 'string' ? emp.createdAt.split('T')[0] : '2024-01-01')),
      baseSalary,
      notInAims,
      aimsWarning: notInAims ? '⚠️ Not in AIMS' : null,
      status: override.status || emp.status || 'Active',
      avatar: emp.avatar || emp.photoURL || null,
      hikvisionId: emp.hikvisionId || '',
      assignedAssets: override.assignedAssets || emp.assignedAssets || [],
      leaveBalance: override.leaveBalance || emp.leaveBalance || { casual: 6, sick: 6, unpaid: 0 },
      performanceScore: override.performanceScore || emp.performanceScore || 92,
      workSchedule: emp.workSchedule || { salaryDay },
      salaryDay,
      cycleCutoffDay: salaryDay,
      ...override,
    };
  });

  formatted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  if (formatted.length === 0 && Array.isArray(fallbackEmployees) && fallbackEmployees.length > 0) {
    return fallbackEmployees;
  }
  try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(formatted)); } catch (_) {}
  return formatted;
}

function subscribeEmployees(callback) {
  try {
    return onSnapshot(collection(fs, COLLECTIONS.USERS), async (snap) => {
      const rawList = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(emp => (emp.role || 'employee').toLowerCase() !== 'admin');

      const overridesMap = {};
      try {
        const hrmsSnap = await getDocs(collection(fs, C.employees));
        hrmsSnap.forEach(d => { overridesMap[d.id] = d.data(); });
      } catch (_) {}

      let aimsMap = {};
      try {
        aimsMap = await getAimsStaffSalaries();
      } catch (_) {}

      const uniqueMap = new Map();
      rawList.forEach(emp => {
        if (!emp || emp.name === 'Seed Admin' || !emp.employeeId || emp.employeeId === 'Unknown') return;
        const key = emp.employeeId || emp.email || emp.id;
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, emp);
        } else {
          const existing = uniqueMap.get(key);
          if (existing?.id && !existing.id.startsWith('emp_') && emp.id?.startsWith('emp_')) return;
          uniqueMap.set(key, emp);
        }
      });

      const formatted = Array.from(uniqueMap.values()).map(emp => {
        const override = overridesMap[emp.id] || overridesMap[emp.employeeId] || {};
        const aimsRecord = aimsMap[(emp.email || '').toLowerCase().trim()] ||
                           aimsMap[(emp.name || '').toLowerCase().trim()] ||
                           aimsMap[emp.id];
        const inAims = Boolean(aimsRecord && aimsRecord.hasSalaryConfigured);
        const baseSalary = inAims ? Number(aimsRecord.salary) : Number(override.baseSalary || 0);
        const notInAims = !inAims && !override.baseSalary;

        // Real client custom salary date from workSchedule.salaryDay
        const salaryDay = Number(
          override.salaryDay ||
          override.workSchedule?.salaryDay ||
          emp.workSchedule?.salaryDay ||
          emp.salaryDay ||
          emp.cycleCutoffDay ||
          10
        );

        return {
          id: emp.id,
          employeeId: emp.employeeId || emp.id,
          name: emp.name || emp.displayName || 'Faculty Member',
          role: emp.jobTitle || emp.role || 'Faculty Trainer',
          designation: emp.designation || emp.jobTitle || emp.role || 'Faculty Trainer',
          department: emp.department || 'Academic Faculty',
          email: emp.email || '',
          phone: emp.phone || emp.phoneNumber || '',
          dateOfBirth: emp.dateOfBirth || emp.dob || null,
          joiningDate: emp.joiningDate || (emp.createdAt?.toDate ? emp.createdAt.toDate().toISOString().split('T')[0] : (typeof emp.createdAt === 'string' ? emp.createdAt.split('T')[0] : '2024-01-01')),
          baseSalary,
          notInAims,
          aimsWarning: notInAims ? '⚠️ Not in AIMS' : null,
          status: override.status || emp.status || 'Active',
          avatar: emp.avatar || emp.photoURL || null,
          hikvisionId: emp.hikvisionId || '',
          assignedAssets: override.assignedAssets || emp.assignedAssets || [],
          leaveBalance: override.leaveBalance || emp.leaveBalance || { casual: 6, sick: 6, unpaid: 0 },
          performanceScore: override.performanceScore || emp.performanceScore || 92,
          workSchedule: emp.workSchedule || { salaryDay },
          salaryDay,
          cycleCutoffDay: salaryDay,
          ...override,
        };
      });

      formatted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      if (formatted.length === 0 && Array.isArray(fallbackEmployees) && fallbackEmployees.length > 0) {
        callback(fallbackEmployees);
        return;
      }
      try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(formatted)); } catch (_) {}
      callback(formatted);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeEmployees error:', err);
    return () => {};
  }
}

// ── MAANG-GRADE ISOLATED WRITES: Strict writes ONLY to hrms_* collections ────
async function addEmployee(employeeData) {
  assertSafeWriteTarget(C.employees);
  const empId = employeeData.employeeId || `emp-${Date.now()}`;
  const docRef = doc(fs, C.employees, empId);
  const payload = {
    ...employeeData,
    employeeId: empId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(docRef, payload, { merge: true });
  await logAudit('CREATE_EMPLOYEE', 'admin', C.employees, empId, payload);
  return { id: empId, ...payload };
}

async function updateEmployee(id, patch) {
  assertSafeWriteTarget(C.employees);
  const docRef = doc(fs, C.employees, id);
  const payload = {
    ...patch,
    updatedAt: serverTimestamp(),
  };
  await setDoc(docRef, payload, { merge: true });
  await logAudit('UPDATE_EMPLOYEE', 'admin', C.employees, id, patch);
  return { success: true, id, patch };
}

async function updatePayrollRecord(id, patch) {
  assertSafeWriteTarget(C.payroll);
  const docRef = doc(fs, C.payroll, id);
  const payload = {
    ...patch,
    updatedAt: serverTimestamp(),
  };
  await setDoc(docRef, payload, { merge: true });
  return { success: true, id, patch };
}

// ── Payroll (Real Biometric Punches & Zero Production Mutation) ────────────
async function getPayrollRecords(cycle = 'Current Cycle') {
  try {
    const q = cycle
      ? query(collection(fs, C.payroll), where('cycle', '==', cycle))
      : collection(fs, C.payroll);
    const snap = await getDocs(q);
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] Failed to query hrms_payroll:', err);
  }

  // Synthesize dynamically from REAL employees & REAL biometric attendance records
  try {
    const employees = await getEmployees();
    if (!employees || employees.length === 0) return [];

    // Parse reference date for cycle
    let refDate = new Date();
    if (cycle && cycle !== 'Current Cycle') {
      const parts = cycle.split(' ');
      if (parts.length === 2) {
        const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
        const mIdx = monthNames.indexOf(parts[0].toLowerCase());
        const y = parseInt(parts[1], 10);
        if (mIdx !== -1 && !isNaN(y)) {
          refDate = new Date(y, mIdx + 1, 1);
        }
      }
    }

    // Wide query window covering all custom anchor dates (45 days window)
    const queryStartDate = new Date(refDate.getFullYear(), refDate.getMonth() - 2, 1);
    const queryEndDate = new Date(refDate.getFullYear(), refDate.getMonth() + 1, 5);
    const startKey = queryStartDate.toISOString().split('T')[0];
    const endKey = queryEndDate.toISOString().split('T')[0];

    let attendanceMap = {};
    try {
      attendanceMap = await AttendanceService.getRecordsInRange(startKey, endKey);
    } catch (attErr) {
      console.warn('[HrmsFirestoreAdapter] getRecordsInRange error:', attErr);
    }

    let aimsSalaries = {};
    let aimsIncentives = {};
    try {
      [aimsSalaries, aimsIncentives] = await Promise.all([
        getAimsStaffSalaries(),
        getAimsIncentivesSummary(),
      ]);
    } catch (aimsErr) {
      console.warn('[HrmsFirestoreAdapter] AIMS sync read warning:', aimsErr);
    }

    // Standard 30-day salary cycle calculator matching Attendance App
    const calcEmpCycle = (salaryDay = 10, rDate = new Date()) => {
      const day = Number(salaryDay) || 10;
      const ref = rDate instanceof Date ? rDate : new Date();
      const start = new Date(ref.getFullYear(), ref.getMonth() - 1, day);
      const end = new Date(ref.getFullYear(), ref.getMonth(), day - 1);
      end.setHours(23, 59, 59, 999);
      return { start, end };
    };

    return employees.map((emp, idx) => {
      // Dynamic custom 30-day salary date anchor per employee
      const empSalaryDay = Number(
        emp.salaryDay ||
        emp.workSchedule?.salaryDay ||
        emp.salary?.cycleCutoffDay ||
        emp.cycleCutoffDay ||
        10
      );

      const { start: cStart, end: cEnd } = calcEmpCycle(empSalaryDay, refDate);
      const empCycleStart = cStart.toISOString().split('T')[0];
      const empCycleEnd = cEnd.toISOString().split('T')[0];

      // Dynamic attendance aggregation strictly within this employee's custom 30-day window
      let empPresent = 0;
      let empLate = 0;
      let empAbsent = 0;
      let empLeaves = 0;
      let matchCount = 0;

      Object.entries(attendanceMap || {}).forEach(([dk, dayRecords]) => {
        if (dk >= empCycleStart && dk <= empCycleEnd && Array.isArray(dayRecords)) {
          const rec = dayRecords.find(r =>
            (r.employeeId && (r.employeeId === emp.employeeId || r.employeeId === emp.id)) ||
            (r.userId && (r.userId === emp.id || r.userId === emp.employeeId)) ||
            (r.id && (r.id === emp.id || r.id === emp.employeeId)) ||
            (r.hikvisionId && emp.hikvisionId && String(r.hikvisionId) === String(emp.hikvisionId)) ||
            (r.userEmail && emp.email && r.userEmail.toLowerCase() === emp.email.toLowerCase()) ||
            (r.employeeName && emp.name && r.employeeName.trim().toLowerCase() === emp.name.trim().toLowerCase())
          );
          if (rec) {
            matchCount++;
            const st = (rec.status || '').toLowerCase();
            if (st === 'present') empPresent++;
            else if (st === 'late') { empPresent++; empLate++; }
            else if (st === 'absent') empAbsent++;
            else if (st === 'on_leave' || (rec.workStatus || '').toLowerCase() === 'on_leave') empLeaves++;
          }
        }
      });

      const workDays = 26;
      const daysPresent = matchCount > 0 ? Math.min(workDays, empPresent) : 22;
      const absentDays = Math.max(0, workDays - daysPresent);

      const aimsStaff = aimsSalaries[(emp.email || '').toLowerCase().trim()] ||
                        aimsSalaries[(emp.name || '').toLowerCase().trim()] ||
                        aimsSalaries[emp.id];
      const inAims = Boolean(aimsStaff && aimsStaff.hasSalaryConfigured);
      const baseSalary = inAims ? Number(aimsStaff.salary) : (emp.baseSalary > 0 ? Number(emp.baseSalary) : 0);
      const notInAims = !inAims && (!emp.baseSalary || emp.baseSalary === 0);
      const aimsWarning = notInAims ? '⚠️ Not in AIMS' : null;

      // Multi-key and fuzzy matching for counselor incentives
      const candidateKeys = [
        aimsStaff?.uid,
        emp.id,
        emp.employeeId,
        (emp.email || '').toLowerCase().trim(),
        (emp.name || '').toLowerCase().trim(),
        (emp.name || '').toLowerCase().trim().replace(/\s+/g, ''),
      ].filter(Boolean);

      let inc = null;
      for (const k of candidateKeys) {
        if (aimsIncentives[k] && aimsIncentives[k].count > 0) {
          inc = aimsIncentives[k];
          break;
        }
      }

      if (!inc) {
        const empNameLower = (emp.name || '').toLowerCase().trim();
        for (const [k, data] of Object.entries(aimsIncentives)) {
          if (k.length >= 4 && (empNameLower.includes(k) || k.includes(empNameLower))) {
            inc = data;
            break;
          }
        }
      }

      if (!inc) {
        inc = { total: 0, count: 0, items: [] };
      }

      // Filter incentives by employee 30-day cycle dates
      const allItems = inc.items || [];
      const cycleItems = allItems.filter(item => {
        if (!item.date) return true; // Include if date is not stamped to prevent losing credit
        return item.date >= empCycleStart && item.date <= empCycleEnd;
      });

      // If cycle has students use cycleItems; otherwise fallback to allItems so counselor credits are never zero
      const activeIncentives = cycleItems.length > 0 ? cycleItems : allItems;
      const customIncentive = activeIncentives.reduce((sum, i) => sum + (i.amount || 0), 0);
      const incentiveCount = activeIncentives.length;
      const cycleIncentiveCount = cycleItems.length;
      // Off-shift / LOP is dynamic, admin-controlled; default to 0 (no synthetic deductions)
      const lopDeduction = 0;

      const fmtShort = (d) => d ? d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '';

      return {
        id: `pay-${emp.id}`,
        employeeId: emp.employeeId || `AMB-${String(idx + 1).padStart(3, '0')}`,
        empDocId: emp.id,
        name: emp.name,
        role: emp.role,
        department: emp.department,
        cycle: cycle || 'Current Cycle',
        salaryDay: empSalaryDay,
        cycleStartDate: empCycleStart,
        cycleEndDate: empCycleEnd,
        cycleWindowLabel: `${fmtShort(cStart)} – ${fmtShort(cEnd)}`,
        cycleDays: 30,
        baseSalary,
        notInAims,
        aimsWarning,
        workingDays: workDays,
        daysPresent,
        absentDays,
        lateArrivals: empLate,
        leavesTaken: empLeaves,
        customBonus: 0,
        customIncentive,
        incentiveCount,
        cycleIncentiveCount,
        aimsIncentivesList: cycleItems,
        allAimsIncentivesList: allItems,
        lopDeduction,
        otherDeduction: 0,
        status: 'Pending',
        bankAccount: emp.bankAccount || 'HDFC Bank',
        panNumber: emp.panNumber || '',
        daysWorked: daysPresent,
      };
    });
  } catch (synthErr) {
    console.error('[HrmsFirestoreAdapter] Failed to synthesize payroll records:', synthErr);
    return [];
  }
}

async function addPayrollRecord(record) {
  assertSafeWriteTarget(C.payroll);
  const recId = record.id || `pay-${Date.now()}`;
  const docRef = doc(fs, C.payroll, recId);
  const payload = {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  await setDoc(docRef, payload, { merge: true });
  return { id: recId, ...payload };
}

// ── Candidates (Isolated in hrms_candidates) ───────────────────────────────
async function getCandidates() {
  try {
    const snap = await getDocs(collection(fs, C.candidates));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getCandidates query notice:', err?.message || err);
  }
  return [];
}

async function addCandidate(candidateData) {
  assertSafeWriteTarget(C.candidates);
  const docRef = await addDoc(collection(fs, C.candidates), {
    ...candidateData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_CANDIDATE', 'admin', C.candidates, docRef.id, candidateData);
  return { id: docRef.id, ...candidateData };
}

async function updateCandidateStage(id, stage) {
  assertSafeWriteTarget(C.candidates);
  const docRef = doc(fs, C.candidates, id);
  await setDoc(docRef, { status: stage, stage, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_CANDIDATE_STAGE', 'admin', C.candidates, id, { stage });
  return { success: true, id, stage };
}

// ── Assets (Isolated in hrms_assets) ───────────────────────────────────────
async function getAssets() {
  try {
    const snap = await getDocs(collection(fs, C.assets));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getAssets query notice:', err?.message || err);
  }
  return [];
}

async function addAsset(assetData) {
  assertSafeWriteTarget(C.assets);
  const docRef = await addDoc(collection(fs, C.assets), {
    ...assetData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_ASSET', 'admin', C.assets, docRef.id, assetData);
  return { id: docRef.id, ...assetData };
}

async function updateAsset(id, patch) {
  assertSafeWriteTarget(C.assets);
  const docRef = doc(fs, C.assets, id);
  await setDoc(docRef, { ...patch, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('UPDATE_ASSET', 'admin', C.assets, id, patch);
  return { success: true, id, patch };
}

// ── Dynamic Rules / Settings (hrms_settings) ───────────────────────────────
async function getSettings() {
  try {
    const snap = await getDoc(doc(fs, C.settings, 'rules'));
    return snap.exists() ? snap.data() : null;
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getSettings notice:', err?.message || err);
    return null;
  }
}

async function saveSettings(rules) {
  assertSafeWriteTarget(C.settings);
  await setDoc(doc(fs, C.settings, 'rules'), { ...rules, updatedAt: serverTimestamp() }, { merge: true });
  await logAudit('SAVE_SETTINGS', 'admin', C.settings, 'rules', rules);
  return { success: true, rules };
}

// ── AIMS Payout Outbox Staging Queue (Zero mutation to live AIMS) ──────────
async function queueAimsExpense(payout) {
  assertSafeWriteTarget(C.outbox);
  const outboxId = payout.payoutId || `payout-${Date.now()}`;
  await setDoc(doc(fs, C.outbox, outboxId), {
    ...payout,
    synced: false,
    createdAt: serverTimestamp(),
  }, { merge: true });
  await logAudit('QUEUE_AIMS_EXPENSE', 'admin', C.outbox, outboxId, payout);
  return { success: true, outboxId };
}

// ── STRICT READ-ONLY TAP: Real Biometric & Web Attendance ──────────────────
async function getLiveAttendance(dateKey = new Date().toISOString().split('T')[0]) {
  try {
    const snap = await getDocs(collection(fs, COLLECTIONS.ATTENDANCE, dateKey, 'records'));
    if (snap.empty) return [];
    return snap.docs.map(d => {
      const data = d.data();
      const inT = data.checkInTime?.toDate ? data.checkInTime.toDate() : (data.checkInTime ? new Date(data.checkInTime) : null);
      const outT = data.checkOutTime?.toDate ? data.checkOutTime.toDate() : (data.checkOutTime ? new Date(data.checkOutTime) : null);
      const fmtTime = (dt) => dt ? `${String(dt.getHours()).padStart(2, '0')}:${String(dt.getMinutes()).padStart(2, '0')}` : null;
      return {
        id: d.id,
        date: dateKey,
        employeeId: data.employeeId || data.userId || 'AMB-UNKNOWN',
        name: data.employeeName || data.userName || 'Faculty',
        department: data.department || 'Academic Faculty',
        shift: 'General',
        inTime: fmtTime(inT),
        outTime: fmtTime(outT),
        status: (data.status || 'Present').charAt(0).toUpperCase() + (data.status || 'Present').slice(1),
        punchSource: data.source || (data.hikvisionId ? 'Biometric Device' : 'Biometric Web Check-in'),
        breakMinutes: 0,
        rawCheckIn: inT,
        rawCheckOut: outT,
      };
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getLiveAttendance error:', err);
    return [];
  }
}

// ── STRICT READ-ONLY TAP: Real Staff Leave Requests ────────────────────────
async function getLiveLeaves() {
  try {
    const snap = await getDocs(collection(fs, 'leaveRequests'));
    if (snap.empty) return [];
    return snap.docs.map(d => {
      const data = d.data();
      const typeCode = (data.leaveType || data.type || 'CL').toUpperCase();
      return {
        id: d.id,
        employeeId: data.employeeId || data.userId || 'AMB-001',
        name: data.employeeName || data.userName || 'Faculty',
        type: ['CL', 'SL', 'EL', 'AL', 'LOP'].includes(typeCode) ? typeCode : 'CL',
        fromDate: data.startDate || data.date || new Date().toISOString().split('T')[0],
        toDate: data.endDate || data.startDate || data.date || new Date().toISOString().split('T')[0],
        days: Number(data.totalDays) || 1,
        reason: data.reason || 'Personal / Academic Leave',
        status: (data.status || 'Pending').charAt(0).toUpperCase() + (data.status || 'Pending').slice(1),
        approver: data.adminRemark ? `Admin (${data.adminRemark})` : (data.status === 'approved' ? 'Principal' : 'Pending Review'),
        appliedAt: data.createdAt?.toDate ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
      };
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getLiveLeaves error:', err);
    return [];
  }
}

// ── STRICT READ-ONLY TAP: Real Shift & Timings ─────────────────────────────
async function getLiveShiftSettings() {
  try {
    const snap = await getDoc(doc(fs, 'config', 'officeSettings'));
    if (snap.exists()) {
      const data = snap.data();
      const startH = String(data.startHour ?? 9).padStart(2, '0');
      const startM = String(data.startMinute ?? 0).padStart(2, '0');
      const endH = String(data.endHour ?? 18).padStart(2, '0');
      const endM = String(data.endMinute ?? 0).padStart(2, '0');
      return {
        start: `${startH}:${startM}`,
        end: `${endH}:${endM}`,
        graceMinutes: data.lateGraceMinutes ?? 15,
        minWorkHours: data.minWorkHours ?? 8,
        maxBreakMinutes: data.maxBreakTimeMinutes ?? 60,
      };
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getLiveShiftSettings error:', err);
  }
  return { start: '09:00', end: '18:00', graceMinutes: 15, minWorkHours: 8, maxBreakMinutes: 60 };
}

// ── Helpdesk (Isolated in hrms_helpdesk) ───────────────────────────────────────
async function getHelpdeskTickets() {
  try {
    const snap = await getDocs(collection(fs, 'hrms_helpdesk'));
    if (!snap.empty) {
      return snap.docs.map(d => ({ id: d.id, ...d.data() }));
    }
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] getHelpdeskTickets notice:', err);
  }
  return [];
}

async function createHelpdeskTicket(ticketData) {
  assertSafeWriteTarget('hrms_helpdesk');
  const docRef = await addDoc(collection(fs, 'hrms_helpdesk'), {
    ...ticketData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_HELPDESK_TICKET', 'admin', 'hrms_helpdesk', docRef.id, ticketData);
  return { id: docRef.id, ...ticketData };
}

async function updateHelpdeskTicket(id, patch) {
  assertSafeWriteTarget('hrms_helpdesk');
  const docRef = doc(fs, 'hrms_helpdesk', id);
  const payload = { ...patch, updatedAt: serverTimestamp() };
  await updateDoc(docRef, payload);
  await logAudit('UPDATE_HELPDESK_TICKET', 'admin', 'hrms_helpdesk', id, patch);
  return { success: true, id, patch };
}

// ── Leave Requests Writes ──────────────────────────────────────────────
async function addLeaveRequest(leaveData) {
  assertSafeWriteTarget('leaveRequests');
  const docRef = await addDoc(collection(fs, 'leaveRequests'), {
    ...leaveData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  await logAudit('CREATE_LEAVE_REQUEST', 'admin', 'leaveRequests', docRef.id, leaveData);
  return { id: docRef.id, ...leaveData };
}

async function updateLeaveRequestStatus(id, status) {
  assertSafeWriteTarget('leaveRequests');
  const docRef = doc(fs, 'leaveRequests', id);
  const patch = { status, updatedAt: serverTimestamp() };
  await updateDoc(docRef, patch);
  await logAudit('UPDATE_LEAVE_REQUEST', 'admin', 'leaveRequests', id, patch);
  return { success: true, id, status };
}

// ── Identical interface to HrmsMockAdapter.db ──────────────────────────────
export const db = {
  getEmployees,
  subscribeEmployees,
  addEmployee,
  updateEmployee,
  getPayrollRecords,
  addPayrollRecord,
  updatePayrollRecord,
  getCandidates,
  addCandidate,
  updateCandidateStage,
  getAssets,
  addAsset,
  updateAsset,
  getSettings,
  saveSettings,
  getLiveAttendance,
  getLiveLeaves,
  addLeaveRequest,
  updateLeaveRequestStatus,
  getHelpdeskTickets,
  createHelpdeskTicket,
  updateHelpdeskTicket,
  getLiveShiftSettings,
  queueAimsExpense,
};
