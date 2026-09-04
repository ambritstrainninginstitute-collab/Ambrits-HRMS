const admin = require('firebase-admin');

if (!admin.apps.length) {
  admin.initializeApp({
    projectId: 'ambrits-attendance'
  });
}

const db = admin.firestore();
const messaging = admin.messaging();

async function getTokensForUser(userId) {
  const tokens = new Set();
  const docRef = db.collection('users').doc(userId);
  const [userDoc, subSnap] = await Promise.all([
    docRef.get(),
    docRef.collection('fcmTokens').get().catch(() => null),
  ]);

  if (userDoc.exists && userDoc.data().fcmToken) {
    tokens.add(userDoc.data().fcmToken);
  }

  if (subSnap && !subSnap.empty) {
    subSnap.forEach((d) => {
      if (d.data().token) tokens.add(d.data().token);
    });
  }

  return [...tokens];
}

async function sendNotification(token, title, body, channelId = 'attendance', data = {}) {
  const message = {
    token,
    notification: { title, body },
    android: {
      priority: 'high',
      notification: {
        channelId,
        sound: 'default',
        priority: 'high',
        defaultSound: true,
        defaultVibrateTimings: true,
      },
    },
    data: {
      ...data,
      title,
      body,
      channel: channelId,
    },
  };

  return messaging.send(message);
}

async function main() {
  const searchArg = process.argv[2];
  const typeArg = (process.argv[3] || 'all').toLowerCase();

  console.log('🔍 Looking up users in Firestore...');
  const usersSnap = await db.collection('users').get();
  let targetUser = null;

  usersSnap.forEach((doc) => {
    const data = doc.data();
    const idMatch = doc.id.toLowerCase() === (searchArg || '').toLowerCase();
    const emailMatch = (data.email || '').toLowerCase() === (searchArg || '').toLowerCase();
    const nameMatch = (data.name || '').toLowerCase().includes((searchArg || '').toLowerCase());

    if (searchArg && (idMatch || emailMatch || nameMatch)) {
      targetUser = { id: doc.id, ...data };
    }
  });

  if (!targetUser) {
    console.log('\n📋 Available users in Firestore:');
    usersSnap.forEach((doc) => {
      const d = doc.data();
      console.log(` - [${doc.id}] ${d.name} (${d.email || 'No email'}) [Role: ${d.role}] (FCM Token Registered: ${Boolean(d.fcmToken)})`);
    });
    console.log('\nUsage: node send_test_notif.js <email_or_name> [type]');
    console.log('Types: shift | late | summary | chat | leave | all');
    process.exit(1);
  }

  console.log(`\n🎯 Target Employee: ${targetUser.name} (${targetUser.id})`);
  const tokens = await getTokensForUser(targetUser.id);

  if (tokens.length === 0) {
    console.log('⚠️  No active FCM Token found for this employee.');
    console.log('👉 Please install latest APK on phone, open it, log in with this employee, then re-run!');
    process.exit(1);
  }

  console.log(`📱 Found ${tokens.length} active device token(s). Sending test notifications...\n`);

  const tests = [];

  if (typeArg === 'shift' || typeArg === 'all') {
    tests.push({
      name: '1. Upcoming Shift Reminder',
      title: '🔔 Shift Starting Soon',
      body: 'Reminder: Your shift starts at 09:00 AM (in 10 minutes). Please reach office on time!',
      channel: 'attendance',
      data: { type: 'shift_reminder' }
    });
  }

  if (typeArg === 'late' || typeArg === 'all') {
    tests.push({
      name: '2. Late Arrival Notice',
      title: '⏰ Late Arrival Notice',
      body: 'You checked in at 09:42 AM (42 mins late). Please ensure on-time attendance.',
      channel: 'attendance',
      data: { type: 'late_arrival' }
    });
  }

  if (typeArg === 'summary' || typeArg === 'all') {
    tests.push({
      name: '3. Daily Work Summary',
      title: '🏁 Daily Work Summary',
      body: 'Checked out at 06:15 PM. Total Working Hours today: 8 hrs 45 mins. Great job!',
      channel: 'attendance',
      data: { type: 'daily_summary' }
    });
  }

  if (typeArg === 'chat' || typeArg === 'all') {
    tests.push({
      name: '4. Direct Chat Message',
      title: '💬 Admin Team',
      body: 'Please review the upcoming holiday roster posted on the bulletin board.',
      channel: 'chat',
      data: { type: 'chat', conversationId: 'admin_test' }
    });
  }

  if (typeArg === 'leave' || typeArg === 'all') {
    tests.push({
      name: '5. Leave Approval Update',
      title: '✅ Leave Approved',
      body: 'Your leave request for tomorrow has been approved by Admin.',
      channel: 'leave',
      data: { type: 'leave_status' }
    });
  }

  for (const t of tests) {
    console.log(`🚀 Sending: ${t.name}...`);
    for (const token of tokens) {
      try {
        await sendNotification(token, t.title, t.body, t.channel, t.data);
        console.log(`   ✅ Delivered to device (${token.slice(0, 10)}...)`);
      } catch (err) {
        console.error(`   ❌ Failed:`, err.message);
      }
    }
    if (tests.length > 1) {
      await new Promise(r => setTimeout(r, 2500));
    }
  }

  console.log('\n🎉 All test notifications sent to phone!');
}

main().catch(console.error);
