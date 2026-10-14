import { describe, it, expect, vi, beforeEach } from 'vitest';
import { db, setDataSourceMode, getDataSourceMode } from '../HrmsDataAdapter';
import { db as mockDb } from '../HrmsMockAdapter';
import { db as firestoreDb } from '../HrmsFirestoreAdapter';

vi.mock('../HrmsMockAdapter', () => ({
  db: {
    getEmployees: vi.fn().mockResolvedValue([{ id: 'mock-emp-1' }]),
    addEmployee: vi.fn().mockResolvedValue({ success: true, id: 'mock-1' }),
    updateEmployee: vi.fn().mockResolvedValue({ success: true }),
    getAssets: vi.fn().mockResolvedValue([{ id: 'mock-asset-1' }]),
  }
}));

vi.mock('../HrmsFirestoreAdapter', () => ({
  db: {
    getEmployees: vi.fn().mockResolvedValue([{ id: 'fs-emp-1' }]),
    addEmployee: vi.fn().mockResolvedValue({ success: true, id: 'fs-1' }),
    updateEmployee: vi.fn().mockResolvedValue({ success: true }),
    getAssets: vi.fn().mockRejectedValue(new Error('Firestore error')), // Simulate failure to test fallback
  }
}));

describe('HrmsDataAdapter', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('Mode Selection', () => {
    it('sets and gets data source mode correctly', () => {
      setDataSourceMode('mock');
      expect(getDataSourceMode()).toBe('mock');
      setDataSourceMode('firestore');
      expect(getDataSourceMode()).toBe('firestore');
    });
  });

  describe('getEmployees', () => {
    it('calls firestore when in firestore mode', async () => {
      setDataSourceMode('firestore');
      const result = await db.getEmployees();
      expect(firestoreDb.getEmployees).toHaveBeenCalled();
      expect(result).toEqual([{ id: 'fs-emp-1' }]);
    });

    it('propagates error when firestore fails (no mock fallback)', async () => {
      setDataSourceMode('firestore');
      firestoreDb.getEmployees.mockRejectedValueOnce(new Error('Fail'));
      await expect(db.getEmployees()).rejects.toThrow('Fail');
      expect(firestoreDb.getEmployees).toHaveBeenCalled();
      expect(mockDb.getEmployees).not.toHaveBeenCalled();
    });

    it('calls mock when in mock mode', async () => {
      setDataSourceMode('mock');
      const result = await db.getEmployees();
      expect(firestoreDb.getEmployees).not.toHaveBeenCalled();
      expect(mockDb.getEmployees).toHaveBeenCalled();
      expect(result).toEqual([{ id: 'mock-emp-1' }]);
    });
  });

  describe('addEmployee / updateEmployee', () => {
    it('dispatches addEmployee to firestore', async () => {
      setDataSourceMode('firestore');
      await db.addEmployee({ name: 'Test' });
      expect(firestoreDb.addEmployee).toHaveBeenCalledWith({ name: 'Test' });
    });

    it('dispatches updateEmployee to mock when in mock mode', async () => {
      setDataSourceMode('mock');
      await db.updateEmployee('123', { name: 'Test2' });
      expect(mockDb.updateEmployee).toHaveBeenCalledWith('123', { name: 'Test2' });
    });
  });

  describe('Fallback behavior for collections', () => {
    it('propagates error for getAssets when firestore throws (no mock fallback)', async () => {
      setDataSourceMode('firestore');
      await expect(db.getAssets()).rejects.toThrow('Firestore error');
      expect(firestoreDb.getAssets).toHaveBeenCalled();
      expect(mockDb.getAssets).not.toHaveBeenCalled();
    });
  });

  describe('API Surface validation', () => {
    it('ensures expected methods exist on db', () => {
      const methods = [
        'getEmployees', 'addEmployee', 'updateEmployee', 'subscribeEmployees',
        'getPayrollRecords', 'addPayrollRecord', 'updatePayrollRecord',
        'getCandidates', 'addCandidate', 'updateCandidateStage',
        'getAssets', 'addAsset', 'updateAsset', 'saveSettings', 'getSettings',
        'getLiveAttendance', 'getLiveLeaves', 'subscribeToLiveLeaves',
        'subscribeHelpdeskTickets', 'subscribeToLetters', 'createLetter',
        'addLeaveRequest', 'updateLeaveRequestStatus', 'getHelpdeskTickets',
        'createHelpdeskTicket', 'updateHelpdeskTicket', 'getOnboardingHires',
        'subscribeToNotifications', 'markNotificationRead', 'getOffboardingCases',
        'getDocuments', 'uploadDocument', 'deleteDocument', 'getInterviews',
        'addInterview', 'getExpenses', 'addExpense', 'getPerformanceGoals',
        'getPerformanceReviews', 'getSalaryAppraisals'
      ];
      methods.forEach(method => {
        expect(typeof db[method]).toBe('function');
      });
    });
  });
});
