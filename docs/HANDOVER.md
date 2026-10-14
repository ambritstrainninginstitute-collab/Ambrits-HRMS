# Handover and Production Readiness Documentation

This document compiles the system architecture, configuration setup, security rules, and verification suite for the Ambrits Attendance application to ensure seamless handover and production readiness.

---

## 1. System Architecture

The application comprises three core tiers:

```mermaid
graph TD
    A[React Native Android App] -->|Firestore / RTDB| B[(Firebase Backend)]
    C[Web PWA Dashboard] -->|Firestore / Functions| B
    D[Biometric Hardware / Hikvision] -->|HTTP Webhook| E[Cloud Functions]
    E -->|Write records| B
```

- **React Native Mobile App (`/`)**: An Expo-managed Android application containing a custom native module for Bluetooth Low Energy (BLE) advertisement.
- **Web PWA Dashboard (`/web`)**: A high-performance, responsive React application built with Vite and designed for real-time admin team management and employee self-management (breaks, leaves, profile updates).
- **Backend Services (`/functions`)**: Cloud Functions for Firebase executing secure admin workflows and receiving biometric scans via a webhook.
- **Data Layers**: Firestore (primary user profiles and attendance records) + Realtime Database (broadcast presence states).

---

## 2. Gaps Addressed

1. **React Hook Order Violation in `LoginScreen.jsx`**: Corrected the initialization sequence so all React hook state initializers are evaluated unconditionally at the top of the function context.
2. **Content Security Policy (CSP) Updates**: Tuned the meta tag in `hrms-web/index.html` to white-list `wss://*.firebaseio.com` and `https://*.firebaseio.com` allowing real-time database WebSocket connections to establish successfully without blocking.
3. **Input Sanitization**: Applied `sanitizeInput` helper globally on admin-side and employee-side text entries to prevent cross-site scripting (XSS) injections into Firestore documents.
4. **Clean up Active Processes**: Stale background Vite daemons and active teamwork agents from older sessions have been systematically garbage-collected.

---

## 3. Configuration & Environment Secrets

### Web Environment (`hrms-web/.env`)
Create a file at `hrms-web/.env` with target Firebase Web App API credentials. Do not check this file into source control (pre-configured in `.gitignore`).

```ini
VITE_FIREBASE_API_KEY=YOUR_FIREBASE_WEB_API_KEY
VITE_FIREBASE_AUTH_DOMAIN=ambrits-attendance.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=ambrits-attendance
VITE_FIREBASE_STORAGE_BUCKET=ambrits-attendance.firebasestorage.app
VITE_FIREBASE_MESSAGING_SENDER_ID=847313092876
VITE_FIREBASE_APP_ID=YOUR_WEB_APP_ID
VITE_FIREBASE_DATABASE_URL=https://ambrits-attendance-default-rtdb.firebaseio.com
VITE_VAPID_KEY=YOUR_MESSAGING_VAPID_KEY
```

---

## 4. Run & Test Execution Guide

### Local Development Setup
1. **Root Dependencies**:
   ```bash
   npm install
   ```
2. **Web PWA Dashboard**:
   ```bash
   cd web
   npm install
   npm run dev -- --port 3000
   ```

### Running E2E Verification Suites
To execute the Playwright automated verification suite (covering all user screens, layout components, filters, and admin checkouts):

```bash
cd web
# Ensure Vite dev server is running on port 3000
npx playwright test --reporter=list
```

### Coverage Reports
To collect and inspect statement coverage files:
```bash
cd web
npx nyc report --reporter=html --report-dir=coverage
```

---

## 5. Deployment Guide

### Deployment Action Required (Terminal Command)
Before the edited employee email update flow is fully operational, the Cloud Function `updateEmployeeEmail` must be deployed using valid project credentials.

Run this command in an interactive terminal:

```bash
# 1. Navigate to the root directory
cd "C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App"

# 2. Re-authenticate Firebase CLI
firebase login --reauth

# 3. Deploy the Cloud Function
firebase deploy --only functions:updateEmployeeEmail
```

---

## 6. Security Audit Baseline

- **Firestore Security (`firestore.rules`)**: Setup restricts document access based on authenticated contexts. Employees are read/write limited strictly to their own user records and sub-collection attendance sheets, while only Admins maintain batch actions, logs, and global office settings.
- **Sensitive Configurations**: File inputs like `google-services.json`, `GoogleService-Info.plist`, `.env` files, and local deployment credentials are blacklisted from commits to ensure key privacy.
