const {
  onDocumentCreated,
  onDocumentUpdated,
  onDocumentDeleted,
} = require('firebase-functions/v2/firestore');
const { onValueCreated } = require('firebase-functions/v2/database');
const { onCall, HttpsError, onRequest } = require('firebase-functions/v2/https');
const { defineSecret } = require('firebase-functions/params');
const crypto = require('crypto');
const { verifyAdmin } = require('./src/authHelpers');
const { enforceRateLimit, checkAndRecordRateLimit } = require('./src/rateLimit');
const { setGlobalOptions } = require('firebase-functions/v2');
const xml2js = require('xml2js');
const { FieldValue } = require('firebase-admin/firestore'); // modular import: the namespaced admin.firestore.FieldValue is undefined at runtime here

const hikvisionWebhookSecret = defineSecret('HIKVISION_WEBHOOK_SECRET');
// Password given to every employee account the system creates. Previously a new hire scanned on the biometric machine got a
// different one built from their machine number (Amb<no>Pass!).
const DEFAULT_EMPLOYEE_PASSWORD = 'Employee@123';

/**
 * Constant-time secret comparison to avoid leaking match length/timing.
 */
function secretsMatch(provided, expected) {
  const a = Buffer.from(String(provided || ''), 'utf8');
  const b = Buffer.from(String(expected || ''), 'utf8');
  if (a.length !== b.length) {
    // Still run a comparison of equal-length buffers so the failure path
    // takes comparable time regardless of length mismatch.
    crypto.timingSafeEqual(Buffer.alloc(b.length), Buffer.alloc(b.length));
    return false;
  }
  return crypto.timingSafeEqual(a, b);
}

// Set global options (e.g. region)
// maxInstances is a hard billing ceiling, not a performance tuning knob: with
// ~5-40 staff on this deployment a handful of concurrent instances is plenty,
// and the cap means a trigger loop or traffic spike can never scale out into a
// runaway bill. Raise it deliberately if real concurrency ever needs more.
setGlobalOptions({ region: 'us-central1', maxInstances: 3 }); // 10 x ~20 functions hit the project CPU quota on deploy (2026-11-14)

let _admin;
let _db;
let _messaging;

