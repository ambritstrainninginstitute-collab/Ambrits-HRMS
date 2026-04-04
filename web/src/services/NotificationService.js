/**
 * NotificationService (Web PWA)
 *
 * Handles:
 *  - Requesting browser notification permission
 *  - Getting + saving the FCM Web Push token to Firestore
 *  - Refreshing the token when it rotates
 *  - Registering the FCM service worker (firebase-messaging-sw.js)
 *  - Listening for foreground messages
 *
 * Background messages are handled entirely by firebase-messaging-sw.js.
 *
 * iOS notes:
 *  - Push notifications require iOS 16.4+ AND the PWA added to Home Screen.
 *  - Safari does not support FCM's JavaScript SDK — it uses the Web Push
 *    standard instead, which FCM supports via the same token flow.
 */

import { getToken, onMessage } from 'firebase/messaging';
import { doc, updateDoc } from 'firebase/firestore';
import { getMessagingInstance, firestore, VAPID_KEY } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';

class NotificationService {
  _foregroundUnsub = null;

  /**
   * Call once after the user logs in.
   * Registers the FCM service worker, requests permission, saves token.
   */
  async init(userId) {
    try {
      const messaging = await getMessagingInstance();
      if (!messaging) {
        console.info('[NotificationService] FCM not supported in this browser.');
        return;
      }

      // Register our dedicated FCM service worker (separate from Vite's SW)
      let swReg = null;
      try {
        swReg = await navigator.serviceWorker.register('/firebase-messaging-sw.js', {
          scope: '/',
        });
      } catch (swErr) {
        console.warn('[NotificationService] SW registration failed:', swErr);
        return;
      }

      // Request permission
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        console.warn('[NotificationService] Notification permission denied.');
        return;
      }

      // Get FCM token
      const token = await getToken(messaging, {
        vapidKey:        VAPID_KEY,
        serviceWorkerRegistration: swReg,
      });

      if (token && userId) {
        await this._saveToken(userId, token);
      }

      // Listen for foreground messages and show a custom toast/notification
      this._foregroundUnsub = onMessage(messaging, (payload) => {
        this._handleForegroundMessage(payload);
      });
    } catch (err) {
      console.warn('[NotificationService] init error:', err);
    }
  }

  async _saveToken(userId, token) {
    try {
      await updateDoc(doc(firestore, COLLECTIONS.USERS, userId), {
        fcmToken:    token,
        fcmPlatform: 'web',
      });
    } catch (err) {
      console.warn('[NotificationService] Failed to save FCM token:', err);
    }
  }

  /**
   * Show an in-app toast for foreground notifications.
   * Dispatches a custom DOM event that the UI layer can listen to.
   */
  _handleForegroundMessage(payload) {
    const { title, body } = payload.notification || {};
    const detail = { title: title || 'Attendance App', body: body || '', data: payload.data || {} };
    window.dispatchEvent(new CustomEvent('fcm-foreground-message', { detail }));
  }

  destroy() {
    if (this._foregroundUnsub) {
      this._foregroundUnsub();
      this._foregroundUnsub = null;
    }
  }
}

export default new NotificationService();
