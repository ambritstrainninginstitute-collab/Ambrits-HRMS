// web/tests/security/firestore-rules.test.cjs
const { initializeTestEnvironment, assertFails, assertSucceeds } = require('@firebase/rules-unit-testing');
const { readFileSync } = require('fs');
const { resolve } = require('path');
const assert = require('assert');

async function runTests() {
  // hrmsAccountUtils.js is an ES module; this file is loaded as CommonJS
  // (.cjs) so it needs a dynamic import rather than require().
  const { assertSafeWriteTarget } = await import('../../src/modules/hrms/services/hrmsAccountUtils.js');
  console.log('=== RUNNING FIRESTORE RULES & SECURITY INVARIANTS ===');
  
  const rules = readFileSync(resolve(__dirname, '../../../firestore.rules'), 'utf8');
  const testEnv = await initializeTestEnvironment({
    projectId: 'demo-ambrits-security-test',
    firestore: { rules, host: '127.0.0.1', port: 8080 },
  });

  try {
    await testEnv.clearFirestore();

    // 1. Admin CAN read/write all hrms_* collections
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('users/admin1').set({ role: 'admin' });
    });
    const adminDb = testEnv.authenticatedContext('admin1', { email: 'admin@ambrits.test' }).firestore();
    await assertSucceeds(adminDb.collection('hrms_employees').doc('emp1').get());
    await assertSucceeds(adminDb.collection('hrms_employees').doc('emp2').set({ name: 'Test' }));
    await assertSucceeds(adminDb.collection('hrms_payroll').doc('pay1').set({ amount: 1000 }));
    console.log('  ✓ Admin can read/write all hrms_* collections');

    // 2. Employee CAN read own hrms_employees doc (where uid == auth.uid)
    const empDb = testEnv.authenticatedContext('habiba1', { email: 'habiba@ambrits.test' }).firestore();
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('hrms_employees/habiba1').set({ uid: 'habiba1', name: 'Habiba' });
    });
    await assertSucceeds(empDb.collection('hrms_employees').doc('habiba1').get());
    console.log('  ✓ Employee can read own hrms_employees doc');

    // 3. Employee CANNOT read another employee's doc
    await testEnv.withSecurityRulesDisabled(async (context) => {
      await context.firestore().doc('hrms_employees/other1').set({ uid: 'other1', name: 'Other' });
    });
    await assertFails(empDb.collection('hrms_employees').doc('other1').get());
    console.log('  ✓ Employee CANNOT read another employee doc');

    // 4. Employee CANNOT write to hrms_payroll
    await assertFails(empDb.collection('hrms_payroll').doc('pay1').set({ amount: 5000 }));
    console.log('  ✓ Employee CANNOT write to hrms_payroll');

    // 5. Employee CANNOT write to hrms_employees (salary field)
    await assertFails(empDb.collection('hrms_employees').doc('habiba1').set({ salary: 100000 }));
    await assertFails(empDb.collection('hrms_employees').doc('habiba1').update({ salary: 100000 }));
    console.log('  ✓ Employee CANNOT write to hrms_employees');

    // 6. Nobody can write to protected collections: users, attendance, config
    await assertFails(empDb.collection('config').doc('adminCode').set({ test: 1 }));
    await assertFails(empDb.collection('users').doc('habiba1').update({ role: 'admin' }));
    // As unauthenticated:
    const unauthDb = testEnv.unauthenticatedContext().firestore();
    await assertFails(unauthDb.collection('attendance').doc('2026-09-24').set({ val: 1 }));
    console.log('  ✓ Protected collections blocked');

    // 7. Unauthenticated users blocked from everything
    await assertFails(unauthDb.collection('hrms_employees').doc('emp1').get());
    await assertFails(unauthDb.collection('attendance').doc('2026-09-24').get());
    console.log('  ✓ Unauthenticated users blocked');

    console.log('\n[TEST] assertSafeWriteTarget invariant');
    assert.throws(() => assertSafeWriteTarget('users'), /CRITICAL SECURITY VIOLATION/);
    assert.throws(() => assertSafeWriteTarget('attendance'), /CRITICAL SECURITY VIOLATION/);
    assert.throws(() => assertSafeWriteTarget('attendance/2026/records'), /CRITICAL SECURITY VIOLATION/);
    assert.throws(() => assertSafeWriteTarget('config'), /CRITICAL SECURITY VIOLATION/);
    assert.throws(() => assertSafeWriteTarget('expenses'), /CRITICAL SECURITY VIOLATION/);
    assert.throws(() => assertSafeWriteTarget('reports'), /CRITICAL SECURITY VIOLATION/);
    assert.throws(() => assertSafeWriteTarget('settings'), /CRITICAL SECURITY VIOLATION/);
    console.log('  ✓ Blocks forbidden collections');

    assert.doesNotThrow(() => assertSafeWriteTarget('hrms_employees'));
    assert.doesNotThrow(() => assertSafeWriteTarget('hrms_payroll'));
    assert.doesNotThrow(() => assertSafeWriteTarget('hrms_custom'));
    console.log('  ✓ Allows hrms_* and explicit allowed collections');

    console.log('\n=== ALL SECURITY CHECKS PASSED ===');
  } catch (err) {
    console.error('Test Failed:', err);
    process.exit(1);
  } finally {
    await testEnv.cleanup();
  }
}

runTests();