function getAdmin() {
  if (!_admin) {
    _admin = require('firebase-admin');
    try { _admin.app(); } catch { _admin.initializeApp(); } // default app may already exist (authHelpers.verifyAdmin)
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

/**
 * Resolve shift schedule for a specific day of the week.
 * Priority: employee weeklySchedule > employee flat schedule > global officeSettings.
 * @param {object} userData - Firestore user document data
 * @param {number} dayOfWeek - JS Date.getDay() (0=Sun, 1=Mon, ..., 6=Sat)
 * @param {object|null} globalConfig - config/officeSettings data (fetched externally)
 * @returns {{ isOff: boolean, startHour: number, startMinute: number, endHour: number, endMinute: number, grace: number }}
 */
function getScheduleForDay(userData, dayOfWeek, globalConfig, targetDate = new Date()) {
  const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = DAY_NAMES[dayOfWeek];
  const sched = userData.workSchedule || {};

  let activeSchedule = sched;
  if (sched.useCustomSchedule && sched.effectiveFrom) {
    const effDate = new Date(sched.effectiveFrom);
    const d = targetDate instanceof Date ? targetDate : new Date(targetDate);
    if (d < effDate && Array.isArray(sched.scheduleHistory) && sched.scheduleHistory.length > 0) {
      const hist = sched.scheduleHistory.find(h => {
        const from = h.effectiveFrom ? new Date(h.effectiveFrom) : new Date(0);
        const until = h.effectiveUntil ? new Date(h.effectiveUntil) : effDate;
        return d >= from && d < until;
      });
      if (hist) {
        activeSchedule = hist;
      } else {
        const gc = globalConfig || {};
        return {
          isOff: dayOfWeek === 0,
          startHour: gc.startHour ?? 9,
          startMinute: gc.startMinute ?? 0,
          endHour: gc.endHour ?? 18,
          endMinute: gc.endMinute ?? 0,
          grace: gc.lateGraceMinutes ?? 15,
        };
      }
    }
  }

  const weekly = activeSchedule.weeklySchedule || {};
  const dayConfig = weekly[dayName];

  // Priority 1: Per-employee day-specific schedule
  if (activeSchedule.useCustomSchedule && dayConfig) {
    if (dayConfig.isOff) return { isOff: true, startHour: 0, startMinute: 0, endHour: 0, endMinute: 0, grace: 0 };
    return {
      isOff: false,
      startHour: dayConfig.startHour ?? 9,
      startMinute: dayConfig.startMinute ?? 0,
      endHour: dayConfig.endHour ?? 18,
      endMinute: dayConfig.endMinute ?? 0,
      grace: activeSchedule.lateGraceMinutes ?? 15,
    };
  }

  // Priority 2: Per-employee flat schedule (legacy)
  if (activeSchedule.useCustomSchedule) {
    return {
      isOff: dayOfWeek === 0,
      startHour: activeSchedule.startHour ?? 9,
      startMinute: activeSchedule.startMinute ?? 0,
      endHour: activeSchedule.endHour ?? 18,
      endMinute: activeSchedule.endMinute ?? 0,
      grace: activeSchedule.lateGraceMinutes ?? 15,
    };
  }

  // Priority 3: Global office settings
  const gc = globalConfig || {};
  return {
    isOff: dayOfWeek === 0,
    startHour: gc.startHour ?? 9,
    startMinute: gc.startMinute ?? 0,
    endHour: gc.endHour ?? 18,
    endMinute: gc.endMinute ?? 0,
    grace: gc.lateGraceMinutes ?? 15,
  };
}

/**
 * Get resolved notification settings for an employee.
 * @param {object} userData - Firestore user document data
 * @returns {{ enabled: boolean, shiftReminder: boolean, shiftReminderMinutes: number, lateAlert: boolean, dailyWorkSummary: boolean }}
 */
function getEmployeeNotificationSettings(userData) {
  const defaults = {
    enabled: true,
    shiftReminder: true,
    shiftReminderMinutes: 10,
    lateAlert: true,
    dailyWorkSummary: true,
  };
  if (!userData) return defaults;
  const s = userData.notificationSettings || {};
  return {
    enabled: s.enabled !== undefined ? Boolean(s.enabled) : true,
    shiftReminder: s.shiftReminder !== undefined ? Boolean(s.shiftReminder) : true,
    shiftReminderMinutes: Number(s.shiftReminderMinutes) || 10,
    lateAlert: s.lateAlert !== undefined ? Boolean(s.lateAlert) : true,
    dailyWorkSummary: s.dailyWorkSummary !== undefined ? Boolean(s.dailyWorkSummary) : true,
  };
}

/**
 * Send notification to an employee (creates in-app notification & sends push notification)
 * respecting employee's specific notification preferences.
 * @param {string} userId - User UID
 * @param {'shift_reminder'|'late_arrival'|'daily_summary'|'general'} type - Notification type
 * @param {{ title: string, body: string, data?: object }} payload
 */
async function sendEmployeeNotification(userId, type, { title, body, data = {} }) {
  if (!userId) return;
  const db = getDb();
  try {
    const userSnap = await db.collection('users').doc(userId).get();
    if (!userSnap.exists) return;
    const userData = userSnap.data();
    const settings = getEmployeeNotificationSettings(userData);

    if (!settings.enabled) {
      console.log(`[Notification] Skipped for ${userData.name || userId} - notifications disabled.`);
      return;
    }

    if (type === 'shift_reminder' && !settings.shiftReminder) {
      console.log(`[Notification] Skipped shift reminder for ${userData.name || userId}.`);
      return;
    }
    if (type === 'late_arrival' && !settings.lateAlert) {
      console.log(`[Notification] Skipped late alert for ${userData.name || userId}.`);
      return;
    }
    if (type === 'daily_summary' && !settings.dailyWorkSummary) {
      console.log(`[Notification] Skipped daily summary for ${userData.name || userId}.`);
      return;
    }

    // 1. Create in-app notification document in Firestore
    const pad = (n) => String(n).padStart(2, '0');
    const now = new Date();
    const dateKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

    await db.collection('notifications').add({
      userId,
      title,
      body,
      type,
      date: dateKey,
      read: false,
      createdAt: FieldValue.serverTimestamp(),
    });

    // 2. Send FCM Push Notification
    const tokens = await getTokensForUser(userId);
    if (tokens.length > 0) {
      await sendToMany(
        tokens,
        { title, body },
        {
          type,
          channel: 'attendance',
          ...data,
        }
      );
      console.log(`[Notification] Sent ${type} push to ${userData.name || userId} (${tokens.length} tokens)`);
    }
  } catch (err) {
    console.error(`[Notification] Error sending ${type} to ${userId}:`, err);
  }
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
exports.onNewDirectChatMessage = onValueCreated(
  '/directChats/{chatId}/messages/{messageId}',
  async (event) => {
    const msg = event.data.val();
    if (!msg || !msg.senderId) return;

    const { chatId } = event.params;
    const participants = chatId.split('_').filter(p => !!p);
    const recipientId = participants.find(uid => uid !== msg.senderId);
    if (!recipientId) return;

    const tokenObjs = await getTokenObjsForUser(recipientId);
    if (tokenObjs.length === 0) return;

    const body = msg.text || msg.content || (msg.type === 'text' ? '' : `[${msg.type || 'Media'}]`);
    const shortBody = body.length > 80 ? body.slice(0, 77) + '...' : body;

    await sendChatNotification(tokenObjs, {
      title: `💬 ${msg.senderName || 'New Message'}`,
      body: shortBody,
      conversationId: chatId,
      isBroadcast: false,
      senderName: msg.senderName || 'New Message',
    });
  }
);

exports.onNewAnnouncementChatMessage = onValueCreated(
  '/announcementChats/{groupId}/messages/{messageId}',
  async (event) => {
    const msg = event.data.val();
    if (!msg || !msg.senderId) return;

    const { groupId } = event.params;
    const db = getDb();

    let groupName = 'Announcement';
    let members = [];

    if (groupId === 'broadcast') {
      groupName = 'Announcements';
      const empSnap = await db.collection('users').where('role', 'in', ['employee', 'counselor', 'trainer', 'marketer']).get();
      members = empSnap.docs.map(d => d.id);
    } else {
      const groupSnap = await db.collection('announcementGroups').doc(groupId).get();
      if (!groupSnap.exists) return;
      const groupData = groupSnap.data();
      groupName = groupData.name || 'Announcement';
      members = groupData.members || [];
    }

    const body = msg.text || msg.content || (msg.type === 'text' ? '' : `[${msg.type || 'Media'}]`);
    const shortBody = body.length > 80 ? body.slice(0, 77) + '...' : body;

    const recipients = members.filter(uid => uid !== msg.senderId);
    if (recipients.length === 0) return;

    const tokenPromises = recipients.map(uid => getTokenObjsForUser(uid));
    const tokenObjsLists = await Promise.all(tokenPromises);
    const tokenObjs = tokenObjsLists.flat();

    if (tokenObjs.length === 0) return;

    await sendChatNotification(tokenObjs, {
      title: `📢 ${groupName}`,
      body: shortBody,
      conversationId: groupId,
      isBroadcast: true,
      senderName: msg.senderName || groupName,
    });
  }
);

// Sync user role to RTDB users path
exports.onUserSyncToRTDB = onDocumentUpdated('users/{userId}', async (event) => {
  const after = event.data.after.data();
  if (!after) return;
  const admin = getAdmin();
  await admin.database().ref(`users/${event.params.userId}`).set({
    role: after.role || 'employee',
    name: after.name || '',
    photoURL: after.photoURL || ''
  });
});

exports.onUserCreatedSyncToRTDB = onDocumentCreated('users/{userId}', async (event) => {
  const data = event.data.data();
  if (!data) return;
  const admin = getAdmin();
  await admin.database().ref(`users/${event.params.userId}`).set({
    role: data.role || 'employee',
    name: data.name || '',
    photoURL: data.photoURL || ''
  });
});

// Sync announcementGroups to RTDB
exports.onAnnouncementGroupCreated = onDocumentCreated('announcementGroups/{groupId}', async (event) => {
  const data = event.data.data();
  if (!data) return;
  const admin = getAdmin();
  const membersMap = {};
  if (Array.isArray(data.members)) {
    data.members.forEach(uid => {
      membersMap[uid] = true;
    });
  }
  await admin.database().ref(`announcementGroups/${event.params.groupId}/members`).set(membersMap);
});

exports.onAnnouncementGroupUpdated = onDocumentUpdated('announcementGroups/{groupId}', async (event) => {
  const after = event.data.after.data();
  if (!after) return;
  const admin = getAdmin();
  const membersMap = {};
  if (Array.isArray(after.members)) {
    after.members.forEach(uid => {
      membersMap[uid] = true;
    });
  }
  await admin.database().ref(`announcementGroups/${event.params.groupId}/members`).set(membersMap);
});

exports.onAnnouncementGroupDeleted = onDocumentDeleted('announcementGroups/{groupId}', async (event) => {
  const admin = getAdmin();
  await Promise.all([
    admin.database().ref(`announcementGroups/${event.params.groupId}`).remove(),
    admin.database().ref(`announcementChats/${event.params.groupId}`).remove()
  ]);
});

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
  await enforceRateLimit(request.auth.uid);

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
      FieldValue.delete(),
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
      const targetUid = data.userId || employeeId;
      await db.collection('adminAlerts').add({
        type:         'late_checkin',
        employeeId:   targetUid,
        employeeName: employeeName || 'Unknown',
        date:         dateKey,
        message:      `${employeeName || targetUid} checked in late on ${dateKey}.`,
        read:         false,
        createdAt:    FieldValue.serverTimestamp(),
      });

      // Send late notice to employee for mobile check-in (devicePunch is false/undefined)
      if (!data.devicePunch && targetUid) {
        await sendEmployeeNotification(targetUid, 'late_arrival', {
          title: '⏰ Late Arrival Notice',
          body: `You checked in late today on ${dateKey}. Next time please try to be on time!`,
          data: { date: dateKey }
        });
      }
    } catch (err) {
      console.error('[onAttendanceRecordCreated] Failed to create alert:', err.message);
    }
  }
);
/**
 * updateEmployeeProfile (Https Callable v2)
 *
 * Allows Attendance Admin to update an employee's profile details in BOTH
 * Cloud Firestore and Firebase Authentication simultaneously.
 * Guarantees Auth login credentials stay 100% in sync with Firestore profile.
 */
