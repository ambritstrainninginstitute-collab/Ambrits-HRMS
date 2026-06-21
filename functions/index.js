const {
  onDocumentCreated,
  onDocumentUpdated,
} = require('firebase-functions/v2/firestore');
const { onValueCreated } = require('firebase-functions/v2/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { verifyAdmin } = require('./src/authHelpers');
const { enforceRateLimit } = require('./src/rateLimit');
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
      docRef
        .collection('fcmTokens')
        .get()
        .catch(() => null),
    ]);

    if (userDoc.exists && userDoc.data().fcmToken) {
      tokens.add(userDoc.data().fcmToken);
    }

    if (subSnap && !subSnap.empty) {
      subSnap.forEach((d) => {
        if (d.data().token) {
          tokens.add(d.data().token);
        }
      });
    }

    return [...tokens];
  } catch (err) {
    console.error(`Error fetching tokens for ${userId}:`, err);
    return [];
  }
}

/**
 * Same as getTokensForUser but each entry carries its platform tag
 * ('mobile' | 'web' | 'unknown'). Used by chat delivery so we can send
 * data-only payloads to mobile (custom Notifee UI) while keeping the
 * normal notification payload for web.
 */
async function getTokenObjsForUser(userId) {
  try {
    const db = getDb();
    const out = new Map(); // token → platform (dedupe by token)
    const docRef = db.collection('users').doc(userId);

    const [userDoc, subSnap] = await Promise.all([
      docRef.get(),
      docRef
        .collection('fcmTokens')
        .get()
        .catch(() => null),
    ]);

    if (userDoc.exists) {
      const u = userDoc.data();
      if (u.fcmToken) {
        out.set(u.fcmToken, u.fcmPlatform || "unknown");
      }
    }

    if (subSnap && !subSnap.empty) {
      subSnap.forEach((d) => {
        const v = d.data();
        if (v.token) {
          out.set(v.token, v.platform || "unknown");
        }
      });
    }

    return [...out.entries()].map(([token, platform]) => ({ token, platform }));
  } catch (err) {
    console.error(`Error fetching token objs for ${userId}:`, err);
    return [];
  }
}

/** Fetch tokens for all users with a specific role, optionally excluding a UID */
async function getTokensForRole(role, excludeUid = null) {
  try {
    const db = getDb();
    const snap = await db
      .collection('users')
      .where('role', '==', role.toLowerCase())
      .get();
    const allTokens = [];

    for (const doc of snap.docs) {
      if (excludeUid && doc.id === excludeUid) {
        continue;
      }
      const userTokens = await getTokensForUser(doc.id);
      allTokens.push(...userTokens);
    }

    return [...new Set(allTokens)];
  } catch (err) {
    console.error(`Error fetching role tokens for ${role}:`, err);
    return [];
  }
}

/** Same as getTokensForRole but returns [{token, platform}, ...] */
async function getTokenObjsForRole(role, excludeUid = null) {
  try {
    const db = getDb();
    const snap = await db
      .collection('users')
      .where('role', '==', role.toLowerCase())
      .get();
    const collected = [];

    for (const doc of snap.docs) {
      if (excludeUid && doc.id === excludeUid) {
        continue;
      }
      const objs = await getTokenObjsForUser(doc.id);
      collected.push(...objs);
    }

    // Dedupe by token (keep first occurrence's platform)
    const seen = new Map();
    for (const o of collected) {
      if (!seen.has(o.token)) {
        seen.set(o.token, o.platform);
      }
    }
    return [...seen.entries()].map(([token, platform]) => ({
      token,
      platform,
    }));
  } catch (err) {
    console.error(`Error fetching role token objs for ${role}:`, err);
    return [];
  }
}

/**
 * Chat-specific sender. Splits delivery by platform:
 *  - mobile: data-only payload → mobile background handler renders custom Notifee
 *  - web/unknown: notification + data → web service worker / OS auto-display
 *
 * Web behaviour is identical to the previous sendToMany path.
 */
