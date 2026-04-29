const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onValueCreated } = require('firebase-functions/v2/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { setGlobalOptions } = require('firebase-functions/v2');

// Set global options (e.g. region)
setGlobalOptions({ region: 'us-central1' });

let _admin;
let _db;
let _messaging;

function getAdmin() {
  if (!_admin) {
    _admin = require('firebase-admin');
    _admin.initializeApp();
  }
  return _admin;
}

function getDb() {
  if (!_db) {
    _db = getAdmin().firestore();
  }
  return _db;
}

function getMessaging() {
  if (!_messaging) {
    _messaging = getAdmin().messaging();
  }
  return _messaging;
}

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Fetch all tokens for a user (Main doc + subcollection) */
async function getTokensForUser(userId) {
  try {
    const db = getDb();
    const tokens = new Set();
    const docRef = db.collection('users').doc(userId);
    
    const [userDoc, subSnap] = await Promise.all([
      docRef.get(),
      docRef.collection('fcmTokens').get().catch(() => null)
    ]);

    if (userDoc.exists && userDoc.data().fcmToken) {
      tokens.add(userDoc.data().fcmToken);
    }
    
    if (subSnap && !subSnap.empty) {
      subSnap.forEach(d => {
        if (d.data().token) tokens.add(d.data().token);
      });
    }

    return [...tokens];
  } catch (err) {
    console.error(`Error fetching tokens for ${userId}:`, err);
    return [];
  }
}

/** Fetch tokens for all users with a specific role, optionally excluding a UID */
async function getTokensForRole(role, excludeUid = null) {
  try {
    const db = getDb();
    const snap = await db.collection('users').where('role', '==', role.toLowerCase()).get();
    const allTokens = [];

    for (const doc of snap.docs) {
      if (excludeUid && doc.id === excludeUid) continue;
      const userTokens = await getTokensForUser(doc.id);
      allTokens.push(...userTokens);
    }

    return [...new Set(allTokens)];
  } catch (err) {
    console.error(`Error fetching role tokens for ${role}:`, err);
    return [];
  }
}

/** Broadcast to many tokens */
async function sendToMany(tokens, notification, data = {}) {
  if (!tokens || tokens.length === 0) return;
  
  const messaging = getMessaging();
  const stringData = {};
  for (const [key, value] of Object.entries(data)) {
    stringData[key] = String(value);
  }

  const messages = tokens.map(token => ({
    token,
    notification: {
      title: notification.title,
      body: notification.body,
    },
    android: {
      priority: 'high',
      notification: {
        channelId: data.channel || 'attendance',
        sound: 'default',
      },
    },
    webpush: {
      notification: {
        title: notification.title,
        body: notification.body,
        icon: '/icon-192x192.png',
      },
      fcmOptions: { link: '/' },
    },
    apns: {
      payload: { aps: { sound: 'default', badge: 1 } },
    },
    data: stringData,
  }));

  try {
    const response = await messaging.sendEach(messages);
    console.log(`Successfully sent ${response.successCount} messages.`);
  } catch (err) {
    console.error('Error in sendToMany:', err);
  }
}

// ── Triggers ─────────────────────────────────────────────────────────────────

// 1. Admin Alert Created (Firestore v2)
exports.onAdminAlertCreated = onDocumentCreated('adminAlerts/{docId}', async (event) => {
  const data = event.data.data();
  if (!data) return;

  const title = data.title || 'Admin Alert';
  const body = data.message || 'Notification from employee';

  const tokens = await getTokensForRole('admin');
  await sendToMany(tokens, { title, body }, {
    type: data.type || 'admin_alert',
    channel: 'admin'
  });
});

// 2. Leave Status Changed (Firestore v2)
exports.onLeaveStatusChanged = onDocumentUpdated('leaveRequests/{docId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();

  if (!before || !after || before.status === after.status || after.status === 'pending') return;

  const tokens = await getTokensForUser(after.employeeId);
  if (tokens.length === 0) return;

  const approved = after.status === 'approved';
  await sendToMany(tokens, {
    title: approved ? 'Leave Approved' : 'Leave Not Approved',
    body: after.adminRemark || (approved ? 'Your leave has been approved.' : 'Your leave was rejected.')
  }, {
    type: 'leave_status',
    channel: 'leave'
  });
});

