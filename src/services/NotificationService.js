/**
 * NotificationService — local system-bar notifications via @notifee/react-native
 * + FCM token saving via @react-native-firebase/messaging.
 *
 * Local notifications (notifee) appear in the Android notification bar and
 * iOS notification centre WITHOUT a backend server. They work in foreground,
 * background, and when the app is killed (for background / killed: the JS
 * event that triggers the notification must already be running, e.g. inside
 * a Firestore onSnapshot listener that keeps the app alive).
 *
 * Channel layout (Android):
 *   attendance  — check-in / check-out confirmations (employee)
 *   admin       — employee activity alerts (admin device)
 *   leave       — leave approval / rejection updates (employee)
 */

import notifee, { AndroidImportance, AndroidVisibility } from '@notifee/react-native';
import { messaging, firestore } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';

// ── Channel IDs ────────────────────────────────────────────────────────────────
const CHANNEL_ATTENDANCE = 'attendance';
const CHANNEL_ADMIN      = 'admin';
const CHANNEL_LEAVE      = 'leave';

class NotificationService {

  // ── Setup ──────────────────────────────────────────────────────────────────

  /**
   * Call once after the user logs in.
   * Creates Android notification channels, requests permission, saves FCM token.
   */
  async init(userId) {
    try {
      // Create Android channels (no-op on iOS / already-created channels)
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

      // Request notification permission (Android 13+ / iOS)
      const settings = await notifee.requestPermission();
      if (
        settings.authorizationStatus === 0 // DENIED
      ) {
        console.warn('[Notifee] Notification permission denied.');
      }

      // Save FCM token (used for future server-sent push if needed)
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

  // ── Employee notifications ─────────────────────────────────────────────────

  /**
   * Show a system-bar notification confirming successful check-in.
   * Called on the EMPLOYEE device after attendance is marked.
   */
  async notifyCheckIn(employeeName, time) {
    try {
      await notifee.displayNotification({
        title: '✅ Checked In',
        body:  `Welcome ${employeeName}! Attendance marked at ${time}.`,
        android: {
          channelId:   CHANNEL_ATTENDANCE,
          smallIcon:   'ic_launcher',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyCheckIn error:', err);
    }
  }

  /**
   * Show a system-bar notification confirming successful check-out.
   */
  async notifyCheckOut(employeeName, time) {
    try {
      await notifee.displayNotification({
        title: '🏁 Checked Out',
        body:  `Goodbye ${employeeName}! Checked out at ${time}.`,
        android: {
          channelId:   CHANNEL_ATTENDANCE,
          smallIcon:   'ic_launcher',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyCheckOut error:', err);
    }
  }

  /**
   * Notify employee their leave request was approved or rejected.
   */
  async notifyLeaveStatus(status, adminRemark) {
    try {
      const approved = status === 'approved';
      await notifee.displayNotification({
        title: approved ? '✅ Leave Approved' : '❌ Leave Not Approved',
        body:  adminRemark
          ? `Admin: "${adminRemark}"`
          : approved
            ? 'Your leave request has been approved.'
            : 'Your leave request was not approved.',
        android: {
          channelId:   CHANNEL_LEAVE,
          smallIcon:   'ic_launcher',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyLeaveStatus error:', err);
    }
  }

  /**
   * Notify employee they are now in overtime.
   */
  async notifyOvertime() {
    try {
      await notifee.displayNotification({
        title: '⏰ Overtime Started',
        body:  'You have completed your shift hours. Remember to check out when done.',
        android: {
          channelId:   CHANNEL_ATTENDANCE,
          smallIcon:   'ic_launcher',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyOvertime error:', err);
    }
  }

  // ── Admin notifications ────────────────────────────────────────────────────

  /**
   * Notify the ADMIN device that an employee has checked in.
   * Call this from the admin's Firestore real-time listener when a new record
   * appears — the notification fires on the admin's device locally.
   */
  async notifyAdminCheckIn(employeeName, time, isLate) {
    try {
      await notifee.displayNotification({
        title: isLate ? `🕐 Late Check-In — ${employeeName}` : `👤 ${employeeName} Checked In`,
        body:  isLate
          ? `${employeeName} arrived late at ${time}.`
          : `${employeeName} checked in at ${time}.`,
        android: {
          channelId:   CHANNEL_ADMIN,
          smallIcon:   'ic_launcher',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyAdminCheckIn error:', err);
    }
  }

  /**
   * Notify the ADMIN device that an employee has checked out.
   */
  async notifyAdminCheckOut(employeeName, time) {
    try {
      await notifee.displayNotification({
        title: `🏁 ${employeeName} Checked Out`,
        body:  `${employeeName} left at ${time}.`,
        android: {
          channelId:   CHANNEL_ADMIN,
          smallIcon:   'ic_launcher',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyAdminCheckOut error:', err);
    }
  }

  /**
   * Notify the ADMIN device of a new leave request.
   */
  async notifyAdminLeaveRequest(employeeName, date) {
    try {
      await notifee.displayNotification({
        title: `📋 New Leave Request`,
        body:  `${employeeName} requested leave for ${date}.`,
        android: {
          channelId:   CHANNEL_ADMIN,
          smallIcon:   'ic_launcher',
          pressAction: { id: 'default' },
          importance:  AndroidImportance.HIGH,
        },
      });
    } catch (err) {
      console.warn('[NotificationService] notifyAdminLeaveRequest error:', err);
    }
  }
}

export default new NotificationService();
