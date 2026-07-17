# BRIEFING — 2026-06-21T13:30:06+05:30

## Mission
Audit Attendance-App codebase for exposed secrets, .gitignore status, Firebase keys/configs, and security vulnerabilities.

## 🔒 My Identity
- Archetype: explorer
- Roles: security auditor, investigator
- Working directory: c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\.agents\teamwork_preview_explorer_m1_3\
- Original parent: 3049f07e-6498-46db-a896-3b6e8fe28fcc
- Milestone: Milestone 1: Security Audit & Secret Hardening

## 🔒 Key Constraints
- Read-only investigation — do NOT implement
- Do NOT write code or make changes
- Speak like smart caveman: 100% technical, 0% fluff/pleasantries

## Current Parent
- Conversation ID: 3049f07e-6498-46db-a896-3b6e8fe28fcc
- Updated: 2026-06-21T13:30:06+05:30

## Investigation State
- **Explored paths**:
  - `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\` root directory
  - `.gitignore`, `.env`, `web/.env`
  - `web/src/config/firebase.js`, `web/public/firebase-messaging-sw.js`
  - `src/context/AuthContext.js` (mobile)
  - `functions/index.js`, `functions/reset_admin_password.js`
  - `change_password.cjs`, `sync_irfan_zameer_admin.cjs` and other `.cjs` files
- **Key findings**:
  - Hardcoded credentials (`ambritstrainninginstitute@gmail.com` / `REDACTED****`) in multiple helper scripts.
  - Plaintext password storage in Firestore collection (`users`) during registration/sync in mobile app and `change_password.cjs`.
  - `accounts.json` with user auth hashes/salts untracked but not ignored in `.gitignore`.
  - Firebase API keys committed in configuration files (`GoogleService-Info.plist`, `android/app/google-services.json`) and fallback values.
  - Incomplete `.gitignore` rules (missing excludes for accounts.json, service accounts, and cjs scripts).
  - Outdated dependencies with 66 vulnerabilities in root, 35 in web, 19 in functions (1 critical).
- **Unexplored areas**: None. Milestone 1 audit complete.

## Key Decisions Made
- Performed detailed static analysis and package audits.

## Artifact Index
- c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\.agents\teamwork_preview_explorer_m1_3\handoff.md — Security Audit Report
