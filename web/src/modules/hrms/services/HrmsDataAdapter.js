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

// ── STRICT READ-ONLY GUARD — All write methods blocked during testing ──
const _blocked = (method) => {
  console.warn(`[HRMS READ-ONLY] '${method}' is blocked. HRMS is in read-only mode — no writes to production data during testing.`);
  return Promise.resolve(null);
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

  // ponytail: strict read-only guard — all write operations intercepted with safe simulated success
  addEmployee:         () => _blocked('addEmployee'),
  updateEmployee:      (id, patch) => {
    console.warn(`[HRMS READ-ONLY] updateEmployee intercepted for ${id}. Stored in UI state only.`);
    return Promise.resolve({ success: true, id, readOnly: true, patch });
  },
  addPayrollRecord:    () => _blocked('addPayrollRecord'),
  updatePayrollRecord: (id, patch) => {
    console.warn(`[HRMS READ-ONLY] updatePayrollRecord intercepted for ${id}. Stored in UI state only.`);
    return Promise.resolve({ success: true, id, readOnly: true, patch });
  },
  addCandidate:        () => _blocked('addCandidate'),
  updateCandidateStage: () => _blocked('updateCandidateStage'),
  addAsset:            () => _blocked('addAsset'),
  updateAsset:         () => _blocked('updateAsset'),
  saveSettings:        () => _blocked('saveSettings'),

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