async function sendChatNotification(tokenObjs, payload) {
  if (!tokenObjs || tokenObjs.length === 0) {
    return;
  }

  const messaging = getMessaging();
  const { title, body, conversationId, isBroadcast, senderName } = payload;

  const baseData = {
    type: 'chat',
    conversationId: String(conversationId || ''),
    isBroadcast: isBroadcast ? '1' : '0',
    senderName: String(senderName || ''),
    title: String(title || ''),
    body: String(body || ''),
    channel: 'chat',
  };

  const messages = tokenObjs.map(({ token, platform }) => {
    if (platform === 'android' || platform === 'mobile') {
      // Send a standard notification payload so Android OS displays it
      // reliably even when the app is force-closed or battery-optimized.
      return {
        token,
        notification: { title, body },
        android: { 
          priority: 'high',
          notification: { channelId: 'chat', sound: 'default' }
        },
        data: baseData,
      };
    }

    if (platform === 'ios') {
      // iOS requires a notification payload to display a banner in background/terminated states.
      return {
        token,
        notification: { title, body },
        apns: {
          payload: {
            aps: {
              sound: 'default',
              badge: 1,
              alert: { title, body }
            }
          }
        },
        data: baseData,
      };
    }

    // Web (and unknown) keep the notification payload exactly as before.
    return {
      token,
      notification: { title, body },
      android: {
        priority: 'high',
        notification: { channelId: 'chat', sound: 'default' },
      },
      webpush: {
        notification: { title, body, icon: '/icon-192x192.png' },
        fcmOptions: { link: '/' },
      },
      apns: { payload: { aps: { sound: 'default', badge: 1 } } },
      data: baseData,
    };
  });

  try {
    const resp = await messaging.sendEach(messages);
    const mobileCount = tokenObjs.filter((t) => t.platform === 'mobile').length;
    console.log(
      `Chat: sent ${resp.successCount}/${messages.length} (mobile=${mobileCount})`,
    );
  } catch (err) {
    console.error('Error in sendChatNotification:', err);
  }
}

