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
  try {
    const docRef = await addDoc(collection(fs, C.employees), {
      ...employeeData,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, ...employeeData };
  } catch (err) {
    console.error('[HrmsFirestoreAdapter] addEmployee error:', err);
    throw err;
  }
}

async function updateEmployee(id, patch) {
  if (!id) return;
  try {
    const docRef = doc(fs, C.employees, id);
    await setDoc(docRef, {
      ...patch,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return { success: true, id };
  } catch (err) {
    console.error('[HrmsFirestoreAdapter] updateEmployee error:', err);
    throw err;
  }
}

async function updatePayrollRecord(id, patch) {
  if (!id) return;
  try {
    const docRef = doc(fs, C.payroll, id);
    await setDoc(docRef, {
      ...patch,
      updatedAt: serverTimestamp(),
    }, { merge: true });
    return { success: true, id };
  } catch (err) {
    console.error('[HrmsFirestoreAdapter] updatePayrollRecord error:', err);
    throw err;
  }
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

    // ── Calculate cycle window ──
    let cycleStart = null;
    let cycleEnd = null;
    if (cycle && cycle !== 'Current Cycle') {
      const parts = cycle.split(' ');
      if (parts.length === 2) {
        const monthNames = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];
        const mIdx = monthNames.indexOf(parts[0].toLowerCase());
        const y = parseInt(parts[1], 10);
        if (mIdx !== -1 && !isNaN(y)) {
          const startD = new Date(Date.UTC(y, mIdx, 1));
          const endD = new Date(Date.UTC(y, mIdx + 1, 0, 23, 59, 59));
          cycleStart = startD.toISOString().split('T')[0];
          cycleEnd = endD.toISOString().split('T')[0];
        }
      }
    }
    if (!cycleStart) {
      const now = new Date();
      const startD = new Date(Date.UTC(now.getFullYear(), now.getMonth(), 1));
      const endD = new Date(Date.UTC(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59));
      cycleStart = startD.toISOString().split('T')[0];
      cycleEnd = endD.toISOString().split('T')[0];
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

      // Dynamic custom cycle date window per employee (default: month 1st - 30th/31st, or custom cutoff)
      let empCycleStart = cycleStart;
      let empCycleEnd = cycleEnd;
      const cutoffDay = Number(emp.salary?.cycleCutoffDay || emp.cycleCutoffDay || 0);
      if (cutoffDay > 0 && cutoffDay < 31) {
        const [cy, cm] = cycleStart.split('-').map(Number);
        const endD = new Date(Date.UTC(cy, cm - 1, cutoffDay));
        const startD = new Date(Date.UTC(cy, cm - 2, cutoffDay + 1));
        empCycleStart = startD.toISOString().split('T')[0];
        empCycleEnd = endD.toISOString().split('T')[0];
      }

      // Filter incentives by employee cycle dates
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
      const lopDeduction = baseSalary > 0 ? Math.round((baseSalary / workDays) * absentDays) : 0;

      return {
        id: `pay-${emp.id}`,
        employeeId: emp.employeeId || `AMB-${String(idx + 1).padStart(2, '0')}`,
        empDocId: emp.id,
        name: emp.name,
        role: emp.role,
        department: emp.department,
        cycle: cycle || 'Current Cycle',
        cycleStartDate: empCycleStart,
        cycleEndDate: empCycleEnd,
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
  try {
    const docRef = await addDoc(collection(fs, C.payroll), {
      ...record,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { id: docRef.id, ...record };
  } catch (err) {
    console.error('[HrmsFirestoreAdapter] addPayrollRecord error:', err);
    throw err;
  }
}

// ── Candidates ────────────────────────────────────────────────────────────
async function getCandidates() {
  const snap = await getDocs(collection(fs, C.candidates));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addCandidate(candidateData) {
  console.warn('[HrmsFirestoreAdapter READ-ONLY] addCandidate blocked during testing.');
  return { id: `cand-${Date.now()}`, ...candidateData };
}

async function updateCandidateStage(id, stage) {
  console.warn('[HrmsFirestoreAdapter READ-ONLY] updateCandidateStage blocked during testing for id:', id);
  return Promise.resolve();
}

// ── Assets ────────────────────────────────────────────────────────────────
async function getAssets() {
  const snap = await getDocs(collection(fs, C.assets));
  return snap.docs.map(d => ({ id: d.id, ...d.data() }));
}

async function addAsset(assetData) {
  console.warn('[HrmsFirestoreAdapter READ-ONLY] addAsset blocked during testing.');
  return { id: `asset-${Date.now()}`, ...assetData };
}

async function updateAsset(id, patch) {
  console.warn('[HrmsFirestoreAdapter READ-ONLY] updateAsset blocked during testing for id:', id);
  return Promise.resolve();
}

// ── Dynamic Rules / Settings ───────────────────────────────────────────────
async function getSettings() {
  const snap = await getDoc(doc(fs, C.settings, 'rules'));
  return snap.exists() ? snap.data() : null;
}

async function saveSettings(rules) {
  console.warn('[HrmsFirestoreAdapter READ-ONLY] saveSettings blocked during testing.');
  return Promise.resolve();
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
