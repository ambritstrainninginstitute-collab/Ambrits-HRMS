/**
 * NotificationService (Web PWA)
 *
 * Handles:
 *  - Requesting browser notification permission
 *  - Getting + saving the FCM Web Push token to Firestore
 *  - Listening for foreground messages (background is handled by sw.js via firebase-messaging-sw.js)
 *
 * Architecture note:
 *  There is only ONE service worker for scope / — the Vite-generated sw.js.
 *  That SW loads firebase-messaging-sw.js via importScripts(), which registers
 *  the onBackgroundMessage handler. We must NOT register firebase-messaging-sw.js
 *  as a separate service worker or the two SWs fight for scope / and background
 *  notifications break whenever sw.js wins the takeover race.
 */

import { getToken, deleteToken, onMessage } from 'firebase/messaging';
import { doc, updateDoc, setDoc, deleteDoc, collection, serverTimestamp } from 'firebase/firestore';
import { getMessagingInstance, firestore, VAPID_KEY } from '../config/firebase';
import { COLLECTIONS } from '../config/constants';

class NotificationService {
  _foregroundUnsub = null;
  _initialized     = false;

  /**
   * Call once after the user logs in.
   * Uses the already-registered Vite sw.js (which includes the FCM handler)
   * to obtain the push token. Safe to call multiple times — guards internally.
   */
  async init(userId) {
    if (this._initialized) return;
    this._initialized = true;

    try {
      const messaging = await getMessagingInstance();
      if (!messaging) {
        console.info('[NotificationService] FCM not supported in this browser.');
        return;
      }

      // Request permission
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') {
        console.warn('[NotificationService] Notification permission denied.');
        this._initialized = false; // allow retry if user later grants permission
        return;
      }

      // Use the Vite-managed sw.js registration — it already has the FCM handler
      // embedded via importScripts('/firebase-messaging-sw.js').
      // navigator.serviceWorker.ready resolves with the active registration.
      const swReg = await navigator.serviceWorker.ready;

      // Get FCM token
      const token = await getToken(messaging, {
        vapidKey:                  VAPID_KEY,
        serviceWorkerRegistration: swReg,
      });

      if (token && userId) {
        await this._saveToken(userId, token);
        this._token = token;
        this._userId = userId;
      }

      // Listen for foreground messages and dispatch a custom event for the UI
      this._foregroundUnsub = onMessage(messaging, (payload) => {
        this._handleForegroundMessage(payload);
      });
    } catch (err) {
      console.warn('[NotificationService] init error:', err);
      this._initialized = false; // allow retry on transient errors
    }
  }

  async _saveToken(userId, token) {
    try {
      // Save web token to subcollection — does NOT overwrite the mobile FCM token
      // in the main doc, so Android push continues to work when the app is killed.
      await setDoc(
        doc(collection(firestore, COLLECTIONS.USERS, userId, 'fcmTokens'), token),
        { token, platform: 'web', lastSeen: serverTimestamp() }
      );
      // Keep a reference field on the main doc for debugging, but leave fcmToken alone.
      await updateDoc(doc(firestore, COLLECTIONS.USERS, userId), {
        fcmTokenWeb: token,
      });
    } catch (err) {
      console.warn('[NotificationService] Failed to save FCM token:', err);
    }
  }

  _handleForegroundMessage(payload) {
    const { title, body } = payload.notification || {};
    const detail = { title: title || 'Attendance App', body: body || '', data: payload.data || {} };
    window.dispatchEvent(new CustomEvent('fcm-foreground-message', { detail }));
  }

  /**
   * Before sign-out: this phone stops getting the signed-out person's alerts, so the next person to sign in on a shared phone
   * never sees them. Best effort and capped at 3 s, so a slow network never holds up logging out.
   */
  async forget() {
    const { _token: token, _userId: userId } = this;
    this._token = this._userId = null;
    this.destroy();
    if (!token || !userId) return;
    const work = (async () => {
      await deleteDoc(doc(firestore, COLLECTIONS.USERS, userId, 'fcmTokens', token)).catch(() => {});
      const messaging = await getMessagingInstance();
      if (messaging) await deleteToken(messaging).catch(() => {});
    })();
    await Promise.race([work, new Promise((r) => setTimeout(r, 3000))]);
  }

  destroy() {
    if (this._foregroundUnsub) {
      this._foregroundUnsub();
      this._foregroundUnsub = null;
    }
    this._initialized = false;
  }
}

export default new NotificationService();