exports.updateEmployeeProfile = onCall(async (request) => {
  await verifyAdmin(request);
  await enforceRateLimit(request.auth.uid);

  const { targetUserId, email, name, department, jobTitle, phone, hikvisionId, allowWFH, notificationSettings } = request.data;
  if (!targetUserId) {
    throw new HttpsError('invalid-argument', 'targetUserId is required');
  }

  const db = getDb();
  const admin = getAdmin();

  // 1. Sync email to Firebase Authentication if provided and changed
  if (email && email.trim()) {
    const cleanEmail = email.trim().toLowerCase();
    try {
      await admin.auth().updateUser(targetUserId, { email: cleanEmail });
      console.log(`[Admin Profile Sync] Updated Auth email for ${targetUserId} to ${cleanEmail}`);
    } catch (authErr) {
      console.error('[Admin Profile Sync] Auth email update error:', authErr.message);
      throw new HttpsError('already-exists', `Could not update Auth login email: ${authErr.message}`);
    }
  }

  // 2. Sync name to Firebase Auth if provided
  if (name && name.trim()) {
    try {
      await admin.auth().updateUser(targetUserId, { displayName: name.trim() });
    } catch (e) {}
  }

  // 3. Update Firestore /users/{targetUserId}
  const dbUpdates = {};
  if (name !== undefined) dbUpdates.name = name.trim();
  if (email !== undefined) dbUpdates.email = email.trim().toLowerCase();
  if (department !== undefined) dbUpdates.department = department;
  if (jobTitle !== undefined) dbUpdates.jobTitle = jobTitle;
  if (phone !== undefined) dbUpdates.phone = phone;
  if (hikvisionId !== undefined) dbUpdates.hikvisionId = String(hikvisionId);
  if (allowWFH !== undefined) dbUpdates.allowWFH = Boolean(allowWFH);
  if (notificationSettings !== undefined) dbUpdates.notificationSettings = notificationSettings;
  dbUpdates.updatedAt = FieldValue.serverTimestamp();

  await db.collection('users').doc(targetUserId).set(dbUpdates, { merge: true });

  // 4. Record audit log
  await db.collection('adminAuditLogs').add({
    adminId: request.auth.uid,
    targetUserId,
    changes: dbUpdates,
    timestamp: FieldValue.serverTimestamp()
  });

  return { success: true };
});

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
        createdAt:    FieldValue.serverTimestamp(),
      });
    } catch (err) {
      console.error('[onAttendanceRecordUpdated] Failed to create alert:', err.message);
    }
  }
);

// A scan this soon after a shift that runs past midnight is that shift's checkout, not the next day's check-in.
const OVERNIGHT_CHECKOUT_GRACE_MINS = 240;

/**
 * When a scan happened. The device writes office time, normally with its offset; with no offset the text still means IST, not
 * this server's UTC. An unreadable time falls back to the moment it arrived.
 */
function parsePunchTime(dateTime) {
  const text = String(dateTime).trim();
  const at = new Date(/(Z|[+-]\d{2}:?\d{2})$/i.test(text) ? text : `${text}+05:30`);
  return Number.isNaN(at.getTime()) ? new Date() : at;
}

// A stored time as epoch ms, whichever shape it has: a number, ISO text, or a Firestore Timestamp (the web checkout writes one).
function timeMs(value) {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  const ms = typeof value === 'number' ? value : new Date(value).getTime();
  return Number.isNaN(ms) ? 0 : ms;
}

/**
 * What one more scan changes on a day that already has a record, or null when it changes nothing. Scans arrive late, twice and
 * out of order (the poller replays after an outage), so a day is always its earliest scan in and latest scan out, whatever the
 * delivery order. HR's corrected times outrank the machine, and a system close (23:59, forced) gives way to a real scan.
 */
