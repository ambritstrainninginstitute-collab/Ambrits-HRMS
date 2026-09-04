// Live Chat E2E Test - uses Firebase Admin SDK (auto-auth via firebase-admin in functions dir)
const admin = require('firebase-admin');

// Initialize using default application credentials (same as Cloud Functions)
if (!admin.apps.length) {
  admin.initializeApp({
    credential: admin.credential.applicationDefault(),
    projectId: 'ambrits-attendance',
    databaseURL: 'https://ambrits-attendance-default-rtdb.firebaseio.com'
  });
}

const db = admin.firestore();
const rtdb = admin.database();

function getConvId(uid1, uid2) {
  return [uid1, uid2].sort().join('_');
}

async function main() {
  console.log('='.repeat(60));
  console.log('LIVE CHAT E2E TEST (Firebase Admin SDK)');
  console.log('='.repeat(60));

  // Step 1: Get all users
  console.log('\n[1] Fetching users from Firestore...');
  const usersSnap = await db.collection('users').get();
  let admin_user = null;
  const employees = [];

  usersSnap.forEach(doc => {
    const d = { uid: doc.id, ...doc.data() };
    if (d.role === 'admin') {
      admin_user = d;
      console.log(`   ADMIN: ${d.name} (${doc.id})`);
    } else {
      employees.push(d);
      console.log(`   Employee: ${d.name} (${doc.id})`);
    }
  });

  if (!admin_user) { console.log('ERROR: No admin user found!'); return; }
  console.log(`\n   Total employees: ${employees.length}`);

  const results = [];
  const now = new Date().toLocaleTimeString();

  // Step 2: Admin -> Each Employee
  console.log('\n' + '='.repeat(60));
  console.log('[2] ADMIN -> EACH EMPLOYEE');
  console.log('='.repeat(60));

  for (const emp of employees) {
    const convId = getConvId(admin_user.uid, emp.uid);
    const msgText = `[TEST] Hi ${emp.name}! Test message from Admin. Time: ${now}`;
    console.log(`\n   ${admin_user.name} -> ${emp.name}`);
    console.log(`   Conv: ${convId.substring(0, 30)}...`);
    try {
      // Write to RTDB
      const msgRef = rtdb.ref(`/chats/${convId}/messages`).push();
      await msgRef.set({
        text: msgText,
        senderId: admin_user.uid,
        senderName: admin_user.name,
        senderRole: 'admin',
        timestamp: admin.database.ServerValue.TIMESTAMP,
        readBy: { [admin_user.uid]: admin.database.ServerValue.TIMESTAMP }
      });
      console.log(`   RTDB msg key: ${msgRef.key}`);

      // Update Firestore conversation
      const convRef = db.collection('conversations').doc(convId);
      await convRef.set({
        id: convId,
        type: 'direct',
        participants: [admin_user.uid, emp.uid],
        participantProfiles: {
          [admin_user.uid]: { name: admin_user.name, role: 'admin' },
          [emp.uid]: { name: emp.name, role: emp.role || 'employee' }
        },
        lastMessage: msgText,
        lastMessageTime: admin.firestore.FieldValue.serverTimestamp(),
        lastSenderId: admin_user.uid,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        [`unreadCount.${emp.uid}`]: admin.firestore.FieldValue.increment(1)
      }, { merge: true });
      console.log(`   Firestore updated, unread++ for ${emp.name}`);
      results.push({ from: 'Admin', to: emp.name, status: 'OK' });
    } catch (e) {
      console.log(`   ERROR: ${e.message}`);
      results.push({ from: 'Admin', to: emp.name, status: `FAIL: ${e.message}` });
    }
    await new Promise(r => setTimeout(r, 300));
  }

  // Step 3: Employee -> Admin
  console.log('\n' + '='.repeat(60));
  console.log('[3] EACH EMPLOYEE -> ADMIN');
  console.log('='.repeat(60));

  for (const emp of employees) {
    const convId = getConvId(admin_user.uid, emp.uid);
    const msgText = `[TEST] Hi Admin! ${emp.name} here, replying. Time: ${now}`;
    console.log(`\n   ${emp.name} -> Admin`);
    try {
      const msgRef = rtdb.ref(`/chats/${convId}/messages`).push();
      await msgRef.set({
        text: msgText,
        senderId: emp.uid,
        senderName: emp.name,
        senderRole: emp.role || 'employee',
        timestamp: admin.database.ServerValue.TIMESTAMP,
        readBy: { [emp.uid]: admin.database.ServerValue.TIMESTAMP }
      });
      console.log(`   RTDB msg key: ${msgRef.key}`);

      await db.collection('conversations').doc(convId).set({
        lastMessage: msgText,
        lastMessageTime: admin.firestore.FieldValue.serverTimestamp(),
        lastSenderId: emp.uid,
        updatedAt: admin.firestore.FieldValue.serverTimestamp(),
        [`unreadCount.${admin_user.uid}`]: admin.firestore.FieldValue.increment(1)
      }, { merge: true });
      console.log(`   Firestore updated, unread++ for Admin`);
      results.push({ from: emp.name, to: 'Admin', status: 'OK' });
    } catch (e) {
      console.log(`   ERROR: ${e.message}`);
      results.push({ from: emp.name, to: 'Admin', status: `FAIL: ${e.message}` });
    }
    await new Promise(r => setTimeout(r, 300));
  }

  // Step 4: Broadcast Announcement
  console.log('\n' + '='.repeat(60));
  console.log('[4] ANNOUNCEMENT BROADCAST');
  console.log('='.repeat(60));

  const announcementText = `[TEST ANNOUNCEMENT] Broadcast from Admin to ALL employees. If you see this, announcements are WORKING! Time: ${now}`;
  try {
    const bcastRef = rtdb.ref('/chats/broadcast/messages').push();
    await bcastRef.set({
      text: announcementText,
      senderId: admin_user.uid,
      senderName: admin_user.name,
      senderRole: 'admin',
      timestamp: admin.database.ServerValue.TIMESTAMP,
      readBy: { [admin_user.uid]: admin.database.ServerValue.TIMESTAMP }
    });
    console.log(`   Announcement RTDB key: ${bcastRef.key}`);

    const unreadUpdate = {
      lastMessage: announcementText,
      lastMessageTime: admin.firestore.FieldValue.serverTimestamp(),
      lastSenderId: admin_user.uid,
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    };
    for (const emp of employees) {
      unreadUpdate[`unreadCount.${emp.uid}`] = admin.firestore.FieldValue.increment(1);
    }
    await db.collection('conversations').doc('broadcast').set(unreadUpdate, { merge: true });
    console.log(`   Firestore broadcast updated, unread++ for ${employees.length} employees`);
    results.push({ from: 'Admin', to: 'ALL EMPLOYEES (broadcast)', status: 'OK' });
  } catch (e) {
    console.log(`   ERROR: ${e.message}`);
    results.push({ from: 'Admin', to: 'ALL EMPLOYEES (broadcast)', status: `FAIL: ${e.message}` });
  }

  // Step 5: Verify messages exist in RTDB
  console.log('\n' + '='.repeat(60));
  console.log('[5] VERIFICATION — READING BACK FROM RTDB');
  console.log('='.repeat(60));

  for (const emp of employees) {
    const convId = getConvId(admin_user.uid, emp.uid);
    const snap = await rtdb.ref(`/chats/${convId}/messages`).once('value');
    const msgs = snap.val();
    const count = msgs ? Object.keys(msgs).length : 0;
    console.log(`   ${emp.name}: ${count} messages in RTDB ${count >= 2 ? '[OK - 2+ found]' : '[WARN - check]'}`);
  }

  const bcastSnap = await rtdb.ref('/chats/broadcast/messages').once('value');
  const bcastMsgs = bcastSnap.val();
  const bcastCount = bcastMsgs ? Object.keys(bcastMsgs).length : 0;
  console.log(`   Broadcast: ${bcastCount} messages ${bcastCount >= 1 ? '[OK]' : '[WARN]'}`);

  // Summary
  console.log('\n' + '='.repeat(60));
  console.log('RESULTS SUMMARY');
  console.log('='.repeat(60));
  const ok = results.filter(r => r.status === 'OK').length;
  const fail = results.filter(r => r.status !== 'OK').length;
  console.log(`   Total: ${results.length}  |  OK: ${ok}  |  FAIL: ${fail}`);
  for (const r of results) {
    console.log(`   [${r.status === 'OK' ? 'OK  ' : 'FAIL'}] ${r.from} -> ${r.to}`);
  }

  process.exit(0);
}

main().catch(e => { console.error('FATAL:', e); process.exit(1); });
