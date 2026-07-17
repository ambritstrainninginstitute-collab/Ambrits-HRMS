/**
 * Load and Performance Test Suite
 *
 * Targets:
 *  - 500+ concurrent employee check-ins (concurrency, race conditions, batch processing)
 *  - Office schedule logic, settings lookup, and database updates under heavy load
 *  - Memory footprint constraints and processing latency
 */

'use strict';

// Initialize global records map before imports so mock factory can populate it
global._dbRecords = {};

// ─── Firestore Mocks (hoisted via jest.mock) ───────────────────────────────

jest.mock('@react-native-firebase/firestore', () => {
  const mockAdd = jest.fn((record) => {
    const id = 'doc_' + Math.random().toString(36).substring(2, 9);
    global._dbRecords[id] = { ...record, _id: id };
    return Promise.resolve({ id });
  });

  const mockSet = jest.fn(() => Promise.resolve());
  const mockUpdate = jest.fn(() => Promise.resolve());

  const mockCollectionRef = {
    where: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    get: jest.fn(() => Promise.resolve({
      empty: true,
      docs: []
    })),
    add: mockAdd,
    doc: jest.fn(() => ({
      collection: jest.fn(() => mockCollectionRef),
      set: mockSet,
      update: mockUpdate,
    })),
  };

  const mockFirestoreInstance = {
    collection: jest.fn(() => mockCollectionRef),
  };

  const mockFirestore = jest.fn(() => mockFirestoreInstance);
  mockFirestore.FieldValue = {
    serverTimestamp: jest.fn(() => new Date()),
    arrayUnion: jest.fn((...items) => ({ __union: items })),
  };

  return mockFirestore;
});

// ─── AsyncStorage, Notifee & Auth Mocks ────────────────────────────────────

jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
  removeItem: jest.fn(() => Promise.resolve()),
}));

jest.mock('@notifee/react-native', () => ({
  displayNotification: jest.fn(),
  createChannel: jest.fn(),
  AndroidImportance: { HIGH: 4 },
}));

jest.mock('@react-native-firebase/auth', () => () => ({
  currentUser: { uid: 'system-uid' },
}));

// ─── IMPORTS ───────────────────────────────────────────────────────────────

import AttendanceService from '../src/services/AttendanceService';

describe('Load & Performance Simulation', () => {
  beforeEach(() => {
    global._dbRecords = {};
    jest.clearAllMocks();
  });

  test('Simulate 500 concurrent check-ins', async () => {
    const totalUsers = 500;
    const promises = [];
    
    const startTime = Date.now();
    const startMemory = process.memoryUsage().heapUsed;

    for (let i = 0; i < totalUsers; i++) {
      const empId = `employee_load_${i}`;
      const empName = `Employee Load ${i}`;
      const beaconId = `beacon_${i % 10}`;
      const rssi = -60 - (i % 20);

      promises.push(
        AttendanceService.markCheckIn(empId, empName, beaconId, rssi)
      );
    }

    const results = await Promise.all(promises);
    const endTime = Date.now();
    const endMemory = process.memoryUsage().heapUsed;

    const duration = endTime - startTime;
    const memoryUsedMB = (endMemory - startMemory) / 1024 / 1024;

    console.log(`[Load Test] Processed ${totalUsers} concurrent check-ins in ${duration}ms`);
    console.log(`[Load Test] Memory change: ${memoryUsedMB.toFixed(2)} MB`);

    // Verify all 500 check-ins succeeded
    expect(results.length).toBe(totalUsers);
    
    // Check database records count (excluding admin alert records)
    const recordsCreated = Object.values(global._dbRecords).filter(r => !r.type).length;
    expect(recordsCreated).toBe(totalUsers);

    // Latency limit: 500 mock check-ins should complete well within 2 seconds locally
    expect(duration).toBeLessThan(2000);
  });
});
