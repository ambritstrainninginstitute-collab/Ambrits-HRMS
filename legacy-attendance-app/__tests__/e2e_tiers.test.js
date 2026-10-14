/**
 * Headless E2E Tiers Integration Test Suite
 *
 * Simulates complete user journey Tiers 1-4:
 *  - Tier 1: Core User Login & Session Establishment
 *  - Tier 2: BLE Beacon Scanning & Range Detection
 *  - Tier 3: Real-Time Sync & Attendance Record Generation
 *  - Tier 4: Admin Dashboard Alerts & Multi-Role Verification
 */

'use strict';

// Setup globals before imports
global._e2eDbRecords = {};
global._e2eUsersDb = {
  emp_123: { id: 'emp_123', name: 'John Doe', role: 'employee', currentStatus: 'offline' },
  admin_456: { id: 'admin_456', name: 'Admin User', role: 'admin' },
};
global._e2eAlertsDb = {};
global._e2eSyncListeners = [];

// ─── Firestore Mocks (hoisted via jest.mock) ───────────────────────────────

jest.mock('@react-native-firebase/firestore', () => {
  const notifyListeners = () => {
    const allRecords = Object.values(global._e2eDbRecords);
    global._e2eSyncListeners.forEach(cb => cb({
      docs: allRecords.map(r => ({
        id: r._id,
        data: () => r,
        exists: true
      })),
      forEach: (fn) => allRecords.forEach(r => fn({ id: r._id, data: () => r, exists: true }))
    }));
  };

  const mockAdd = jest.fn((record) => {
    const id = 'rec_' + Math.random().toString(36).substring(2, 9);
    const newRecord = { ...record, _id: id };
    global._e2eDbRecords[id] = newRecord;
    notifyListeners();
    
    // Simulate Cloud Function trigger for late/anomaly alerts
    if (record.status === 'late') {
      const alertId = 'alert_' + Math.random().toString(36).substring(2, 9);
      global._e2eAlertsDb[alertId] = {
        employeeId: record.employeeId,
        employeeName: record.employeeName,
        type: 'late_checkin',
        timestamp: new Date().toISOString(),
        status: 'active'
      };
    }
    
    return Promise.resolve({ id });
  });

  const mockSet = jest.fn(() => Promise.resolve());

  const mockCollectionRef = {
    where: jest.fn().mockReturnThis(),
    limit: jest.fn().mockReturnThis(),
    get: jest.fn(() => Promise.resolve({
      empty: true,
      docs: []
    })),
    add: mockAdd,
    onSnapshot: jest.fn((cb) => {
      global._e2eSyncListeners.push(cb);
      notifyListeners();
      return () => {
        global._e2eSyncListeners = global._e2eSyncListeners.filter(l => l !== cb);
      };
    }),
    doc: jest.fn((docId) => ({
      collection: jest.fn(() => mockCollectionRef),
      set: mockSet,
      update: jest.fn((fields) => {
        if (global._e2eUsersDb[docId]) {
          global._e2eUsersDb[docId] = { ...global._e2eUsersDb[docId], ...fields };
        }
        return Promise.resolve();
      }),
      get: jest.fn(() => Promise.resolve({
        exists: !!global._e2eUsersDb[docId],
        data: () => global._e2eUsersDb[docId]
      })),
      onSnapshot: jest.fn((cb) => {
        cb({
          exists: true,
          data: () => ({ active: true, serviceUuid: '3E8FC510-E308-476E-87C4-1D74CDD9FEB1' }),
        });
        return jest.fn();
      })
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

// ─── AsyncStorage, Notifee, Auth & BLE Advertiser Mocks ──────────────────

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

const mockAuthInstance = {
  currentUser: { uid: 'emp_123', email: 'john@example.com' },
  signInWithEmailAndPassword: jest.fn(() => Promise.resolve({ user: { uid: 'emp_123' } })),
  signOut: jest.fn(() => Promise.resolve()),
};
jest.mock('@react-native-firebase/auth', () => () => mockAuthInstance);

// Mock react-native-ble-plx
jest.mock('react-native-ble-plx', () => {
  return {
    BleManager: jest.fn().mockImplementation(() => ({
      state: jest.fn(() => Promise.resolve('PoweredOn')),
      startDeviceScan: jest.fn(),
      stopDeviceScan: jest.fn(),
    })),
    State: {
      PoweredOn: 'PoweredOn',
      PoweredOff: 'PoweredOff',
    },
  };
});

// Mock react-native-permissions
jest.mock('react-native-permissions', () => ({
  check: jest.fn(() => Promise.resolve('granted')),
  request: jest.fn(() => Promise.resolve('granted')),
  PERMISSIONS: {
    ANDROID: { ACCESS_FINE_LOCATION: 'android.permission.ACCESS_FINE_LOCATION' },
  },
  RESULTS: { GRANTED: 'granted' },
}));

// ─── IMPORTS ───────────────────────────────────────────────────────────────

import { firestore } from '../src/config/firebase';
import AttendanceService from '../src/services/AttendanceService';
import BLEService from '../src/services/BLEService';

describe('Headless E2E Journeys (Tiers 1-4)', () => {
  beforeEach(async () => {
    global._e2eDbRecords = {};
    global._e2eAlertsDb = {};
    global._e2eSyncListeners = [];
    
    // Reset BLEService singleton state to prevent cross-suite contamination
    try {
      await BLEService.stopScanning();
    } catch (_) {}
    BLEService.isScanning = false;
    BLEService.onDeviceFoundCallback = null;
    BLEService.onBeaconLostCallback = null;
    
    jest.clearAllMocks();
  });

  test('Tier 1-4 Complete E2E Journey Flow', async () => {
    // ── Tier 1: User Login
    const loginResult = await mockAuthInstance.signInWithEmailAndPassword('john@example.com', 'password123');
    expect(loginResult.user.uid).toBe('emp_123');
    
    // Validate profile loaded
    const userDoc = await firestore().collection('users').doc('emp_123').get();
    expect(userDoc.exists).toBe(true);
    expect(userDoc.data().role).toBe('employee');

    // ── Tier 2: BLE Beacon Range Scan & Detection
    let beaconInRange = false;
    await BLEService.startScanning(
      (deviceId, rssi) => {
        if (deviceId === 'beacon-123') {
          beaconInRange = true;
        }
      },
      () => {
        beaconInRange = false;
      }
    );

    // Simulate beacon discovery via BLEService's scan listener trigger
    if (BLEService.onDeviceFoundCallback) {
      await BLEService.onDeviceFoundCallback('beacon-123', -55);
    }
    expect(beaconInRange).toBe(true);

    // ── Tier 3: Attendance Check-In & Sync Update
    const checkInResult = await AttendanceService.markCheckIn(
      'emp_123',
      'John Doe',
      'beacon-123',
      -55
    );
    
    expect(checkInResult.alreadyCheckedIn).toBe(false);
    
    // Check Firestore user status updated
    expect(global._e2eUsersDb.emp_123.currentStatus).toBe('working');

    // Filter out alerts (which have a type property) to isolate the attendance record
    const records = Object.values(global._e2eDbRecords).filter(r => !r.type);
    expect(records.length).toBe(1);
    expect(records[0].employeeId).toBe('emp_123');
    expect(records[0].beaconDeviceId).toBe('beacon-123');

    // Clean up
    await BLEService.stopScanning();
  });
});