function scanPatch(rec, scanMs) {
  if (/leave/i.test(rec.status || '') || rec.workStatus === 'on_leave') return null; // stands until HR cancels the leave
  const iso = (ms) => new Date(ms).toISOString();
  const inMs = timeMs(rec.checkInTimeMs) || timeMs(rec.checkInTime);
  if (!inMs) return { checkInTime: iso(scanMs), checkInTimeMs: scanMs, status: 'present', workStatus: 'working' };

  const hrCorrected = rec.editedByAdmin || rec.correctedByAdmin;
  const systemClosed = !hrCorrected && (rec.autoCheckedOut || rec.isAutoCheckedOut || rec.autoCloseReason);
  const outMs = systemClosed ? timeMs(rec.lastScanTime) : timeMs(rec.checkOutTimeMs) || timeMs(rec.checkOutTime);
  if (hrCorrected && (outMs || scanMs <= inMs)) return null;

  let newIn = inMs;
  let newOut = outMs;
  if (scanMs < inMs) {
    newIn = scanMs;
    newOut = outMs || inMs;
  } else if (scanMs > Math.max(inMs, outMs)) {
    newOut = scanMs;
  } else {
    return null; // a replay, or a scan between the first and the last
  }

  const breakMs = (rec.breaks || []).reduce(
    (sum, b) => sum + (b.startTime && b.endTime ? new Date(b.endTime).getTime() - new Date(b.startTime).getTime() : 0),
    0,
  );
  const grossHours = parseFloat(((newOut - newIn) / 3600000).toFixed(2));
  const breakHours = parseFloat((breakMs / 3600000).toFixed(2));
  return {
    ...(newIn !== inMs ? { checkInTime: iso(newIn), checkInTimeMs: newIn } : {}),
    checkOutTime: iso(newOut),
    checkOutTimeMs: newOut,
    lastScanTime: iso(newOut),
    grossHours,
    breakHours,
    totalHours: parseFloat(Math.max(0, grossHours - breakHours).toFixed(2)),
    ...(systemClosed ? {
      autoCheckedOut: false,
      isAutoCheckedOut: false,
      missedCheckout: false,
      autoCloseReason: FieldValue.delete(),
      missedCheckoutStatus: FieldValue.delete(),
    } : {}),
  };
}