// 3. Missed Checkout Verified (Firestore v2)
exports.onMissedCheckoutVerified = onDocumentUpdated('users/{userId}', async (event) => {
  const before = event.data.before.data();
  const after = event.data.after.data();
  
  if (!before || !after) return;
  const newVerif = after.lastMissedCheckoutVerification;
  if (!newVerif || newVerif.verifiedAt === before.lastMissedCheckoutVerification?.verifiedAt) return;

  const tokens = await getTokensForUser(event.params.userId);
  await sendToMany(tokens, {
    title: 'Checkout Verified',
    body: `Admin verified your checkout for ${newVerif.date}`
  }, {
    type: 'missed_checkout_verified',
    channel: 'attendance'
  });
});

// 4. New Chat Message (Realtime Database v2)
exports.onNewChatMessage = onValueCreated('/chats/{conversationId}/messages/{messageId}', async (event) => {
  const msg = event.data.val();
  if (!msg || !msg.senderId) return;

  const db = getDb();
  const { conversationId } = event.params;
  const convSnap = await db.collection('conversations').doc(conversationId).get();
  const convData = convSnap.exists ? convSnap.data() : null;

  const isBroadcast = conversationId.includes('broadcast') || convData?.type === 'broadcast';
  let participants = convData?.participants || convData?.participantIds || [];
  
  if (participants.length === 0) {
    participants = conversationId.split('_').filter(p => !!p);
  }

  const body = (msg.text || '').length > 80 ? msg.text.slice(0, 77) + '...' : msg.text;

  if (isBroadcast) {
    // Notify every employee + every other admin, excluding the sender.
    const [employeeTokens, adminTokens] = await Promise.all([
      getTokensForRole('employee', msg.senderId),
      getTokensForRole('admin', msg.senderId),
    ]);
    const tokens = [...new Set([...employeeTokens, ...adminTokens])];
    await sendToMany(
      tokens,
      { title: `📢 ${msg.senderName || 'Announcement'}`, body },
      { type: 'broadcast', conversationId, channel: 'chat' }
    );
    return;
  }

  const recipients = participants.filter(uid => uid !== msg.senderId);
  for (const recipientId of recipients) {
    const tokens = await getTokensForUser(recipientId);
    if (tokens.length === 0) continue;

    const userDoc = await db.collection('users').doc(recipientId).get();
    const isAdminByRole = userDoc.exists && userDoc.data().role === 'admin';

    await sendToMany(tokens, {
      title: `💬 ${msg.senderName || 'New Message'}`,
      body
    }, {
      type: 'chat',
      conversationId,
      channel: isAdminByRole ? 'admin' : 'chat'
    });
  }
});

// 5. Manual Push (Https Callable v2)
exports.sendPushNotification = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Login required');
  }
  
  const { targetUserId, title, body } = request.data;
  const tokens = targetUserId ? await getTokensForUser(targetUserId) : await getTokensForRole('admin');

  if (tokens.length === 0) {
    return { success: false, reason: 'No tokens found' };
  }

  await sendToMany(tokens, { title, body }, { type: 'manual', channel: 'admin' });
  return { success: true, count: tokens.length };
});

// 6. Mark Conversation Read (Https Callable v2)
// This is used to reliably purge "flat" unreadCount fields with dots in them.
exports.markChatAsRead = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Login required');
  }

  const { conversationId, userId } = request.data;
  if (!conversationId || !userId) {
    throw new HttpsError('invalid-argument', 'conversationId and userId are required');
  }

  try {
    const db = getDb();
    const admin = getAdmin();
    const docRef = db.collection('conversations').doc(conversationId);

    // Admin SDK: new FieldPath('a.b') is treated as LITEAL field name.
    // This is the only reliable way to delete fields named exactly "unreadCount.UID".
    await docRef.update(
      new admin.firestore.FieldPath(`unreadCount.${userId}`), admin.firestore.FieldValue.delete(),
      new admin.firestore.FieldPath('unreadCount', userId), 0
    );

    return { success: true };
  } catch (err) {
    console.error(`Error marking chat read: ${conversationId} for ${userId}`, err);
    throw new HttpsError('internal', err.message);
  }
});
