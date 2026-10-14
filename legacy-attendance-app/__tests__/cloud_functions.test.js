/**
 * Cloud Functions Unit Tests
 *
 * Verifies onAttendanceRecordCreated and onAttendanceRecordUpdated behavior:
 *  - Creates adminAlerts when employee checks in late
 *  - Does NOT create adminAlerts when check-in is on time
 *  - Creates adminAlerts on auto-checkout (BLE loss/end-of-day)
 *  - Does NOT create duplicate adminAlerts if reason was already present
 */

'use strict';

let createdHandler;
let updatedHandler;

// Mock firebase-functions triggers
jest.mock('firebase-functions/v2/firestore', () => ({
  onDocumentCreated: jest.fn((path, handler) => {
    createdHandler = handler;
    return handler;
  }),
  onDocumentUpdated: jest.fn((path, handler) => {
    updatedHandler = handler;
    return handler;
  }),
  onDocumentDeleted: jest.fn((path, handler) => {
    return handler;
  }),
}));

jest.mock('firebase-functions/v2/database', () => ({
  onValueCreated: jest.fn(() => jest.fn()),
}));

jest.mock('firebase-functions/v2/https', () => ({
  onCall: jest.fn(() => jest.fn()),
  onRequest: jest.fn(() => jest.fn()),
  HttpsError: class HttpsError extends Error {
    constructor(code, message) {
      super(message);
      this.code = code;
    }
  },
}));

jest.mock('firebase-functions/v2/scheduler', () => ({
  onSchedule: jest.fn(() => jest.fn()),
}));

jest.mock('firebase-functions/v2', () => ({
  setGlobalOptions: jest.fn(),
}));

// Set up mock function trackers on global namespace to bypass hoisting restrictions
global.mockAdminFirestoreCollection = jest.fn();
global.mockAdminCollectionAdd = jest.fn(() => Promise.resolve({ id: 'mock-alert-id' }));

// Mock firebase-admin resolved in both root and functions directories
jest.mock('firebase-admin', () => {
  return {
    initializeApp: jest.fn(),
    firestore: Object.assign(
      jest.fn(() => ({
        collection: (name) => {
          global.mockAdminFirestoreCollection(name);
          return {
            add: (data) => global.mockAdminCollectionAdd(data),
          };
        },
      })),
      {
        FieldValue: {
          serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP_MOCK'),
        },
      }
    ),
  };
});

jest.mock('../functions/node_modules/firebase-admin', () => {
  return {
    initializeApp: jest.fn(),
    firestore: Object.assign(
      jest.fn(() => ({
        collection: (name) => {
          global.mockAdminFirestoreCollection(name);
          return {
            add: (data) => global.mockAdminCollectionAdd(data),
          };
        },
      })),
      {
        FieldValue: {
          serverTimestamp: jest.fn(() => 'SERVER_TIMESTAMP_MOCK'),
        },
      }
    ),
  };
});

// Mock local function helpers to avoid requiring DB/auth calls
jest.mock('../functions/src/authHelpers', () => ({
  verifyAdmin: jest.fn(),
}));
jest.mock('../functions/src/rateLimit', () => ({
  enforceRateLimit: jest.fn(),
}));

// Load the functions index
const functions = require('../functions/index.js');

describe('Cloud Functions — Attendance Alert Triggers', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('onAttendanceRecordCreated', () => {
    it('creates adminAlert when employee is late', async () => {
      const mockEvent = {
        params: { dateKey: '2025-06-21', recordId: 'rec-001' },
        data: {
          data: () => ({
            employeeId: 'emp-101',
            employeeName: 'Jane Smith',
            status: 'late',
          }),
        },
      };

      await createdHandler(mockEvent);

      expect(global.mockAdminFirestoreCollection).toHaveBeenCalledWith('adminAlerts');
      expect(global.mockAdminCollectionAdd).toHaveBeenCalledTimes(1);
      expect(global.mockAdminCollectionAdd).toHaveBeenCalledWith({
        type: 'late_checkin',
        employeeId: 'emp-101',
        employeeName: 'Jane Smith',
        date: '2025-06-21',
        message: 'Jane Smith checked in late on 2025-06-21.',
        read: false,
        createdAt: 'SERVER_TIMESTAMP_MOCK',
      });
    });

    it('does NOT create adminAlert when employee is present (on time)', async () => {
      const mockEvent = {
        params: { dateKey: '2025-06-21', recordId: 'rec-002' },
        data: {
          data: () => ({
            employeeId: 'emp-102',
            employeeName: 'John Doe',
            status: 'present',
          }),
        },
      };

      await createdHandler(mockEvent);

      expect(global.mockAdminCollectionAdd).not.toHaveBeenCalled();
    });

    it('handles empty event data gracefully', async () => {
      const mockEvent = {
        params: { dateKey: '2025-06-21', recordId: 'rec-003' },
        data: {
          data: () => null,
        },
      };

      await createdHandler(mockEvent);

      expect(global.mockAdminCollectionAdd).not.toHaveBeenCalled();
    });
  });

  describe('onAttendanceRecordUpdated', () => {
    it('creates adminAlert on new autoCloseReason (auto-checkout)', async () => {
      const mockEvent = {
        params: { dateKey: '2025-06-21', recordId: 'rec-004' },
        data: {
          before: {
            data: () => ({
              employeeId: 'emp-101',
              employeeName: 'Jane Smith',
              autoCloseReason: null,
            }),
          },
          after: {
            data: () => ({
              employeeId: 'emp-101',
              employeeName: 'Jane Smith',
              autoCloseReason: 'BLE_LOST',
            }),
          },
        },
      };

      await updatedHandler(mockEvent);

      expect(global.mockAdminFirestoreCollection).toHaveBeenCalledWith('adminAlerts');
      expect(global.mockAdminCollectionAdd).toHaveBeenCalledTimes(1);
      expect(global.mockAdminCollectionAdd).toHaveBeenCalledWith({
        type: 'auto_checkout',
        employeeId: 'emp-101',
        employeeName: 'Jane Smith',
        date: '2025-06-21',
        reason: 'BLE_LOST',
        message: 'Jane Smith was auto-checked out (BLE_LOST) on 2025-06-21.',
        read: false,
        createdAt: 'SERVER_TIMESTAMP_MOCK',
      });
    });

    it('does NOT create adminAlert if autoCloseReason was already set before', async () => {
      const mockEvent = {
        params: { dateKey: '2025-06-21', recordId: 'rec-004' },
        data: {
          before: {
            data: () => ({
              employeeId: 'emp-101',
              employeeName: 'Jane Smith',
              autoCloseReason: 'BLE_LOST',
            }),
          },
          after: {
            data: () => ({
              employeeId: 'emp-101',
              employeeName: 'Jane Smith',
              autoCloseReason: 'BLE_LOST',
            }),
          },
        },
      };

      await updatedHandler(mockEvent);

      expect(global.mockAdminCollectionAdd).not.toHaveBeenCalled();
    });

    it('does NOT create adminAlert when autoCloseReason is missing in updated doc', async () => {
      const mockEvent = {
        params: { dateKey: '2025-06-21', recordId: 'rec-004' },
        data: {
          before: {
            data: () => ({
              employeeId: 'emp-101',
              employeeName: 'Jane Smith',
              autoCloseReason: null,
            }),
          },
          after: {
            data: () => ({
              employeeId: 'emp-101',
              employeeName: 'Jane Smith',
              autoCloseReason: null,
            }),
          },
        },
      };

      await updatedHandler(mockEvent);

      expect(global.mockAdminCollectionAdd).not.toHaveBeenCalled();
    });
  });
});
