/**
 * NotificationService — local system-bar notifications via @notifee/react-native
 * + FCM token saving via @react-native-firebase/messaging.
 *
 * Two notification modes:
 *
 *  1. Immediate  — notifee.displayNotification()
 *     Fires instantly. Works in foreground and background.
 *     Requires the JS thread to be running (app open or in background).
 *
 *  2. Scheduled  — notifee.createTriggerNotification() with TimestampTrigger
 *     Fires at a specific future time via Android AlarmManager.
 *     Survives app kills on standard Android.
 *     On aggressive OEMs (Xiaomi/Samsung), users should exempt the app
 *     from battery optimisation (same requirement as the beacon service).
 *
 * Channel layout (Android):
 *   attendance  — check-in / check-out / overtime / shift-end confirmations
 *   admin       — employee activity alerts (admin device)
 *   leave       — leave approval / rejection updates (employee)
 */

import notifee, {
  AndroidImportance,
  AndroidVisibility,
  AndroidStyle,
} from '@notifee/react-native';
import { Platform } from 'react-native';
import { messaging, firestore } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';

// ── Channel IDs ────────────────────────────────────────────────────────────────
const CHANNEL_ATTENDANCE = 'attendance';
const CHANNEL_ADMIN      = 'admin';
const CHANNEL_LEAVE      = 'leave';
const CHANNEL_CHAT       = 'chat';

class NotificationService {

  constructor() {
    // Holds the onTokenRefresh unsubscribe fn so we never stack duplicate
    // listeners across multiple init() calls (app backgrounded → foregrounded).
    this._tokenRefreshUnsub = null;
  }
  // ── Setup ──────────────────────────────────────────────────────────────────

  /**
   * Call once after the user logs in.
   * Creates Android notification channels, requests permission, saves FCM token.
   */
  async init(userId) {
    try {
      await notifee.createChannel({
        id:         CHANNEL_ATTENDANCE,
        name:       'Attendance',
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        sound:      'default',
      });
      await notifee.createChannel({
        id:         CHANNEL_ADMIN,
        name:       'Employee Activity',
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        sound:      'default',
      });
      await notifee.createChannel({
        id:         CHANNEL_LEAVE,
        name:       'Leave Updates',
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        sound:      'default',
      });
      await notifee.createChannel({
        id:         CHANNEL_CHAT,
        name:       'Messages',
        importance: AndroidImportance.HIGH,
        visibility: AndroidVisibility.PUBLIC,
        sound:      'default',
      });

      const settings = await notifee.requestPermission();
      if (settings.authorizationStatus === 0) {
        console.warn('[Notifee] Notification permission denied.');
      }

      await this._saveFcmToken(userId);
    } catch (err) {
      console.error('[NotificationService] init error:', err);
    }
  }

