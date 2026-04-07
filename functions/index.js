/**
 * Firebase Cloud Functions — Attendance App Push Notifications
 *
 * These functions send FCM push notifications so users receive alerts
 * even when the Android app is completely killed.
 *
 * Functions:
 *   1. onAdminAlertCreated      — any adminAlerts doc → push to all admins
 *   2. onLeaveStatusChanged     — leaveRequests status update → push to employee
 *   3. onMissedCheckoutVerified — users doc update → push to employee
 *   4. onNewChatMessage         — RTDB new message → push to recipient
 *   5. sendPushNotification     — callable: admin sends manual push
 */

const { initializeApp }  = require('firebase-admin/app');
const { getFirestore }   = require('firebase-admin/firestore');
const { getMessaging }   = require('firebase-admin/messaging');
const { onDocumentCreated, onDocumentUpdated } = require('firebase-functions/v2/firestore');
const { onValueCreated } = require('firebase-functions/v2/database');
const { onCall, HttpsError } = require('firebase-functions/v2/https');
const { logger }         = require('firebase-functions');

initializeApp();
const db        = getFirestore();
const messaging = getMessaging();

// ── Realtime Database instance name (just the ID, not the full URL) ──────────
const RTDB_INSTANCE = 'attendance-app-982d8-default-rtdb';

// ── FCM helpers ───────────────────────────────────────────────────────────────

/** Fetch FCM tokens for all users with a given role. */
async function getTokensForRole(role) {
  // We use lowercase 'admin' and 'employee' as the standard in the app.
  const snap = await db.collection('users')
    .where('role', '==', role.toLowerCase())
    .get();

  const tokens = [];
  snap.forEach((doc) => {
    const token = doc.data().fcmToken;
    if (token) tokens.push(token);
  });
  return tokens;
}

/** Fetch FCM token for a single user. Returns null if not found. */
async function getTokenForUser(userId) {
  const doc = await db.collection('users').doc(userId).get();
  if (!doc.exists) return null;
  return doc.data().fcmToken || null;
}

/**
 * Send a push to a single FCM token.
 * Silently ignores stale / invalid tokens.
 */
async function sendToToken(token, notification, data = {}) {
  const stringData = Object.fromEntries(
    Object.entries(data).map(([k, v]) => [k, String(v)])
  );

  try {
    await messaging.send({
      token,
      notification: {
        title: notification.title,
        body:  notification.body,
      },
      android: {
        priority: 'high',
        notification: {
          channelId: data.channel || 'attendance',
          sound:     'default',
        },
      },
      apns: {
        payload: { aps: { sound: 'default', badge: 1 } },
      },
      data: stringData,
    });
  } catch (err) {
    if (
      err.code === 'messaging/registration-token-not-registered' ||
      err.code === 'messaging/invalid-registration-token'
    ) {
      logger.warn('[FCM] Stale token removed from message:', err.code);
    } else {
      logger.error('[FCM] sendToToken error:', err.code, err.message);
    }
  }
}

/** Send a push to multiple FCM tokens in parallel. */
async function sendToMany(tokens, notification, data = {}) {
  if (!tokens.length) return;
  await Promise.allSettled(
    tokens.map((token) => sendToToken(token, notification, data))
  );
}

// ── Notification title builder for admin alerts ───────────────────────────────

function buildAdminAlertTitle(type, employeeName) {
  const name = employeeName || 'Employee';
  switch (type) {
    case 'check_in':       return `${name} Checked In`;
    case 'late_arrival':   return `Late Check-In — ${name}`;
    case 'check_out':      return `${name} Checked Out`;
    case 'early_checkout': return `Early Checkout — ${name}`;
    case 'leave_request':  return 'New Leave Request';
    case 'absent':         return `Absent — ${name}`;
    case 'client_visit':          return `${name} — Client Visit`;
    case 'missed_checkout_reason': return `${name} — Missed Checkout`;
    default:                       return 'Admin Alert';
  }
}

// ── Function 1: Any admin alert created → push all admins ────────────────────
//
// Every significant employee event (check-in, check-out, late, early checkout,
// leave request, absent, client visit) writes to /adminAlerts/{id}.
// This single function handles ALL of them — no need for separate check-in /
// check-out triggers.

