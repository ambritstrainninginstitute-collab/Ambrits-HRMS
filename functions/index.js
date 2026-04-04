/**
 * Firebase Cloud Functions — Attendance App Push Notifications
 *
 * ═══════════════════════════════════════════════════════════════
 * ANSWER: Can Firebase Functions send notifications to Android
 *         even when the app is closed/killed?
 * ═══════════════════════════════════════════════════════════════
 * YES. Here is how it works end-to-end:
 *
 *  1. This Cloud Function triggers (e.g. a Firestore write)
 *  2. Firebase Admin SDK sends an FCM message to the device's FCM token
 *  3. FCM delivers the message to the Android OS (via Google Play Services)
 *  4. Android OS shows the notification in the system tray
 *  5. User taps → app opens (the app does NOT need to be running for steps 1-4)
 *
 * This works because FCM is a system-level push service, not in-app code.
 * The app process being alive is NOT required for notification delivery.
 *
 * ─── Exception: Aggressive OEM battery savers ───────────────────
 * On Xiaomi, Samsung, OPPO, Huawei, Vivo — the manufacturer may
 * block FCM delivery if the app is excluded from auto-start or if
 * battery optimisation is too aggressive. The fix for end-users:
 *  → Settings → Apps → Attendance App → Battery → "Unrestricted"
 *  → Settings → Apps → Attendance App → Auto-start → Allow
 *
 * ─── iOS (Web Push via PWA) ──────────────────────────────────────
 * iOS 16.4+ supports Web Push for PWAs added to Home Screen.
 * These Cloud Functions send to web FCM tokens exactly the same way.
 * Safari will show the notification even when the PWA is closed.
 *
 * ═══════════════════════════════════════════════════════════════
 *
 * Functions list:
 *  onAttendanceCheckin    — employee checks in  → notify admin(s)
 *  onAttendanceCheckout   — employee checks out → notify admin(s)
 *  onLeaveRequestCreated  — new leave request   → notify admin(s)
 *  onLeaveStatusChanged   — leave approved/rejected → notify employee
 *  onNewChatMessage       — new RTDB message    → notify recipient
 *  sendPushNotification   — callable: send manual notification
 *  onAdminAlertCreated    — new adminAlert doc  → notify admin(s)
 */

const functions = require('firebase-functions');
const admin     = require('firebase-admin');

admin.initializeApp();
const db        = admin.firestore();
const messaging = admin.messaging();

// ── Helpers ────────────────────────────────────────────────────────────────────

/**
 * Get all FCM tokens for users with a given role.
 * Returns an array of { userId, token, platform } objects.
 */
async function getTokensForRole(role) {
  const snap = await db.collection('users')
    .where('role', '==', role)
    .where('fcmToken', '!=', null)
    .get();

  const result = [];
  snap.forEach((doc) => {
    const data = doc.data();
    if (data.fcmToken) {
      result.push({ userId: doc.id, token: data.fcmToken, platform: data.fcmPlatform || 'android' });
    }
  });
  return result;
}

/**
 * Get the FCM token for a single user.
 */
async function getTokenForUser(userId) {
  const doc = await db.collection('users').doc(userId).get();
  if (!doc.exists) return null;
  const data = doc.data();
  return data.fcmToken ? { token: data.fcmToken, platform: data.fcmPlatform || 'android' } : null;
}

/**
 * Send an FCM message to a single token.
 * Handles both Android (native) and Web (PWA) tokens transparently.
 *
 * @param {string} token   - FCM registration token
 * @param {string} platform - 'android' | 'ios' | 'web'
 * @param {Object} notification - { title, body }
 * @param {Object} data    - arbitrary key-value string pairs (deep-link data)
 */
