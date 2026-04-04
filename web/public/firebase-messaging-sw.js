/**
 * Firebase Cloud Messaging Service Worker
 *
 * This file MUST live at the root of your domain (served from /public).
 * It handles background push notifications when the PWA is closed or in the
 * background — on both Android (Chrome) and iOS 16.4+ (Safari, added to home screen).
 *
 * HOW IT WORKS:
 *  1. FCM sends a push message to this service worker
 *  2. The service worker wakes up (even if the app is closed/killed on Android)
 *  3. It shows a system notification using self.registration.showNotification()
 *  4. User taps → service worker opens/focuses the app
 *
 * NOTE: Update the firebaseConfig values to match your Firebase project.
 * These MUST match the values in src/config/firebase.js.
 */

// Import Firebase scripts for the service worker environment
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey:            'AIzaSyBaawl25g9st1_yRRmspX8Kknx7qQSaH6M',
  authDomain:        'attendance-app-982d8.firebaseapp.com',
  projectId:         'attendance-app-982d8',
  storageBucket:     'attendance-app-982d8.firebasestorage.app',
  messagingSenderId: '157352217728',
  appId:             'REPLACE_WITH_WEB_APP_ID',   // ← set this after creating web app in Firebase console
  databaseURL:       'https://attendance-app-982d8-default-rtdb.firebaseio.com',
});

const messaging = firebase.messaging();

/**
 * Handle background messages.
 * This fires when a notification arrives and the app is NOT in the foreground.
 * FCM automatically shows the notification if the payload has a "notification"
 * field — but we override here to add custom actions / icons.
 */
messaging.onBackgroundMessage((payload) => {
  console.log('[FCM SW] Background message received:', payload);

  const { title, body, icon, data = {} } = payload.notification || {};
  const notificationTitle = title || 'Attendance App';
  const notificationOptions = {
    body:    body  || '',
    icon:    icon  || '/icons/icon-192.png',
    badge:   '/icons/badge-72.png',
    tag:     data.tag  || 'attendance-notification',
    data:    data,
    actions: [],
    vibrate: [200, 100, 200],
  };

  // Add contextual actions based on notification type
  if (data.type === 'leave_request') {
    notificationOptions.actions = [
      { action: 'open', title: 'View Request' },
    ];
  } else if (data.type === 'chat') {
    notificationOptions.actions = [
      { action: 'open_chat', title: 'Open Chat' },
    ];
  }

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

/**
 * Handle notification click — open the app or navigate to a specific screen.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data      = event.notification.data || {};
  const action    = event.action;
  let targetUrl   = '/';

  if (action === 'open_chat' && data.conversationId) {
    targetUrl = `/chat/${data.conversationId}`;
  } else if (data.type === 'leave_request') {
    targetUrl = '/requests';
  } else if (data.type === 'chat' && data.conversationId) {
    targetUrl = `/chat/${data.conversationId}`;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      // If the app is already open, focus it and navigate
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.postMessage({ type: 'NAVIGATE', url: targetUrl });
          return client.focus();
        }
      }
      // Otherwise open a new window
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    }),
  );
});

/**
 * Service worker install + activate — take control immediately
 */
self.addEventListener('install',  () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(clients.claim()));
