# Deploy and rollback runbook

Project `ambrits-attendance`, Hosting site `ambrits-attendance`. Commands come from `firebase.json`, `.firebaserc`, `README.md`, `docs/CONTEXT.md` and firebase-tools 13.35.1.

**[UNVERIFIED]** means the repo cannot prove it: no one has run it against production during this review. Check it before relying on it.

## Before any deploy

1. Work from `hrms-ui-preview` only. The other checkout serves old code (README gotcha 7).
2. Run the checks:
   ```
   cd hrms-web
   npm run verify
   ```
   This needs Java for the emulators.
3. Confirm `hrms-web/.env` exists and holds the keys in `.env.example`. A build missing any of the six required Firebase keys fails, unless `CI=true`. `src/config/firebase.js` throws at load on the same six and the page stays blank, so never build production with `CI=true` and no env.
4. Record the current state for rollback:
   ```
   git rev-parse HEAD
   ```
   Note the live Hosting version in the console (Hosting > Release history).
5. Compare live rules with the repo (README gotcha 4). Rules are shared with production.

## Deploy, in this order

There is no `predeploy` in `firebase.json`. Hosting uploads whatever `hrms-web/dist` holds, so always build first.

```
# 1. Indexes: review the list first. Do not pass --force: live indexes missing from the file would be deleted.
firebase firestore:indexes --project ambrits-attendance
firebase deploy --only firestore:indexes --project ambrits-attendance
# Wait until every index shows Enabled in the console. Queries needing a building index fail until then.

# 2a. First deploy after 2026-11-01 only: group chats now need each person's RTDB users/{uid} entry. Dry run prints counts only and writes nothing; --write adds the missing entries and never touches an existing one, so a re-run is safe. Needs DATABASE_URL=https://ambrits-attendance-default-rtdb.firebaseio.com, admin credentials and functions/node_modules. It targets production unless GCLOUD_PROJECT says otherwise.
# [UNVERIFIED] Never run against production. `firebase functions:list` must show onUserCreatedSyncToRTDB and onUserSyncToRTDB, or anyone added later gets no entry.
node scripts/backfill_rtdb_users.cjs
node scripts/backfill_rtdb_users.cjs --write

# Payroll's closed-day copies (config/attendanceChanges, written by functions:alerts onAttendanceRecordWritten): deploy order is safe
# either way. With no stamps doc, or no "live" field, or a rule refusing the read, nothing is reused and payroll reads every day from
# the server as it did before. Copies begin after the trigger is deployed and sees its first attendance write.

# 2. Rules: all three targets exist in firebase.json
firebase deploy --only firestore:rules,storage,database --project ambrits-attendance

# 3. Functions: only what changed
firebase deploy --only functions:alerts --project ambrits-attendance
firebase deploy --only functions:default:<name> --project ambrits-attendance
# This release, by name: the midnight checkout fix and the employee ID guard do nothing until these three ship.
firebase deploy --only functions:default:processMidnightAutoCheckout,functions:default:scheduledMidnightAutoCheckout,functions:default:allocateEmployeeId --project ambrits-attendance

# 4. Web
cd hrms-web && npm run build && cd ..
firebase deploy --only hosting --project ambrits-attendance
```

**Never run a bare `firebase deploy` or `--only functions`.** It would also ship `hikvisionWebhook`. See "Biometric webhook" below.

## What each functions target ships

Read from `functions*/index.js`; check against the file before relying on it.

| Target | Functions | Secret |
|---|---|---|
| `functions:alerts` | `onApplicationSubmitted`, `sendHrMail` | `HR_MAIL_PASSWORD` |
| `functions:alerts` | `verifyAtsStagePassword`, `setAtsStagePassword`, `verifyPayrollPassword`, `setPayrollPassword`, `aimsData`, `aimsSalarySync`, `onAttendanceRecordWritten` | none declared with `defineSecret` |
| `functions:default:hikvisionWebhook` | Biometric punches | `HIKVISION_WEBHOOK_SECRET` |
| `functions:default:<name>` | All other exports in `functions/index.js`, including triggers and `scheduledMidnightAutoCheckout` | none declared with `defineSecret` |

Region is `us-central1`. The web CSP names that host, so a new region also needs the CSP header in `firebase.json` changed (the one policy; `index.html` no longer carries one).

## Secrets and env

| Item | Where | Set with |
|---|---|---|
| `HR_MAIL_PASSWORD` | Secret Manager | `firebase functions:secrets:set HR_MAIL_PASSWORD`, then redeploy `functions:alerts` |
| `HIKVISION_WEBHOOK_SECRET` | Secret Manager | Also needed by `biometric-sync/hikvision-sync-service.js` |
| `MIGRATE_RESET_PASSWORD` | `functions/.env` | One-off; leave unset |
| `VITE_FIREBASE_*`, `VITE_VAPID_KEY` | `hrms-web/.env` (gitignored) | Template: `hrms-web/.env.example` |
| `HR_MAIL_HOST`, `_PORT`, `_SECURE`, `_USER`, `_FROM`, `_REPLYTO`, `_IMAP_HOST`, `_IMAP_PORT` | Optional env for `functions-alerts` | Code has defaults |

