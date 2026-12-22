// web/src/modules/hrms/services/HrmsDataAdapter.js
// Facade: dispatches to Firestore (default) or Mock (localStorage override).
// In Firestore mode every function returns real data — including an honest
// empty array — and propagates errors. The mock path is for local dev only,
// activated by setDataSourceMode('mock'). It NEVER silently activates on an
// empty result or a Firestore error; that masked permission-denied failures
// and showed fake staff mid-demo.

import { db as mockDb } from './HrmsMockAdapter';
import { db as firestoreDb } from './HrmsFirestoreAdapter';

const isFirestoreMode = () => {
  if (typeof window === 'undefined') return true;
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
  // daily HR housekeeping (probation ending / auto-confirm, appraisal due): real data only
  checkDueNotifications: async (emps) => (isFirestoreMode() ? firestoreDb.checkDueNotifications(emps) : undefined),
  getEmployees: async () =>
    isFirestoreMode() ? firestoreDb.getEmployees() : mockDb.getEmployees(),

  subscribeEmployees: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeEmployees === 'function') {
      return firestoreDb.subscribeEmployees(callback);
    }
    if (typeof mockDb.subscribeEmployees === 'function') {
      return mockDb.subscribeEmployees(callback);
    }
    return () => {};
  },

  // ── Safe isolated writes ─────────────────────────────────────────────
  addEmployee: async (employeeData) =>
    isFirestoreMode() ? firestoreDb.addEmployee(employeeData) : mockDb.addEmployee(employeeData),

  updateEmployee: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateEmployee(id, patch) : mockDb.updateEmployee(id, patch),

  addPayrollRecord: async (record) =>
    isFirestoreMode() ? firestoreDb.addPayrollRecord(record) : mockDb.addPayrollRecord(record),

  savePayslip: async (payload, opts) => (isFirestoreMode() ? firestoreDb.savePayslip(payload, opts) : mockDb.savePayslip(payload)),
  notifyHr: async (n) => (isFirestoreMode() ? firestoreDb.notifyHr(n) : undefined),
  markPayslipMailed: async (payload, to) => (isFirestoreMode() ? firestoreDb.markPayslipMailed(payload, to) : true),
  retryAimsSync: async (id) => (isFirestoreMode() ? firestoreDb.retryAimsSync(id) : undefined),
  settlePayment: async (p) => (isFirestoreMode() ? firestoreDb.settlePayment(p) : mockDb.settlePayment(p)),
  attendanceChangedSince: async (id) => (isFirestoreMode() ? firestoreDb.attendanceChangedSince(id) : []),
  undoPayment: async (p) => (isFirestoreMode() ? firestoreDb.undoPayment(p) : mockDb.undoPayment(p)),
  deletePayslip: async (payload) => (isFirestoreMode() ? firestoreDb.deletePayslip(payload) : mockDb.deletePayslip(payload)),
  withdrawLeaveRequest: async (id) => (isFirestoreMode() ? firestoreDb.withdrawLeaveRequest(id) : mockDb.withdrawLeaveRequest(id)),
  requestPayslip: async (r) => (isFirestoreMode() ? firestoreDb.requestPayslip(r) : mockDb.requestPayslip(r)),
  getPayslipRequests: async () => (isFirestoreMode() ? firestoreDb.getPayslipRequests() : mockDb.getPayslipRequests()),
  resolvePayslipRequest: async (id) => (isFirestoreMode() ? firestoreDb.resolvePayslipRequest(id) : mockDb.resolvePayslipRequest(id)),
  requestAttendanceCorrection: async (req) => (isFirestoreMode() ? firestoreDb.requestAttendanceCorrection(req) : mockDb.requestAttendanceCorrection(req)),
  getPayslips: async (opts) => (isFirestoreMode() ? firestoreDb.getPayslips(opts) : mockDb.getPayslips(opts)),
  updatePayrollRecord: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updatePayrollRecord(id, patch) : mockDb.updatePayrollRecord(id, patch),

  addCandidate: async (candidateData) =>
    isFirestoreMode() ? firestoreDb.addCandidate(candidateData) : mockDb.addCandidate(candidateData),

  updateCandidate: async (id, updates = {}) =>
    isFirestoreMode() ? firestoreDb.updateCandidate(id, updates) : mockDb.updateCandidate(id, updates),

  updateCandidateStage: async (id, stage, extra = {}) =>
    isFirestoreMode() ? firestoreDb.updateCandidateStage(id, stage, extra) : mockDb.updateCandidateStage(id, stage, extra),

  updateCandidateRating: async (id, rating, note) =>
    isFirestoreMode() ? firestoreDb.updateCandidateRating(id, rating, note) : mockDb.updateCandidateRating(id, rating, note),

  addAsset: async (assetData) =>
    isFirestoreMode() ? firestoreDb.addAsset(assetData) : mockDb.addAsset(assetData),

  updateAsset: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateAsset(id, patch) : mockDb.updateAsset(id, patch),

  saveSettings: async (rules) => {
    if (isFirestoreMode()) return firestoreDb.saveSettings(rules);
    return mockDb.saveSettings ? mockDb.saveSettings(rules) : Promise.resolve();
  },

  queueAimsExpense: async (payout) =>
    isFirestoreMode() ? firestoreDb.queueAimsExpense(payout) : Promise.resolve({ success: true, mode: 'mock' }),

  // No mock fallback on payroll: fake salaries on a real payslip are worse
  // than an empty one.
  getLeaverFinalDays: async (emp, exitKey) =>
    isFirestoreMode() ? firestoreDb.getLeaverFinalDays(emp, exitKey) : { days: null, paidOnSheet: false },
  getPayrollRecords: async (cycle, opts) =>
    isFirestoreMode() ? (await firestoreDb.getPayrollRecords(cycle, opts)) || [] : mockDb.getPayrollRecords(),

  getCandidates: async () =>
    isFirestoreMode() ? firestoreDb.getCandidates() : mockDb.getCandidates(),

  getScreeningSet: async (id) =>
    isFirestoreMode() ? firestoreDb.getScreeningSet(id) : mockDb.getScreeningSet(id),

  uploadPaymentProof: async (...a) => (isFirestoreMode() ? firestoreDb.uploadPaymentProof(...a) : mockDb.uploadPaymentProof(...a)),
  getPaymentProofUrl: async (p) => (isFirestoreMode() ? firestoreDb.getPaymentProofUrl(p) : mockDb.getPaymentProofUrl(p)),
  deletePaymentProof: async (p) => (isFirestoreMode() ? firestoreDb.deletePaymentProof(p) : mockDb.deletePaymentProof(p)),
  uploadFormAsset: async (file) =>
    isFirestoreMode() ? firestoreDb.uploadFormAsset(file) : mockDb.uploadFormAsset(file),

  getApplicationDetails: async (id) =>
    isFirestoreMode() ? firestoreDb.getApplicationDetails(id) : mockDb.getApplicationDetails(id),

  deleteCandidate: async (id) =>
    isFirestoreMode() ? firestoreDb.deleteCandidate(id) : mockDb.deleteCandidate(id),

  getCareersFileUrl: async (path) =>
    isFirestoreMode() ? firestoreDb.getCareersFileUrl(path) : mockDb.getCareersFileUrl(path),

  // Job postings: no fallback — an empty list must read as empty.
  getJobPostings: async () =>
    isFirestoreMode() ? firestoreDb.getJobPostings() : mockDb.getJobPostings(),

  subscribeJobPostings: (callback, onError) =>
    isFirestoreMode() ? firestoreDb.subscribeJobPostings(callback, onError) : mockDb.subscribeJobPostings(callback),

  addJobPosting: async (job) =>
    isFirestoreMode() ? firestoreDb.addJobPosting(job) : mockDb.addJobPosting(job),

  updateJobPosting: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateJobPosting(id, patch) : mockDb.updateJobPosting(id, patch),

  getAssets: async () =>
    isFirestoreMode() ? firestoreDb.getAssets() : mockDb.getAssets(),

  // AIMS: null on error is correct — UI shows "—".
  getAimsMonthlyEnrollmentCount: async () => {
    if (!isFirestoreMode()) return null;
    try {
      return await firestoreDb.getAimsMonthlyEnrollmentCount();
    } catch (err) {
      console.warn('[HrmsDataAdapter] AIMS enrollment count unavailable:', err);
      return null;
    }
  },

  getSettings: async () => {
    if (!isFirestoreMode()) return null;
    try {
      return await firestoreDb.getSettings();
    } catch (err) {
      console.warn('[HrmsDataAdapter] Firestore getSettings failed:', err);
      return null;
    }
  },

  getLiveAttendance: async (dateKey) =>
    isFirestoreMode() ? firestoreDb.getLiveAttendance(dateKey) : mockDb.getLiveAttendance(dateKey),

  getLiveLeaves: async () =>
    isFirestoreMode() ? firestoreDb.getLiveLeaves() : mockDb.getLiveLeaves(),

  subscribeToLiveLeaves: (callback, opts) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToLiveLeaves === 'function') {
      return firestoreDb.subscribeToLiveLeaves(callback, opts);
    }
    callback(mockDb.getLiveLeaves());
    return () => {};
  },

  subscribeHelpdeskTickets: (callback, opts) =>
    isFirestoreMode() ? firestoreDb.subscribeHelpdeskTickets(callback, opts) : mockDb.subscribeHelpdeskTickets(callback),

  subscribeToLetters: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToLetters === 'function') {
      return firestoreDb.subscribeToLetters(callback);
    }
    callback([]);
    return () => {};
  },

  subscribeToMyLetters: (callback, opts) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToMyLetters === 'function') {
      return firestoreDb.subscribeToMyLetters(callback, opts);
    }
    callback([]);
    return () => {};
  },

  createLetter: async (letterData) => {
    if (isFirestoreMode() && typeof firestoreDb.createLetter === 'function') {
      return firestoreDb.createLetter(letterData);
    }
    return { id: `local-${Date.now()}`, ...letterData };
  },

  getLiveShiftSettings: async () =>
    isFirestoreMode() ? firestoreDb.getLiveShiftSettings() : mockDb.getLiveShiftSettings(),

  addLeaveRequest: async (leaveData) =>
    isFirestoreMode() ? firestoreDb.addLeaveRequest(leaveData) : mockDb.addLeaveRequest(leaveData),

  updateLeaveRequestStatus: async (id, status) =>
    isFirestoreMode() ? firestoreDb.updateLeaveRequestStatus(id, status) : mockDb.updateLeaveRequestStatus(id, status),

  getHelpdeskTickets: async (opts) =>
    isFirestoreMode() ? firestoreDb.getHelpdeskTickets(opts) : mockDb.getHelpdeskTickets(),

  createHelpdeskTicket: async (ticketData) =>
    isFirestoreMode() ? firestoreDb.createHelpdeskTicket(ticketData) : mockDb.createHelpdeskTicket(ticketData),

  updateHelpdeskTicket: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateHelpdeskTicket(id, patch) : mockDb.updateHelpdeskTicket(id, patch),

  // ── Onboarding ──────────────────────────────────────────────────────
  getOnboardingHires: async () =>
    isFirestoreMode() ? firestoreDb.getOnboardingHires() : mockDb.getOnboardingHires(),

  // Notifications: honest empty bell in mock mode, no fakes.
  subscribeToNotifications: (employeeIds, callback) => {
    if (isFirestoreMode()) return firestoreDb.subscribeToNotifications(employeeIds, callback);
    callback([]);
    return () => {};
  },

  syncPaidPayrollNet: async (...a) => (isFirestoreMode() ? firestoreDb.syncPaidPayrollNet(...a) : false),
  dismissNotification: async (id) => (isFirestoreMode() ? firestoreDb.dismissNotification(id) : null),
  markNotificationRead: async (id) =>
    isFirestoreMode() ? firestoreDb.markNotificationRead(id) : null,

  subscribeToOnboardingHires: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToOnboardingHires === 'function') {
      return firestoreDb.subscribeToOnboardingHires(callback);
    }
    mockDb.getOnboardingHires().then(callback);
    return () => {};
  },

  addOnboardingHire: async (hire) =>
    isFirestoreMode() ? firestoreDb.addOnboardingHire(hire) : mockDb.addOnboardingHire(hire),

  updateOnboardingHire: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateOnboardingHire(id, patch) : mockDb.updateOnboardingHire(id, patch),

  // ── Offboarding ─────────────────────────────────────────────────────
  getOffboardingCases: async () =>
    isFirestoreMode() ? firestoreDb.getOffboardingCases() : mockDb.getOffboardingCases(),

  subscribeToOffboardingCases: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToOffboardingCases === 'function') {
      return firestoreDb.subscribeToOffboardingCases(callback);
    }
    mockDb.getOffboardingCases().then(callback);
    return () => {};
  },

  addOffboardingCase: async (c) =>
    isFirestoreMode() ? firestoreDb.addOffboardingCase(c) : mockDb.addOffboardingCase(c),

  updateOffboardingCase: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateOffboardingCase(id, patch) : mockDb.updateOffboardingCase(id, patch),

  // ── Document Vault ──────────────────────────────────────────────────
  getDocuments: async (employeeId) =>
    isFirestoreMode() ? firestoreDb.getDocuments(employeeId) : mockDb.getDocuments(employeeId),

  uploadDocument: async (file, metadata) =>
    isFirestoreMode() ? firestoreDb.uploadDocument(file, metadata) : mockDb.uploadDocument(file, metadata),

  deleteDocument: async (id, storagePath) =>
    isFirestoreMode() ? firestoreDb.deleteDocument(id, storagePath) : mockDb.deleteDocument(id),

  // ── ATS Interviews ──────────────────────────────────────────────────
  getInterviews: async (onError) =>
    isFirestoreMode() ? firestoreDb.getInterviews(onError) : mockDb.getInterviews(),

  addInterview: async (data) =>
    isFirestoreMode() ? firestoreDb.addInterview(data) : mockDb.addInterview(data),

  updateInterview: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateInterview(id, patch) : mockDb.updateInterview(id, patch),

  // ── Expenses ────────────────────────────────────────────────────────
  getExpenses: async () =>
    isFirestoreMode() ? firestoreDb.getExpenses() : mockDb.getExpenses(),

  subscribeToExpenses: (callback, opts) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToExpenses === 'function') {
      return firestoreDb.subscribeToExpenses(callback, opts);
    }
    mockDb.getExpenses().then(callback);
    return () => {};
  },

  addExpense: async (data) =>
    isFirestoreMode() ? firestoreDb.addExpense(data) : mockDb.addExpense(data),

  updateExpense: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateExpense(id, patch) : mockDb.updateExpense(id, patch),

  deleteExpense: async (id) =>
    isFirestoreMode() ? firestoreDb.deleteExpense(id) : mockDb.deleteExpense(id),

  uploadExpenseReceipt: async (fileOrBlob, meta) =>
    isFirestoreMode() ? firestoreDb.uploadExpenseReceipt(fileOrBlob, meta) : { storagePath: null, downloadUrl: null },

  // ── Performance Management ──────────────────────────────────────────
  getPerformanceGoals: async () =>
    isFirestoreMode() ? firestoreDb.getPerformanceGoals() : mockDb.getPerformanceGoals(),

  subscribeToPerformanceGoals: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToPerformanceGoals === 'function') {
      return firestoreDb.subscribeToPerformanceGoals(callback);
    }
    mockDb.getPerformanceGoals().then(callback);
    return () => {};
  },

  addPerformanceGoal: async (data) =>
    isFirestoreMode() ? firestoreDb.addPerformanceGoal(data) : mockDb.addPerformanceGoal(data),

  subscribeToPerformanceFeedback: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToPerformanceFeedback === 'function') {
      return firestoreDb.subscribeToPerformanceFeedback(callback);
    }
    mockDb.getPerformanceFeedback().then(callback);
    return () => {};
  },

  addPerformanceFeedback: async (data) =>
    isFirestoreMode() ? firestoreDb.addPerformanceFeedback(data) : mockDb.addPerformanceFeedback(data),

  updatePerformanceGoal: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updatePerformanceGoal(id, patch) : mockDb.updatePerformanceGoal(id, patch),

  // No fallback: an employee with no reviews yet should read as empty,
  // not as fabricated mock reviews.
  getPerformanceReviews: async (opts) =>
    isFirestoreMode() ? firestoreDb.getPerformanceReviews(opts) : mockDb.getPerformanceReviews(),

  submitAppraisalReview: async (data) =>
    isFirestoreMode() ? firestoreDb.submitAppraisalReview(data) : mockDb.submitAppraisalReview(data),

  getSalaryAppraisals: async () =>
    isFirestoreMode() ? firestoreDb.getSalaryAppraisals() : mockDb.getSalaryAppraisals(),

  submitSalaryAppraisal: async (data) =>
    isFirestoreMode() ? firestoreDb.submitSalaryAppraisal(data) : mockDb.submitSalaryAppraisal(data),

  // ── Announcements ────────────────────────────────────────────────────
  subscribeToAnnouncements: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToAnnouncements === 'function') {
      return firestoreDb.subscribeToAnnouncements(callback);
    }
    callback([]);
    return () => {};
  },

  addAnnouncement: async (data) =>
    isFirestoreMode() ? firestoreDb.addAnnouncement(data) : Promise.resolve({ id: `local-${Date.now()}`, ...data }),

  updateAnnouncement: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateAnnouncement(id, patch) : Promise.resolve(),

  // ── Dynamic Leave Policies & Custom Quotas ───────────────────────────
  getLeavePolicy: async () =>
    isFirestoreMode() && typeof firestoreDb.getLeavePolicy === 'function' ? firestoreDb.getLeavePolicy() : null,

  saveLeavePolicy: async (policy) =>
    isFirestoreMode() && typeof firestoreDb.saveLeavePolicy === 'function' ? firestoreDb.saveLeavePolicy(policy) : Promise.resolve({ success: true, policy }),

  subscribeLeavePolicy: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeLeavePolicy === 'function') {
      return firestoreDb.subscribeLeavePolicy(callback);
    }
    callback(null);
    return () => {};
  },

  updateEmployeeCustomLeaves: async (employeeId, customLeaves, balancePatch = null) =>
    isFirestoreMode() && typeof firestoreDb.updateEmployeeCustomLeaves === 'function'
      ? firestoreDb.updateEmployeeCustomLeaves(employeeId, customLeaves, balancePatch)
      : mockDb.updateEmployee(employeeId, { customLeaves, ...(balancePatch ? { leaveBalance: balancePatch } : {}) }),
};

