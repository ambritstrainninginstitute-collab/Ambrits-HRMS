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

  // No mock fallback on failure: fake salaries on a real payslip are worse
  // than an empty one.
  getPayrollRecords: async (cycle, opts) => {
    if (isFirestoreMode()) return (await firestoreDb.getPayrollRecords(cycle, opts)) || [];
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

  getScreeningSet: async (id) =>
    isFirestoreMode() ? firestoreDb.getScreeningSet(id) : mockDb.getScreeningSet(id),

  uploadFormAsset: async (file) =>
    isFirestoreMode() ? firestoreDb.uploadFormAsset(file) : mockDb.uploadFormAsset(file),

  getApplicationDetails: async (id) =>
    isFirestoreMode() ? firestoreDb.getApplicationDetails(id) : mockDb.getApplicationDetails(id),
  getCareersFileUrl: async (path) =>
    isFirestoreMode() ? firestoreDb.getCareersFileUrl(path) : mockDb.getCareersFileUrl(path),

  // Job postings dispatch straight through — no empty-result fallback. An
  // empty careers list must read as empty, never as demo vacancies.
  getJobPostings: async () =>
    isFirestoreMode() ? firestoreDb.getJobPostings() : mockDb.getJobPostings(),

  subscribeJobPostings: (callback) =>
    isFirestoreMode() ? firestoreDb.subscribeJobPostings(callback) : mockDb.subscribeJobPostings(callback),

  addJobPosting: async (job) =>
    isFirestoreMode() ? firestoreDb.addJobPosting(job) : mockDb.addJobPosting(job),

  updateJobPosting: async (id, patch) =>
    isFirestoreMode() ? firestoreDb.updateJobPosting(id, patch) : mockDb.updateJobPosting(id, patch),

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

  // Read-only AIMS enrollment count for the Departmental KPIs tab.
  // Mock mode has no AIMS bridge, so null => UI shows an honest "—".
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
        if (Array.isArray(live)) return live;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Live leaves read failed, using fallback:', err);
      }
    }
    return mockDb.getLiveLeaves();
  },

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

  createLetter: async (letterData) => {
    if (isFirestoreMode() && typeof firestoreDb.createLetter === 'function') {
      return firestoreDb.createLetter(letterData);
    }
    return { id: `local-${Date.now()}`, ...letterData };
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

  addLeaveRequest: async (leaveData) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.addLeaveRequest(leaveData);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore addLeaveRequest failed, using fallback:', err);
      }
    }
    return mockDb.addLeaveRequest(leaveData);
  },

  updateLeaveRequestStatus: async (id, status) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.updateLeaveRequestStatus(id, status);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore updateLeaveRequestStatus failed, using fallback:', err);
      }
    }
    return mockDb.updateLeaveRequestStatus(id, status);
  },

  getHelpdeskTickets: async (opts) => {
    if (isFirestoreMode()) {
      try {
        const live = await firestoreDb.getHelpdeskTickets(opts);
        if (live) return live;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getHelpdeskTickets failed, using fallback:', err);
      }
    }
    return mockDb.getHelpdeskTickets();
  },

  createHelpdeskTicket: async (ticketData) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.createHelpdeskTicket(ticketData);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore createHelpdeskTicket failed, using fallback:', err);
      }
    }
    return mockDb.createHelpdeskTicket(ticketData);
  },

  updateHelpdeskTicket: async (id, patch) => {
    if (isFirestoreMode()) {
      try {
        return await firestoreDb.updateHelpdeskTicket(id, patch);
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore updateHelpdeskTicket failed, using fallback:', err);
      }
    }
    return mockDb.updateHelpdeskTicket(id, patch);
  },

  // ── Onboarding ──────────────────────────────────────────────────────
  getOnboardingHires: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getOnboardingHires();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getOnboardingHires failed, using fallback:', err);
      }
    }
    return mockDb.getOnboardingHires();
  },

  // Mock mode has no notification source — an honest empty bell, no fakes.
  subscribeToNotifications: (employeeIds, callback) => {
    if (isFirestoreMode()) return firestoreDb.subscribeToNotifications(employeeIds, callback);
    callback([]);
    return () => {};
  },

  markNotificationRead: async (id) => {
    if (isFirestoreMode()) return firestoreDb.markNotificationRead(id);
    return null;
  },

  subscribeToOnboardingHires: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToOnboardingHires === 'function') {
      return firestoreDb.subscribeToOnboardingHires(callback);
    }
    mockDb.getOnboardingHires().then(callback);
    return () => {};
  },

  addOnboardingHire: async (hire) => {
    if (isFirestoreMode()) {
      return firestoreDb.addOnboardingHire(hire);
    }
    return mockDb.addOnboardingHire(hire);
  },

  updateOnboardingHire: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updateOnboardingHire(id, patch);
    }
    return mockDb.updateOnboardingHire(id, patch);
  },

  // ── Offboarding ─────────────────────────────────────────────────────
  getOffboardingCases: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getOffboardingCases();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getOffboardingCases failed, using fallback:', err);
      }
    }
    return mockDb.getOffboardingCases();
  },

  subscribeToOffboardingCases: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToOffboardingCases === 'function') {
      return firestoreDb.subscribeToOffboardingCases(callback);
    }
    mockDb.getOffboardingCases().then(callback);
    return () => {};
  },

  addOffboardingCase: async (c) => {
    if (isFirestoreMode()) {
      return firestoreDb.addOffboardingCase(c);
    }
    return mockDb.addOffboardingCase(c);
  },

  updateOffboardingCase: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updateOffboardingCase(id, patch);
    }
    return mockDb.updateOffboardingCase(id, patch);
  },

  // ── Document Vault ──────────────────────────────────────────────────
  getDocuments: async (employeeId) => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getDocuments(employeeId);
        if (data) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getDocuments failed, using fallback:', err);
      }
    }
    return mockDb.getDocuments(employeeId);
  },

  uploadDocument: async (file, metadata) => {
    if (isFirestoreMode()) {
      return firestoreDb.uploadDocument(file, metadata);
    }
    return mockDb.uploadDocument(file, metadata);
  },

  deleteDocument: async (id, storagePath) => {
    if (isFirestoreMode()) {
      return firestoreDb.deleteDocument(id, storagePath);
    }
    return mockDb.deleteDocument(id);
  },

  // ── ATS Interviews ──────────────────────────────────────────────────
  getInterviews: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getInterviews();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getInterviews failed, using fallback:', err);
      }
    }
    return mockDb.getInterviews();
  },

  addInterview: async (data) => {
    if (isFirestoreMode()) {
      return firestoreDb.addInterview(data);
    }
    return mockDb.addInterview(data);
  },

  updateInterview: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updateInterview(id, patch);
    }
    return mockDb.updateInterview(id, patch);
  },

  // ── Expenses ────────────────────────────────────────────────────────
  getExpenses: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getExpenses();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getExpenses failed, using fallback:', err);
      }
    }
    return mockDb.getExpenses();
  },

  subscribeToExpenses: (callback, opts) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToExpenses === 'function') {
      return firestoreDb.subscribeToExpenses(callback, opts);
    }
    mockDb.getExpenses().then(callback);
    return () => {};
  },

  addExpense: async (data) => {
    if (isFirestoreMode()) {
      return firestoreDb.addExpense(data);
    }
    return mockDb.addExpense(data);
  },

  updateExpense: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updateExpense(id, patch);
    }
    return mockDb.updateExpense(id, patch);
  },

  deleteExpense: async (id) => {
    if (isFirestoreMode()) {
      return firestoreDb.deleteExpense(id);
    }
    return mockDb.deleteExpense(id);
  },

  uploadExpenseReceipt: async (fileOrBlob, meta) => {
    if (isFirestoreMode()) {
      return firestoreDb.uploadExpenseReceipt(fileOrBlob, meta);
    }
    return { storagePath: null, downloadUrl: null };
  },

  // ── Performance Management ──────────────────────────────────────────
  getPerformanceGoals: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getPerformanceGoals();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getPerformanceGoals failed, using fallback:', err);
      }
    }
    return mockDb.getPerformanceGoals();
  },

  subscribeToPerformanceGoals: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToPerformanceGoals === 'function') {
      return firestoreDb.subscribeToPerformanceGoals(callback);
    }
    mockDb.getPerformanceGoals().then(callback);
    return () => {};
  },

  addPerformanceGoal: async (data) => {
    if (isFirestoreMode()) {
      return firestoreDb.addPerformanceGoal(data);
    }
    return mockDb.addPerformanceGoal(data);
  },

  subscribeToPerformanceFeedback: (callback) => {
    if (isFirestoreMode() && typeof firestoreDb.subscribeToPerformanceFeedback === 'function') {
      return firestoreDb.subscribeToPerformanceFeedback(callback);
    }
    mockDb.getPerformanceFeedback().then(callback);
    return () => {};
  },

  addPerformanceFeedback: async (data) => {
    if (isFirestoreMode()) {
      return firestoreDb.addPerformanceFeedback(data);
    }
    return mockDb.addPerformanceFeedback(data);
  },

  updatePerformanceGoal: async (id, patch) => {
    if (isFirestoreMode()) {
      return firestoreDb.updatePerformanceGoal(id, patch);
    }
    return mockDb.updatePerformanceGoal(id, patch);
  },

  // No mock fallback on an empty result: an employee with no reviews yet was
  // shown fabricated mock reviews. Empty is an honest answer.
  getPerformanceReviews: async (opts) => {
    if (isFirestoreMode()) return firestoreDb.getPerformanceReviews(opts);
    return mockDb.getPerformanceReviews();
  },

  submitAppraisalReview: async (data) => {
    if (isFirestoreMode()) {
      return firestoreDb.submitAppraisalReview(data);
    }
    return mockDb.submitAppraisalReview(data);
  },

  getSalaryAppraisals: async () => {
    if (isFirestoreMode()) {
      try {
        const data = await firestoreDb.getSalaryAppraisals();
        if (data && data.length > 0) return data;
      } catch (err) {
        console.warn('[HrmsDataAdapter] Firestore getSalaryAppraisals failed, using fallback:', err);
      }
    }
    return mockDb.getSalaryAppraisals();
  },

  submitSalaryAppraisal: async (data) => {
    if (isFirestoreMode()) {
      return firestoreDb.submitSalaryAppraisal(data);
    }
    return mockDb.submitSalaryAppraisal(data);
  },
};

