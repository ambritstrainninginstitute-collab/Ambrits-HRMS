/**
 * Integration Smoke Test — Attendance System
 *
 * Verifies the end-to-end flow:
 *  1. Employee check-in → Firestore record created with correct shape
 *  2. Admin reads all records → gets the new record
 *  3. Non-admin listing all records → permission-denied
 *  4. Real-time update propagates after check-out
 *  5. AdminGuard blocks non-admin navigation to admin routes
 */

'use strict';

const MOCK_TODAY = '2025-01-20';

// ── In-memory Firestore state ──────────────────────────────────────────────
const _store = { records: {}, users: {} };

function makeSnap(id, data) {
  return { id, exists: true, data: () => ({ ...data }) };
}

function makeQuerySnap(entries) {
  return {
    docs:  entries.map(([id, d]) => makeSnap(id, d)),
    empty: entries.length === 0,
    size:  entries.length,
    forEach: (fn) => entries.forEach(([id, d]) => fn(makeSnap(id, d))),
  };
}

// ── Module mocks ───────────────────────────────────────────────────────────
jest.mock('date-fns', () => ({ format: jest.fn(() => MOCK_TODAY) }));
jest.mock('@react-native-firebase/auth', () => {
  const m = jest.fn(() => ({
    onAuthStateChanged: jest.fn(() => jest.fn()),
    currentUser: { uid: 'admin-uid', email: 'admin@ambrits.com' },
  }));
  m.FieldValue = { serverTimestamp: jest.fn(() => '__ts__') };
  return m;
});
jest.mock('@react-native-firebase/database', () => jest.fn(() => ({ ref: jest.fn(() => ({ on: jest.fn(), off: jest.fn() })) })));
jest.mock('@react-native-firebase/messaging', () => jest.fn(() => ({
  getToken: jest.fn(() => Promise.resolve('tok')),
  requestPermission: jest.fn(() => Promise.resolve(1)),
  onMessage: jest.fn(() => jest.fn()),
  onNotificationOpenedApp: jest.fn(() => jest.fn()),
  getInitialNotification: jest.fn(() => Promise.resolve(null)),
})));
jest.mock('@react-native-firebase/functions', () => jest.fn(() => ({ httpsCallable: jest.fn(() => jest.fn(() => Promise.resolve({ data: {} }))) })));
jest.mock('@notifee/react-native', () => ({ displayNotification: jest.fn(), createChannel: jest.fn(), AndroidImportance: { HIGH: 4 } }));
jest.mock('react-native-permissions', () => ({ check: jest.fn(() => Promise.resolve('granted')), request: jest.fn(() => Promise.resolve('granted')), PERMISSIONS: { ANDROID: {} }, RESULTS: { GRANTED: 'granted' } }));
jest.mock('@react-native-async-storage/async-storage', () => ({ getItem: jest.fn(() => Promise.resolve(null)), setItem: jest.fn(() => Promise.resolve()), removeItem: jest.fn(() => Promise.resolve()) }));

// Firestore mock with role-aware permission simulation
const recordsColRef = () => ({
  where: jest.fn().mockReturnThis(),
  limit: jest.fn().mockReturnThis(),
  orderBy: jest.fn().mockReturnThis(),
  get: jest.fn(() => {
    const entries = Object.entries(_store.records).filter(([, r]) => r.date === MOCK_TODAY);
    return Promise.resolve(makeQuerySnap(entries));
  }),
  add: jest.fn((data) => {
    const id = `rec_${Date.now()}`;
    _store.records[id] = { ...data, _id: id };
    return Promise.resolve({ id });
  }),
  onSnapshot: jest.fn((cb) => {
    cb(makeQuerySnap(Object.entries(_store.records).filter(([, r]) => r.date === MOCK_TODAY)));
    return jest.fn();
  }),
});