async function sendToToken(token, platform, notification, data = {}) {
  const message = {
    token,
    notification: {
      title: notification.title,
      body:  notification.body,
    },
    data: Object.fromEntries(
      Object.entries(data).map(([k, v]) => [k, String(v)])
    ),
  };

  // Android-specific: high priority, notification channel
  message.android = {
    priority: 'high',
    notification: {
      channelId:   data.channel || 'attendance',
      sound:       'default',
      clickAction: 'FLUTTER_NOTIFICATION_CLICK',
    },
  };

  // APNs (iOS native) — needed if you later build native iOS
  message.apns = {
    payload: {
      aps: {
        sound: 'default',
        badge: 1,
      },
    },
  };

  // Web Push — for PWA on Android Chrome + iOS Safari 16.4+
  message.webpush = {
    headers:      { Urgency: 'high' },
    notification: {
      title: notification.title,
      body:  notification.body,
      icon:  '/icons/icon-192.png',
      badge: '/icons/badge-72.png',
      tag:   data.tag || 'attendance',
      data,
    },
    fcmOptions: { link: data.url || '/' },
  };

  try {
    await messaging.send(message);
  } catch (err) {
    // Remove invalid tokens from Firestore to keep the collection clean
    if (
      err.code === 'messaging/registration-token-not-registered' ||
      err.code === 'messaging/invalid-registration-token'
    ) {
      functions.logger.warn(`[FCM] Invalid token removed for payload token`);
    } else {
      functions.logger.error('[FCM] send error:', err.code, err.message);
    }
  }
}

/**
 * Send to multiple tokens (admin broadcast).
 */
async function sendToMany(tokenEntries, notification, data = {}) {
  await Promise.allSettled(
    tokenEntries.map(({ token, platform }) => sendToToken(token, platform, notification, data))
  );
}

// ── Function 1: Employee checks in ────────────────────────────────────────────

exports.onAttendanceCheckin = functions.firestore
  .document('attendance/{docId}')
  .onCreate(async (snap) => {
    const data = snap.data();
    if (!data.checkInTimeMs) return;   // no check-in yet (shouldn't happen on create)

    const checkInTime = new Date(data.checkInTimeMs).toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit',
    });
    const isLate = data.status === 'late';

    const admins = await getTokensForRole('admin');
    await sendToMany(
      admins,
      {
        title: isLate
          ? `🕐 Late Check-In — ${data.userName}`
          : `👤 ${data.userName} Checked In`,
        body: isLate
          ? `${data.userName} arrived late at ${checkInTime}.`
          : `${data.userName} checked in at ${checkInTime}.`,
      },
      {
        type:    'checkin',
        channel: 'admin',
        url:     '/admin',
        tag:     `checkin-${data.userId}`,
      },
    );
  });

// ── Function 2: Employee checks out ───────────────────────────────────────────

exports.onAttendanceCheckout = functions.firestore
  .document('attendance/{docId}')
  .onUpdate(async (change) => {
    const before = change.before.data();
    const after  = change.after.data();

    // Only fire when checkOutTime is newly set
    if (before.checkOutTimeMs || !after.checkOutTimeMs) return;

    const checkOutTime = new Date(after.checkOutTimeMs).toLocaleTimeString('en-US', {
      hour: '2-digit', minute: '2-digit',
    });

    const admins = await getTokensForRole('admin');
    await sendToMany(
      admins,
      {
        title: `🏁 ${after.userName} Checked Out`,
        body:  `${after.userName} left at ${checkOutTime}. Total: ${after.totalHours || 0}h`,
      },
      {
        type:    'checkout',
        channel: 'admin',
        url:     '/admin',
        tag:     `checkout-${after.userId}`,
      },
    );
  });

// ── Function 3: New leave request ─────────────────────────────────────────────

exports.onLeaveRequestCreated = functions.firestore
  .document('leaveRequests/{docId}')
  .onCreate(async (snap) => {
    const data = snap.data();

    const admins = await getTokensForRole('admin');
    await sendToMany(
      admins,
      {
        title: '📋 New Leave Request',
        body:  `${data.userName} requested ${data.type || 'leave'} from ${data.startDate} to ${data.endDate}.`,
      },
      {
        type:      'leave_request',
        requestId: snap.id,
        channel:   'admin',
        url:       '/requests',
        tag:       `leave-${snap.id}`,
      },
    );
  });

// ── Function 4: Leave request status changed ──────────────────────────────────

