import { vi, describe, it, expect, beforeEach } from 'vitest';
import AttendanceService from '../AttendanceService';
import { setDoc, updateDoc, getDocs, getDoc } from 'firebase/firestore';

vi.mock('../../config/firebase', () => ({
  firestore: 'MOCK_FIRESTORE',
}));

vi.mock('firebase/firestore', () => ({
  collection: vi.fn((db, ...paths) => ({ path: paths.join('/') })),
  collectionGroup: vi.fn((db, name) => ({ groupName: name })),
  doc: vi.fn((db, ...segments) => ({ id: segments[segments.length - 1], path: segments.join('/') })),
  setDoc: vi.fn(),
  addDoc: vi.fn(),
  getDoc: vi.fn(),
  getDocs: vi.fn(),
  updateDoc: vi.fn(),
  onSnapshot: vi.fn(),
  query: vi.fn((ref, ...clauses) => ({ ref, clauses })),
  where: vi.fn((field, op, val) => ({ field, op, val })),
  orderBy: vi.fn(),
  limit: vi.fn(),
  serverTimestamp: vi.fn(() => 'MOCK_SERVER_TIMESTAMP'),
  writeBatch: vi.fn(),
  arrayUnion: vi.fn(),
  deleteField: vi.fn(),
}));

const emptySnapshot = { empty: true, docs: [] };

describe('AttendanceService.checkIn', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getDocs.mockResolvedValue(emptySnapshot);
    getDoc.mockResolvedValue({ exists: () => false, data: () => ({}) });
  });

  it('writes a record with ISO check-in time and no check-out', async () => {
    await AttendanceService.checkIn('user123', 'Test User');

    expect(setDoc).toHaveBeenCalledTimes(1);
    const [, record] = setDoc.mock.calls[0];
    expect(record).toMatchObject({
      userId: 'user123',
      employeeName: 'Test User',
      checkOutTime: null,
      checkOutTimeMs: null,
      platform: 'web',
    });
    expect(typeof record.checkInTime).toBe('string');
    expect(typeof record.checkInTimeMs).toBe('number');
  });

  it('marks the record late when check-in is past the grace cutoff', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 10, 30, 0)); // 10:30 local
    try {
      await AttendanceService.checkIn('user123', 'Test User', {
        startHour: 9, startMinute: 0, gracePeriod: 15,
      });
      const [, record] = setDoc.mock.calls[0];
      expect(record.status).toBe('late');
    } finally {
      vi.useRealTimers();
    }
  });

  it('marks the record present when check-in is within the grace window', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 0, 15, 9, 10, 0)); // 09:10, inside 15m grace
    try {
      await AttendanceService.checkIn('user123', 'Test User', {
        startHour: 9, startMinute: 0, gracePeriod: 15,
      });
      const [, record] = setDoc.mock.calls[0];
      expect(record.status).toBe('present');
    } finally {
      vi.useRealTimers();
    }
  });

  it('prefers the canonical employeeId from the user profile as the doc key', async () => {
    getDoc.mockResolvedValue({ exists: () => true, data: () => ({ employeeId: 'AMB-007' }) });

    await AttendanceService.checkIn('user123', 'Test User');

    const [, record] = setDoc.mock.calls[0];
    expect(record.employeeId).toBe('AMB-007');
  });

  it('refuses a second check-in on the same day', async () => {
    getDocs.mockResolvedValue({
      empty: false,
      docs: [{ id: 'rec1', data: () => ({ userId: 'user123', date: '2026-01-01' }) }],
    });

    await expect(AttendanceService.checkIn('user123', 'Test User'))
      .rejects.toThrow('Already checked in today.');
    expect(setDoc).not.toHaveBeenCalled();
  });
});

describe('AttendanceService.checkOut', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('records check-out time and computes total hours', async () => {
    const checkInMs = Date.now() - 2 * 60 * 60 * 1000; // 2 hours ago
    getDocs.mockResolvedValue({
      empty: false,
      docs: [{
        id: 'AMB-007',
        data: () => ({
          userId: 'user123', date: '2026-01-01',
          checkInTimeMs: checkInMs, checkOutTime: null,
        }),
      }],
    });

    const result = await AttendanceService.checkOut('user123');

    expect(updateDoc).toHaveBeenCalledTimes(1);
    const [, patch] = updateDoc.mock.calls[0];
    expect(patch).toMatchObject({ checkOutTime: 'MOCK_SERVER_TIMESTAMP' });
    expect(patch.totalHours).toBeCloseTo(2, 1);
    expect(result.totalHours).toBeCloseTo(2, 1);
  });

  it('refuses check-out when there is no check-in for today', async () => {
    getDocs.mockResolvedValue(emptySnapshot);

    await expect(AttendanceService.checkOut('user123'))
      .rejects.toThrow('No check-in found for today.');
    expect(updateDoc).not.toHaveBeenCalled();
  });

  it('refuses a second check-out on the same day', async () => {
    getDocs.mockResolvedValue({
      empty: false,
      docs: [{
        id: 'AMB-007',
        data: () => ({
          userId: 'user123', date: '2026-01-01',
          checkInTimeMs: Date.now() - 3600000,
          checkOutTime: '2026-01-01T18:00:00.000Z',
        }),
      }],
    });

    await expect(AttendanceService.checkOut('user123'))
      .rejects.toThrow('Already checked out today.');
    expect(updateDoc).not.toHaveBeenCalled();
  });
});