  async _saveFcmToken(userId) {
    try {
      const authStatus = await messaging().hasPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;
      if (!enabled) await messaging().requestPermission();

      let token = null;
      try {
        token = await messaging().getToken();
      } catch (err) {
        // Silently ignore FCM token errors (e.g. SERVICE_NOT_AVAILABLE)
      }
      if (token && userId) {
        // Fetch user profile to check role
        const snap = await firestore().collection(COLLECTIONS.USERS).doc(userId).get();
        if (snap.exists) {
          const userData = snap.data();
          const isAdmin = userData.role === 'admin';

          if (isAdmin) {
            // For Admins: save to a subcollection to support multiple devices
            await firestore()
              .collection(COLLECTIONS.USERS)
              .doc(userId)
              .collection('fcmTokens')
              .doc(token)
              .set({
                token,
                platform: Platform.OS,
                lastSeen: firestore.FieldValue.serverTimestamp(),
              });
            
            // Also update the main doc for backward compatibility (legacy functions)
            if (userData.fcmToken !== token) {
              await firestore()
                .collection(COLLECTIONS.USERS)
                .doc(userId)
                .update({ fcmToken: token, fcmPlatform: Platform.OS });
            }
          } else {
            // For Employees: keep using the single field to stay simple
            if (userData.fcmToken !== token || userData.fcmPlatform !== Platform.OS) {
              await firestore()
                .collection(COLLECTIONS.USERS)
                .doc(userId)
                .update({ fcmToken: token, fcmPlatform: Platform.OS });
            }
          }
        }
      }
      // Tear down any previous token-refresh listener before registering a new
      // one — init() can be called multiple times (once per dashboard mount).
      if (this._tokenRefreshUnsub) {
        this._tokenRefreshUnsub();
        this._tokenRefreshUnsub = null;
      }
      this._tokenRefreshUnsub = messaging().onTokenRefresh(async (newToken) => {
        if (userId) {
          const snap = await firestore().collection(COLLECTIONS.USERS).doc(userId).get();
          if (snap.exists && snap.data().role === 'admin') {
            await firestore()
              .collection(COLLECTIONS.USERS)
              .doc(userId)
              .collection('fcmTokens')
              .doc(newToken)
              .set({
                token: newToken,
                platform: Platform.OS,
                lastSeen: firestore.FieldValue.serverTimestamp(),
              });
          }
          await firestore()
            .collection(COLLECTIONS.USERS)
            .doc(userId)
            .update({ fcmToken: newToken, fcmPlatform: Platform.OS });
        }
      });
    } catch (err) {
      console.warn('[NotificationService] FCM token error:', err);
    }
  }

  // ── Employee immediate notifications ──────────────────────────────────────

