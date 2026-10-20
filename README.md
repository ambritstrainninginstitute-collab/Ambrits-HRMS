<div align="center">

<img src="hrms-web/public/ambrits_logo.png" alt="Ambrits Training Hub" width="220" />

# Ambrits HRMS

**Attendance, HR and recruitment platform for Ambrits Training Hub**

[![Live](https://img.shields.io/badge/live-hrms.ambrits.com-1f7a3f)](https://hrms.ambrits.com)
![React](https://img.shields.io/badge/React-18-61dafb)
![Vite](https://img.shields.io/badge/Vite-5-646cff)
![Firebase](https://img.shields.io/badge/Firebase-Firestore%20%7C%20Auth%20%7C%20Functions-ffca28)
![PWA](https://img.shields.io/badge/PWA-installable-5a0fc8)

[What it does](#what-it-does) · [Architecture](#architecture) · [Repo map](#repo-map) · [Run locally](#run-locally) · [Deploy](#deploy) · [Secrets](#secrets--accounts) · [Gotchas](#gotchas-read-before-you-change-things)

</div>

---

## What it does

One web app (installable as a PWA on phones) with two portals behind one login:

| Portal | Who | Main screens |
|---|---|---|
| **HR / Admin** | HR team, owners | Dashboard · Employees · Attendance · Leave · Payroll & payslips · Recruitment (ATS + public apply forms) · Onboarding / offboarding · HR letters (PDF + email) · Institute assets · Expenses · Helpdesk · Performance · Reports · Settings |
| **Employee (ESS)** | Every staff member | Punch in/out · My attendance · Leave requests · Payslips · Letters · Profile · Helpdesk |

Plus:
- **Public careers forms** (`/apply/...`): candidates apply without logging in; applications land in Recruitment.
- **Hikvision biometric** devices post punches to a Cloud Function webhook.
- **HR mail**: letters and asset notices are emailed from `hr@ambrits.com` (Hostinger SMTP) with the PDF attached.
- **Android app** (`/legacy-attendance-app`, React Native / Expo — retired): the original attendance app; the web PWA is now the main product.

## Architecture

```mermaid
flowchart LR
  subgraph Clients
    W[Web PWA<br/>React + Vite<br/>hrms.ambrits.com]
    A[Android app<br/>React Native]
    C[Careers site<br/>public apply forms]
  end
  H[Hikvision<br/>biometric devices]

  subgraph Firebase["Firebase project: ambrits-attendance"]
    AU[Auth]
    FS[(Firestore)]
    RT[(Realtime DB<br/>chat / presence)]
    ST[(Storage<br/>CVs, photos, docs)]
    F1[functions/<br/>codebase default]
    F2[functions-alerts/<br/>codebase alerts]
  end
  SMTP[Hostinger SMTP<br/>hr@ambrits.com]
  AIMS[(AIMS project<br/>ambrits-training-hub<br/>read-only)]

  W --> AU & FS & RT & ST
  A --> AU & FS & RT
  C --> FS & ST
  H -->|hikvisionWebhook| F1
  F1 --> FS
  W -->|sendHrMail| F2 --> SMTP
  W -.read only.-> AIMS
```

**Two Cloud Functions codebases** (both deployed to `us-central1`):

| Codebase | Folder | Functions |
|---|---|---|
| `default` | `functions/` | Hikvision webhook, attendance triggers, midnight auto-checkout, push notifications, chat sync, password reset, employee-ID allocation, admin helpers |
| `alerts` | `functions-alerts/` | `onApplicationSubmitted` (new-candidate alert), `sendHrMail` (letters + asset emails over SMTP) |

## Repo map

Top-level folders are grouped by **what is live** and **what is retired**:

| Folder | Status | What it is |
|---|---|---|
| `hrms-web/` | **LIVE** | The product. React 18 + Vite PWA served at hrms.ambrits.com |
| `functions/` | **LIVE** | Cloud Functions, codebase `default` (biometric webhook, attendance, push, admin) |
| `functions-alerts/` | **LIVE** | Cloud Functions, codebase `alerts` (HR mail over SMTP, candidate alerts) |
| `biometric-sync/` | **LIVE** | Bridge that polls the Hikvision device and posts scans to the webhook. Runs on an office PC, not on Firebase |
| `legacy-attendance-app/` | **RETIRED** | The original React Native / Expo Android app. Kept for reference; not built or shipped |
| `scripts/` | tooling | Emulator seeding, data migrations, one-off admin scripts |
| `tests/` | tooling | Firestore security-rules tests |
| `docs/` | docs | Guides, planning history, PDFs |

Repo root holds only what is shared by all of the above: the Firebase project config
(`firebase.json`, `.firebaserc`), the security rules, and the npm manifest used by the
tooling and the retired app.

```text
.
├── hrms-web/                     ← THE PRODUCT (React 18 + Vite PWA)
│   ├── src/
│   │   ├── modules/hrms/              all HRMS features
│   │   │   ├── HrmsAdminPortal.jsx    HR/admin shell + navigation
│   │   │   ├── HrmsEmployeePortal.jsx employee (ESS) shell
│   │   │   ├── components/<feature>/  one folder per module (payroll, letters, recruitment, …)
│   │   │   ├── services/              Firestore adapter, mail client, PDF helpers
│   │   │   ├── config/                HRMS defaults + runtime settings
│   │   │   └── README.md              module-level notes
│   │   ├── screens/ components/ context/ services/   shared UI + attendance screens
│   │   └── App.jsx                    routing: attendance, HRMS, public apply pages
│   ├── public/                        logos, letterhead, stamp, icons, manifest
│   ├── e2e/  tests/                   Playwright end-to-end tests
│   └── .env.example                   copy to .env (see Secrets)
│
├── functions/                    Cloud Functions, codebase "default"
├── functions-alerts/             Cloud Functions, codebase "alerts"
├── biometric-sync/               Hikvision → webhook bridge (runs on an office PC)
│
├── legacy-attendance-app/        RETIRED React Native app (see its README)
│   ├── src/  android/  plugins/
│   ├── app.json  metro.config.js  babel.config.js  eas.json  tsconfig.json
│   └── __tests__/  __e2e__/
│
├── firebase.json                 hosting, rules, functions, security headers (CSP)
├── .firebaserc                   Firebase project: ambrits-attendance
├── firestore.rules  storage.rules  database.rules.json  firestore.indexes.json
├── package.json                  shared tooling (emulator, rules tests) + legacy app manifest
├── scripts/                      seeding, emulator, migrations, one-off admin tools
├── tests/                        Firestore security-rules tests
└── docs/
    ├── HANDOVER.md  BUILD_AND_DEPLOY.md  DEVELOPER_WORKFLOW.md  …
    ├── planning/                 feature plans, change requests, form specs, schemas
    └── pdf/                      PRD, blueprints, architecture reports
```

**Where to start reading:** `hrms-web/src/App.jsx` → `hrms-web/src/modules/hrms/HrmsAdminPortal.jsx` → the feature folder you need under `components/`.

## Run locally

Requirements: **Node 22**, **Firebase CLI** (`npm i -g firebase-tools`), Java 17+ (only for emulators).

```bash
# 1. Install
cd web && npm install
cp .env.example .env            # fill values (see Secrets)

# 2a. Run against the local emulator (safe; fake data)
cd .. && npm run emulator        # terminal 1
npm run emulator:seed            # terminal 2, creates test accounts
cd web && npm run dev:emulator   # terminal 3 -> http://localhost:5173

# 2b. Or run against production data (careful: real employees)
cd web && npm run dev
```

### Tests

| Command (in `hrms-web/`) | What |
|---|---|
| `npm test` | Vitest unit + component tests |
| `npm run test:hrms-invariants` | HRMS domain rules (payroll, privileges) |
| `npm run test:e2e` | Playwright end-to-end (needs emulator) |
| `cd functions-alerts && npm test` | mail + alert function tests |
| `npm run test:rules` (root) | Firestore security-rules tests |

CI runs from `.github/workflows/ci.yml`.

## Deploy

All deploys target Firebase project **`ambrits-attendance`** (`firebase login` with an owner account first).

```bash
# Web app
cd web && npm run build && cd ..
firebase deploy --only hosting

# Security rules
firebase deploy --only firestore:rules,storage,database

# Mail + candidate alerts
firebase deploy --only functions:alerts

# Main functions: deploy ONE function at a time (see Gotchas)
firebase deploy --only functions:default:resetEmployeePassword
```

Users get the new version on the next page load (PWA service worker). Installed phones may need one refresh.

## Secrets & accounts

Nothing secret is stored in this repo. Ask the project owner for access.

| What | Where it lives | Notes |
|---|---|---|
| Firebase web config | `hrms-web/.env` (gitignored) | template: `hrms-web/.env.example` |
| AIMS read-only login | `hrms-web/.env` (`VITE_AIMS_*`) | separate Firebase project `ambrits-training-hub` |
| SMTP password for `hr@ambrits.com` | Secret Manager `HR_MAIL_PASSWORD` | change: `firebase functions:secrets:set HR_MAIL_PASSWORD`, then redeploy `functions:alerts` |
| Hikvision device secret | Secret Manager (used by `hikvisionWebhook`) | |
| `emergencyMigrate` reset password | `functions/.env` `MIGRATE_RESET_PASSWORD` | one-off admin migration; leave unset normally |
| Domain `hrms.ambrits.com`, mailbox | Hostinger (client account) | |
| GitHub, Firebase, Google Cloud | client's Google account owners | |

## Gotchas (read before you change things)

1. **Never run a bare `firebase deploy --only functions`.** The `default` codebase needs the Hikvision secret; a full deploy can break biometric punches. Deploy `functions:alerts` or single named functions.
2. **CSP lives in two places.** Any new external host (API, CDN, cloud function URL) must be added to **both** `hrms-web/index.html` (meta tag) **and** `firebase.json` (header), or the browser silently blocks it. `cspFunctions.test.js` guards the functions host.
3. **PDF size.** Letters use a full-page letterhead image; keep `IMG_COMPRESSION = 'FAST'` in `letterLayout.js`, or a letter grows to ~35 MB and email upload fails (`letterPdfSize.test.js` guards it).
4. **Firestore/Storage rules are shared with production.** Test rule changes in the emulator (`npm run test:rules`), then compare with the live rules before deploying.
5. **Payroll month keys** and the salary-cycle setting (27th-day switch) affect money; read `docs/planning/` notes before touching payroll.
6. **Biometric webhook secret.** The deployed `hikvisionWebhook` does **not** check a shared
   secret yet; the code in `functions/index.js` does. The day that version is deployed,
   `biometric-sync/hikvision-sync-service.js` must send `HIKVISION_WEBHOOK_SECRET` as an
   `x-webhook-secret` header, or **every punch is rejected with 401**. Configure both in the
   same sitting. Note that Firebase asks for this secret on *any* functions deploy, because it
   validates the whole codebase — that prompt alone is harmless.
7. **Two git worktrees exist.** This repo is checked out twice on the owner's PC. Only
   `hrms-ui-preview` is current; deploying from the other folder serves old code. See
   `_READ-ME-FIRST-DO-NOT-USE.txt` there.
8. **Local SMTP tests on Windows:** antivirus "Mail Shield" (e.g. Avast) breaks TLS to Hostinger; pause it or test from Cloud Functions.

## More docs

- [`docs/HANDOVER.md`](docs/HANDOVER.md): original handover notes (attendance app era)
- [`docs/BUILD_AND_DEPLOY.md`](docs/BUILD_AND_DEPLOY.md) · [`docs/DEVELOPER_WORKFLOW.md`](docs/DEVELOPER_WORKFLOW.md) · [`docs/TEST_INFRA.md`](docs/TEST_INFRA.md)
- [`docs/CONTEXT.md`](docs/CONTEXT.md): **start here.** Dense current-state brief (live vs undeployed, open problems, gotchas, decisions). Full old log: [`docs/planning/archive/`](docs/planning/archive/context_2026-09-15_FULL_LOG.md)
- [`docs/planning/DATABASE_STRUCTURE.md`](docs/planning/DATABASE_STRUCTURE.md): Firestore collections
- [`hrms-web/src/modules/hrms/README.md`](hrms-web/src/modules/hrms/README.md): HRMS module notes
