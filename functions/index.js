/**
 * Firebase Cloud Functions — Attendance App Push Notifications (v2 API)
 */

const { initializeApp }     = require('firebase-admin/app');
const { getFirestore }      = require('firebase-admin/firestore');
const { getMessaging }      = require('firebase-admin/messaging');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onValueCreated }    = require('firebase-functions/v2/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { logger }            = require('firebase-functions');

initializeApp();
const db        = getFirestore();
const messaging = getMessaging();

// ── Helpers ────────────────────────────────────────────────────────────────────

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

async function getTokenForUser(userId) {
  const doc = await db.collection('users').doc(userId).get();
  if (!doc.exists) return null;
  const data = doc.data();
  return data.fcmToken ? { token: data.fcmToken, platform: data.fcmPlatform || 'android' } : null;
}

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
    android: {
      priority: 'high',
      notification: {
        channelId:   data.channel || 'attendance',
        sound:       'default',
        clickAction: 'FLUTTER_NOTIFICATION_CLICK',
      },
    },
    apns: {
      payload: {
        aps: { sound: 'default', badge: 1 },
      },
    },
    webpush: {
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
    },
  };

  try {
    await messaging.send(message);
  } catch (err) {
    if (
      err.code === 'messaging/registration-token-not-registered' ||
      err.code === 'messaging/invalid-registration-token'
    ) {
      logger.warn('[FCM] Invalid token encountered');
    } else {
      logger.error('[FCM] send error:', err.code, err.message);
    }
  }
}

async function sendToMany(tokenEntries, notification, data = {}) {
  await Promise.allSettled(
    tokenEntries.map(({ token, platform }) => sendToToken(token, platform, notification, data))
  );
}

// ── Function 1: Employee checks in ────────────────────────────────────────────

exports.onAttendanceCheckin = onDocumentCreated('attendance/{docId}', async (event) => {
  const data = event.data.data();
  if (!data.checkInTimeMs) return;

  const checkInTime = new Date(data.checkInTimeMs).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });
  const isLate = data.status === 'late';

  const admins = await getTokensForRole('admin');
  await sendToMany(
    admins,
    {
      title: isLate
        ? `Late Check-In - ${data.userName}`
        : `${data.userName} Checked In`,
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

exports.onAttendanceCheckout = onDocumentUpdated('attendance/{docId}', async (event) => {
  const before = event.data.before.data();
  const after  = event.data.after.data();

  if (before.checkOutTimeMs || !after.checkOutTimeMs) return;

  const checkOutTime = new Date(after.checkOutTimeMs).toLocaleTimeString('en-US', {
    hour: '2-digit', minute: '2-digit',
  });

  const admins = await getTokensForRole('admin');
  await sendToMany(
    admins,
    {
      title: `${after.userName} Checked Out`,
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

exports.onLeaveRequestCreated = onDocumentCreated('leaveRequests/{docId}', async (event) => {
  const data = event.data.data();

  const admins = await getTokensForRole('admin');
  await sendToMany(
    admins,
    {
      title: 'New Leave Request',
      body:  `${data.userName} requested ${data.type || 'leave'} from ${data.startDate} to ${data.endDate}.`,
    },
    {
      type:      'leave_request',
      requestId: event.data.id,
      channel:   'admin',
      url:       '/requests',
      tag:       `leave-${event.data.id}`,
    },
  );
});

// ── Function 4: Leave request status changed ──────────────────────────────────

exports.onLeaveStatusChanged = onDocumentUpdated('leaveRequests/{docId}', async (event) => {
  const before = event.data.before.data();
  const after  = event.data.after.data();

  if (before.status === after.status) return;
  if (after.status === 'pending') return;

  const tokenInfo = await getTokenForUser(after.userId);
  if (!tokenInfo) return;

  const approved = after.status === 'approved';
  await sendToToken(
    tokenInfo.token,
    tokenInfo.platform,
    {
      title: approved ? 'Leave Approved' : 'Leave Not Approved',
      body:  after.adminRemark
        ? `Admin: "${after.adminRemark}"`
        : approved
          ? 'Your leave request has been approved.'
          : 'Your leave request was not approved.',
    },
    {
      type:      'leave_status',
      requestId: event.data.after.id,
      channel:   'leave',
      url:       '/leave',
      tag:       `leave-status-${event.data.after.id}`,
    },
  );
});

// ── Function 5: New chat message ──────────────────────────────────────────────

exports.onNewChatMessage = onValueCreated(
  { ref: 'messages/{conversationId}/{messageId}' },
  async (event) => {
    const { conversationId } = event.params;
    const msg = event.data.val();
    if (!msg || !msg.senderId) return;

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
        title: `${msg.senderName || 'Message'}`,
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
  }
);

// ── Function 6: Callable — send manual push notification ──────────────────────

exports.sendPushNotification = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be signed in.');
  }

  const callerDoc = await db.collection('users').doc(request.auth.uid).get();
  if (!callerDoc.exists || callerDoc.data().role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admins only.');
  }

  const { targetUserId, title, body, type = 'manual', url = '/' } = request.data;

  if (!title || !body) {
    throw new HttpsError('invalid-argument', 'title and body are required.');
  }

  if (targetUserId) {
    const tokenInfo = await getTokenForUser(targetUserId);
    if (!tokenInfo) {
      return { success: false, reason: 'No FCM token for this user.' };
    }
    await sendToToken(tokenInfo.token, tokenInfo.platform, { title, body }, { type, url, channel: 'admin' });
    return { success: true, sent: 1 };
  }

  const all = [
    ...(await getTokensForRole('employee')),
    ...(await getTokensForRole('admin')),
  ];
  await sendToMany(all, { title, body }, { type, url, channel: 'admin' });
  return { success: true, sent: all.length };
});

// ── Function 7: Admin alerts ──────────────────────────────────────────────────

exports.onAdminAlertCreated = onDocumentCreated('adminAlerts/{docId}', async (event) => {
  const data = event.data.data();

  const admins = await getTokensForRole('admin');
  await sendToMany(
    admins,
    {
      title: data.title || 'Admin Alert',
      body:  data.body  || data.message || 'A new alert requires your attention.',
    },
    {
      type:    data.type || 'admin_alert',
      channel: 'admin',
      url:     '/requests',
      tag:     `alert-${event.data.id}`,
    },
  );
});