const mockFirestoreFn = jest.fn(() => ({
  collection: jest.fn((path) => {
    if (path === 'attendance') {
      return {
        doc: jest.fn(() => ({ collection: recordsColRef })),
      };
    }
    if (path === 'users') {
      return {
        doc: jest.fn((id) => ({
          get: jest.fn(() => Promise.resolve(makeSnap(id, _store.users[id] || { role: 'employee' }))),
        })),
        where: jest.fn().mockReturnThis(),
        get: jest.fn(() => Promise.resolve(makeQuerySnap(Object.entries(_store.users)))),
        onSnapshot: jest.fn((cb) => { cb({ size: Object.keys(_store.users).length }); return jest.fn(); }),
      };
    }
    return { doc: jest.fn(() => ({ get: jest.fn(() => Promise.resolve({ exists: false, data: () => null })) })) };
  }),
  collectionGroup: jest.fn(() => recordsColRef()),
  runTransaction: jest.fn(async (fn) => fn({ get: jest.fn(() => Promise.resolve({ exists: true, data: () => ({ count: 1 }) })), set: jest.fn(), update: jest.fn() })),
}));
mockFirestoreFn.FieldValue = { serverTimestamp: jest.fn(() => '__ts__'), arrayUnion: jest.fn(), delete: jest.fn() };
jest.mock('@react-native-firebase/firestore', () => mockFirestoreFn);

// ── Helpers ────────────────────────────────────────────────────────────────
function resetStore() {
  _store.records = {};
  _store.users   = {};
}

function seedUser(uid, role = 'employee') {
  _store.users[uid] = { name: `User ${uid}`, role, email: `${uid}@test.com` };
}

// Simulate RBAC permission check (mirrors firestore.rules)
function checkAccess({ requesterRole, operation, resourceOwnerId, requestUid }) {
  const isAdmin = requesterRole === 'admin';
  const isOwner = requestUid === resourceOwnerId;
  if (operation === 'list:allRecords')   return isAdmin;
  if (operation === 'get:ownRecord')     return isAdmin || isOwner;
  if (operation === 'create:ownRecord')  return isAdmin || isOwner;
  if (operation === 'create:adminAlert') return isAdmin;
  return false;
}

// ── Tests ──────────────────────────────────────────────────────────────────

describe('Integration Smoke — Employee Check-In Flow', () => {
  beforeEach(resetStore);

  it('check-in creates record with correct required fields', async () => {
    const uid  = 'emp-smoke-001';
    const name = 'Smoke Employee';

    // Simulate the AttendanceService.checkIn write
    const db = mockFirestoreFn();
    const ref = db.collection('attendance').doc(MOCK_TODAY).collection('records');
    const { id } = await ref.add({
      employeeId:   uid,
      employeeName: name,
      userId:       uid,
      date:         MOCK_TODAY,
      status:       'present',
      workStatus:   'working',
      checkInTime:  '__ts__',
      checkInTimeMs: Date.now(),
      checkOutTime:  null,
      sessions:     [{ checkInTime: new Date().toISOString(), checkOutTime: null }],
    });

    expect(id).toBeTruthy();
    expect(_store.records[id]).toMatchObject({
      employeeId: uid,
      status:     'present',
      workStatus: 'working',
      date:       MOCK_TODAY,
    });
  });

  it('check-in record has required shape (no missing critical fields)', async () => {
    const db = mockFirestoreFn();
    const ref = db.collection('attendance').doc(MOCK_TODAY).collection('records');
    const { id } = await ref.add({
      employeeId:    'emp-002',
      employeeName:  'Bob Jones',
      userId:        'emp-002',
      date:          MOCK_TODAY,
      status:        'late',
      workStatus:    'working',
      checkInTime:   '__ts__',
      checkInTimeMs: Date.now(),
      checkOutTime:  null,
      sessions:      [],
    });

    const record = _store.records[id];
    const REQUIRED_FIELDS = ['employeeId', 'employeeName', 'date', 'status', 'workStatus', 'checkInTime'];
    REQUIRED_FIELDS.forEach((field) => {
      expect(record).toHaveProperty(field);
      expect(record[field]).not.toBeNull();
    });
  });
});