exports.onAdminAlertCreated = onDocumentCreated(
  'adminAlerts/{docId}',
  async (event) => {
    const data = event.data.data();
    if (!data) return;

    const title = buildAdminAlertTitle(data.type, data.employeeName);
    const body  = data.message || title;

    const tokens = await getTokensForRole('admin');
    if (!tokens.length) {
      logger.info('[FCM] No admin tokens found');
      return;
    }

    await sendToMany(tokens, { title, body }, {
      type:    data.type || 'admin_alert',
      channel: 'admin',
    });

    logger.info(`[FCM] Admin alert "${data.type}" sent to ${tokens.length} admin(s)`);
  }
);

// ── Function 2: Leave request approved / rejected → push employee ─────────────
//
// Watches /leaveRequests/{docId} for status changes.
// Fires only when status transitions away from 'pending' (approved or rejected).

exports.onLeaveStatusChanged = onDocumentUpdated(
  'leaveRequests/{docId}',
  async (event) => {
    const before = event.data.before.data();
    const after  = event.data.after.data();

    // Only act when status actually changed and is no longer pending
    if (!before || !after) return;
    if (before.status === after.status) return;
    if (after.status === 'pending') return;

    // employeeId is the field name in this app (not userId)
    const employeeId = after.employeeId;
    if (!employeeId) {
      logger.warn('[FCM] leaveRequests doc missing employeeId');
      return;
    }

    const token = await getTokenForUser(employeeId);
    if (!token) {
      logger.info(`[FCM] No FCM token for employee ${employeeId}`);
      return;
    }

    const approved = after.status === 'approved';
    const title = approved ? 'Leave Approved' : 'Leave Not Approved';
    const body  = after.adminRemark
      ? `Admin: "${after.adminRemark}"`
      : approved
        ? 'Your leave request has been approved.'
        : 'Your leave request was not approved.';

    await sendToToken(token, { title, body }, {
      type:    'leave_status',
      status:  after.status,
      channel: 'leave',
    });

    logger.info(`[FCM] Leave status (${after.status}) pushed to employee ${employeeId}`);
  }
);

// ── Function 3: Admin verifies missed checkout → push employee ────────────────
//
// When an admin resolves an employee's missed checkout, AttendanceService writes
// a lastMissedCheckoutVerification field to the user's Firestore doc.
// Detected by comparing verifiedAt before/after.

exports.onMissedCheckoutVerified = onDocumentUpdated(
  'users/{userId}',
  async (event) => {
    const before = event.data.before.data();
    const after  = event.data.after.data();
    if (!before || !after) return;

    const prevVerif = before.lastMissedCheckoutVerification;
    const newVerif  = after.lastMissedCheckoutVerification;

    // No new verification or same verification as before — skip
    if (!newVerif?.verifiedAt) return;
    if (prevVerif?.verifiedAt === newVerif.verifiedAt) return;

    // FCM token is on the same user doc
    const token = after.fcmToken;
    if (!token) {
      logger.info(`[FCM] No FCM token for user ${event.params.userId}`);
      return;
    }

    const approved = newVerif.action === 'approve';
    const title = approved ? 'Checkout Verified' : 'Checkout Time Corrected';
    const body  = newVerif.adminRemark
      ? `${newVerif.date}: "${newVerif.adminRemark}"`
      : approved
        ? `Your claimed checkout time for ${newVerif.date} has been approved.`
        : `Admin has corrected your checkout time for ${newVerif.date}.`;

    await sendToToken(token, { title, body }, {
      type:    'missed_checkout_verified',
      action:  newVerif.action || '',
      channel: 'attendance',
    });

    logger.info(`[FCM] Missed checkout verified (${newVerif.action}) pushed to ${event.params.userId}`);
  }
);

// ── Function 4: New chat message → push recipient ─────────────────────────────
//
// Messages are stored in Realtime Database at:
//   /chats/{conversationId}/messages/{messageId}
//
// Conversation metadata (participants array) is in Firestore at:
//   /conversations/{conversationId}

