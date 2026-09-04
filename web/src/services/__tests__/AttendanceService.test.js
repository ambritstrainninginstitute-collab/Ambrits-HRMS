import { vi, describe, it, expect, beforeEach } from 'vitest';
import AttendanceService from '../AttendanceService';
import { db } from '../../config/firebase';
import { collection, doc, setDoc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';

vi.mock('../../config/firebase', () => ({
  db: {}
}));
vi.mock('firebase/firestore', () => ({
  collection: vi.fn(),
  doc: vi.fn((db, path, ...segments) => [path, ...segments].join('/')),
  setDoc: vi.fn(),
  getDoc: vi.fn(),
  updateDoc: vi.fn(),
  serverTimestamp: vi.fn(() => 'mockTimestamp'),
  onSnapshot: vi.fn(),
  query: vi.fn(),
  where: vi.fn(),
}));

describe('AttendanceService', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('checkIn exists and writes correct data', async () => {
    await AttendanceService.checkIn('user123');
    const today = new Date().toISOString().split('T')[0];
    
    expect(doc).toHaveBeenCalled();
    expect(setDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        checkIn: 'mockTimestamp',
        status: 'present',
        userId: 'user123'
      }),
      { merge: true }
    );
  });

  it('checkOut exists and writes correct data', async () => {
    await AttendanceService.checkOut('user123');
    
    expect(updateDoc).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({
        checkOut: 'mockTimestamp'
      })
    );
  });
  
  it('startBreak and endBreak exist', async () => {
    await AttendanceService.startBreak('user123');
    expect(updateDoc).toHaveBeenCalled();
    
    await AttendanceService.endBreak('user123');
    expect(updateDoc).toHaveBeenCalled();
  });

  it('throws error on empty userId', async () => {
    await expect(AttendanceService.checkIn('')).rejects.toThrow();
  });
});
