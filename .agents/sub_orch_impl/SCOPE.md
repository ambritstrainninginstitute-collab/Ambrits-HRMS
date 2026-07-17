# Scope: Implementation Security & Production Build Verification

## Architecture
- Module boundaries: Android app (React Native/Expo), Web App (React PWA), Firestore Rules, Environment configs.
- Output files: production Android bundle (APK/AAB), production Web bundle (dist/build), audited firestore rules.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Security & Secret Hardening | Security scan, verify `.env` is not in git history/repo, find exposed secrets. | None | IN_PROGRESS |
| 2 | Firestore Rules & Bundles | Audit `firestore.rules`, verify compile bundles structure and size optimizations. | None | PLANNED |
| 3 | Production Build Verification | Compile Android with ProGuard, compile Web React App, verify builds succeed. | M1, M2 | PLANNED |
| 4 | E2E Integration | Poll for `TEST_READY.md`, execute and verify 100% of E2E tests pass. | M3 | PLANNED |

## Interface Contracts
- Config values must be loaded securely from process environment or EAS secrets.
- Firestore rules must block arbitrary read/write access to unauthorized users.
- Production Android bundle must compile with ProGuard enabled and produce an installable artifact.
- E2E tests execution must use the published E2E suite and pass successfully.