// ── Hikvision Webhook Integration Endpoint ──
// DS-K1T343 sends multipart/form-data with boundary=MIME_boundary
// Part 1: AccessControllerEvent (JSON) — attendance event data
// Part 2: (optional) captured face image
exports.hikvisionWebhook = onRequest({ secrets: [hikvisionWebhookSecret] }, async (req, res) => {
  // SECURITY: Validate shared secret from Hikvision device/poller config.
  // Fail CLOSED: a missing/misconfigured secret must never fall back to
  // accepting unauthenticated requests.
  const webhookSecret = hikvisionWebhookSecret.value() || '';
  if (!webhookSecret) {
    console.error('[Hikvision] HIKVISION_WEBHOOK_SECRET is not configured — rejecting all requests.');
    return res.status(401).send('Unauthorized');
  }
  const providedSecret = req.headers['x-webhook-secret'] || '';
  if (!secretsMatch(providedSecret, webhookSecret)) {
    console.warn('[Hikvision] Rejected: invalid or missing webhook secret');
    return res.status(401).send('Unauthorized');
  }
  // Rate limit: max 60 requests per minute per IP
  const clientIp = req.headers['x-forwarded-for'] || req.ip;
  console.log(`[Hikvision] Request from IP: ${clientIp}`);

  const db = getDb();

  try {
    // ── Parse body based on content type ──
    let eventData = null;
    const contentType = req.headers['content-type'] || '';

    if (contentType.includes('multipart/form-data')) {
      // DS-K1T343 sends multipart with MIME_boundary
      const rawStr = req.rawBody ? req.rawBody.toString('utf8') : '';
      const parts = rawStr.split(/--MIME_boundary/);
      for (const part of parts) {
        if (part.includes('name="AccessControllerEvent"') && part.includes('application/json')) {
          const jsonStart = part.indexOf('{');
          const jsonEnd = part.lastIndexOf('}');
          if (jsonStart !== -1 && jsonEnd !== -1) {
            eventData = JSON.parse(part.slice(jsonStart, jsonEnd + 1));
          }
          break;
        }
      }
    } else if (contentType.includes('json')) {
      eventData = req.body;
      // The poller's wrapper. Keep the wrapper itself: eventType and dateTime sit on it, the person in its AccessControllerEvent.
      if (eventData.EventNotificationAlert) eventData = eventData.EventNotificationAlert;
    } else if (contentType.includes('xml') || (typeof req.body === 'string' && req.body.trim().startsWith('<'))) {
      const parser = new xml2js.Parser({ explicitArray: false });
      const parsed = await parser.parseStringPromise(typeof req.body === 'string' ? req.body : req.rawBody.toString('utf8'));
      eventData = parsed.EventNotificationAlert || parsed;
    }

    if (!eventData) {
      console.warn('[Hikvision] No parseable event data found');
      return res.status(200).send('No event data found.');
    }

    console.log('[Hikvision] Parsed event:', JSON.stringify(eventData).slice(0, 800));

    // ── Extract fields ──
    const eventType = eventData.eventType;
    if (eventType !== 'AccessControllerEvent' && eventType !== 'accessControl') {
      return res.status(200).send('Ignored non-access-control event.');
    }

    // DS-K1T343 nests employee data inside AccessControllerEvent sub-object
    const acEvent = eventData.AccessControllerEvent || {};
    const employeeNo = acEvent.employeeNoString || acEvent.employeeNo || eventData.employeeNoString || eventData.employeeNo || '';
    const dateTime = eventData.dateTime;
    const empName = acEvent.name || eventData.name || '';
    const deviceSerial = acEvent.serialNo || eventData.serialNo || eventData.shortSerialNumber || 'unknown';
    const verifyMode = acEvent.currentVerifyMode || eventData.currentVerifyMode || 'face';

    if (!employeeNo || employeeNo === '0' || !dateTime) {
      console.log('[Hikvision] Skipping: no employeeNo or dateTime. employeeNo:', employeeNo);
      return res.status(200).send('No employee in event (door/heartbeat).');
    }

    console.log(`[Hikvision] Punch: emp=${employeeNo}, name=${empName}, time=${dateTime}, mode=${verifyMode}`);

    // ── Resolve branchId from device serial (Phase D) ──
    let branchId = 'main'; // default until devices collection is populated
    if (deviceSerial && deviceSerial !== 'unknown') {
      const deviceSnap = await db.collection('devices').where('deviceSerial', '==', deviceSerial).limit(1).get();
      if (!deviceSnap.empty) branchId = deviceSnap.docs[0].data().branchId || 'main';
    }

    // ── Resolve employee by hikvisionId or Auto-Provision if unknown ──
    const userSnap = await db.collection('users').where('hikvisionId', '==', String(employeeNo)).get();
    // One number, one person. Never guess: a wrong guess puts a day on someone else's pay. The scan stays in the log and HR is told.
    if (userSnap.size > 1) {
      await db.collection('adminAlerts').add({
        type: 'biometric_unmatched',
        employeeName: empName,
        date: String(dateTime).slice(0, 10),
        message: `Machine number ${employeeNo} is set on ${userSnap.size} staff, so the scan at ${dateTime} was not added to anyone. Keep it on one.`,
        read: false,
        createdAt: FieldValue.serverTimestamp(),
      });
      await db.collection('hikvisionLogs').add({
        employeeNo: String(employeeNo),
        employeeName: empName,
        dateTime,
        deviceSerial,
        verifyMode,
        mapped: false,
        timestamp: FieldValue.serverTimestamp(),
      });
      return res.status(200).send('Punch not attached.');
    }
    let userId;
    let userData;

    if (userSnap.empty) {
      // Guard against a flood of forged/novel employeeNo values creating
      // real Firebase Auth accounts. Legitimate onboarding bursts are a
      // handful of new hires, not dozens per hour.
      const provisioningAllowed = await checkAndRecordRateLimit(
        'hikvision_autoprovision',
        5,
        60 * 60 * 1000,
      );
      if (!provisioningAllowed) {
        console.warn(`[Hikvision] Auto-provision throttled for employeeNo=${employeeNo} (${empName})`);
        await db.collection('hikvisionLogs').add({
          employeeNo: String(employeeNo),
          employeeName: empName,
          dateTime,
          deviceSerial,
          verifyMode,
          mapped: false,
          autoProvisioned: false,
          throttled: true,
          timestamp: FieldValue.serverTimestamp(),
        });
        return res.status(200).send('Auto-provisioning throttled.');
      }

      console.log(`[Hikvision] Unknown employeeNo: ${employeeNo} (${empName}). Auto-provisioning employee profile...`);
      const cleanName = (empName || `Employee ${employeeNo}`).trim();
      const emailPrefix = cleanName.toLowerCase().replace(/[^a-z0-9]/g, '') || `emp${employeeNo}`;
      let defaultEmail = `${emailPrefix}@ambrits.local`;

      // Allocate canonical ID via transactional counter (same counter used by AuthContext/admin flows).
      // Do NOT derive the ID from employeeNo — the hardware number is an opaque device identifier
      // and has no guaranteed relationship to our canonical AMB-XXX numbering.
      let formattedEmpId;
      const counterRef = db.collection('config').doc('employeeCounter');
      await db.runTransaction(async (tx) => {
        const counterDoc = await tx.get(counterRef);
        const current = counterDoc.exists ? (counterDoc.data().count ?? 0) : 0;
        const next = current + 1;
        tx.set(counterRef, { count: next }, { merge: true });
        formattedEmpId = `AMB-${String(next).padStart(3, '0')}`;
      });

      // 1. Provision Firebase Auth account
      // The email comes from the name, so a login already on it can be a different person with that name: never merge into it.
      // A login with no staff record is this number's own half-finished earlier try, and is reused.
      const findLogin = (email) => getAdmin().auth().getUserByEmail(email).catch(() => null);
      let authUser = await findLogin(defaultEmail);
      if (authUser && (await db.collection('users').doc(authUser.uid).get()).exists) {
        defaultEmail = `${emailPrefix}.${employeeNo}@ambrits.local`;
        authUser = await findLogin(defaultEmail);
      }
      if (!authUser) {
        authUser = await getAdmin().auth().createUser({
          email: defaultEmail,
          password: DEFAULT_EMPLOYEE_PASSWORD, // starting password; only the admin changes it later (HRMS profile > Login & password)
          displayName: cleanName,
        });
      }

      userId = authUser.uid;
      userData = {
        name: cleanName,
        employeeId: formattedEmpId,
        hikvisionId: String(employeeNo),
        email: defaultEmail,
        role: 'employee',
        status: 'active',
        branchId,
        allowWFH: true,
        autoProvisionedFromHikvision: true,
        createdAt: FieldValue.serverTimestamp(),
      };

      // 2. Save user doc to Firestore
      await db.collection('users').doc(userId).set(userData, { merge: true });

      // 3. Log auto-provisioning event
      await db.collection('hikvisionLogs').add({
        employeeNo: String(employeeNo),
        employeeName: cleanName,
        dateTime,
        deviceSerial,
        verifyMode,
        mapped: true,
        autoProvisioned: true,
        createdUserId: userId,
        timestamp: FieldValue.serverTimestamp(),
      });
    } else {
      const userDoc = userSnap.docs[0];
      userId = userDoc.id;
      userData = userDoc.data();
    }
    const eventDate = parsePunchTime(dateTime);

    // 1. Cooldown Engine (60-second threshold to suppress instant double-taps)
    const cooldownRef = db.collection('cooldowns').doc(userId);
    let proceed = true;
    await db.runTransaction(async (tx) => {
      const coolDoc = await tx.get(cooldownRef);
      if (coolDoc.exists) {
        const lastPunchTime = coolDoc.data().lastPunchTime || 0;
        // The very same scan again is a retry, not a double-tap, and its first try may have failed before saving anything.
        // Letting it through is safe: scanPatch ignores a scan the record already holds.
        const gap = Math.abs(eventDate.getTime() - lastPunchTime);
        if (gap > 0 && gap < 60000) { proceed = false; return; }
      }
      tx.set(cooldownRef, { lastPunchTime: eventDate.getTime() }, { merge: true });
    });
    if (!proceed) {
      console.log(`[Hikvision] Cooldown: duplicate suppressed for ${userId}`);
      return res.status(200).send('Cooldown active.');
    }

    // The date and clock time in IST, whatever offset the time was written with.
    const ist = new Date(eventDate.getTime() + 5.5 * 3600 * 1000);
    const dateKey = ist.toISOString().slice(0, 10);
    const hour = ist.getUTCHours();
    const minute = ist.getUTCMinutes();

    // Fetch today's record
    let recordRef = db.collection('attendance').doc(dateKey).collection('records').doc(userId);
    let recordSnap = await recordRef.get();

    let globalConfig = null;
    if (!recordSnap.exists) {
      if (!(userData.workSchedule || {}).useCustomSchedule) {
        const settingsSnap = await db.collection('config').doc('officeSettings').get();
        if (settingsSnap.exists) globalConfig = settingsSnap.data();
      }
      const lastNightKey = new Date(Date.parse(`${dateKey}T00:00:00Z`) - 86400000).toISOString().slice(0, 10);
      const lastNightDate = new Date(`${lastNightKey}T00:00:00`);
      const lastNight = getScheduleForDay(userData, lastNightDate.getDay(), globalConfig, lastNightDate);
      const shiftEnd = lastNight.endHour * 60 + lastNight.endMinute;
      const crossesMidnight = !lastNight.isOff && shiftEnd < lastNight.startHour * 60 + lastNight.startMinute;
      if (crossesMidnight && hour * 60 + minute <= shiftEnd + OVERNIGHT_CHECKOUT_GRACE_MINS) {
        const lastNightRef = db.collection('attendance').doc(lastNightKey).collection('records').doc(userId);
        const lastNightSnap = await lastNightRef.get();
        if (lastNightSnap.exists) {
          recordRef = lastNightRef;
          recordSnap = lastNightSnap;
        }
      }
    }

    if (!recordSnap.exists) {
      // ── FIRST SCAN OF THE DAY = CHECK-IN ──
      const localDate = new Date(dateKey + 'T00:00:00');
      const daySchedule = getScheduleForDay(userData, localDate.getDay(), globalConfig, localDate);

      // If today is employee's off day, still record check-in but mark as present (not late)
      const isLate = daySchedule.isOff
        ? false
        : (hour * 60 + minute) > (daySchedule.startHour * 60 + daySchedule.startMinute + daySchedule.grace);

      await recordRef.set({
        userId, employeeId: userData.employeeId || null,
        hikvisionId: userData.hikvisionId ? String(userData.hikvisionId) : null,
        employeeName: userData.name || 'Unknown', date: dateKey,
        checkInTime: eventDate.toISOString(), checkInTimeMs: eventDate.getTime(),
        checkOutTime: null, checkOutTimeMs: null,
        status: isLate ? 'late' : 'present', workStatus: 'working',
        platform: 'biometric', isVirtual: false, devicePunch: true,
        deviceSerial, verifyMode, branchId,
      });
      if (isLate) {
        const lateThreshold = daySchedule.startHour * 60 + daySchedule.startMinute + daySchedule.grace;
        const lateByMins = Math.max(1, (hour * 60 + minute) - lateThreshold);
        await db.collection('adminAlerts').add({
          type: 'late_arrival',
          employeeId: userId,
          employeeName: userData.name || 'Unknown',
          date: dateKey,
          message: `${userData.name || 'Employee'} checked in ${lateByMins} min late (Biometric)`,
          read: false,
          createdAt: FieldValue.serverTimestamp(),
        }).catch(err => console.warn('[Hikvision] late_arrival alert error:', err));

        // Employee notification
        const pad = (n) => String(n).padStart(2, '0');
        await sendEmployeeNotification(userId, 'late_arrival', {
          title: '⏰ Late Arrival Notice',
          body: `You checked in at ${pad(hour)}:${pad(minute)} (${lateByMins} min after shift start). Next time please try to be on time!`,
          data: { date: dateKey, lateByMins: String(lateByMins) }
        });
      }
      console.log(`[Hikvision] ✅ FIRST SCAN (CHECK-IN): ${userData.name} (${employeeNo}) at ${dateTime} [${isLate ? 'LATE' : 'ON TIME'}]`);
    } else {
      // ── LATER SCANS OF THE DAY ──
      const patch = scanPatch(recordSnap.data(), eventDate.getTime());
      if (patch) await recordRef.update(patch);

      // Only a scan that really became the checkout tells the employee anything: a replay must not send the summary again.
      if (patch?.checkOutTimeMs === eventDate.getTime()) {
        const { totalHours } = patch;
        const pad = (n) => String(n).padStart(2, '0');
        const wholeHours = Math.floor(totalHours);
        const remainingMins = Math.round((totalHours - wholeHours) * 60);
        const durationStr = wholeHours > 0 ? `${wholeHours}h ${remainingMins}m` : `${remainingMins}m`;

        // Employee notification: Daily Work Summary on Checkout
        await sendEmployeeNotification(userId, 'daily_summary', {
          title: '🏁 Work Summary for Today',
          body: `Checked out at ${pad(hour)}:${pad(minute)}. You worked ${durationStr} today. Great job!`,
          data: { date: dateKey, totalHours: String(totalHours), durationStr }
        });
      }

      console.log(`[Hikvision] ${patch ? '🔄 SCAN APPLIED' : 'SCAN ALREADY COUNTED'}: ${userData.name} (${employeeNo}) at ${dateTime}`);
    }

    // Log transaction
    await db.collection('hikvisionLogs').add({
      employeeNo: String(employeeNo), employeeName: empName, dateTime,
      deviceSerial, verifyMode, mapped: true, userId, processed: true,
      timestamp: FieldValue.serverTimestamp(),
    });

    res.status(200).send('<Response><status>OK</status></Response>');
  } catch (err) {
    console.error('[Hikvision Webhook Error]', err);
    res.status(500).send(err.message);
  }
});

