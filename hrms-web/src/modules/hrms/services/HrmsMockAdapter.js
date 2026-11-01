// web/src/modules/hrms/services/HrmsMockAdapter.js
// Dev / demo adapter — wraps mockData.js with in-memory mutation.
// Swap to HrmsFirestoreAdapter in P4 by changing the import in each hook.

import {
  initialEmployees,
  initialPayrollRecords,
  initialCandidates,
  initialAssets,
  initialNewHires,
  initialExitCases,
  initialInterviews,
  initialExpenses,
  initialOpenPositions,
  initialJobDescriptions,
} from '../mockData';
import { validateLeaveRequest } from './leaveLedger';

// In-memory mutable clones — changes survive within the session
let _employees  = initialEmployees.map(e => ({ ...e }));
let _payroll    = initialPayrollRecords.map(r => ({ ...r }));
let _candidates = initialCandidates.map(c => ({ ...c }));
let _assets     = initialAssets.map(a => ({ ...a }));
let _onboarding = (initialNewHires || []).map(h => ({ ...h }));
let _offboarding = (initialExitCases || []).map(c => ({ ...c }));
let _documents  = [];
let _interviews = (initialInterviews || []).map(i => ({ ...i }));
let _expenses   = (initialExpenses || []).map(e => ({ ...e }));
let _goals      = [];
let _feedback   = [];
let _appraisals = [];
// The old UI kept the opening and its description in two places keyed by title.
// A job posting is one doc now, so flatten them here as well.
let _jobPostings = initialOpenPositions.map((job) => ({
  ...(initialJobDescriptions[job.title] || {}),
  ...job,
  status: 'published',
}));

