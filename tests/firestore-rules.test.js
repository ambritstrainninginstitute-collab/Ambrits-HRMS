/**
 * Firestore Security Rules Integration Tests
 *
 * Tests validate: employees can't tamper with their records,
 * admins have correct access, unauthenticated requests are blocked.
 *
 * ── PREREQUISITES ──────────────────────────────────────────────────────────
 * 1. Install JDK 21+: https://adoptium.net/
 * 2. Start emulator: npx firebase-tools emulators:start --only firestore --project ambrits-attendance
 * 3. Run tests:      npx jest tests/firestore-rules.test.js --testEnvironment node --forceExit
 * ───────────────────────────────────────────────────────────────────────────
 */

const {
  initializeTestEnvironment,
  assertSucceeds,
  assertFails,
} = require('@firebase/rules-unit-testing');
const { readFileSync } = require('fs');
const { resolve } = require('path');

const PROJECT_ID = 'ambrits-attendance-test';
// tests/ is directly inside Attendance-App/ → one level up to reach firestore.rules
const RULES_PATH = resolve(__dirname, '../firestore.rules');


let testEnv;

beforeAll(async () => {
  testEnv = await initializeTestEnvironment({
    projectId: PROJECT_ID,
    firestore: {
      rules: readFileSync(RULES_PATH, 'utf8'),
      host: 'localhost',
      port: 8080,
    },
  });
});

afterAll(async () => {
  await testEnv.cleanup();
});

afterEach(async () => {
  await testEnv.clearFirestore();
});

// ─── Helpers ──────────────────────────────────────────────────────────────────

function authedDb(uid, customClaims = {}) {
  return testEnv.authenticatedContext(uid, customClaims).firestore();
}

function unauthedDb() {
  return testEnv.unauthenticatedContext().firestore();
}

async function seedAdminUser(uid) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore()
      .collection('users')
      .doc(uid)
      .set({ role: 'admin', name: 'Admin User' });
  });
}

