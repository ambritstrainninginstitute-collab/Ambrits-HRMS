// web/src/modules/hrms/services/HrmsMockAdapter.js
// Dev / demo adapter — wraps mockData.js with in-memory mutation.
// Swap to HrmsFirestoreAdapter in P4 by changing the import in each hook.

import {
  initialEmployees,
  initialPayrollRecords,
  initialCandidates,
  initialAssets,
} from '../mockData';

// In-memory mutable clones — changes survive within the session
let _employees  = initialEmployees.map(e => ({ ...e }));
let _payroll    = initialPayrollRecords.map(r => ({ ...r }));
let _candidates = initialCandidates.map(c => ({ ...c }));
let _assets     = initialAssets.map(a => ({ ...a }));

export const db = {
  // ── Employees ──────────────────────────────────────────────────────
  getEmployees: () =>
    Promise.resolve(_employees),

  updateEmployee: (id, patch) => {
    _employees = _employees.map(e => e.id === id ? { ...e, ...patch } : e);
    return Promise.resolve();
  },

  // ── Payroll ────────────────────────────────────────────────────────
  getPayrollRecords: () =>
    Promise.resolve(_payroll),

  updatePayrollRecord: (id, patch) => {
    _payroll = _payroll.map(r => r.id === id ? { ...r, ...patch } : r);
    return Promise.resolve();
  },

  // ── ATS Candidates ─────────────────────────────────────────────────
  getCandidates: () =>
    Promise.resolve(_candidates),

  updateCandidateStage: (id, stage) => {
    _candidates = _candidates.map(c => c.id === id ? { ...c, status: stage } : c);
    return Promise.resolve();
  },

  // ── Assets ─────────────────────────────────────────────────────────
  getAssets: () =>
    Promise.resolve(_assets),

  updateAsset: (id, patch) => {
    _assets = _assets.map(a => a.id === id ? { ...a, ...patch } : a);
    return Promise.resolve();
  },
};
