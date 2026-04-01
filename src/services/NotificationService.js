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
  TriggerType,
} from '@notifee/react-native';
import { messaging, firestore } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';

// ── Channel IDs ────────────────────────────────────────────────────────────────
const CHANNEL_ATTENDANCE = 'attendance';
const CHANNEL_ADMIN      = 'admin';
const CHANNEL_LEAVE      = 'leave';
const CHANNEL_CHAT       = 'chat';

// ── Stable notification IDs for cancellable scheduled alerts ─────────────────
// Using fixed IDs means re-scheduling replaces the previous alarm cleanly.
const NOTIF_ID_SHIFT_END_WARNING  = 'shift_end_warning';
const NOTIF_ID_SHIFT_END_DEADLINE = 'shift_end_deadline';

class NotificationService {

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

      const token = await messaging().getToken();
      if (token && userId) {
        await firestore()
          .collection(COLLECTIONS.USERS)
          .doc(userId)
          .update({ fcmToken: token });
      }
      messaging().onTokenRefresh(async (newToken) => {
        if (userId) {
          await firestore()
            .collection(COLLECTIONS.USERS)
            .doc(userId)
            .update({ fcmToken: newToken });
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

  /**
   * Immediate: employee did not confirm status after shift end — record was
   * auto-closed. Fires when the app is open at the 1-hour deadline.
   */
  async notifyNoCheckout() {
    try {
      await notifee.displayNotification({
        title: '⚠️ No Checkout Recorded',
        body:  'Your shift ended without a checkout or status confirmation. Your attendance has been marked as "No Checkout Recorded". Contact your admin if this is incorrect.',
        android: { channelId: CHANNEL_ATTENDANCE, smallIcon: 'ic_launcher', color: '#D97706', pressAction: { id: 'default' }, importance: AndroidImportance.HIGH },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyNoCheckout error:', err);
    }
  }

  // ── Employee SCHEDULED notifications (survive app kill via AlarmManager) ───

  /**
   * Schedule two trigger notifications:
   *
   *  1. At shiftEndMs — "Shift ended, update status to confirm overtime"
   *  2. At shiftEndMs + 3600000 — "No response, marked as no checkout"
   *
   * Uses Android AlarmManager (TriggerType.TIMESTAMP + allowWhileIdle: true).
   * Fires even when the app is completely killed. Replaces any previously
   * scheduled notifications with the same fixed IDs.
   *
   * @param {string} firstName     — employee's first name
   * @param {number} shiftEndMs    — Unix timestamp (ms) for shift end
   * @param {number} deadlineMs    — Unix timestamp (ms) for 1-hour deadline
   * @param {string} employeeId    — employee's Firestore doc ID
   * @param {string} dateKey       — attendance date key (YYYY-MM-DD)
   */
  async scheduleShiftEndWarning(firstName, shiftEndMs, deadlineMs, employeeId, dateKey) {
    try {
      // ── Warning at shift end ────────────────────────────────────────────
      await notifee.createTriggerNotification(
        {
          id:    NOTIF_ID_SHIFT_END_WARNING,
          title: '⏰ Shift Has Ended',
          body:  `${firstName}, your shift is over. Still in the office? Open the app and update your status within 1 hour to confirm you're working overtime. No response will mark you as "No Checkout Recorded".`,
          android: {
            channelId:   CHANNEL_ATTENDANCE,
            smallIcon:   'ic_launcher',
            importance:  AndroidImportance.HIGH,
            pressAction: { id: 'default' },
          },
          data: {
            action:     'shift_end_warning',
            employeeId: employeeId || '',
            dateKey:    dateKey || '',
          },
        },
        {
          type:         TriggerType.TIMESTAMP,
          timestamp:    shiftEndMs,
          alarmManager: { allowWhileIdle: true },
        },
      );

      // ── 1-hour deadline notification ────────────────────────────────────
      await notifee.createTriggerNotification(
        {
          id:    NOTIF_ID_SHIFT_END_DEADLINE,
          title: '⚠️ No Status Update — Marked as No Checkout',
          body:  'You didn\'t update your status after your shift ended. You\'ve been marked as "No Checkout Recorded". Contact your admin if this is incorrect.',
          android: {
            channelId:   CHANNEL_ATTENDANCE,
            smallIcon:   'ic_launcher',
            importance:  AndroidImportance.HIGH,
            pressAction: { id: 'default' },
          },
          data: {
            action:     'shift_end_deadline',
            employeeId: employeeId || '',
            dateKey:    dateKey || '',
          },
        },
        {
          type:         TriggerType.TIMESTAMP,
          timestamp:    deadlineMs,
          alarmManager: { allowWhileIdle: true },
        },
      );

      console.log('[NotificationService] Shift-end warnings scheduled:', {
        warning:  new Date(shiftEndMs).toLocaleTimeString(),
        deadline: new Date(deadlineMs).toLocaleTimeString(),
      });
    } catch (err) {
      console.warn('[NotificationService] scheduleShiftEndWarning error:', err);
    }
  }

  /**
   * Cancel both scheduled shift-end notifications.
   * Call this when the employee manually checks out before shift end.
   */
  async cancelShiftEndNotifications() {
    try {
      await notifee.cancelNotification(NOTIF_ID_SHIFT_END_WARNING);
      await notifee.cancelNotification(NOTIF_ID_SHIFT_END_DEADLINE);
    } catch (err) {
      console.warn('[NotificationService] cancelShiftEndNotifications error:', err);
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
   */
  async notifyChatMessage(senderName, messageText, conversationId) {
    try {
      const body = messageText.length > 80
        ? messageText.slice(0, 77) + '...'
        : messageText;
      await notifee.displayNotification({
        id:    `chat_${conversationId}`,   // same ID per conv → replaces, no spam
        title: `💬 ${senderName}`,
        body,
        android: {
          channelId:   CHANNEL_CHAT,
          smallIcon:   'ic_launcher',
          color:       '#2563EB',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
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