async function seedAttendanceRecord(dateKey, recordId, data) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore()
      .collection('attendance')
      .doc(dateKey)
      .collection('records')
      .doc(recordId)
      .set(data);
  });
}

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('Firestore Security Rules', () => {

  describe('Unauthenticated Access', () => {
    // NEGATIVE: all protected resources blocked without auth
    it('blocks unauthenticated read of users collection', async () => {
      await assertFails(unauthedDb().collection('users').doc('any').get());
    });

    it('blocks unauthenticated read of attendance records', async () => {
      await assertFails(
        unauthedDb()
          .collection('attendance').doc('2024-06-20')
          .collection('records').doc('rec1')
          .get()
      );
    });

    it('blocks unauthenticated write to attendance records', async () => {
      await assertFails(
        unauthedDb()
          .collection('attendance').doc('2024-06-20')
          .collection('records').doc('rec1')
          .set({ employeeId: 'emp1' })
      );
    });

    // NEGATIVE: admin code is NOT readable by unauthenticated users (harvesting protection)
    it('blocks unauthenticated read of /config/adminCode', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('config').doc('adminCode').set({ code: 'TEST123' });
      });
      await assertFails(unauthedDb().collection('config').doc('adminCode').get());
    });
  });

  describe('Employee Permissions', () => {
    const EMPLOYEE_UID = 'emp-001';
    const OTHER_UID   = 'emp-002';
    const DATE_KEY    = '2024-06-20';

    // POSITIVE: employee reads own profile
    it('allows employee to read own profile', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('users').doc(EMPLOYEE_UID).set({ role: 'employee' });
      });
      await assertSucceeds(authedDb(EMPLOYEE_UID).collection('users').doc(EMPLOYEE_UID).get());
    });

    // NEGATIVE: employee cannot read another employee's profile
    it('blocks employee from reading other employee profile', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('users').doc(OTHER_UID).set({ role: 'employee' });
      });
      await assertFails(authedDb(EMPLOYEE_UID).collection('users').doc(OTHER_UID).get());
    });

    // NEGATIVE: SECURITY CRITICAL — employee cannot list all users (web dashboard bridge)
    it('blocks employee from listing all users', async () => {
      await assertFails(authedDb(EMPLOYEE_UID).collection('users').get());
    });

    // POSITIVE: employee can create own attendance record
    it('allows employee to create attendance record', async () => {
      await assertSucceeds(
        authedDb(EMPLOYEE_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc('rec1')
          .set({ employeeId: EMPLOYEE_UID, checkInTime: new Date() })
      );
    });

    // POSITIVE: employee can update own attendance record (checkout)
    it('allows employee to update own attendance record', async () => {
      await seedAttendanceRecord(DATE_KEY, 'rec1', { employeeId: EMPLOYEE_UID });
      await assertSucceeds(
        authedDb(EMPLOYEE_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc('rec1')
          .update({ checkOutTime: new Date() })
      );
    });

    // NEGATIVE / SECURITY CRITICAL: employee cannot update another employee's record
    it('blocks employee from updating another employee attendance record', async () => {
      await seedAttendanceRecord(DATE_KEY, 'rec2', { employeeId: OTHER_UID });
      await assertFails(
        authedDb(EMPLOYEE_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc('rec2')
          .update({ status: 'present' }) // trying to mark other person as present
      );
    });

    // NEGATIVE / SECURITY CRITICAL: employee cannot delete records
    it('blocks employee from deleting attendance records', async () => {
      await seedAttendanceRecord(DATE_KEY, 'rec1', { employeeId: EMPLOYEE_UID });
      await assertFails(
        authedDb(EMPLOYEE_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc('rec1')
          .delete()
      );
    });

    // NEGATIVE: employee cannot write to config/officeSettings
    it('blocks employee from changing office settings', async () => {
      await assertFails(
        authedDb(EMPLOYEE_UID)
          .collection('config').doc('officeSettings')
          .set({ startHour: 6 }) // trying to set work start to 6am
      );
    });

    // NEGATIVE: employee cannot increment counter by more than 1 (counter manipulation)
    it('blocks employee from setting counter to arbitrary value', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('config').doc('employeeCounter').set({ count: 5 });
      });
      await assertFails(
        authedDb(EMPLOYEE_UID)
          .collection('config').doc('employeeCounter')
          .set({ count: 999 }) // should be rejected — not increment-by-1
      );
    });

    // POSITIVE: employee can increment counter by exactly 1 (self-registration)
    it('allows employee to increment counter by exactly 1', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('config').doc('employeeCounter').set({ count: 5 });
      });
      await assertSucceeds(
        authedDb(EMPLOYEE_UID)
          .collection('config').doc('employeeCounter')
          .set({ count: 6 }) // current + 1 = valid
      );
    });
  });

  describe('Admin Permissions', () => {
    const ADMIN_UID    = 'admin-001';
    const EMPLOYEE_UID = 'emp-003';
    const DATE_KEY     = '2024-06-20';

    beforeEach(async () => {
      await seedAdminUser(ADMIN_UID);
    });

    // POSITIVE: admin can list all users
    it('allows admin to list all users', async () => {
      await assertSucceeds(authedDb(ADMIN_UID).collection('users').get());
    });

    // POSITIVE: admin can delete attendance records
    it('allows admin to delete attendance records', async () => {
      await seedAttendanceRecord(DATE_KEY, 'rec1', { employeeId: EMPLOYEE_UID });
      await assertSucceeds(
        authedDb(ADMIN_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc('rec1')
          .delete()
      );
    });

    // POSITIVE: admin can update office settings
    it('allows admin to update office settings', async () => {
      await assertSucceeds(
        authedDb(ADMIN_UID)
          .collection('config').doc('officeSettings')
          .set({ startHour: 9, endHour: 18 })
      );
    });

    // POSITIVE: admin can update any employee's attendance record
    it('allows admin to update any attendance record', async () => {
      await seedAttendanceRecord(DATE_KEY, 'rec1', { employeeId: EMPLOYEE_UID });
      await assertSucceeds(
        authedDb(ADMIN_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc('rec1')
          .update({ status: 'present', adminRemark: 'verified' })
      );
    });
  });

  describe('Leave Requests', () => {
    const EMPLOYEE_UID = 'emp-004';
    const ADMIN_UID    = 'admin-002';

    beforeEach(async () => {
      await seedAdminUser(ADMIN_UID);
    });

    // POSITIVE: employee can submit leave
    it('allows employee to create leave request', async () => {
      await assertSucceeds(
        authedDb(EMPLOYEE_UID).collection('leaveRequests').add({
          employeeId: EMPLOYEE_UID,
          date: '2024-06-25',
          type: 'Sick',
        })
      );
    });

    // POSITIVE: employee reads own leave
    it('allows employee to read own leave requests', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('leaveRequests').doc('lr1')
          .set({ employeeId: EMPLOYEE_UID, status: 'pending' });
      });
      await assertSucceeds(authedDb(EMPLOYEE_UID).collection('leaveRequests').doc('lr1').get());
    });

    // NEGATIVE: employee cannot approve/reject (update) leave requests
    it('blocks employee from updating leave request status', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('leaveRequests').doc('lr1')
          .set({ employeeId: EMPLOYEE_UID, status: 'pending' });
      });
      await assertFails(
        authedDb(EMPLOYEE_UID).collection('leaveRequests').doc('lr1')
          .update({ status: 'approved' }) // only admin can approve
      );
    });

    // POSITIVE: admin can approve leave
    it('allows admin to approve leave request', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('leaveRequests').doc('lr1')
          .set({ employeeId: EMPLOYEE_UID, status: 'pending' });
      });
      await assertSucceeds(
        authedDb(ADMIN_UID).collection('leaveRequests').doc('lr1')
          .update({ status: 'approved' })
      );
    });
  });
});