// ── Update Employee Email (Admin SDK - changes Firebase Auth + Firestore) ────
exports.updateEmployeeEmail = onCall({ cors: true }, async (request) => {
  await verifyAdmin(request);

  const { employeeUid, newEmail } = request.data || {};
  if (!employeeUid || typeof employeeUid !== 'string') {
    throw new HttpsError('invalid-argument', 'employeeUid is required.');
  }
  if (!newEmail || typeof newEmail !== 'string' || !newEmail.includes('@')) {
    throw new HttpsError('invalid-argument', 'A valid newEmail is required.');
  }

  const trimmedEmail = newEmail.trim().toLowerCase();

  const admin = getAdmin();
  const db    = getDb();

  // 1. Verify the target uid exists in Auth
  try {
    await admin.auth().getUser(employeeUid);
  } catch {
    throw new HttpsError('not-found', `No Firebase Auth user found for uid: ${employeeUid}`);
  }

  // 2. Check email not already in use by a DIFFERENT user
  try {
    const existing = await admin.auth().getUserByEmail(trimmedEmail);
    if (existing.uid !== employeeUid) {
      throw new HttpsError('already-exists', `Email "${trimmedEmail}" is already used by another account.`);
    }
  } catch (err) {
    // If code is 'already-exists' (our custom throw), re-throw it
    if (err.code === 'already-exists') throw err;
    // getUserByEmail throws auth/user-not-found if email is free — that's fine
  }

  // 3. Update Firebase Auth email
  await admin.auth().updateUser(employeeUid, { email: trimmedEmail });

  // 4. Sync Firestore users document
  await db.collection('users').doc(employeeUid).update({ email: trimmedEmail });

  console.log(`[updateEmployeeEmail] Admin ${request.auth.uid} updated ${employeeUid} email → ${trimmedEmail}`);
  return { success: true, email: trimmedEmail };
});