exports.onNewChatMessage = onValueCreated(
  {
    ref:      '/chats/{conversationId}/messages/{messageId}',
    instance: RTDB_INSTANCE,
  },
  async (event) => {
    const { conversationId } = event.params;
    const msg = event.data.val();

    if (!msg || !msg.senderId || !msg.text) return;

    // 1. Fetch conversation metadata from Firestore to get participant names/type
    const convSnap = await db.collection('conversations').doc(conversationId).get();
    let convData = convSnap.exists ? convSnap.data() : null;

    // Determine if this is a broadcast channel (broadcast | broadcast_announcements)
    // or if the document metadata says so.
    const isBroadcast = 
      conversationId === 'broadcast' || 
      conversationId === 'broadcast_announcements' ||
      convData?.type === 'broadcast' || 
      convData?.isBroadcast === true;

    // Determine participants. Support both "participants" and "participantIds" field names.
    let participants = convData?.participants || convData?.participantIds || [];

    if (participants.length === 0 && !isBroadcast) {
      // Basic heuristic: split by '_' and assume they are UIDs (uid1_uid2 format)
      participants = conversationId.split('_').filter(p => !!p);
      logger.info(`[FCM] Document missing for ${conversationId}. Inferred participants:`, participants);
    }

    if (participants.length === 0 && !isBroadcast) {
      logger.warn(`[FCM] No participants found for ${conversationId}. Exiting.`);
      return;
    }

    const body = (msg.text || '').length > 80
      ? msg.text.slice(0, 77) + '...'
      : msg.text;

    // ── Broadcast / Announcements channel ─────────────────────────────
    if (isBroadcast) {
      const [empTokens, adminTokens] = await Promise.all([
        getTokensForRole('employee'),
        getTokensForRole('admin'),
      ]);
      const tokens = [...empTokens, ...adminTokens];

      // Exclude sender's own token
      const senderDoc = await db.collection('users').doc(msg.senderId).get();
      const senderToken = senderDoc.exists ? senderDoc.data().fcmToken : null;
      const recipientTokens = tokens.filter(t => (t && t !== senderToken));

      if (!recipientTokens.length) {
        logger.info('[FCM] No recipient tokens for broadcast');
        return;
      }

      await sendToMany(
        recipientTokens,
        { title: `📢 ${msg.senderName || 'Announcement'}`, body },
        { type: 'announcement', conversationId, senderId: msg.senderId, channel: 'chat' }
      );

      logger.info(`[FCM] Announcement pushed to ${recipientTokens.length} user(s)`);
      return;
    }

    // ── Direct 1-to-1 conversation ─────────────────────────────────────
    // recipients are anyone in participants who is NOT the sender
    const recipientId = participants.find((uid) => uid !== msg.senderId);

    if (!recipientId) {
      logger.info('[FCM] No recipient found for conversation', conversationId);
      return;
    }

    const token = await getTokenForUser(recipientId);
    if (!token) {
      logger.info(`[FCM] No FCM token for recipient ${recipientId}`);
      return;
    }

    await sendToToken(
      token,
      { title: `💬 ${msg.senderName || 'New message'}`, body },
      { type: 'chat', conversationId, senderId: msg.senderId, channel: 'chat' }
    );

    logger.info(`[FCM] Chat message pushed to ${recipientId} in conv ${conversationId}`);
  }
);

// ── Function 5: Callable — admin sends a manual push ─────────────────────────
//
// Admin can call this from the app to push a custom message to:
//   - a specific user (pass targetUserId), or
//   - all users (omit targetUserId)

exports.sendPushNotification = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be signed in.');
  }

  const callerDoc = await db.collection('users').doc(request.auth.uid).get();
  if (!callerDoc.exists || callerDoc.data().role !== 'admin') {
    throw new HttpsError('permission-denied', 'Admins only.');
  }

  const { targetUserId, title, body } = request.data;
  if (!title || !body) {
    throw new HttpsError('invalid-argument', 'title and body are required.');
  }

  if (targetUserId) {
    const token = await getTokenForUser(targetUserId);
    if (!token) return { success: false, reason: 'No FCM token for this user.' };

    await sendToToken(token, { title, body }, { type: 'manual', channel: 'admin' });
    return { success: true, sent: 1 };
  }

  // Broadcast to everyone
  const [empTokens, adminTokens] = await Promise.all([
    getTokensForRole('employee'),
    getTokensForRole('admin'),
  ]);
  const allTokens = [...empTokens, ...adminTokens];
  await sendToMany(allTokens, { title, body }, { type: 'manual', channel: 'admin' });
  return { success: true, sent: allTokens.length };
});
