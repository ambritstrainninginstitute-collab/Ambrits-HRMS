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

  subscribeEmployees: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeEmployees === 'function') {
      return firestoreDb.subscribeEmployees(callback);
    }
    if (typeof mockDb.subscribeEmployees === 'function') {
      return mockDb.subscribeEmployees(callback);
    }
    return () => {};
  },

  // ── Safe isolated writes: targets hrms_* collections or mock memory ────────
  addEmployee: async (employeeData) => {
    if (isFirestoreMode()) {
      return firestoreDb.addEmployee(employeeData);
    }
    return mockDb.addEmployee(employeeData);
  },

  updateEmployee: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updateEmployee(id, patch);
    }
    return mockDb.updateEmployee(id, patch);
  },

  addPayrollRecord: async (record) => {
    if (isFirestoreMode()) {
      return firestoreDb.addPayrollRecord(record);
    }
    return mockDb.addPayrollRecord(record);
  },

  updatePayrollRecord: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updatePayrollRecord(id, patch);
    }
    return mockDb.updatePayrollRecord(id, patch);
  },

  addCandidate: async (candidateData) => {
    if (isFirestoreMode()) {
      return firestoreDb.addCandidate(candidateData);
    }
    return mockDb.addCandidate(candidateData);
  },

  updateCandidateStage: async (id, stage) => {
    if (isFirestoreMode()) {
      return firestoreDb.updateCandidateStage(id, stage);
    }
    return mockDb.updateCandidateStage(id, stage);
  },

  addAsset: async (assetData) => {
    if (isFirestoreMode()) {
      return firestoreDb.addAsset(assetData);
    }
    return mockDb.addAsset(assetData);
  },

  updateAsset: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updateAsset(id, patch);
    }
    return mockDb.updateAsset(id, patch);
  },

  saveSettings: async (rules) => {
    if (isFirestoreMode()) {
      return firestoreDb.saveSettings(rules);
    }
    return mockDb.saveSettings ? mockDb.saveSettings(rules) : Promise.resolve();
  },

  queueAimsExpense: async (payout) => {
    if (isFirestoreMode()) {
      return firestoreDb.queueAimsExpense(payout);
    }
    return Promise.resolve({ success: true, mode: 'mock' });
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