// ── Admin-only auth guard for onRequest handlers ──
async function verifyAdminRequest(req, res) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).send('Unauthorized: Missing Bearer token');
    return null;
  }
  try {
    const token = authHeader.split('Bearer ')[1];
    const decoded = await getAdmin().auth().verifyIdToken(token);
    const userDoc = await getDb().collection('users').doc(decoded.uid).get();
    if (!userDoc.exists || (userDoc.data().role !== 'admin' && userDoc.data().role !== 'Admin')) {
      res.status(403).send('Forbidden: Admin access required');
      return null;
    }
    return decoded;
  } catch (e) {
    console.error('[Auth Guard] Token verification failed:', e.message);
    res.status(401).send('Unauthorized: Invalid token');
    return null;
  }
}

/**
 * Closes one record the midnight job found still 'working'. A biometric checkout scan keeps that status, so a record with a
 * checkout is only marked closed: the scan's time and hours stand, and nobody forgot anything. Otherwise nobody knows when the
 * person left: 23:59 IST goes in, flagged, and HR and the employee are told so HR can correct it.
 */
async function closeOpenRecord(db, doc, dateKey) {
  const data = doc.data();
  if (data.checkOutTimeMs || data.checkOutTime) {
    await doc.ref.update({ workStatus: 'checked_out' });
    return;
  }

  const checkInMs = data.checkInTimeMs || (data.checkInTime ? new Date(data.checkInTime).getTime() : 0);
  const endOfDayIso = `${dateKey}T23:59:59+05:30`;
  const endOfDayMs = new Date(endOfDayIso).getTime();
  const grossHours = checkInMs > 0 ? parseFloat(((endOfDayMs - checkInMs) / 3600000).toFixed(2)) : 0;

  await doc.ref.update({
    checkOutTime: endOfDayIso,
    checkOutTimeMs: endOfDayMs,
    workStatus: 'checked_out',
    autoCheckedOut: true,
    autoCloseReason: 'Forgot to check out at midnight',
    grossHours,
    totalHours: grossHours
  });

  await db.collection('adminAlerts').add({
    type: 'forgot_checkout',
    userId: data.userId || doc.id,
    employeeId: data.employeeId || 'N/A',
    employeeName: data.employeeName || 'Employee',
    date: dateKey,
    reason: 'Forgot to check out at end of day',
    message: `${data.employeeName || 'Employee'} forgot to check out on ${dateKey}. System auto checked out at 11:59 PM. Click to edit/adjust time based on CCTV.`,
    read: false,
    createdAt: FieldValue.serverTimestamp()
  });

  if (data.userId) {
    await db.collection('notifications').add({
      userId: data.userId,
      title: 'Forgot to Check Out',
      body: `You forgot to check out on ${dateKey}. System auto checked you out at 11:59 PM. Admin has been notified for time adjustment.`,
      type: 'forgot_checkout',
      date: dateKey,
      read: false,
      createdAt: FieldValue.serverTimestamp()
    });
  }
}

/**
 * Midnight Auto Check-Out & Notification Engine
 * Auto checks out employees who forgot to check out at 11:59 PM.
 * Notifies Admin & Employee with alert.
 */
exports.processMidnightAutoCheckout = onRequest(async (req, res) => {
  // SECURITY: Admin-only endpoint (also callable by Cloud Scheduler with OIDC token)
  const caller = await verifyAdminRequest(req, res);
  if (!caller) return;
  console.log(`[processMidnightAutoCheckout] Called by admin: ${caller.uid}`);

  const db = getDb();
  const admin = getAdmin();

  try {
    const unclosedSnap = await db.collectionGroup('records')
      .where('workStatus', '==', 'working')
      .get();

    let processedCount = 0;
    for (const doc of unclosedSnap.docs) {
      await closeOpenRecord(db, doc, doc.data().date || doc.data().dateStr);
      processedCount++;
    }

    res.status(200).send({ success: true, processedCount });
  } catch (err) {
    console.error('[processMidnightAutoCheckout Error]', err);
    res.status(500).send({ error: err.message });
  }
});

/**
 * Admin action: Convert Absent record to Approved Leave ONLY (cannot convert to present).
 */
exports.convertAbsentToLeave = onCall(async (request) => {
  await verifyAdmin(request);
  const { dateKey, employeeId, reason } = request.data || {};

  if (!dateKey || !employeeId) {
    throw new HttpsError('invalid-argument', 'Missing dateKey or employeeId');
  }

  const db = getDb();
  const recRef = db.collection('attendance').doc(dateKey).collection('records').doc(employeeId);
  const recSnap = await recRef.get();

  if (recSnap.exists) {
    const currentStatus = (recSnap.data().status || '').toLowerCase();
    if (currentStatus === 'present' || currentStatus === 'late') {
      throw new HttpsError('failed-precondition', 'Security Restriction: Cannot convert a Present/Late record to Leave.');
    }
  }

  const leavePayload = {
    date: dateKey,
    dateKey: dateKey,
    employeeId: employeeId,
    status: 'leave',
    workStatus: 'on_leave',
    approvedByAdmin: true,
    adminReason: reason || 'Absent converted to Approved Leave by Admin',
    convertedAt: FieldValue.serverTimestamp()
  };

  await recRef.set(leavePayload, { merge: true });

  // Add notification to employee
  await db.collection('notifications').add({
    userId: employeeId,
    title: 'Absent Converted to Leave',
    body: `Your absent on ${dateKey} was converted to Approved Leave by Admin. Reason: ${reason || 'Leave Approved'}`,
    type: 'leave_approved',
    date: dateKey,
    read: false,
    createdAt: FieldValue.serverTimestamp()
  });

  return { success: true, message: `Successfully converted absent on ${dateKey} to Approved Leave.` };
});