  async notifyCheckIn(employeeName, time) {
    try {
      await notifee.displayNotification({
        title: '✅ Checked In',
        body:  `Welcome ${employeeName}! Attendance marked at ${time}.`,
        android: { channelId: CHANNEL_ATTENDANCE, smallIcon: 'ic_launcher', color: '#059669', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyCheckIn error:', err);
    }
  }

  async notifyCheckOut(employeeName, time) {
    try {
      await notifee.displayNotification({
        title: '🏁 Checked Out',
        body:  `Goodbye ${employeeName}! Checked out at ${time}.`,
        android: { channelId: CHANNEL_ATTENDANCE, smallIcon: 'ic_launcher', color: '#2563EB', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyCheckOut error:', err);
    }
  }

  async notifyLeaveStatus(status, adminRemark) {
    try {
      const approved = status === 'approved';
      await notifee.displayNotification({
        title: approved ? '✅ Leave Approved' : '❌ Leave Not Approved',
        body:  adminRemark
          ? `Admin: "${adminRemark}"`
          : approved ? 'Your leave request has been approved.' : 'Your leave request was not approved.',
        android: { channelId: CHANNEL_LEAVE, smallIcon: 'ic_launcher', color: approved ? '#059669' : '#DC2626', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyLeaveStatus error:', err);
    }
  }

  /** Immediate: employee is now in overtime (auto-detected). */
  async notifyOvertime() {
    try {
      await notifee.displayNotification({
        title: '🟣 Overtime Started',
        body:  'You\'ve completed your shift hours and are now in overtime. Remember to check out when done.',
        android: { channelId: CHANNEL_ATTENDANCE, smallIcon: 'ic_launcher', color: '#7C3AED', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyOvertime error:', err);
    }
  }

  async notifyBreakWarning(title, body) {
    try {
      await notifee.displayNotification({
        title,
        body,
        android: {
          channelId:   CHANNEL_ATTENDANCE,
          smallIcon:   'ic_launcher',
          color:       '#D97706',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyBreakWarning error:', err);
    }
  }

  async notifyMissedCheckoutVerified(action, date, adminRemark) {
    const approved = action === 'approve';
    try {
      await notifee.displayNotification({
        title: approved ? '✅ Checkout Verified' : '✏️ Checkout Time Corrected',
        body: adminRemark
          ? `${date}: "${adminRemark}"`
          : approved
            ? `Your claimed checkout time for ${date} has been approved.`
            : `Admin has corrected your checkout time for ${date}.`,
        android: {
          channelId:   CHANNEL_ATTENDANCE,
          smallIcon:   'ic_launcher',
          color:       approved ? '#059669' : '#D97706',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyMissedCheckoutVerified error:', err);
    }
  }

  // ── Admin immediate notifications ──────────────────────────────────────────

  async notifyAdminCheckIn(employeeName, time, isLate) {
    try {
      await notifee.displayNotification({
        title: isLate ? `🕐 Late Check-In — ${employeeName}` : `👤 ${employeeName} Checked In`,
        body:  isLate
          ? `${employeeName} arrived late at ${time}.`
          : `${employeeName} checked in at ${time}.`,
        android: { channelId: CHANNEL_ADMIN, smallIcon: 'ic_launcher', color: isLate ? '#D97706' : '#059669', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyAdminCheckIn error:', err);
    }
  }

  async notifyAdminCheckOut(employeeName, time) {
    try {
      await notifee.displayNotification({
        title: `🏁 ${employeeName} Checked Out`,
        body:  `${employeeName} left at ${time}.`,
        android: { channelId: CHANNEL_ADMIN, smallIcon: 'ic_launcher', color: '#2563EB', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyAdminCheckOut error:', err);
    }
  }

  async notifyAdminClientVisit(employeeName) {
    try {
      await notifee.displayNotification({
        title: `🏢 ${employeeName} — Client Visit`,
        body:  `${employeeName} has left the office for a client visit.`,
        android: { channelId: CHANNEL_ADMIN, smallIcon: 'ic_launcher', color: '#DC2626', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyAdminClientVisit error:', err);
    }
  }

  // ── Chat notifications ─────────────────────────────────────────────────────

  /**
   * Show a local system notification for an incoming chat message.
   * Call this when a new message arrives and the user is NOT viewing that chat.
   *
   * @param {string} senderName   — display name of the sender
   * @param {string} messageText  — the message text (truncated if long)
   * @param {string} conversationId — used to deduplicate notifications
   * @param {object} extra        — optional { isBroadcast }
   */
  async notifyChatMessage(senderName, messageText, conversationId, extra = {}) {
    try {
      const isBroadcast = !!extra.isBroadcast;
      const cleanSender = (senderName || 'New message').replace(/^[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]\s*/u, '');
      const title = isBroadcast ? `${cleanSender} — Announcement` : cleanSender;

      const trimmed = (messageText || '').trim();
      const body = !trimmed
        ? 'Sent a message'
        : trimmed.length > 140 ? trimmed.slice(0, 137) + '…' : trimmed;

      await notifee.displayNotification({
        id:    `chat_${conversationId}`,   // same ID per conv → replaces, no spam
        title,
        body,
        data: {
          type: 'chat',
          conversationId,
          isBroadcast: isBroadcast ? '1' : '0',
          senderName: cleanSender,
        },
        android: {
          channelId:        CHANNEL_CHAT,
          smallIcon:        'ic_launcher',
          largeIcon:        'ic_launcher',
          circularLargeIcon: true,
          color:            isBroadcast ? '#7C3AED' : '#2563EB',
          showTimestamp:    true,
          groupId:          'chat_messages',
          subText:          isBroadcast ? 'Announcement' : 'Message',
          style:            { type: AndroidStyle.BIGTEXT, text: body },
          pressAction: {
            id:           'open_chat',
            launchActivity: 'default',
          },
          importance:       AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyChatMessage error:', err);
    }
  }

  async notifyAdminLeaveRequest(employeeName, date) {
    try {
      await notifee.displayNotification({
        title: '📋 New Leave Request',
        body:  `${employeeName} requested leave for ${date}.`,
        android: { channelId: CHANNEL_ADMIN, smallIcon: 'ic_launcher', color: '#0284C7', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyAdminLeaveRequest error:', err);
    }
  }
}

export default new NotificationService();
