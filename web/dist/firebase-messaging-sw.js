/**
 * Firebase Cloud Messaging handler.
 *
 * This file is NOT registered as its own service worker.
 * It is loaded via importScripts() inside the Vite-generated sw.js so that
 * there is only ONE active service worker for scope /.
 *
 * Background push flow:
 *  1. FCM sends a push to the active service worker (sw.js)
 *  2. sw.js importScripts this file at startup, so onBackgroundMessage is registered
 *  3. This handler shows the system notification when the app is closed/killed
 */

importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey:            'AIzaSy8NCh-srEPeruNzhAqkz_IrxzsbcBgQuLI',
  authDomain:        'attendance-app-982d8.firebaseapp.com',
  projectId:         'attendance-app-982d8',
  storageBucket:     'attendance-app-982d8.firebasestorage.app',
  messagingSenderId: '157352217728',
  appId:             '1:157352217728:web:8a45cc4da67c904bf6ea65',
  databaseURL:       'https://attendance-app-982d8-default-rtdb.firebaseio.com',
});

const messaging = firebase.messaging();

/**
 * Handle background messages (app closed or in background).
 * FCM would auto-show a notification from the "notification" field, but we
 * override here so we can attach custom data, actions, and correct tag.
 */
messaging.onBackgroundMessage((payload) => {
  const { title, body, icon } = payload.notification || {};
  // payload.data is the flat key→value map from the Cloud Function's data field
  const data = payload.data || {};

  const notificationTitle = title || 'Attendance App';
  const notificationOptions = {
    body:    body || '',
    icon:    icon || '/icons/icon-192.png',
    badge:   '/icons/badge-72.png',
    tag:     data.tag  || 'attendance-notification',
    data,                        // stored on the notification so notificationclick can read it
    actions: [],
    vibrate: [200, 100, 200],
  };

  if (data.type === 'leave_request') {
    notificationOptions.actions = [{ action: 'open', title: 'View Request' }];
  } else if (data.type === 'chat') {
    notificationOptions.actions = [{ action: 'open_chat', title: 'Open Chat' }];
  }

  return self.registration.showNotification(notificationTitle, notificationOptions);
});

/**
 * Handle notification click — open or focus the app and navigate.
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const data     = event.notification.data || {};
  const action   = event.action;
  let targetUrl  = data.url || '/';

  if (action === 'open_chat' && data.conversationId) {
    targetUrl = `/chat/${data.conversationId}`;
  } else if (data.type === 'leave_request') {
    targetUrl = '/requests';
  } else if (data.type === 'chat' && data.conversationId) {
    targetUrl = `/chat/${data.conversationId}`;
  }

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.postMessage({ type: 'NAVIGATE', url: targetUrl });
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow(targetUrl);
      }
    }),
  );
});