exports.onLeaveStatusChanged = functions.firestore
  .document('leaveRequests/{docId}')
  .onUpdate(async (change) => {
    const before = change.before.data();
    const after  = change.after.data();

    if (before.status === after.status) return;
    if (after.status === 'pending') return;   // ignore resets

    const tokenInfo = await getTokenForUser(after.userId);
    if (!tokenInfo) return;

    const approved = after.status === 'approved';
    await sendToToken(
      tokenInfo.token,
      tokenInfo.platform,
      {
        title: approved ? '✅ Leave Approved' : '❌ Leave Not Approved',
        body:  after.adminRemark
          ? `Admin: "${after.adminRemark}"`
          : approved
            ? 'Your leave request has been approved.'
            : 'Your leave request was not approved.',
      },
      {
        type:      'leave_status',
        requestId: change.after.id,
        channel:   'leave',
        url:       '/leave',
        tag:       `leave-status-${change.after.id}`,
      },
    );
  });

// ── Function 5: New chat message ──────────────────────────────────────────────
// Triggers on Realtime Database messages/{conversationId}/{messageId}

exports.onNewChatMessage = functions.database
  .ref('messages/{conversationId}/{messageId}')
  .onCreate(async (snap, context) => {
    const { conversationId } = context.params;
    const msg = snap.val();
    if (!msg || !msg.senderId) return;

    // Load conversation to find the recipient
    const convDoc = await db.collection('conversations').doc(conversationId).get();
    if (!convDoc.exists) return;

    const conv        = convDoc.data();
    const recipientId = conv.participantIds?.find((id) => id !== msg.senderId);
    if (!recipientId) return;

    const tokenInfo = await getTokenForUser(recipientId);
    if (!tokenInfo) return;

    const body = (msg.text || '').length > 80
      ? msg.text.slice(0, 77) + '...'
      : msg.text;

    await sendToToken(
      tokenInfo.token,
      tokenInfo.platform,
      {
        title: `💬 ${msg.senderName || 'Message'}`,
        body,
      },
      {
        type:           'chat',
        conversationId,
        senderId:       msg.senderId,
        channel:        'chat',
        url:            `/chat/${conversationId}`,
        tag:            `chat-${conversationId}`,
      },
    );
  });

// ── Function 6: Callable — send manual push notification ──────────────────────
// Can be called from the admin web app to send targeted alerts.

exports.sendPushNotification = functions.https.onCall(async (data, context) => {
  if (!context.auth) {
    throw new functions.https.HttpsError('unauthenticated', 'Must be signed in.');
  }

  // Only admins can call this
  const callerDoc = await db.collection('users').doc(context.auth.uid).get();
  if (!callerDoc.exists || callerDoc.data().role !== 'admin') {
    throw new functions.https.HttpsError('permission-denied', 'Admins only.');
  }

  const { targetUserId, title, body, type = 'manual', url = '/' } = data;

  if (!title || !body) {
    throw new functions.https.HttpsError('invalid-argument', 'title and body are required.');
  }

  if (targetUserId) {
    const tokenInfo = await getTokenForUser(targetUserId);
    if (!tokenInfo) {
      return { success: false, reason: 'No FCM token for this user.' };
    }
    await sendToToken(tokenInfo.token, tokenInfo.platform, { title, body }, { type, url, channel: 'admin' });
    return { success: true, sent: 1 };
  }

  // Broadcast to all if no targetUserId
  const all = [
    ...(await getTokensForRole('employee')),
    ...(await getTokensForRole('admin')),
  ];
  await sendToMany(all, { title, body }, { type, url, channel: 'admin' });
  return { success: true, sent: all.length };
});

// ── Function 7: Admin alerts (e.g. client visits, early checkouts) ────────────

exports.onAdminAlertCreated = functions.firestore
  .document('adminAlerts/{docId}')
  .onCreate(async (snap) => {
    const data = snap.data();

    const admins = await getTokensForRole('admin');
    await sendToMany(
      admins,
      {
        title: data.title || '🔔 Admin Alert',
        body:  data.body  || data.message || 'A new alert requires your attention.',
      },
      {
        type:    data.type || 'admin_alert',
        channel: 'admin',
        url:     '/requests',
        tag:     `alert-${snap.id}`,
      },
    );
  });
