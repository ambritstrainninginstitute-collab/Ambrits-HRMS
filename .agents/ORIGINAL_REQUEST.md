# Original User Request

## Initial Request — 2026-06-21T07:55:53Z

Secure and audit the React Native attendance app and its Web PWA dashboard to prepare them for final production releases.

Working directory: c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App
Integrity mode: benchmark

## Requirements

### R1. Security Auditing & Secret Hardening
Ensure .env files are not committed to Git. Confirm database security rules are deployed and validated. Inspect compile bundles for hardcoded sensitive admin codes or server credentials.

### R2. Mobile and Web Production Build Verification
Trigger clean release assemblies to verify that ProGuard rules do not strip critical classes (BLE/Firebase) and that the React Native app build completes successfully under signed configurations. Verify the Web PWA builds cleanly for server hosting.

## Acceptance Criteria

### Security Verification
- [ ] No .env files containing keystore credentials or Google Cloud keys are checked into the Git history.
- [ ] All 22 security rules integration tests pass on the final Firestore rules configuration.

### Production Readiness
- [ ] The command npm run build:android (or equivalent gradle task) compiles successfully with ProGuard enabled.
- [ ] The web dashboard builds via npm run build inside the web folder.