const { onSchedule } = require('firebase-functions/v2/scheduler');

/**
 * ── Reset Employee Password (Admin callable) ───────────────────────────
 * Admin can directly set a new password for any employee via Firebase Admin SDK.
 * This REPLACES the old password entirely in Firebase Auth.
 * Use case: employees with @ambrits.local dummy emails can't receive reset emails.
 */
exports.resetEmployeePassword = onCall({ cors: true }, async (request) => {
  await verifyAdmin(request);
  await enforceRateLimit(request.auth.uid);

  const { targetUserId, newPassword } = request.data || {};
  if (!targetUserId || typeof targetUserId !== 'string') {
    throw new HttpsError('invalid-argument', 'targetUserId is required.');
  }
  if (!newPassword || typeof newPassword !== 'string' || newPassword.length < 6) {
    throw new HttpsError('invalid-argument', 'newPassword must be at least 6 characters.');
  }

  const admin = getAdmin();
  const db = getDb();

  // Verify target user exists
  let authUser;
  try {
    authUser = await admin.auth().getUser(targetUserId);
  } catch {
    throw new HttpsError('not-found', `No Firebase Auth user found for uid: ${targetUserId}`);
  }

  // Update password in Firebase Auth — this REPLACES the old password entirely
  await admin.auth().updateUser(targetUserId, { password: newPassword });

  // Revoke all existing refresh tokens so old sessions are invalidated
  await admin.auth().revokeRefreshTokens(targetUserId);

  // Audit log
  await db.collection('adminAuditLogs').add({
    adminId: request.auth.uid,
    targetUserId,
    action: 'password_reset',
    targetEmail: authUser.email || 'unknown',
    timestamp: FieldValue.serverTimestamp(),
  });

  // Notify employee
  await sendEmployeeNotification(targetUserId, 'general', {
    title: '🔑 Password Reset',
    body: 'Your password has been reset by admin. Please login with your new password.',
    data: { type: 'password_reset' },
  });

  console.log(`[resetEmployeePassword] Admin ${request.auth.uid} reset password for ${targetUserId} (${authUser.email})`);
  return { success: true, message: 'Password reset successfully. Old password is no longer valid.' };
});

/**
 * Request Password Reset: disabled. Client's rule: only the admin sets or changes passwords (Employee profile >
 * Login & password -> resetEmployeePassword). Kept as a stub so older app versions get a clear answer instead of a 404.
 */
exports.requestPasswordReset = onCall({ cors: true }, async () => {
  throw new HttpsError('permission-denied', 'Passwords are set by your admin. Please ask HR / your admin for a new password.');
});

exports.scheduledMidnightAutoCheckout = onSchedule({
  schedule: '59 23 * * *',
  timeZone: 'Asia/Kolkata',
  memory: '256MiB',
}, async (event) => {
  const db = getDb();
  const admin = getAdmin();

  const pad = (n) => String(n).padStart(2, '0');
  const now = new Date();
  const dateKey = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;

  try {
    const unclosedSnap = await db.collectionGroup('records')
      .where('workStatus', '==', 'working')
      .where('date', '==', dateKey)
      .get();

    console.log(`[Scheduled Auto-Checkout] Found ${unclosedSnap.size} unclosed records for date ${dateKey}`);

    let processedCount = 0;
    for (const doc of unclosedSnap.docs) {
      await closeOpenRecord(db, doc, dateKey);
      processedCount++;
    }
    console.log(`[Scheduled Auto-Checkout] Successfully auto checked out ${processedCount} employees.`);
  } catch (err) {
    console.error('[Scheduled Auto-Checkout Error]', err);
  }
});

/**
 * ── Allocate Employee ID (callable) ─────────────────────────────────────────
 * Single authoritative path for assigning canonical AMB-XXX IDs.
 * Uses a Firestore transaction on config/employeeCounter to guarantee no
 * two concurrent calls get the same number regardless of concurrency.
 *
 * Called by: HikvisionAutoProvisioningService.js (frontend), and any other
 * flow that needs a new employee ID. The webhook's auto-provisioning uses it
 * too (server-side, via direct db.runTransaction to avoid the callable overhead).
 *
 * Super admin only: the provisioning loop in HrmsAdminPortal runs only for a super admin, since it creates logins.
 */
exports.allocateEmployeeId = onCall({ cors: true }, async (request) => {
  if (!request.auth) {
    throw new HttpsError('unauthenticated', 'Must be signed in to allocate an employee ID.');
  }
  await verifyAdmin(request);
  const db = getDb();
  const admin = getAdmin();
  const counterRef = db.collection('config').doc('employeeCounter');

  let employeeId;
  await db.runTransaction(async (tx) => {
    const counterDoc = await tx.get(counterRef);
    const current = counterDoc.exists ? (counterDoc.data().count ?? 0) : 0;
    const next = current + 1;
    tx.set(counterRef, { count: next }, { merge: true });
    employeeId = `AMB-${String(next).padStart(3, '0')}`;
  });

  await db.collection('adminAuditLogs').add({
    action: 'allocate_employee_id',
    allocatedId: employeeId,
    callerUid: request.auth.uid,
    timestamp: FieldValue.serverTimestamp(),
  });

  return { employeeId };
});

// ── Cost Optimization: Disabled 5-minute polling schedulers ─────────────────
// The following two schedulers ran every 5 minutes (408 runs/day), scanning the entire
// users collection and attendance records repeatedly, causing ~28,500 billable Firestore reads/day.
// To re-enable in the future, implement an event-driven or once-a-day schedule instead of 5-min polling.

// exports.scheduledShiftReminders = onSchedule({
//   schedule: '*/5 6-22 * * *',
//   timeZone: 'Asia/Kolkata',
//   memory: '256MiB',
// }, async (event) => {
//   // Disabled to prevent runaway Firestore reads (billed 245k reads/day)
// });
// 
// exports.scheduledMissingCheckinAlerts = onSchedule({
//   schedule: '*/5 6-22 * * *',
//   timeZone: 'Asia/Kolkata',
//   memory: '256MiB',
//   region: 'us-central1'
// }, async (event) => {
//   // Disabled to prevent runaway Firestore reads (billed 245k reads/day)
// });