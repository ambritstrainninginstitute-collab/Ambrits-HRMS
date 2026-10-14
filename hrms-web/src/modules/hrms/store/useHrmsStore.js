import { create } from 'zustand';
import { db } from '../services/HrmsDataAdapter';

/**
 * Zustand global store for Ambrits HRMS.
 * Unifies shared state across modules:
 * - Employees (directory, profile, status)
 * - Payroll (cycles, payslips, deductions)
 * - Attendance (daily logs, biometric sync)
 * - Candidates & Assets
 */
export const useHrmsStore = create((set, get) => ({
  // ── Employees State ──
  employees: [],
  isLoadingEmployees: false,
  employeesError: null,

  fetchEmployees: async () => {
    set({ isLoadingEmployees: true, employeesError: null });
    try {
      const data = await db.getEmployees();
      set({ employees: data || [], isLoadingEmployees: false });
      return data;
    } catch (err) {
      console.warn('[useHrmsStore] Failed to fetch employees:', err);
      set({ employeesError: err?.message || 'Failed to load employees', isLoadingEmployees: false });
      return [];
    }
  },

  setEmployees: (employees) => set({ employees }),

  updateEmployeeInStore: async (id, patch) => {
    const prev = get().employees;
    set({
      employees: prev.map((e) => ((e.id === id || e.employeeId === id) ? { ...e, ...patch } : e)),
    });
    try {
      await db.updateEmployee(id, patch);
      return true;
    } catch (err) {
      console.warn('[useHrmsStore] Rollback employee update:', err);
      set({ employees: prev });
      throw err;
    }
  },

  // ── Payroll State ──
  payroll: [],
  isLoadingPayroll: false,
  payrollError: null,
  currentCycle: 'Current Cycle',

  fetchPayroll: async (cycle = 'Current Cycle') => {
    set({ isLoadingPayroll: true, payrollError: null, currentCycle: cycle });
    try {
      const data = await db.getPayrollRecords(cycle);
      set({ payroll: data || [], isLoadingPayroll: false });
      return data;
    } catch (err) {
      console.warn('[useHrmsStore] Failed to fetch payroll:', err);
      set({ payrollError: err?.message || 'Failed to load payroll', isLoadingPayroll: false });
      return [];
    }
  },

  setPayroll: (payroll) => set({ payroll }),

  updatePayrollInStore: async (id, patch) => {
    const prev = get().payroll;
    set({
      payroll: prev.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    });
    try {
      await db.updatePayrollRecord(id, patch);
      return true;
    } catch (err) {
      console.warn('[useHrmsStore] Rollback payroll update:', err);
      set({ payroll: prev });
      throw err;
    }
  },

  // ── Attendance State ──
  attendance: [],
  isLoadingAttendance: false,
  attendanceDateKey: new Date().toISOString().split('T')[0],

  fetchAttendance: async (dateKey = new Date().toISOString().split('T')[0]) => {
    set({ isLoadingAttendance: true, attendanceDateKey: dateKey });
    try {
      const data = await db.getLiveAttendance(dateKey);
      set({ attendance: data || [], isLoadingAttendance: false });
      return data;
    } catch (err) {
      console.warn('[useHrmsStore] Failed to fetch attendance:', err);
      set({ isLoadingAttendance: false });
      return [];
    }
  },

  // ── Candidates State ──
  candidates: [],
  isLoadingCandidates: false,

  fetchCandidates: async () => {
    set({ isLoadingCandidates: true });
    try {
      const data = await db.getCandidates();
      set({ candidates: data || [], isLoadingCandidates: false });
      return data;
    } catch (err) {
      console.warn('[useHrmsStore] Failed to fetch candidates:', err);
      set({ isLoadingCandidates: false });
      return [];
    }
  },

  setCandidates: (candidates) => set({ candidates }),

  updateCandidateStageInStore: async (id, stage) => {
    const prev = get().candidates;
    set({
      candidates: prev.map((c) => (c.id === id ? { ...c, status: stage, stage } : c)),
    });
    try {
      await db.updateCandidateStage(id, stage);
      return true;
    } catch (err) {
      console.warn('[useHrmsStore] Rollback candidate stage:', err);
      set({ candidates: prev });
      throw err;
    }
  },

  // ── Assets State ──
  assets: [],
  isLoadingAssets: false,

  fetchAssets: async () => {
    set({ isLoadingAssets: true });
    try {
      const data = await db.getAssets();
      set({ assets: data || [], isLoadingAssets: false });
      return data;
    } catch (err) {
      console.warn('[useHrmsStore] Failed to fetch assets:', err);
      set({ isLoadingAssets: false });
      return [];
    }
  },

  setAssets: (assets) => set({ assets }),
}));
