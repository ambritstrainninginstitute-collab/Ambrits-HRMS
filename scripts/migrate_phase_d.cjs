'use strict';
/**
 * Phase D migration — run ONCE against production.
 *
 * What it does:
 *   1. Creates branches/main doc (Main Campus, Hyderabad)
 *   2. Promotes users docs → hrms_employees (copies fields, adds branchId)
 *   3. Seeds config/employeeCounter from the highest AMB-XXX number seen
 *   4. Adds branchId:'main' to all leaveRequests docs (batched)
 *   5. Creates devices/main-device placeholder (fill in real serial after)
 *
 * Run:
 *   set GOOGLE_APPLICATION_CREDENTIALS=path\to\service-account.json
 *   node scripts/migrate_phase_d.cjs            # dry run
 *   node scripts/migrate_phase_d.cjs --write    # commit
 */

process.env.GOOGLE_CLOUD_PROJECT = 'ambrits-attendance';
const admin = require('./../functions/node_modules/firebase-admin');
const DRY = !process.argv.includes('--write');

admin.initializeApp({ credential: admin.credential.applicationDefault(), projectId: 'ambrits-attendance' });
const db = admin.firestore();
const TS = admin.firestore.FieldValue.serverTimestamp();

async function batch(writes) {
  // Firestore max 500 per batch
  for (let i = 0; i < writes.length; i += 499) {
    const b = db.batch();
    writes.slice(i, i + 499).forEach(fn => fn(b));
    if (!DRY) await b.commit();
  }
  console.log(`  ${DRY ? '[DRY]' : '[WROTE]'} ${writes.length} operations`);
}

async function main() {
  console.log(`\n=== Phase D Migration (${DRY ? 'DRY RUN — pass --write to commit' : 'WRITE MODE'}) ===\n`);

  // 1. branches/main
  console.log('1. Creating branches/main...');
  const branchRef = db.collection('branches').doc('main');
  const branchDoc = {
    id: 'main',
    name: 'Main Campus',
    city: 'Hyderabad',
    address: 'Ambrits IELTS Training Institute, Hyderabad',
    status: 'active',
    isDefault: true,
    createdAt: TS,
  };
  if (!DRY) await branchRef.set(branchDoc, { merge: true });
  console.log(`  ${DRY ? '[DRY]' : '[WROTE]'} branches/main`);

  // 2. Promote users → hrms_employees + stamp branchId
  console.log('\n2. Promoting users → hrms_employees...');
  const usersSnap = await db.collection('users').get();
  let maxAmbNum = 0;
  const hrmsWrites = [];

  usersSnap.docs.forEach(d => {
    const u = d.data();
    // skip admin/system accounts
    const role = (u.role || '').toLowerCase();
    const email = (u.email || '').toLowerCase();
    if (role === 'admin' || role === 'super_admin' || email.includes('seed_admin') || email === 'aim12@gmail.com') {
      console.log(`  SKIP (admin) ${u.name || d.id}`);
      return;
    }

    // resolve employeeId — use existing if AMB-style, else generate later
    const existingId = String(u.employeeId || '').trim().toUpperCase();
    const ambMatch = existingId.match(/^AMB-0*(\d+)$/i);
    if (ambMatch) {
      const n = parseInt(ambMatch[1], 10);
      if (n > maxAmbNum) maxAmbNum = n;
    }

    const empDoc = {
      uid: d.id,
      name: u.name || u.displayName || '',
      email: u.email || '',
      phone: u.phone || u.phoneNumber || null,
      role: u.role || 'employee',
      department: u.department || 'Academic Faculty',
      designation: u.designation || u.jobTitle || 'Faculty Trainer',
      status: u.status || 'active',
      branchId: 'main',
      employeeId: existingId || null,  // null = needs allocation
      hikvisionId: u.hikvisionId || null,
      salaryDay: u.salaryDay || 10,
      joiningDate: u.joiningDate || u.createdAt || null,
      leaveBalance: u.leaveBalance || { casual: 6, sick: 6, earned: 0, unpaid: 0 },
      identityBackfilled: false,
      migratedFromUsers: true,
      migratedAt: TS,
    };

    const ref = db.collection('hrms_employees').doc(d.id);
    hrmsWrites.push(b => b.set(ref, empDoc, { merge: true }));
    console.log(`  ${u.name || d.id} → hrms_employees/${d.id}`);
  });

  await batch(hrmsWrites);

  // 3. Seed config/employeeCounter
  console.log('\n3. Seeding config/employeeCounter...');
  const counterRef = db.collection('config').doc('employeeCounter');
  const counterSnap = await counterRef.get();
  const currentCount = counterSnap.exists ? (counterSnap.data().count || 0) : 0;
  const newCount = Math.max(currentCount, maxAmbNum);
  console.log(`  Current: ${currentCount}, highest AMB seen: ${maxAmbNum} → setting to ${newCount}`);
  if (!DRY && newCount > currentCount) {
    await counterRef.set({ count: newCount }, { merge: true });
    console.log(`  [WROTE] config/employeeCounter = ${newCount}`);
  } else {
    console.log(`  ${DRY ? '[DRY]' : '[SKIP — already up to date]'}`);
  }

  // 4. Stamp branchId on leaveRequests
  console.log('\n4. Stamping branchId on leaveRequests...');
  const lrSnap = await db.collection('leaveRequests').get();
  const lrWrites = [];
  lrSnap.docs.forEach(d => {
    if (!d.data().branchId) {
      lrWrites.push(b => b.update(d.ref, { branchId: 'main' }));
    }
  });
  console.log(`  ${lrSnap.size} total, ${lrWrites.length} need branchId`);
  await batch(lrWrites);

  // 5. devices/main-device placeholder
  console.log('\n5. Creating devices/main-device placeholder...');
  const deviceRef = db.collection('devices').doc('main-device');
  const deviceDoc = {
    branchId: 'main',
    // TODO: replace with real Hikvision device serial from device label/admin panel
    deviceSerial: 'REPLACE_WITH_REAL_SERIAL',
    label: 'Main Campus Biometric Terminal',
    model: 'Hikvision DS-K1T343',
    location: 'Main Entrance',
    status: 'active',
    createdAt: TS,
  };
  if (!DRY) await deviceRef.set(deviceDoc, { merge: true });
  console.log(`  ${DRY ? '[DRY]' : '[WROTE]'} devices/main-device`);
  console.log('  ⚠️  Update deviceSerial with the real serial from your Hikvision device!');

  console.log(`\n=== Done. ${DRY ? 'Re-run with --write to commit.' : 'Migration complete.'} ===\n`);
}

main().catch(e => { console.error(e); process.exit(1); });
