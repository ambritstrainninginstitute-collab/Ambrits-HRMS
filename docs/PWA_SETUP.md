# Attendance App — PWA Setup Guide

## Overview

This guide explains how to configure and deploy the PWA (Progressive Web App) version
of the Attendance App. The PWA works on:

| Platform | Browser         | Push Notifications |
|----------|-----------------|-------------------|
| Android  | Chrome, Edge    | ✅ Full support — even when app is closed/killed |
| iOS 16.4+| Safari          | ✅ Supported when added to Home Screen |
| iOS < 16.4 | Safari        | ❌ Not supported |
| Desktop  | Chrome, Firefox | ✅ Full support |

---

## Q: Can Firebase Cloud Functions send notifications to Android when the app is killed?

**YES — absolutely.** Here is the exact flow:

```
Cloud Function triggered (e.g. Firestore write)
       ↓
Firebase Admin SDK → FCM servers
       ↓
FCM delivers to Android OS (Google Play Services)
       ↓
Android OS displays notification in system tray
       ↓
User taps → App opens
```

The app does NOT need to be running. FCM is a system-level push delivery channel,
not in-app code. The OS receives and shows the notification independently.

**Exception — aggressive OEM battery savers (Xiaomi, Samsung, OPPO, Huawei):**
Users may need to:
1. Settings → Apps → Attendance App → Battery → set to **Unrestricted**
2. Settings → Apps → Attendance App → **Auto-start → Enable**

---

## Step 1 — Create a Firebase Web App

1. Go to [Firebase Console](https://console.firebase.google.com)
2. Select project **attendance-app-982d8**
3. Click the **gear icon** → Project Settings
4. Scroll to **Your apps** → Click **Add app** → Choose **Web (</>)**
5. Enter app nickname: `Attendance PWA`
6. Click **Register app**
7. Copy the `firebaseConfig` object — you'll need the `appId`

---

## Step 2 — Get Your VAPID Key (for Web Push)

1. Firebase Console → Project Settings → **Cloud Messaging** tab
2. Scroll to **Web configuration** section
3. Under **Web Push certificates** click **Generate key pair**
4. Copy the key pair value

---

## Step 3 — Configure Environment Variables

```bash
cd web
cp .env.example .env
```

Edit `hrms-web/.env` and fill in:

```env
VITE_FIREBASE_APP_ID=1:157352217728:web:YOUR_WEB_APP_ID
VITE_VAPID_KEY=YOUR_VAPID_KEY
# (other values are already correct)
```

Also update the same values in `hrms-web/public/firebase-messaging-sw.js`:
```js
appId: 'YOUR_WEB_APP_ID',   // line 26
```

---

## Step 4 — Install dependencies and build the PWA

```bash
# Install web dependencies
cd web
npm install

# Build for production
npm run build

# Or run dev server
npm run dev
```

---

## Step 5 — Deploy Firebase Cloud Functions

```bash
# From project root
cd functions
npm install

# Deploy functions only
cd ..
firebase deploy --only functions
```

---

## Step 6 — Deploy the PWA to Firebase Hosting

```bash
# Build the web app first
cd web && npm run build && cd ..

# Deploy hosting + functions together
firebase deploy
```

Your PWA will be live at: `https://attendance-app-982d8.web.app`

---

## Step 7 — Enable Firestore Indexes for leaveRequests

Add to `firestore.indexes.json`:

```json
{
  "collectionGroup": "leaveRequests",
  "queryScope": "COLLECTION",
  "fields": [
    { "fieldPath": "userId",    "order": "ASCENDING" },
    { "fieldPath": "createdAt", "order": "DESCENDING" }
  ]
}
```

Then deploy: `firebase deploy --only firestore:indexes`

---

## How Push Notifications Work in This App

### Android (Chrome) — Background / Killed App
- Service worker: `firebase-messaging-sw.js` registered at `/`
- FCM delivers to the SW even when Chrome is closed
- `onBackgroundMessage` handler shows the system notification
- Works on standard Android without any user settings change

### iOS (Safari 16.4+) — Added to Home Screen
1. User opens the PWA in Safari
2. Taps **Share → Add to Home Screen**
3. Reopens from home screen (runs in standalone mode)
4. App requests notification permission
5. FCM token is saved to Firestore
6. Cloud Functions send to this token just like Android

### Notification Types Wired Up

| Trigger | Function | Recipients |
|---------|----------|-----------|
| Employee checks in | `onAttendanceCheckin` | All admins |
| Employee checks out | `onAttendanceCheckout` | All admins |
| New leave request | `onLeaveRequestCreated` | All admins |
| Leave approved/rejected | `onLeaveStatusChanged` | Employee |
| New chat message | `onNewChatMessage` | Recipient only |
| Admin alert created | `onAdminAlertCreated` | All admins |
| Manual broadcast | `sendPushNotification` (callable) | Target user or all |

---

## Directory Structure

```
Attendance-App/
├── hrms-web/                          ← PWA React app
│   ├── public/
│   │   ├── firebase-messaging-sw.js  ← FCM background handler
│   │   └── icons/                    ← Add icon-192.png, icon-512.png here
│   ├── src/
│   │   ├── config/firebase.js
│   │   ├── context/AuthContext.jsx
│   │   ├── services/
│   │   ├── screens/
│   │   └── components/
│   ├── .env.example
│   └── package.json
├── functions/                    ← Firebase Cloud Functions
│   ├── index.js                  ← All 7 notification functions
│   └── package.json
├── firebase.json                 ← Updated with hosting + functions
└── PWA_SETUP.md                  ← This file
```

---

## PWA Icons

Add the following icons to `hrms-web/public/icons/`:
- `icon-192.png` — 192×192 px (required)
- `icon-512.png` — 512×512 px (required)
- `badge-72.png`  — 72×72 px grayscale (used in notification badge)

You can generate them at [realfavicongenerator.net](https://realfavicongenerator.net).
