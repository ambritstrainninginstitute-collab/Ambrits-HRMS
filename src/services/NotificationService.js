/**
 * NotificationService — Firebase Cloud Messaging (FCM) integration.
 *
 * No external tool required — FCM is part of Firebase and works natively on
 * both Android (via google-services.json) and iOS (via APNs + GoogleService-Info.plist).
 *
 * On first launch the device FCM token is saved to Firestore under the user's profile.
 * The backend (or a Cloud Function) can use that token to send targeted push notifications.
 *
 * For now notifications are triggered client-side when attendance is marked —
 * in production you would move this logic to a Cloud Function for security.
 */

import { messaging, firestore } from '../config/firebase';
import { COLLECTIONS } from '../utils/constants';

class NotificationService {
  /**
   * Request notification permission and save the FCM token to Firestore.
   * Call this once after the user is authenticated.
   */
  async init(userId) {
    try {
      const authStatus = await messaging().hasPermission();
      const alreadyEnabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (!alreadyEnabled) {
        const newStatus = await messaging().requestPermission();
        const granted =
          newStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          newStatus === messaging.AuthorizationStatus.PROVISIONAL;
        if (!granted) {
          console.warn('[FCM] Notification permission denied.');
          return;
        }
      }

      const token = await messaging().getToken();
      if (token && userId) {
        await firestore()
          .collection(COLLECTIONS.USERS)
          .doc(userId)
          .update({ fcmToken: token });
        console.log('[FCM] Token saved:', token.slice(0, 20) + '…');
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
      console.error('[FCM] Init error:', err);
    }
  }

  /**
   * Listen for foreground messages (app is open).
   * Returns an unsubscribe function.
   */
  onForegroundMessage(handler) {
    return messaging().onMessage(async (remoteMessage) => {
      handler(remoteMessage);
    });
  }

  /**
   * Handle notification that opened the app from background/quit state.
   * Call this in your root component.
   */
  onNotificationOpenedApp(handler) {
    // Background state
    messaging().onNotificationOpenedApp(handler);
    // Quit state
    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) handler(remoteMessage);
      });
  }

  /**
   * Send a local-style notification payload to a specific FCM token.
   *
   * NOTE: In production, replace this with a server-side Cloud Function call.
   * Sending messages from a client using the Admin SDK is not recommended.
   * This helper is kept here as a placeholder / for testing only.
   */
  async sendToToken(fcmToken, title, body, data = {}) {
    // This would normally be a call to YOUR backend:
    // POST /api/notifications { fcmToken, title, body, data }
    console.log('[FCM] sendToToken (placeholder) —', title, '→', fcmToken?.slice(0, 15));
  }
}

export default new NotificationService();
