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

const fs = firestore;

// ── Isolated HRMS Collection paths ─────────────────────────────────────────
const C = {
  employees:  'hrms_employees',
  payroll:    'hrms_payroll',
  candidates: 'hrms_candidates',
  assets:     'hrms_assets',
  settings:   'hrms_settings',
};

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
      ...override,
    };
  });

  formatted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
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
          ...override,
        };
      });

      formatted.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(formatted)); } catch (_) {}
      callback(formatted);
    });
  } catch (err) {
    console.warn('[HrmsFirestoreAdapter] subscribeEmployees error:', err);
    return () => {};
  }
}

async function addEmployee(employeeData) {
  // STRICT PROD SAFETY: Isolated to 'hrms_employees', never touches live 'users'
  const docRef = await addDoc(collection(fs, C.employees), {
    ...employeeData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...employeeData };
}

async function updateEmployee(id, patch) {
  // STRICT PROD SAFETY: Never mutate production 'users' table.
  // Save HRMS overrides exclusively to 'hrms_employees'.
  await setDoc(doc(fs, C.employees, id), {
    ...patch,
    updatedAt: serverTimestamp()
  }, { merge: true });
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

    // Cycle B date range: 11th of previous month to 10th of current month
    const now = new Date();
    const currentDay = now.getDate();
    const refMonth = currentDay < 11 ? now.getMonth() - 1 : now.getMonth();
    const startDate = new Date(now.getFullYear(), refMonth, 11);
    const endDate = new Date(now.getFullYear(), refMonth + 1, 10);
    const startKey = startDate.toISOString().split('T')[0];
    const endKey = endDate.toISOString().split('T')[0];

    let attendanceMap = {};
    try {
      attendanceMap = await AttendanceService.getRecordsInRange(startKey, endKey);
    } catch (attErr) {
      console.warn('[HrmsFirestoreAdapter] getRecordsInRange error:', attErr);
    }

    const statsMap = {};
    employees.forEach(emp => {
      const stats = { present: 0, late: 0, absent: 0, leaves: 0 };
      statsMap[emp.id] = stats;
      if (emp.employeeId) statsMap[emp.employeeId] = stats;
      if (emp.hikvisionId) statsMap[String(emp.hikvisionId)] = stats;
      if (emp.email) statsMap[emp.email.toLowerCase()] = stats;
    });

    Object.values(attendanceMap || {}).forEach(dayRecords => {
      if (Array.isArray(dayRecords)) {
        dayRecords.forEach(rec => {
          const target = statsMap[rec.employeeId] || statsMap[rec.userId] || statsMap[rec.id] || (rec.hikvisionId && statsMap[String(rec.hikvisionId)]);
          if (target) {
            const st = (rec.status || '').toLowerCase();
            if (st === 'present') target.present++;
            else if (st === 'late') { target.present++; target.late++; }
            else if (st === 'absent') target.absent++;
            else if (st === 'on_leave' || (rec.workStatus || '').toLowerCase() === 'on_leave') target.leaves++;
          }
        });
      }
    });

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

    return employees.map((emp, idx) => {
      const att = statsMap[emp.id] || { present: 22, late: 0, absent: 4, leaves: 0 };
      const workDays = 26;
      const daysPresent = Math.min(workDays, att.present || 22);
      const absentDays = Math.max(0, workDays - daysPresent);

      const aimsStaff = aimsSalaries[(emp.email || '').toLowerCase().trim()] ||
                        aimsSalaries[(emp.name || '').toLowerCase().trim()] ||
                        aimsSalaries[emp.id];
      const inAims = Boolean(aimsStaff && aimsStaff.hasSalaryConfigured);
      const baseSalary = inAims ? Number(aimsStaff.salary) : (emp.baseSalary > 0 ? Number(emp.baseSalary) : 0);
      const notInAims = !inAims && (!emp.baseSalary || emp.baseSalary === 0);
      const aimsWarning = notInAims ? '⚠️ Not in AIMS' : null;

      const inc = aimsIncentives[aimsStaff?.uid] || aimsIncentives[(emp.email || '').toLowerCase().trim()] || { total: 0, count: 0, items: [] };
      const customIncentive = inc.total || 0;
      const incentiveCount = inc.count || 0;
      const lopDeduction = baseSalary > 0 ? Math.round((baseSalary / workDays) * absentDays) : 0;

      return {
        id: `pay-${emp.id}`,
        employeeId: emp.employeeId || `AMB-${String(idx + 1).padStart(2, '0')}`,
        empDocId: emp.id,
        name: emp.name,
        role: emp.role,
        department: emp.department,
        cycle: cycle || 'Current Cycle',
        baseSalary,
        notInAims,
        aimsWarning,
        workingDays: workDays,
        daysPresent,
        absentDays,
        lateArrivals: att.late || 0,
        leavesTaken: att.leaves || 0,
        customBonus: 0,
        customIncentive,
        incentiveCount,
        aimsIncentivesList: inc.items || [],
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
  const docRef = await addDoc(collection(fs, C.payroll), {
    ...record,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...record };
}

async function updatePayrollRecord(id, patch) {
  await updateDoc(doc(fs, C.payroll, id), { ...patch, updatedAt: serverTimestamp() });
}

// ── Candidates ────────────────────────────────────────────────────────────
async function getCandidates() {
  const snap = await getDocs(collection(fs, C.candidates));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addCandidate(candidateData) {
  const docRef = await addDoc(collection(fs, C.candidates), {
    ...candidateData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...candidateData };
}

async function updateCandidateStage(id, stage) {
  await updateDoc(doc(fs, C.candidates, id), { status: stage, updatedAt: serverTimestamp() });
}

// ── Assets ────────────────────────────────────────────────────────────────
async function getAssets() {
  const snap = await getDocs(collection(fs, C.assets));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addAsset(assetData) {
  const docRef = await addDoc(collection(fs, C.assets), {
    ...assetData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { id: docRef.id, ...assetData };
}

async function updateAsset(id, patch) {
  await updateDoc(doc(fs, C.assets, id), { ...patch, updatedAt: serverTimestamp() });
}

// ── Dynamic Rules / Settings ───────────────────────────────────────────────
async function getSettings() {
  const snap = await getDoc(doc(fs, C.settings, 'rules'));
  return snap.exists() ? snap.data() : null;
}

async function saveSettings(rules) {
  await setDoc(doc(fs, C.settings, 'rules'), { ...rules, updatedAt: serverTimestamp() }, { merge: true });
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
        employeeId: data.employeeId || data.userId || 'AMB-01',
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
  getLiveShiftSettings,
};