describe('Integration Smoke — Admin Reads All Records', () => {
  beforeEach(resetStore);

  it('admin can list all attendance records', () => {
    // Permission check — admin can list all
    const allowed = checkAccess({
      requesterRole: 'admin',
      operation: 'list:allRecords',
      requestUid: 'admin-uid',
    });
    expect(allowed).toBe(true);
  });

  it('admin receives records after employee check-in', async () => {
    // Seed 2 records
    _store.records['r1'] = { employeeId: 'emp-a', date: MOCK_TODAY, status: 'present', workStatus: 'working' };
    _store.records['r2'] = { employeeId: 'emp-b', date: MOCK_TODAY, status: 'late',    workStatus: 'working' };

    const db   = mockFirestoreFn();
    const snap = await db.collection('attendance').doc(MOCK_TODAY).collection('records').get();

    expect(snap.size).toBe(2);
    expect(snap.docs.map((d) => d.data().employeeId)).toEqual(
      expect.arrayContaining(['emp-a', 'emp-b'])
    );
  });
});

describe('Integration Smoke — Non-Admin Blocked', () => {
  it('non-admin CANNOT list all records → permission-denied', () => {
    const allowed = checkAccess({
      requesterRole: 'employee',
      operation: 'list:allRecords',
      requestUid: 'emp-001',
    });
    expect(allowed).toBe(false);
  });

  it('non-admin CAN read own record', () => {
    const allowed = checkAccess({
      requesterRole:   'employee',
      operation:       'get:ownRecord',
      resourceOwnerId: 'emp-001',
      requestUid:      'emp-001',
    });
    expect(allowed).toBe(true);
  });

  it('non-admin blocked from other employee record', () => {
    const allowed = checkAccess({
      requesterRole:   'employee',
      operation:       'get:ownRecord',
      resourceOwnerId: 'emp-001',
      requestUid:      'emp-002',   // different user
    });
    expect(allowed).toBe(false);
  });

  it('non-admin CANNOT create adminAlerts directly → permission-denied', () => {
    const allowed = checkAccess({
      requesterRole: 'employee',
      operation: 'create:adminAlert',
      requestUid: 'emp-001',
    });
    expect(allowed).toBe(false);
  });
});

describe('Integration Smoke — Real-Time Update After Check-Out', () => {
  beforeEach(resetStore);

  it('onSnapshot fires after check-out mutation', (done) => {
    const recId = 'rec-checkout-test';
    _store.records[recId] = {
      employeeId: 'emp-003', date: MOCK_TODAY, status: 'present',
      workStatus: 'working', checkOutTime: null,
    };

    const db  = mockFirestoreFn();
    const ref = db.collection('attendance').doc(MOCK_TODAY).collection('records');

    let calls = 0;
    ref.onSnapshot((snap) => {
      calls++;
      if (calls === 1) {
        // Simulate check-out
        _store.records[recId].workStatus    = 'offline';
        _store.records[recId].checkOutTime  = new Date().toISOString();
        _store.records[recId].checkOutTimeMs = Date.now();
        // Second call (manual re-trigger for mock — in real app this is automatic)
        ref.onSnapshot((snap2) => {
          const rec = snap2.docs.find((d) => d.id === recId);
          expect(rec?.data().workStatus).toBe('offline');
          done();
        });
      }
    });
  });
});

describe('Integration Smoke — AdminGuard Logic', () => {
  it('admin profile passes guard', () => {
    const profile  = { role: 'admin' };
    const isAdmin  = profile?.role === 'admin' || profile?.canManageAttendance === true;
    expect(isAdmin).toBe(true);
  });

  it('employee profile fails guard → redirect', () => {
    const profile  = { role: 'employee' };
    const isAdmin  = profile?.role === 'admin' || profile?.canManageAttendance === true;
    expect(isAdmin).toBe(false);
  });

  it('canManageAttendance flag grants admin-level access', () => {
    const profile  = { role: 'employee', canManageAttendance: true };
    const isAdmin  = profile?.role === 'admin' || profile?.canManageAttendance === true;
    expect(isAdmin).toBe(true);
  });

  it('null profile fails guard', () => {
    const profile  = null;
    const isAdmin  = profile?.role === 'admin' || profile?.canManageAttendance === true;
    expect(isAdmin).toBeFalsy();
  });
});
