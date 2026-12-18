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
      host: '127.0.0.1',
      port: Number(process.env.FS_PORT || 8080),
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

// Every real login has a users/{uid} staff doc (admins or the biometric function create it); the rules treat a bare
// Auth account with no staff doc as signed-out (2026-10-20).
async function seedStaff(uid, employeeId = uid) {
  await testEnv.withSecurityRulesDisabled(async (ctx) => {
    await ctx.firestore().collection('users').doc(uid).set({ role: 'employee', employeeId });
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
    beforeEach(async () => { await seedStaff(EMPLOYEE_UID); await seedStaff(OTHER_UID); });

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
    it('allows employee to create their own check-in for today, now (real WFH shape)', async () => {
      const today = new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10); // IST date
      await assertSucceeds(
        authedDb(EMPLOYEE_UID)
          .collection('attendance').doc(today)
          .collection('records').doc(EMPLOYEE_UID)
          .set({ userId: EMPLOYEE_UID, employeeId: EMPLOYEE_UID, date: today, checkInTime: new Date().toISOString(), checkInTimeMs: Date.now(), status: 'present' })
      );
    });

    it('blocks an employee creating a check-in on a past date, even with a current timestamp', async () => {
      await assertFails(
        authedDb(EMPLOYEE_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc(EMPLOYEE_UID)
          .set({ userId: EMPLOYEE_UID, employeeId: EMPLOYEE_UID, date: DATE_KEY, checkInTime: new Date().toISOString(), checkInTimeMs: Date.now(), status: 'present' })
      );
    });

    // POSITIVE: employee can update own attendance record (checkout)
    it('allows employee to update own attendance record', async () => {
      await seedAttendanceRecord(DATE_KEY, 'rec1', { employeeId: EMPLOYEE_UID, userId: EMPLOYEE_UID }); // the app always stores userId
      await assertSucceeds(
        authedDb(EMPLOYEE_UID)
          .collection('attendance').doc(DATE_KEY)
          .collection('records').doc('rec1')
          .update({ checkOutTime: new Date(), checkOutTimeMs: Date.now() })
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
    // Contract changed 2026-10-20: only admins create logins, so only admins advance the AMB counter.
    it('blocks employee from advancing the employee-id counter', async () => {
      await testEnv.withSecurityRulesDisabled(async (ctx) => {
        await ctx.firestore().collection('config').doc('employeeCounter').set({ count: 5 });
      });
      await assertFails(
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
      await seedStaff(EMPLOYEE_UID);
    });

    // POSITIVE: employee can submit leave — with the status the mobile app
    // actually sends. A status-less create is no longer allowed (see the
    // HRMS block below): non-managers may only file requests still pending.
    it('allows employee to create leave request', async () => {
      await assertSucceeds(
        authedDb(EMPLOYEE_UID).collection('leaveRequests').add({
          employeeId: EMPLOYEE_UID,
          date: '2024-06-25',
          type: 'Sick',
          status: 'pending',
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

// ─── HRMS: an employee's own data, by business employeeId ────────────────────
//
// HRMS records are keyed by employeeId ('AMB-001'), not by auth uid. The old
// rules only matched employeeId == request.auth.uid, so a real employee could
// not read their own web-created leave or expense claims (the ESS silently
// showed nothing — found by logging in as a real employee, which no earlier
// check did), while salary appraisals, KYC documents and HR letters were
// readable by every logged-in user. These pin both directions.
describe('HRMS employee data access', () => {
  const HABIBA = 'uid-habiba';   // users/{uid}.employeeId = AMB-001
  const SAFA = 'uid-safa';       // users/{uid}.employeeId = AMB-003
  const ADMIN = 'uid-admin';
  const NO_EMP_ID = 'uid-orphan'; // an account with no employeeId on file

  const seed = (col, id, data) => testEnv.withSecurityRulesDisabled(
    (ctx) => ctx.firestore().collection(col).doc(id).set(data)
  );

  beforeEach(async () => {
    await seed('users', HABIBA, { role: 'employee', employeeId: 'AMB-001' });
    await seed('users', SAFA, { role: 'employee', employeeId: 'AMB-003' });
    await seed('users', ADMIN, { role: 'admin' });
    await seed('users', NO_EMP_ID, { role: 'employee' });
  });

  describe('restricted_admin (hiring-only login)', () => {
    const MGR = 'uid-mgr';
    const NO_MODULES = 'uid-nomods';
    const db = (uid) => authedDb(uid);
    beforeEach(async () => {
      await seed('users', MGR, { role: 'restricted_admin', moduleAccess: ['recruitment'], name: 'Hiring Manager' });
      await seed('users', NO_MODULES, { role: 'restricted_admin', moduleAccess: [] });
      await seed('hrms_candidates', 'c1', { name: 'Asha', status: 'Applied' });
      await seed('hrms_interviews', 'i1', { candidateId: 'c1', status: 'Scheduled' });
      await seed('hrms_application_answers', 'c1', { responses: [] });
      await seed('hrms_job_postings', 'j1', { title: 'Trainer', status: 'draft' });
      await seed('hrms_payroll', 'pay-AMB-001', { employeeId: 'AMB-001', baseSalary: 30000 });
      await seed('hrms_employees', 'AMB-001', { employeeId: 'AMB-001', uid: HABIBA });
      await seed('hrms_settings', 'ats_settings', { templates: {} });
      await seed('hrms_settings', 'config', { x: 1 });
      await seed('hrms_letters', 'L1', { templateId: 'LT-INC', employeeId: 'AMB-001' });
      await seed('leaveRequests', 'l1', { employeeId: 'AMB-001', status: 'Pending_Manager' });
    });

    it('works the hiring data: candidates, answers, interviews, vacancies', async () => {
      await assertSucceeds(db(MGR).collection('hrms_candidates').doc('c1').get());
      await assertSucceeds(db(MGR).collection('hrms_candidates').doc('c1').update({ status: 'Screening' }));
      await assertFails(db(MGR).collection('hrms_candidates').doc('c1').delete()); // HR logins cannot erase applicants
      await assertSucceeds(db(ADMIN).collection('hrms_candidates').doc('c1').delete()); // owners/admins can
      await assertSucceeds(db(MGR).collection('hrms_application_answers').doc('c1').get());
      await assertSucceeds(db(MGR).collection('hrms_interviews').doc('i1').update({ status: 'Completed' }));
      await assertSucceeds(db(MGR).collection('hrms_job_postings').doc('j1').get()); // a draft: only HR sides see it
      await assertSucceeds(db(MGR).collection('hrms_job_postings').doc('j1').update({ status: 'published' }));
    });

    it('edits the ATS email templates but no other setting', async () => {
      await assertSucceeds(db(MGR).collection('hrms_settings').doc('ats_settings').set({ templates: { walkin: {} } }));
      await assertFails(db(MGR).collection('hrms_settings').doc('config').set({ x: 2 }));
    });

    it('files an offer letter, nothing else in the letter gallery', async () => {
      await assertFails(db(MGR).collection('hrms_letters').doc('L2').set({ templateId: 'LT-OFF', employeeId: 'c1' })); // BGV not passed
      await assertSucceeds(db(MGR).collection('hrms_letters').doc('L2').set({ templateId: 'LT-OFF', employeeId: 'c1', bgvSkipReason: 'Issued before BGV launch' }));
      await assertFails(db(MGR).collection('hrms_letters').doc('L3').set({ templateId: 'LT-INC', employeeId: 'c1' }));
      await assertFails(db(MGR).collection('hrms_letters').doc('L1').get());
      await assertFails(db(MGR).collection('hrms_letters').doc('L2').update({ templateId: 'LT-INC' }));
    });

    it('cannot read or write payroll, employees, or leave', async () => {
      await assertFails(db(MGR).collection('hrms_payroll').doc('pay-AMB-001').get());
      await assertFails(db(MGR).collection('hrms_payroll').doc('pay-AMB-001').update({ baseSalary: 1 }));
      await assertFails(db(MGR).collection('hrms_employees').doc('AMB-001').get());
      await assertFails(db(MGR).collection('hrms_employees').doc('AMB-001').update({ baseSalary: 1 }));
      await assertFails(db(MGR).collection('leaveRequests').doc('l1').update({ status: 'Approved' }));
    });

    it('cannot promote anyone: no role / module edits, no new logins, no user list', async () => {
      await assertFails(db(MGR).collection('users').doc(MGR).update({ role: 'admin' }));
      await assertFails(db(MGR).collection('users').doc(MGR).update({ moduleAccess: ['recruitment', 'payroll'] }));
      await assertFails(db(MGR).collection('users').doc(HABIBA).update({ role: 'admin' }));
      await assertFails(db(MGR).collection('users').doc('uid-new').set({ role: 'admin' }));
      await assertFails(db(MGR).collection('users').get());
      await assertSucceeds(db(MGR).collection('users').doc(MGR).get()); // own profile, needed to sign in
    });

    it('an empty module list, or an ordinary employee, has no hiring access', async () => {
      await assertFails(db(NO_MODULES).collection('hrms_candidates').doc('c1').get());
      await assertFails(db(HABIBA).collection('hrms_candidates').doc('c1').get());
      await assertFails(db(HABIBA).collection('hrms_interviews').doc('i1').get());
      await assertFails(db(HABIBA).collection('hrms_settings').doc('ats_settings').set({ templates: {} }));
    });

    it('super admin still has everything', async () => {
      await assertSucceeds(db(ADMIN).collection('hrms_candidates').doc('c1').update({ status: 'Interview' }));
      await assertFails(db(ADMIN).collection('hrms_candidates').doc('c1').update({ status: 'Offer' })); // BGV gate binds admins too
      await assertSucceeds(db(ADMIN).collection('hrms_payroll').doc('pay-AMB-001').get());
      await assertSucceeds(db(ADMIN).collection('users').doc('uid-new').set({ role: 'restricted_admin', moduleAccess: ['recruitment'] }));
    });
  });

  describe('leaveRequests', () => {
    beforeEach(async () => {
      await seed('leaveRequests', 'mine', { employeeId: 'AMB-001', status: 'Pending_Manager' });
      await seed('leaveRequests', 'safas', { employeeId: 'AMB-003', status: 'Pending_Manager' });
    });

    it('employee reads their own web-created leave (employeeId, not uid)', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('leaveRequests').doc('mine').get());
    });

    it('employee can query their own leave by employeeId — what the ESS subscribes to', async () => {
      await assertSucceeds(
        authedDb(HABIBA).collection('leaveRequests').where('employeeId', '==', 'AMB-001').get()
      );
    });

    // The ESS queries by business id AND uid, because the mobile app files
    // leave under the uid. Both values must satisfy the rule for `in` to pass.
    it('employee can query own leave by employeeId OR uid in one query', async () => {
      await assertSucceeds(
        authedDb(HABIBA).collection('leaveRequests').where('employeeId', 'in', ['AMB-001', HABIBA]).get()
      );
    });

    it('employee cannot sneak a colleague\'s id into that `in` query', async () => {
      await assertFails(
        authedDb(HABIBA).collection('leaveRequests').where('employeeId', 'in', ['AMB-001', 'AMB-003']).get()
      );
    });

    it('employee cannot read a colleague\'s leave', async () => {
      await assertFails(authedDb(HABIBA).collection('leaveRequests').doc('safas').get());
    });

    it('employee cannot list every leave request unfiltered', async () => {
      await assertFails(authedDb(HABIBA).collection('leaveRequests').get());
    });

    it('employee cannot create their own already-approved leave', async () => {
      for (const status of ['approved', 'Approved']) {
        await assertFails(authedDb(HABIBA).collection('leaveRequests').add({
          employeeId: 'AMB-001', status, days: 5,
        }));
      }
    });

    it('employee can still file a pending request from the ESS', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('leaveRequests').add({
        employeeId: 'AMB-001', status: 'Pending_Manager', days: 2,
      }));
    });

    it('admin can record an already-approved leave (Grant Staff Leave)', async () => {
      await assertSucceeds(authedDb(ADMIN).collection('leaveRequests').add({
        employeeId: 'AMB-001', status: 'Approved', days: 1,
      }));
    });

    it('an account with no employeeId cannot read records with an empty employeeId', async () => {
      await seed('leaveRequests', 'blank', { employeeId: '', status: 'pending' });
      await assertFails(authedDb(NO_EMP_ID).collection('leaveRequests').doc('blank').get());
    });
  });

  describe('hrms_expenses', () => {
    it('employee cannot create a claim that is already approved or reimbursed', async () => {
      for (const status of ['Approved', 'Reimbursed', 'Pending_Finance']) {
        await assertFails(authedDb(HABIBA).collection('hrms_expenses').add({
          employeeId: 'AMB-001', amount: 50000, status,
        }));
      }
    });

    it('employee can submit a claim for manager review', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_expenses').add({
        employeeId: 'AMB-001', amount: 500, status: 'Pending_Manager',
      }));
    });

    it('employee cannot approve their own pending claim', async () => {
      await seed('hrms_expenses', 'c1', { employeeId: 'AMB-001', status: 'Pending_Manager' });
      await assertFails(authedDb(HABIBA).collection('hrms_expenses').doc('c1')
        .update({ status: 'Approved' }));
    });

    it('employee cannot jump their own draft straight to Reimbursed', async () => {
      await seed('hrms_expenses', 'c2', { employeeId: 'AMB-001', status: 'Draft' });
      await assertFails(authedDb(HABIBA).collection('hrms_expenses').doc('c2')
        .update({ status: 'Reimbursed' }));
    });

    it('employee can submit their own draft', async () => {
      await seed('hrms_expenses', 'c3', { employeeId: 'AMB-001', status: 'Draft' });
      await assertSucceeds(authedDb(HABIBA).collection('hrms_expenses').doc('c3')
        .update({ status: 'Pending_Manager' }));
    });

    it('employee reads their own claims but not a colleague\'s', async () => {
      await seed('hrms_expenses', 'mine', { employeeId: 'AMB-001', status: 'Pending_Manager' });
      await seed('hrms_expenses', 'safas', { employeeId: 'AMB-003', status: 'Pending_Manager' });
      await assertSucceeds(authedDb(HABIBA).collection('hrms_expenses')
        .where('employeeId', '==', 'AMB-001').get());
      await assertFails(authedDb(HABIBA).collection('hrms_expenses').doc('safas').get());
    });
  });

  // Salary hikes, KYC documents and HR letters were readable by anyone logged
  // in. Payroll was the reverse: the uid-only rule hid every payslip from its
  // owner. All five now share the same ownership contract.
  describe('hrms_helpdesk create', () => {
    it('employee raises a ticket under their own id', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_helpdesk').add({ employeeId: 'AMB-001', subject: 'Payslip' }));
    });
    it('employee cannot raise a ticket in a colleague\'s name', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_helpdesk').add({ employeeId: 'AMB-003', subject: 'Fake' }));
    });
    it('HR raises a ticket for anyone', async () => {
      await assertSucceeds(authedDb(ADMIN).collection('hrms_helpdesk').add({ employeeId: 'AMB-003', subject: 'Walk-in' }));
    });
  });

  for (const col of ['hrms_appraisals', 'hrms_documents', 'hrms_letters', 'hrms_payroll', 'hrms_payslips', 'hrms_helpdesk']) {
    describe(col, () => {
      beforeEach(async () => {
        await seed(col, 'mine', { employeeId: 'AMB-001' });
        await seed(col, 'safas', { employeeId: 'AMB-003', newBaseSalary: 99000 });
      });

      it('employee reads their own record', async () => {
        await assertSucceeds(authedDb(HABIBA).collection(col).doc('mine').get());
      });

      it('employee cannot read a colleague\'s record', async () => {
        await assertFails(authedDb(HABIBA).collection(col).doc('safas').get());
      });

      it('employee cannot list the whole collection', async () => {
        await assertFails(authedDb(HABIBA).collection(col).get());
      });

      it('admin can list the whole collection', async () => {
        await assertSucceeds(authedDb(ADMIN).collection(col).get());
      });

      it('employee can query their own records by employeeId/uid — what ESS runs', async () => {
        await assertSucceeds(authedDb(HABIBA).collection(col)
          .where('employeeId', 'in', ['AMB-001', HABIBA]).get());
      });
    });
  }

  describe('hrms_documents uploads', () => {
    it('employee can file a document under their own id (ESS upload)', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_documents').add({
        employeeId: 'AMB-001', name: 'degree.pdf',
      }));
    });

    it('employee cannot file a document under a colleague\'s id', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_documents').add({
        employeeId: 'AMB-003', name: 'forged.pdf',
      }));
    });

    it('employee cannot edit or delete a document once filed', async () => {
      await seed('hrms_documents', 'd1', { employeeId: 'AMB-001', name: 'a.pdf' });
      await assertFails(authedDb(HABIBA).collection('hrms_documents').doc('d1').update({ name: 'b.pdf' }));
      await assertFails(authedDb(HABIBA).collection('hrms_documents').doc('d1').delete());
    });
  });

  // getEmployees() falls back to exactly this read when an employee may not
  // list the collection — it must be allowed, and nothing wider.
  describe('hrms_employees self-read', () => {
    beforeEach(async () => {
      await seed('hrms_employees', 'AMB-001', { uid: HABIBA, employeeId: 'AMB-001' });
      await seed('hrms_employees', 'AMB-003', { uid: SAFA, employeeId: 'AMB-003' });
    });

    it('employee can query their own hrms_employees doc by uid', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_employees').where('uid', '==', HABIBA).get());
    });

    it('employee cannot list hrms_employees', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_employees').get());
    });
  });

  // ── In-app notifications ──────────────────────────────────────────────
  // `employeeId` is the RECIPIENT: a business id, or 'HR' for the HR inbox.
  // The bell reads with where('employeeId','in',ids) + orderBy + limit, so the
  // QUERY shape is pinned too — a rule can pass a single-doc get and still
  // refuse the query the app actually issues.
  describe('hrms_notifications', () => {
    const NOW = new Date();
    const note = (to, extra = {}) => ({ employeeId: to, type: 'leave', title: 'Leave approved', body: '', link: '', read: false, createdAt: NOW, ...extra });

    beforeEach(async () => {
      await seed('hrms_notifications', 'mine', note('AMB-001'));
      await seed('hrms_notifications', 'safas', note('AMB-003'));
      await seed('hrms_notifications', 'hr1', note('HR'));
    });

    it('employee reads their own notification', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_notifications').doc('mine').get());
    });

    it('employee cannot read a colleague notification', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').doc('safas').get());
    });

    it('employee cannot read the HR inbox', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').doc('hr1').get());
    });

    it('employee cannot list the whole collection', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').get());
    });

    // The exact query NotificationBell issues.
    it('employee bell query (in + orderBy + limit) is allowed', async () => {
      await assertSucceeds(
        authedDb(HABIBA).collection('hrms_notifications')
          .where('employeeId', 'in', ['AMB-001', HABIBA]).orderBy('createdAt', 'desc').limit(30).get()
      );
    });

    it('employee cannot widen the bell query to a colleague', async () => {
      await assertFails(
        authedDb(HABIBA).collection('hrms_notifications')
          .where('employeeId', 'in', ['AMB-001', 'AMB-003']).orderBy('createdAt', 'desc').limit(30).get()
      );
    });

    it('admin bell query reads the HR inbox', async () => {
      await assertSucceeds(
        authedDb(ADMIN).collection('hrms_notifications')
          .where('employeeId', 'in', ['HR']).orderBy('createdAt', 'desc').limit(30).get()
      );
    });

    it('employee may notify HR (filing leave / expense / a ticket)', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_notifications').add(note('HR')));
    });

    it('employee cannot notify a colleague', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').add(note('AMB-003')));
    });

    it('employee cannot notify even themselves (no self-congratulating "approved")', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').add(note('AMB-001')));
    });

    it('a notification cannot be created already read', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').add(note('HR', { read: true })));
    });

    it('admin notifies a staff member (the approval path)', async () => {
      await assertSucceeds(authedDb(ADMIN).collection('hrms_notifications').add(note('AMB-001')));
    });

    it('recipient marks their own notification read', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_notifications').doc('mine').update({ read: true }));
    });

    it('recipient cannot rewrite the message while marking it read', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').doc('mine').update({ read: true, title: 'Leave rejected' }));
    });

    it('employee cannot mark a colleague notification read', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').doc('safas').update({ read: true }));
    });

    it('recipient deletes their own notification once opened', async () => {
      await assertSucceeds(authedDb(HABIBA).collection('hrms_notifications').doc('mine').delete());
    });

    it('nobody deletes someone else\'s notification', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_notifications').doc('safas').delete());
    });
  });

  // The careers website reads these while signed out, so the published/draft
  // split is a real trust boundary, not a UI convenience.
  describe('hrms_job_postings', () => {
    const job = (status) => ({ title: 'IELTS Evaluator', department: 'Academic', openings: 1, status });

    beforeEach(async () => {
      await seed('hrms_job_postings', 'live', job('published'));
      await seed('hrms_job_postings', 'draft', job('draft'));
      await seed('hrms_job_postings', 'shut', job('closed'));
    });

    it('careers site reads a published vacancy while signed out', async () => {
      await assertSucceeds(unauthedDb().collection('hrms_job_postings').doc('live').get());
    });

    it('careers site query filtered to published is allowed', async () => {
      await assertSucceeds(
        unauthedDb().collection('hrms_job_postings').where('status', '==', 'published').get()
      );
    });

    it('a draft vacancy is invisible to the public', async () => {
      await assertFails(unauthedDb().collection('hrms_job_postings').doc('draft').get());
    });

    it('a closed vacancy is invisible to the public', async () => {
      await assertFails(unauthedDb().collection('hrms_job_postings').doc('shut').get());
    });

    it('the public cannot list the whole collection', async () => {
      await assertFails(unauthedDb().collection('hrms_job_postings').get());
    });

    it('the public cannot create or edit a vacancy', async () => {
      await assertFails(unauthedDb().collection('hrms_job_postings').add(job('published')));
      await assertFails(unauthedDb().collection('hrms_job_postings').doc('live').update({ title: 'Hacked' }));
    });

    it('an employee cannot publish a vacancy', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_job_postings').doc('draft').update({ status: 'published' }));
    });

    it('HR creates, publishes and closes a vacancy', async () => {
      await assertSucceeds(authedDb(ADMIN).collection('hrms_job_postings').add(job('draft')));
      await assertSucceeds(authedDb(ADMIN).collection('hrms_job_postings').doc('draft').update({ status: 'published' }));
      await assertSucceeds(authedDb(ADMIN).collection('hrms_job_postings').doc('live').update({ status: 'closed' }));
    });

    it('HR sees drafts the public cannot', async () => {
      await assertSucceeds(authedDb(ADMIN).collection('hrms_job_postings').get());
    });
  });

  // Careers-site intake: signed-out applicants create, only HR reads.
  describe('hrms_candidates — careers applications', () => {
    require('firebase/compat/firestore');
    const fb = require('firebase/compat/app');
    const serverTimestamp = () => (fb.default || fb).firestore.FieldValue.serverTimestamp();
    const app = (over = {}) => ({
      name: 'Asha Rao', email: 'asha@example.com', phone: '9876543210',
      position: 'IELTS Trainer', jobId: 'live', screeningSet: 'trainer',
      documents: ['cv'],
      status: 'Applied', source: 'Careers Site', submittedAt: serverTimestamp(), ...over,
    });
    const apply = (data) => unauthedDb().collection('hrms_candidates').doc('a1').set(data);

    beforeEach(async () => {
      await seed('hrms_job_postings', 'live', { title: 'IELTS Trainer', status: 'published', screeningSet: 'trainer' });
      await seed('hrms_job_postings', 'draft', { title: 'Counselor', status: 'draft', screeningSet: 'admin_counselor' });
    });

    it('signed-out applicant applies to a published vacancy', async () => {
      await assertSucceeds(apply(app()));
    });

    it('cannot apply to a draft or missing vacancy', async () => {
      await assertFails(apply(app({ jobId: 'draft', position: 'Counselor', screeningSet: 'admin_counselor' })));
      await assertFails(apply(app({ jobId: 'nope' })));
    });

    it('cannot forge the role or form', async () => {
      await assertFails(apply(app({ position: 'Director' })));
      await assertFails(apply(app({ screeningSet: 'admin_counselor' })));
    });

    it('cannot skip the pipeline or add fields', async () => {
      await assertFails(apply(app({ status: 'Hired' })));
      await assertFails(apply(app({ source: 'Referral' })));
      await assertFails(apply(app({ salaryOffered: 99999 })));
      await assertFails(apply(app({ submittedAt: new Date('2020-01-01') })));
    });

    it('cannot read or edit any application', async () => {
      await seed('hrms_candidates', 'old', app({ submittedAt: new Date() }));
      await assertFails(unauthedDb().collection('hrms_candidates').doc('old').get());
      await assertFails(unauthedDb().collection('hrms_candidates').doc('old').update({ status: 'Hired' }));
      await assertFails(authedDb(HABIBA).collection('hrms_candidates').doc('old').get());
    });

    it('HR reads and moves an application', async () => {
      await seed('hrms_candidates', 'old', app({ submittedAt: new Date() }));
      await assertSucceeds(authedDb(ADMIN).collection('hrms_candidates').doc('old').get());
      await assertSucceeds(authedDb(ADMIN).collection('hrms_candidates').doc('old').update({ status: 'Shortlisted' }));
    });

    // Answers and files: separate collections, same id, written in one batch.
    const answersDoc = (id, over = {}) => ({ applicationId: id, jobId: 'live', submittedAt: serverTimestamp(),
      responses: [{ questionId: 'qualification', section: 'Education', question: 'Qualification', answer: 'MA English' }], ...over });
    const filesDoc = (id, over = {}) => ({ applicationId: id, jobId: 'live', submittedAt: serverTimestamp(),
      files: { cv: { question: 'CV', name: 'cv.pdf', path: `careers_uploads/${id}/cv-cv.pdf`, type: 'application/pdf', size: 1 } }, ...over });
    const batchApply = (id, parts) => {
      const d = unauthedDb();
      const b = d.batch();
      b.set(d.collection('hrms_candidates').doc(id), app());
      if (parts.answers) b.set(d.collection('hrms_application_answers').doc(id), parts.answers);
      if (parts.files) b.set(d.collection('hrms_application_files').doc(id), parts.files);
      return b.commit();
    };

    it('applicant writes card + answers + files in one batch', async () => {
      await assertSucceeds(batchApply('b1', { answers: answersDoc('b1'), files: filesDoc('b1') }));
    });

    it('answers/files cannot be written alone or onto an existing application', async () => {
      await assertFails(unauthedDb().collection('hrms_application_answers').doc('solo').set(answersDoc('solo')));
      await seed('hrms_candidates', 'old', app({ submittedAt: new Date() }));
      await assertFails(unauthedDb().collection('hrms_application_files').doc('old').set(filesDoc('old')));
    });

    it('answers/files must match their application and shape', async () => {
      await assertFails(batchApply('b2', { answers: answersDoc('other') }));
      await assertFails(batchApply('b3', { answers: answersDoc('b3', { jobId: 'draft' }) }));
      await assertFails(batchApply('b4', { answers: answersDoc('b4', { extra: 1 }) }));
      await assertFails(batchApply('b5', { files: filesDoc('b5', { files: { a: 1, b: 1, c: 1, d: 1, e: 1, f: 1 } }) }));
    });

    it('only HR reads answers and files', async () => {
      await seed('hrms_application_answers', 'old', answersDoc('old', { submittedAt: new Date() }));
      await assertFails(unauthedDb().collection('hrms_application_answers').doc('old').get());
      await assertFails(authedDb(HABIBA).collection('hrms_application_answers').doc('old').get());
      await assertSucceeds(authedDb(ADMIN).collection('hrms_application_answers').doc('old').get());
    });
  });

  describe('hrms_screening_sets', () => {
    const set = { id: 'trainer', title: 'Trainer', sections: [] };
    beforeEach(async () => { await seed('hrms_screening_sets', 'trainer', set); });

    it('careers site reads a question set while signed out', async () => {
      await assertSucceeds(unauthedDb().collection('hrms_screening_sets').doc('trainer').get());
    });

    it('the public cannot edit or add questions', async () => {
      await assertFails(unauthedDb().collection('hrms_screening_sets').doc('trainer').update({ title: 'x' }));
      await assertFails(unauthedDb().collection('hrms_screening_sets').doc('evil').set(set));
    });

    it('an employee cannot edit questions', async () => {
      await assertFails(authedDb(HABIBA).collection('hrms_screening_sets').doc('trainer').update({ title: 'x' }));
    });

    it('HR edits a question set', async () => {
      await assertSucceeds(authedDb(ADMIN).collection('hrms_screening_sets').doc('trainer').update({ title: 'Trainer v2' }));
    });
  });
});