README lists `VITE_AIMS_*`, but no app code reads them: AIMS goes through the `aimsData` callable. Leave them out.

## Biometric webhook

Per README gotcha 6, the deployed webhook may not check the shared secret, while the code does. **[UNVERIFIED]** whether that is still true. The day this version ships, the sync service must send `x-webhook-secret` in the same sitting, or every punch is rejected with 401.

## After deploy

1. Check the headers:
   ```
   curl -I https://hrms.ambrits.com/hrms
   curl -I https://hrms.ambrits.com/sw.js
   ```
   Both must show `no-cache`. Files under `/assets/` must show `immutable`. **[UNVERIFIED]** The local Hosting emulator returned no `Cache-Control` value, so the new header rules have been checked as config only.
2. Hosting rewrite check: `curl -I https://hrms.ambrits.com/some/route` must be 200 and `curl -I https://hrms.ambrits.com/assets/nope.js` must be 404. The catch-all rewrite source is `!/assets/**`; the local Hosting emulator accepts it, **[UNVERIFIED]** on live Hosting. If real routes return 404, set that rewrite source back to `**` in `firebase.json` and redeploy hosting.
3. Open `/hrms`, `/apply/<a job id>`, and an attendance Excel export. The last two load separate chunks.
4. Check the function logs for errors after the first scheduled auto-checkout:
   ```
   firebase functions:log --only scheduledMidnightAutoCheckout --project ambrits-attendance
   ```

## How users get new code

- `registerType: 'autoUpdate'` activates the new service worker on its own. An open tab keeps old code until reload, and an installed PWA may need one extra refresh.
- `/assets/*` is content-hashed. `sw.js`, the manifest and HTML routes are no-cache.
- SPA routes other than `/`, `/hrms` and `/apply` keep Hosting's default cache. The service worker serves them for returning users.
- If an open tab's lazy chunk has gone, `App.jsx` reloads once. A second failure shows the error boundary. The Excel export's own chunk does not reload: it tells the user to refresh.

## Rollback

| Part | Steps | Status |
|---|---|---|
| Hosting | Console > Hosting > Release history > Rollback on the noted version. CLI alternative: `firebase hosting:clone` exists in 13.35.1. | **[UNVERIFIED]** not exercised; firebase-tools 13.35.1 has no `hosting:rollback` command file |
| Rules | `git checkout <good sha> -- firestore.rules storage.rules database.rules.json`, then redeploy `firestore:rules,storage,database`. Console rules history also exists. | **[UNVERIFIED]** not exercised |
| Functions | Check out the good sha, redeploy the same named targets. There is no version pinning in the repo. | **[UNVERIFIED]** not exercised |
| Indexes | Extra indexes are harmless, so leave them. Never roll back with `--force`. | Code reading only |
| Data | Backups: see below. Payroll has no bulk undo; a paid row has its own Undo. | **[UNVERIFIED]** restore never rehearsed |

## Backups

`docs/CONTEXT.md` states Firestore backups are daily, kept 14 days, with PITR. **[UNVERIFIED]** The repo holds no config for this. Confirm with:
```
firebase firestore:backups:schedules:list --project ambrits-attendance
```
Check PITR in the console. RTDB and Storage backups are not documented anywhere in the repo.

## Known gaps

- **Monitoring:** browser errors go to `clientErrors`, read by a super admin in Settings; nobody is notified, someone must look. There is no alert policy, so a failed scheduled function alerts nobody.
- **CSP:** one policy, the `firebase.json` header, and `script-src` is `'self'` only. `style-src` still allows `'unsafe-inline'`. Checked in a browser against the local build only, so open the app after deploy and watch the console for blocked requests.
- **CSP, `firebase.json` still to change (code reading, not run in a browser):** the Careers "Embed Code" button gives an iframe for `/apply/...`, but `X-Frame-Options: DENY` and `frame-ancestors 'none'` cover every path, so it stays blank on the client's site; `/apply/**` needs its own headers naming that site. RTDB's long-polling fallback loads scripts from `*.firebaseio.com`, which `script-src` refuses, so chat fails on networks that block websockets.
- **Missing chunks return HTML (config reading, not exercised):** the `**` rewrite answers a removed `/assets/*` request with `index.html`, and the `/assets/**` rule marks that answer immutable for a year. After a Hosting rollback, a browser that saw the HTML keeps it for that URL. Excluding `/assets/**` from the rewrite fixes it.
- **CI:** `.github/workflows/ci.yml` tests but does not deploy. Deploys are manual.
- **Service worker precache:** every visitor downloads about 4.3 MB in the background, including exceljs and the HRMS code, even on `/apply`.
