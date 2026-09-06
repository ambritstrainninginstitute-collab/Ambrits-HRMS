// web/src/modules/hrms/services/HrmsDataAdapter.js
// Smart Facade Adapter: Polymorphic dispatcher between Firestore and Mock DB.
// Enables seamless live testing against production Firestore with instantaneous local mock fallback.

import { db as mockDb } from './HrmsMockAdapter';
import { db as firestoreDb } from './HrmsFirestoreAdapter';

const isFirestoreMode = () => {
  if (typeof window === 'undefined') return true;
  // Default to isolated Firestore collections (hrms_*)
  const stored = window.localStorage.getItem('HRMS_DATA_SOURCE');
  return stored ? stored === 'firestore' : true;
};

export const setDataSourceMode = (mode) => {
  if (typeof window !== 'undefined') {
    window.localStorage.setItem('HRMS_DATA_SOURCE', mode); // 'firestore' | 'mock'
  }
};

export const getDataSourceMode = () => {
  if (typeof window === 'undefined') return 'firestore';
  return window.localStorage.getItem('HRMS_DATA_SOURCE') || 'firestore';
};

export const db = {
  getEmployees: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getEmployees();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore read failed, falling back to mock:', err);
      }
    }
    return mockDb.getEmployees();
  },

  addEmployee: async (emp) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.addEmployee(emp);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore write failed, using mock:', err);
      }
    }
    return mockDb.addEmployee(emp);
  },

  updateEmployee: async (id, patch) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.updateEmployee(id, patch);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore update failed, using mock:', err);
      }
    }
    return mockDb.updateEmployee(id, patch);
  },

  getPayrollRecords: async (cycle) => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getPayrollRecords(cycle);
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore payroll read failed, using mock:', err);
      }
    }
    return mockDb.getPayrollRecords();
  },

  addPayrollRecord: async (rec) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.addPayrollRecord(rec);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore addPayrollRecord failed, using mock:', err);
      }
    }
    return mockDb.addPayrollRecord(rec);
  },

  updatePayrollRecord: async (id, patch) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.updatePayrollRecord(id, patch);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore updatePayrollRecord failed, using mock:', err);
      }
    }
    return mockDb.updatePayrollRecord(id, patch);
  },

  getCandidates: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getCandidates();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getCandidates failed, using mock:', err);
      }
    }
    return mockDb.getCandidates();
  },

  addCandidate: async (cand) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.addCandidate(cand);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore addCandidate failed, using mock:', err);
      }
    }
    return mockDb.addCandidate(cand);
  },

  updateCandidateStage: async (id, stage) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.updateCandidateStage(id, stage);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore updateCandidateStage failed, using mock:', err);
      }
    }
    return mockDb.updateCandidateStage(id, stage);
  },

  getAssets: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getAssets();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getAssets failed, using mock:', err);
      }
    }
    return mockDb.getAssets();
  },

  addAsset: async (asset) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.addAsset(asset);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore addAsset failed, using mock:', err);
      }
    }
    return mockDb.addAsset(asset);
  },

  updateAsset: async (id, patch) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.updateAsset(id, patch);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore updateAsset failed, using mock:', err);
      }
    }
    return mockDb.updateAsset(id, patch);
  },

  getSettings: async () => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.getSettings();
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getSettings failed, using mock:', err);
      }
    }
    return null;
  },

  saveSettings: async (rules) => {
    return firestoreDb.saveSettings(rules);
  },

  // ── STRICT READ-ONLY TAP: Attendance, Leaves & Shifts from Legacy Database ──
  getLiveAttendance: async (dateKey) => {
    if (isFirestoreMode()) {
      try {
        const live = await firestoreDb.getLiveAttendance(dateKey);
        if (live && live.length > 0) return live;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Live attendance read failed, using fallback:', err);
      }
    }
    return mockDb.getLiveAttendance(dateKey);
  },

  getLiveLeaves: async () => {
    if (isFirestoreMode()) {
      try {
        const live = await firestoreDb.getLiveLeaves();
        if (live && live.length > 0) return live;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Live leaves read failed, using fallback:', err);
      }
    }
    return mockDb.getLiveLeaves();
  },

  getLiveShiftSettings: async () => {
    if (isFirestoreMode()) {
      try {
        const live = await firestoreDb.getLiveShiftSettings();
        if (live) return live;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Live shift settings read failed, using fallback:', err);
      }
    }
    return mockDb.getLiveShiftSettings();
  },
};
