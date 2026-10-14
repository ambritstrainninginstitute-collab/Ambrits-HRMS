# Project: Attendance App Production Readiness

## Architecture
- React Native Mobile App: Expo-managed with native android/ folder, Firebase SDKs (Auth, Firestore, Database, Messaging, Crashlytics), and BLE advertiser module.
- Web PWA: Vite-based React application in `hrms-web/` folder, interacting with Firestore and Firebase Auth.
- Backend: Firebase Cloud Functions in `functions/` folder.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | E2E Testing Track | Design and build comprehensive E2E test suite verifying security boundaries and production readiness (Tiers 1-4). Publish TEST_READY.md. | None | IN_PROGRESS (e9b8d326-1a95-4d50-bbae-458f3785a716) |
| 2 | R1 Security Audit & Secret Hardening | Scan codebase for sensitive secrets (credentials, keystores), verify no .env files are in Git history, audit Firestore security rules, ensure compile bundles are secure. | None | IN_PROGRESS (3049f07e-6498-46db-a896-3b6e8fe28fcc) |
| 3 | R2 Production Build Verification | Build mobile app with ProGuard enabled (`npm run build:android`), and web dashboard PWA (`npm run build` in web). | M2 | PLANNED |
| 4 | Final Integration & Victory Audit | Run full test suite, verify E2E results, and execute Forensic Auditor to attune to Victory condition. | M1, M2, M3 | PLANNED |

## Code Layout
- React Native Mobile App: `/`
- Android Native Folder: `/android`
- Web PWA: `/web`
- Cloud Functions: `/functions`
- Firebase Security Rules: `/firestore.rules` and `/database.rules.json`
- Tests: `/__tests__` and `/tests`

## Interface Contracts
### Mobile App ↔ Firestore / RTDB
- Real-time updates, access control enforced via `firestore.rules`.
- BLE Advertiser broadcasts unique client UUID.