/** Broadcast to many tokens */
async function sendToMany(tokens, notification, data = {}) {
  if (!tokens || tokens.length === 0) {
    return;
  }

  const messaging = getMessaging();
  const stringData = {};
  for (const [key, value] of Object.entries(data)) {
    stringData[key] = String(value);
  }

  const messages = tokens.map((token) => ({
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
exports.onAdminAlertCreated = onDocumentCreated(
  'adminAlerts/{docId}',
  async (event) => {
    const data = event.data.data();
    if (!data) {
      return;
    }

    const title = data.title || 'Admin Alert';
    const body = data.message || 'Notification from employee';

    const tokens = await getTokensForRole('admin');
    await sendToMany(
      tokens,
      { title, body },
      {
        type: data.type || 'admin_alert',
        channel: 'admin',
      },
    );
  },
);

// 2. Leave Status Changed (Firestore v2)
exports.onLeaveStatusChanged = onDocumentUpdated(
  'leaveRequests/{docId}',
  async (event) => {
    const before = event.data.before.data();
    const after = event.data.after.data();

    if (
      !before ||
      !after ||
      before.status === after.status ||
      after.status === 'pending'
    ) {
      return;
    }

    const tokens = await getTokensForUser(after.employeeId);
    if (tokens.length === 0) {
      return;
    }

    const approved = after.status === 'approved';
    await sendToMany(
      tokens,
      {
        title: approved ? 'Leave Approved' : 'Leave Not Approved',
        body:
          after.adminRemark ||
          (approved
            ? 'Your leave has been approved.'
            : 'Your leave was rejected.'),
      },
      {
        type: 'leave_status',
        channel: 'leave',
      },
    );
  },
);

// 3. Missed Checkout Verified (Firestore v2)
exports.onMissedCheckoutVerified = onDocumentUpdated(
  'users/{userId}',
  async (event) => {
    const before = event.data.before.data();
    const after = event.data.after.data();

    if (!before || !after) {
      return;
    }
    const newVerif = after.lastMissedCheckoutVerification;
    if (
      !newVerif ||
      newVerif.verifiedAt === before.lastMissedCheckoutVerification?.verifiedAt
    ) {
      return;
    }

    const tokens = await getTokensForUser(event.params.userId);
    await sendToMany(
      tokens,
      {
        title: 'Checkout Verified',
        body: `Admin verified your checkout for ${newVerif.date}`,
      },
      {
        type: 'missed_checkout_verified',
        channel: 'attendance',
      },
    );
  },
);

// 4. New Chat Message (Realtime Database v2)
exports.onNewChatMessage = onValueCreated(
  '/chats/{conversationId}/messages/{messageId}',
  async (event) => {
    const msg = event.data.val();
    if (!msg || !msg.senderId) {
      return;
    }

    const db = getDb();
    const { conversationId } = event.params;
    const convSnap = await db
      .collection('conversations')
      .doc(conversationId)
      .get();
    const convData = convSnap.exists ? convSnap.data() : null;

    const isBroadcast =
      conversationId.includes('broadcast') || convData?.type === 'broadcast';
    let participants = convData?.participants || convData?.participantIds || [];

    if (participants.length === 0) {
      participants = conversationId.split('_').filter((p) => !!p);
    }

    const body =
      (msg.text || '').length > 80 ? msg.text.slice(0, 77) + '...' : msg.text;

    if (isBroadcast) {
      // Notify every employee + every other admin, excluding the sender.
      const [employeeObjs, adminObjs] = await Promise.all([
        getTokenObjsForRole('employee', msg.senderId),
        getTokenObjsForRole('admin', msg.senderId),
      ]);
      const seen = new Set();
      const unique = [...employeeObjs, ...adminObjs].filter((o) => {
        if (seen.has(o.token)) {
          return false;
        }
        seen.add(o.token);
        return true;
      });
      await sendChatNotification(unique, {
        title: `📢 ${msg.senderName || 'Announcement'}`,
        body,
        conversationId,
        isBroadcast: true,
        senderName: msg.senderName || 'Announcement',
      });
      return;
    }

    const recipients = participants.filter((uid) => uid !== msg.senderId);
    for (const recipientId of recipients) {
      const tokenObjs = await getTokenObjsForUser(recipientId);
      if (tokenObjs.length === 0) {
        continue;
      }

      await sendChatNotification(tokenObjs, {
        title: `💬 ${msg.senderName || 'New Message'}`,
        body,
        conversationId,
        isBroadcast: false,
        senderName: msg.senderName || 'New Message',
      });
    }
  },
);

// 5. Manual Push (Https Callable v2)

exports.sendPushNotification = onCall(async (request) => {
  await verifyAdmin(request);
  await enforceRateLimit(request.auth.uid);

  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Login required');
  }

  const { targetUserId, title, body } = request.data;
  const tokens = targetUserId
    ? await getTokensForUser(targetUserId)
    : await getTokensForRole('admin');

  if (tokens.length === 0) {
    return { success: false, reason: 'No tokens found' };
  }

  await sendToMany(
    tokens,
    { title, body },
    { type: 'manual', channel: 'admin' },
  );
  return { success: true, count: tokens.length };
});

// 6. Mark Conversation Read (Https Callable v2)
// This is used to reliably purge "flat" unreadCount fields with dots in them.
exports.markChatAsRead = onCall(async (request) => {
  await verifyAdmin(request);
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Login required');
  }

  const { conversationId, userId } = request.data;
  if (!conversationId || !userId) {
    throw new HttpsError(
      'invalid-argument',
      'conversationId and userId are required'
    );
  }

  try {
    const db = getDb();
    const admin = getAdmin();
    const docRef = db.collection('conversations').doc(conversationId);

    // Admin SDK: new FieldPath('a.b') is treated as LITEAL field name.
    // This is the only reliable way to delete fields named exactly "unreadCount.UID".
    await docRef.update(
      new admin.firestore.FieldPath(`unreadCount.${userId}`),
      admin.firestore.FieldValue.delete(),
      new admin.firestore.FieldPath('unreadCount', userId),
      0,
    );

    return { success: true };
  } catch (err) {
    console.error(
      `Error marking chat read: ${conversationId} for ${userId}`,
      err,
    );
    throw new HttpsError('internal', err.message);
  }
});

// -- Attendance Alert Triggers ---------------------------------------------
/**
 * onAttendanceRecordCreated
 *
 * Fires on new attendance record creation (check-in).
 * Creates adminAlerts server-side so clients don't need admin role.
 * Security: adminAlerts.create is now admin-only in firestore.rules.
 */
exports.onAttendanceRecordCreated = onDocumentCreated(
  'attendance/{dateKey}/records/{recordId}',
  async (event) => {
    const db   = getDb();
    const data = event.data.data();
    if (!data) return;

    const { employeeId, employeeName, status } = data;
    const dateKey = event.params.dateKey;

    if (status !== 'late') return;

    try {
      await db.collection('adminAlerts').add({
        type:         'late_checkin',
        employeeId,
        employeeName: employeeName || 'Unknown',
        date:         dateKey,
        message:      `${employeeName || employeeId} checked in late on ${dateKey}.`,
        read:         false,
        createdAt:    require('firebase-admin').firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[onAttendanceRecordCreated] Failed to create alert:', err.message);
    }
  }
);

/**
 * onAttendanceRecordUpdated
 *
 * Fires on attendance record updates.
 * Handles auto-checkout alerts (BLE loss / end-of-day auto-close).
 */
exports.onAttendanceRecordUpdated = onDocumentUpdated(
  'attendance/{dateKey}/records/{recordId}',
  async (event) => {
    const db     = getDb();
    const before = event.data.before.data();
    const after  = event.data.after.data();
    if (!after) return;

    const { employeeId, employeeName, autoCloseReason } = after;
    const dateKey = event.params.dateKey;

    if (!autoCloseReason || before?.autoCloseReason) return;

    try {
      await db.collection('adminAlerts').add({
        type:         'auto_checkout',
        employeeId,
        employeeName: employeeName || 'Unknown',
        date:         dateKey,
        reason:       autoCloseReason,
        message:      `${employeeName || employeeId} was auto-checked out (${autoCloseReason}) on ${dateKey}.`,
        read:         false,
        createdAt:    require('firebase-admin').firestore.FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[onAttendanceRecordUpdated] Failed to create alert:', err.message);
    }
  }
);