export const db = {
  // ── Employees ──────────────────────────────────────────────────────
  getEmployees: () =>
    Promise.resolve(_employees),

  addEmployee: (emp) => {
    _employees.unshift(emp);
    return Promise.resolve(emp);
  },

  updateEmployee: (id, patch) => {
    _employees = _employees.map(e => (e.id === id || e.employeeId === id) ? { ...e, ...patch } : e);
    return Promise.resolve();
  },

  // ── Payroll ────────────────────────────────────────────────────────
  getPayrollRecords: () =>
    Promise.resolve(_payroll),

  addPayrollRecord: (rec) => {
    _payroll.unshift(rec);
    return Promise.resolve(rec);
  },

  updatePayrollRecord: (id, patch) => {
    _payroll = _payroll.map(r => r.id === id ? { ...r, ...patch } : r);
    return Promise.resolve();
  },

  settlePayment: () => Promise.resolve({ success: true, loanApplied: false }),
  undoPayment: () => Promise.resolve({ success: true, loanApplied: false }),
  savePayslip: (p) => Promise.resolve({ id: `${p.employeeId}_mock`, monthKey: '' }),
  getPayslips: () => Promise.resolve([]),
  deletePayslip: () => Promise.resolve({ id: null }),
  withdrawLeaveRequest: (id) => Promise.resolve({ success: true, id }),
  requestAttendanceCorrection: () => Promise.resolve({ id: 'corr_mock' }),
  requestPayslip: ({ employeeId, monthKey }) => Promise.resolve({ id: `payslipreq_${employeeId}_${monthKey}`, deduped: false }),
  getPayslipRequests: () => Promise.resolve([]),
  resolvePayslipRequest: (id) => Promise.resolve({ id }),

  // ── ATS Candidates ─────────────────────────────────────────────────
  getCandidates: () =>
    Promise.resolve(_candidates),

  addCandidate: (cand) => {
    const row = { id: `cand-${Date.now()}`, ...cand }; // the board and stage moves look candidates up by id
    _candidates.unshift(row);
    return Promise.resolve(row);
  },

  updateCandidate: (id, updates = {}) => {
    _candidates = _candidates.map(c => c.id === id ? { ...c, ...updates } : c);
    return Promise.resolve({ success: true, id, ...updates });
  },

  updateCandidateStage: (id, stage, extra = {}) => {
    _candidates = _candidates.map(c => c.id === id ? { ...c, status: stage, stage, ...extra } : c);
    return Promise.resolve({ success: true, id, stage, ...extra });
  },

  updateCandidateRating: (id, rating, note) => {
    _candidates = _candidates.map(c => c.id === id ? { ...c, rating, ratingNote: note || '' } : c);
    return Promise.resolve();
  },

  getScreeningSet: () => Promise.resolve(null),
  getApplicationDetails: () => Promise.resolve(null),
  deleteCandidate: (id) => Promise.resolve({ success: true, id }),
  uploadFormAsset: () => Promise.reject(new Error('Image upload needs the live database.')),
  uploadPaymentProof: () => Promise.reject(new Error('Upload needs the live database.')),
  getPaymentProofUrl: () => Promise.reject(new Error('Needs the live database.')),
  deletePaymentProof: () => Promise.resolve(),
  getCareersFileUrl: () => Promise.reject(new Error('File viewing needs the live database.')),

  // ── Job postings ───────────────────────────────────────────────────
  getJobPostings: () => Promise.resolve(_jobPostings),

  subscribeJobPostings: (cb) => { cb(_jobPostings); return () => {}; },

  addJobPosting: (job) => {
    const rec = { id: `JOB-${Date.now()}`, status: 'draft', ...job };
    _jobPostings = [rec, ..._jobPostings];
    return Promise.resolve(rec);
  },

  updateJobPosting: (id, patch) => {
    _jobPostings = _jobPostings.map(j => (j.id === id ? { ...j, ...patch } : j));
    return Promise.resolve({ success: true, id });
  },

  // ── Assets ─────────────────────────────────────────────────────────
  getAssets: () =>
    Promise.resolve(_assets),

  addAsset: (asset) => {
    _assets.unshift(asset);
    return Promise.resolve(asset);
  },

  updateAsset: (id, patch) => {
    _assets = _assets.map(a => a.id === id ? { ...a, ...patch } : a);
    return Promise.resolve();
  },

  // ── Leave Requests ──────────────────────────────────────────────────
  addLeaveRequest: (leave) => {
    validateLeaveRequest(leave);
    const item = { id: `leave-${Date.now()}`, ...leave };
    return Promise.resolve(item);
  },
  updateLeaveRequestStatus: (id, statusOrPatch) => {
    const patch = typeof statusOrPatch === 'object' && statusOrPatch !== null ? statusOrPatch : { status: statusOrPatch };
    return Promise.resolve({ success: true, id, ...patch });
  },
  queueAimsExpense: (payout) => {
    return Promise.resolve({ success: true, mode: 'mock', outboxId: payout?.payoutId || `mock-payout-${Date.now()}` });
  },

  // ── Helpdesk ────────────────────────────────────────────────────────
  getHelpdeskTickets: () => Promise.resolve([]),
  subscribeHelpdeskTickets: (cb) => { cb([]); return () => {}; },
  createHelpdeskTicket: (ticket) => {
    const item = { id: `ticket-${Date.now()}`, ...ticket };
    return Promise.resolve(item);
  },
  updateHelpdeskTicket: (id, patch) => {
    return Promise.resolve({ success: true, id, ...patch });
  },

  // ── Live Read Fallbacks ─────────────────────────────────────────────
  getLiveAttendance: () => Promise.resolve([]),
  getLiveLeaves: () => Promise.resolve([]),
  getLiveShiftSettings: () => Promise.resolve({ start: '09:00', end: '18:00', graceMinutes: 15, minWorkHours: 8, maxBreakMinutes: 60 }),

  // ── Onboarding ──────────────────────────────────────────────────────
  getOnboardingHires: () => Promise.resolve(_onboarding),
  addOnboardingHire: (hire) => {
    const item = { id: hire.id || `hire-${Date.now()}`, ...hire };
    _onboarding.unshift(item);
    return Promise.resolve(item);
  },
  updateOnboardingHire: (id, patch) => {
    _onboarding = _onboarding.map(h => h.id === id ? { ...h, ...patch } : h);
    return Promise.resolve({ success: true, id, patch });
  },

  // ── Offboarding ─────────────────────────────────────────────────────
  getOffboardingCases: () => Promise.resolve(_offboarding),
  addOffboardingCase: (c) => {
    const item = { id: c.id || `exit-${Date.now()}`, ...c };
    _offboarding.unshift(item);
    return Promise.resolve(item);
  },
  updateOffboardingCase: (id, patch) => {
    _offboarding = _offboarding.map(c => c.id === id ? { ...c, ...patch } : c);
    return Promise.resolve({ success: true, id, patch });
  },

  // ── Documents ───────────────────────────────────────────────────────
  getDocuments: (empId) => {
    if (!empId || empId === 'All') return Promise.resolve(_documents);
    return Promise.resolve(_documents.filter(d => d.employeeId === empId));
  },
  uploadDocument: (file, metadata) => {
    const item = {
      id: `doc-${Date.now()}`,
      ...metadata,
      downloadUrl: metadata.downloadUrl || null,
      uploadedAt: new Date().toISOString().slice(0, 10),
    };
    _documents.unshift(item);
    return Promise.resolve(item);
  },
  deleteDocument: (id) => {
    _documents = _documents.filter(d => d.id !== id);
    return Promise.resolve({ success: true, id });
  },

  // ── ATS Interviews ──────────────────────────────────────────────────
  getInterviews: () => Promise.resolve(_interviews),
  addInterview: (data) => {
    const item = { id: data.id || `int-${Date.now()}`, ...data };
    _interviews.unshift(item);
    return Promise.resolve(item);
  },
  updateInterview: (id, patch) => {
    _interviews = _interviews.map(i => i.id === id ? { ...i, ...patch } : i);
    return Promise.resolve({ success: true, id, patch });
  },

  // ── Expenses ────────────────────────────────────────────────────────
  getExpenses: () => Promise.resolve([..._expenses]),
  addExpense: (data) => {
    const item = { id: data.id || `exp-${Date.now()}`, ...data };
    _expenses.unshift(item);
    return Promise.resolve(item);
  },
  updateExpense: (id, patch) => {
    _expenses = _expenses.map(e => e.id === id ? { ...e, ...patch } : e);
    return Promise.resolve({ success: true, id, patch });
  },
  deleteExpense: (id) => {
    _expenses = _expenses.filter(e => e.id !== id);
    return Promise.resolve({ success: true, id });
  },

  // ── Performance Management ──────────────────────────────────────────
  getPerformanceGoals: () => Promise.resolve([..._goals]),
  addPerformanceGoal: (data) => {
    const item = { id: data.id || `GOAL-${Date.now()}`, ...data };
    _goals.unshift(item);
    return Promise.resolve(item);
  },
  updatePerformanceGoal: (id, patch) => {
    _goals = _goals.map(g => g.id === id ? { ...g, ...patch } : g);
    return Promise.resolve({ success: true, id, patch });
  },
  getPerformanceFeedback: () => Promise.resolve([..._feedback]),
  addPerformanceFeedback: (data) => {
    const item = { id: data.id || `FBK-${Date.now()}`, ...data };
    _feedback.unshift(item);
    return Promise.resolve(item);
  },
  getPerformanceReviews: () => Promise.resolve([..._appraisals]),
  submitAppraisalReview: (data) => {
    const item = { id: data.id || `APP-${Date.now()}`, ...data };
    _appraisals.unshift(item);
    return Promise.resolve(item);
  },
  getSalaryAppraisals: () => Promise.resolve(_appraisals.filter(r => r.type === 'SALARY_APPRAISAL' || r.appraisalPercentage != null)),
  submitSalaryAppraisal: (data) => {
    const item = {
      id: data.id || `SAL-APP-${Date.now()}`,
      type: 'SALARY_APPRAISAL',
      ...data,
      createdAt: new Date().toISOString(),
    };
    _appraisals.unshift(item);
    return Promise.resolve(item);
  },

  // ── Employee Subscription & Settings Parity ───────────────────────────
  subscribeEmployees: (callback) => {
    if (typeof callback === 'function') {
      callback([..._employees]);
    }
    return () => {};
  },
  getSettings: () => Promise.resolve(null),
  saveSettings: (rules) => Promise.resolve({ success: true, rules }),
};
