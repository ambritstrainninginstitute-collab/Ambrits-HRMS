# Ambrits HRMS: cold-start context

Rewritten 2026-10-20 from 1,900 lines of session logs (kept in `docs/planning/archive/context_2026-09-15_FULL_LOG.md`).
Give this file to a new Claude session first. Everything here was checked against code/prod on 2026-10-20 unless marked **(unverified)**.
No secrets in this file, by design. Values live in `docs/Ambrits_HRMS_Credentials.docx` (gitignored, local only, 7 blanks still to fill).

---
## 0. Rules for the next Claude (the user's preferences, learned the hard way)

- Read `C:\Users\SHAZ\CLAUDE.md`: ponytail (laziest working solution), caveman (terse), loop-engineering (verify before "done").
- User reads little. Short answers. Plain words. Honest time estimates incl. re-runs. Opinion first when asked "what do you think", no edits until told.
- **Never paste/accept passwords in chat.** Secrets only via hidden prompt or `--data-file`. If one leaks: rotate at once (webhook secret leaked 10-14, rotated).
- **Deploy only on an explicit go** ("deploy" counts). **User pushes to GitHub** (agent cannot auth). Never push, never force-push.
- **Never deploy from `Attendance-App`** (see §2). Always from `hrms-ui-preview`.
- **Never fabricate data.** 2026-09-24 incident: seeded fake attendance shown to the client. Attendance comes only from Hikvision. Never say what the DB holds without querying. Mock data allowed only where the user chose it (ATS demo).
- **Never hide fields by default**, never assume "fix" = "delete", confirm destructive intent.
- Verify the bug report's premise before fixing (tester said grace 15m; real = 10m).
- Check what deploy actually did: `emulator pass != prod pass` (bit us twice, §8).
- Add new session notes to THIS file (CONTEXT.md). Another session once recreated `docs/planning/context_2026-09-15.md` and appended there; that path is now only the archive.
- Use PowerShell for npm/npx (bash shim broken). Tear down emulator/dev servers when done. Never run `shutdown`.
- Read-only prod checks work from the agent: reuse firebase-tools' stored login (`lib/auth.getAccessToken` + Firestore REST `runQuery`). Writes to prod = user decides.

---
## 1. Product and people

| | |
|---|---|
| Client | Ambrits Training Hub (renamed from "Training Institute" 10-14), IELTS/PTE coaching, Mehdipatnam, Hyderabad. Director/owner **Rasshad Ahmed** (signs letters). |
| Dev | Mohammed Shaz (git `mohammedshaz9`). Service company; client may later move to another developer, hence the handover cleanup. |
| Product | HRMS web app (React 18 + Vite PWA) at **hrms.ambrits.com** + `ambrits-attendance.web.app` (same deploy). |
| Backend | Firebase project `ambrits-attendance` (Firestore, Auth, RTDB, Storage, Functions Gen2 us-central1). AIMS = separate project `ambrits-training-hub`, read-only bridge. |
| Scale | 5 staff + owner. One office, one Hikvision device. Branches may come later. |

Staff (prod, checked 10-20): Habiba AMB-001 (machine #2), AL Hannan AMB-002 (#3), Safa Mahveen AMB-003 (#4), SYID AMB-004 (#5, Notice Period), Sabita AMB-005 (#6). Owner Rasshad Ahmed = EMP001 (added 10-16, Admin badge; lives in the login/attendance layer, not `hrms_employees` **(unverified)**).
Shifts/grace are per employee in `SettingsService.js DEFAULT_STAFF_SCHEDULES` (Habiba grace 10m; 15m only the no-schedule fallback). Do not use a global 15.
Two owner logins exist; each biometric ID maps to exactly one account.

---
## 2. Repo, folders, deploy (READ THIS, it caused a live incident)

Repo `github.com/mohammed-shaz9/Ambrits-HRMS`, branch `main`. Remote name `hrms`.
Work folder: `C:\Users\SHAZ\OneDrive\Desktop\attendance\hrms-ui-preview`, branch `ui/hrms-reskin`.

```
hrms-web/               LIVE product (was web/)         legacy-attendance-app/  RETIRED React Native app
functions/              LIVE, codebase "default"        biometric-sync/         LIVE Hikvision poller (office PC)
functions-alerts/       LIVE, codebase "alerts"         scripts/ tests/ docs/   tooling, rules tests, docs
firebase.json .firebaserc firestore.rules storage.rules database.rules.json firestore.indexes.json package.json  (shared, root)
docs/CONTEXT.md (this)  docs/HANDOVER.md BUILD_AND_DEPLOY.md ...  docs/planning/ (history + plans)  docs/pdf/
```
Root `package.json` serves emulator/rules tests AND the retired RN app (jest paths point into `legacy-attendance-app/`). RN CLI cannot run from the subfolder as-is (see its README).

**TRAP: `Attendance-App` is the SAME git repo** (main `.git` lives there; `hrms-ui-preview` is a linked worktree), on old branch `feature/hikvision-integration`, frozen before 10-14. Deploying from it publishes the OLD site (happened 10-14). It holds the only copies of: `AttendanceApp-release.apk`, `app.apk`, `GoogleService-Info.plist` (has keys), `Complete_Conversation_History.txt`. A `_READ-ME-FIRST-DO-NOT-USE.txt` sits there. Renaming it is safe only if followed by `git worktree repair`; deleting it destroys history. Rename needs VS Code closed (folder lock). Not done yet.

Parent `attendance\` folder also has loose numbered folders (01-handover ... 08-assets, device-tracking, intern-frontend, project-documentation, strix_runs). Not in git. `04-builds/` contains a keystore-credentials file in plain text: move it to the secure store.

Commands (from `hrms-ui-preview`):
```
Web:        cd hrms-web ; npm run build ; cd .. ; firebase deploy --only hosting
Alerts fn:  firebase deploy --only functions:alerts
Main fn:    firebase deploy --only functions:default:<name>[,functions:default:<name2>]   # NEVER bare "functions", never the webhook casually
Rules:      firebase deploy --only firestore:rules   (shared with prod: diff live vs repo first)
Push (USER): git push hrms ui/hrms-reskin:main      # "HEAD:main" once printed "Everything up-to-date" wrongly; the explicit branch worked
```
Production read: `HIKVISION_WEBHOOK_SECRET` now exists in Secret Manager (v3 active, v2 destroyed, v1 still enabled and unused) so default-codebase deploys no longer prompt for it.

---
## 3. Live state (checked 2026-10-20; see the 2026-10-21 update at the end of this section)

| Piece | Deployed | Note |
|---|---|---|
| Hosting | 2026-10-20 09:25Z (= 14:55 IST), includes `fc526f1` (interview evaluation) | **Loop fixes `d24d348`, `92aa1c8`, `1de124a` (below) are committed but NOT deployed.** |
| `sendHrMail`, `onApplicationSubmitted` (alerts) | 10-15 23:57 IST | **`1977d77` (10-18) adds `kind:'candidate_email'`, NOT deployed.** Impact small: ATS emails go as `kind:'letter'` (works); `candidate_email` is only the fallback if that throws `unknown-kind`. |
| `resetEmployeePassword`, `updateEmployeeEmail`, `requestPasswordReset` | 10-14 18:19Z, fixed | admin Set password verified working by the user |
| `hikvisionWebhook`, `emergencyMigrate` | **2026-09-03 (old code)** | live webhook has NO secret check; local code does (see §6) |
| GitHub `main` | `b6646ef` (10-16) | **23 commits unpushed** (10-16 -> 10-20: ATS password guard + stage emails, interview evaluation, official offer text, letterhead preview, Director signature, LTR input, holiday fix, team/performance removal, 3 loop-fix commits, 2 context rewrites). |

Tests 2026-10-20 (after the loop fixes): web vitest **70 files / 766 pass**, build OK. `cd functions-alerts && node --test` (hrMail tests; count not re-read). Rules tests: `npm run test:rules` (root, needs emulator).
No Firestore/Storage rules changes since 10-14: nothing pending there. Firestore backups on: daily, 14 days + PITR.

**Update 2026-10-21 00:45 IST (supersedes the table above). All below is DEPLOYED (rules + hosting + functions:alerts) and committed; last commit `ac47320`. User must push: `git push hrms ui/hrms-reskin:main` (agent has no GitHub auth).**
- ATS stage password server-side: callables `verifyAtsStagePassword`/`setAtsStagePassword` (functions-alerts), salted hash in `hrms_secure/ats_password` (rules: no client access), 5 tries/15 min lockout, fails closed until set. **User still has to set the first password** (Recruitment > ATS settings > Stage Lock Password).
- functions-alerts: `FieldValue` now from `firebase-admin/firestore` everywhere (audit log + new-application alert were failing silently).
- Shared new-hire password `Employee@123`: removed, then **REVERTED on the user's order (client rule, do not remove again without asking)**. Webhook random-password change was reverted too.
- `emergencyMigrate` deleted from production (user approved).
- AIMS: salaries/expenses NO LONGER read from AIMS; salaries come only from HRMS (`hrms_employees.baseSalary`). AIMS is read only for counselor incentives + staff matching. AIMS login still in the bundle (workstream E, needs a service account).
- Payroll: Mark Paid opens a dialog (payment date, mode Cash/Bank/UPI/Cheque); payslip + archive show Paid on/mode. Loans: "Set loan" (total + repaid) on the payroll sheet, EMI capped at balance, recovered moves with Paid/undo. Overtime: Settings multiplier applied, **paid only on HR-entered hours** (biometric hours = suggestion only, never paid silently).
- ESS: payslip card shows only PAID (archived) payslips; unpaid new cycle shows "Payslip for <cycle> not generated yet... contact HR". Employee "Request correction" (adminAlerts `missed_checkout_reason`), HR approves in Attendance > Requests (creates the day if no punch). Employee can withdraw only PENDING leave; HR cancels approved leave (refund).
- Leave: half-day (0.5, First/Second half), carry-forward opening balance capped by Settings.
- Offboarding: Relieving stage sets employee `Relieved` + exit date (back one stage restores previous status), stage guards (assets pending / F&F unset), F&F modal (real resignation/LWD dates, encashment only under policy 'On Exit', PT = employee's own setting, no fixed 200); relieving/experience letters prefill LWD from the case.
- Rules added: `leaveRequests` owner may set status `Cancelled` on own pending only; `adminAlerts` employee may create own correction request only. Rules tests 162 pass; web vitest 82 files / 829 pass; functions-alerts 36 pass.
- **Firebase cost (measured 2026-10-20 via Cloud Monitoring):** ~₹0/month now. Reads 400-11k/day (free 50k). Sep 15-Oct 4 spike (up to 464k/day) was the adminAlerts full-read bug fixed in `52333e5`. Only one scheduled job (midnight auto-checkout), no minInstances. User wants cost under ₹100/month: never add schedules/minInstances without asking; suggest a ₹100 budget alert (not set yet).
- **Incidents:** (1) user ran `firestore:rules` from `Attendance-App` -> old rules live ~2 min; always deploy from `hrms-ui-preview` and diff live rules vs repo after. (2) Agent removed the shared password without asking: don't act on handover-plan items that change client rules without confirming.
- Rules tests: `npm run test:rules` now uses `--runInBand`; if you see exactly 116 failures, it is an emulator collision, rerun alone.
- 2026-10-21 10:10 IST: end-to-end scenario suite `hrms-web/tests/greybox/hr-gaps.cjs` (`node hr-gaps.cjs [1..7]`, emulator only) found + fixed: undo payment now deletes the archived payslip; Attendance > Requests approve/reject works (alerts had no status); negative OT hours floored at 0; half-day added to the employee leave page. Commit `30b2592`, hosting deployed.
- `Attendance-App` was RENAMED to `old-attendance-app` (user, 2026-10-21) and `git worktree repair` was run; hrms-ui-preview git works. Still never deploy from old-attendance-app.
- Still open: set ATS password, rotate leaked passwords (B), push, budget alert, payroll rollover check (A), AIMS service account (E), webhook secret on office PC before deploying `hikvisionWebhook`, admin-created logins via server (G).

---
## 4. Architecture essentials

- **Data layer:** `HrmsDataAdapter.js` (facade) -> `HrmsFirestoreAdapter.js` | `HrmsMockAdapter.js`. Add every function to **all three** or mock mode breaks.
- **Write guard:** `assertSafeWriteTarget()` allows `hrms_*`; forbids `users`, `attendance`, `config`, `expenses`, `reports`, `settings`.
- **Two employee sources:** `users` (login/attendance, canonical) and `hrms_employees` (HRMS override layer, wins on merge). They can drift.
- **No mock fallbacks** for real data. Empty state is honest.
- **Shared helpers, reuse:** `computeAttendanceState` (checkout wins), `getEmployeeIdentityTokens`, `isLateBeyondGrace`, `DataTable` (props `searchKeys`, `isLoading`), `letterLayout.js` (all PDFs; keep `IMG_COMPRESSION='FAST'` or PDFs hit 35 MB), `hrMailClient.js`, `applyChecks.js`.
- **Design system classes (real):** `hrms-mod-stack hrms-card hrms-grid-4 hrms-kpi-card hrms-badge hrms-btn-sm btn-pay/btn-undo/btn-print hrms-modal-overlay hrms-job-form-*`; mail dialog `hrms-mail-*`; login card `hrms-login-*`. Dead names (no CSS): `hrms-section hrms-dash-stats hrms-stat-card hrms-btn-primary/secondary`.
- **Collections:** `hrms_employees leaves/leaveRequests payroll candidates interviews helpdesk shifts departments onboarding offboarding documents letters expenses assets settings appraisals audit_log notifications job_postings application_answers application_files screening_sets form_events(planned)`. Legacy: `users attendance/{date}/records adminAlerts hikvisionLogs devices/main-device`.
- `hrms_appraisals` holds two shapes (salary hikes `type:'SALARY_APPRAISAL'` and reviews): filter by type.
- Case trap: never two files differing only by letter case (Windows resolved the wrong one, blanked a page).
- Settings docs: `hrms_settings/letterEmails` (letter email templates), `hrms_settings/ats_settings` (ATS stage templates + password).

---
## 5. Features built (by area)

**Recruitment/ATS:** form builder (Google-Forms look, Ribbon design), public apply page `/apply/<shortname|slug|id>` (honeypot, resilient submit, source tag `src/utm/fbclid` stored as `_source`), short links (HR-editable `slug`, built-in `trainer`/`counselor`), candidate board + List view + search, Delete permanently, past candidates, ratings, HR bell alert on new application (`onApplicationSubmitted`), duplicate-applicant detection + mandatory rejection reason (10-16), stage-transition emails with dynamic templates + password guard (10-18), interview evaluation modal 1-10 (10-20, not live), offer modal with live letterhead preview, official multi-document offer (Offer terms + Roles + Code of Conduct, word-for-word from client DOCX, Director signature + stamp; trainer vs counselor/admin branches) saved to `hrms_letters` and emailed as PDF (10-19/20).
**Letters:** 9+ types + Blank, PDF via jsPDF on letterhead, email dialog (To/Subject/Message, `{name} {letter} {company}`), per-type editable template, status Draft/Sent by email/Sent manually. Signatory = Rasshad Ahmed, Director (no "Authorized Signatory").
**HR mail:** `sendHrMail` callable (functions-alerts) over Hostinger SMTP as `hr@ambrits.com`; sent mail is appended to the Hostinger Sent folder via IMAP (10-15, no BCC). Admin-only. Audit in `hrms_audit_log`. Never downloads a fallback file.
**Assets:** register (item, category, custodian, notes), assign/transfer email with editable corporate template + live preview, delete (trash icon; confirm).
**Employees/auth (client rule 10-14: ONLY admin creates/changes logins):** Add Employee always creates the login (login email + admin password + biometric machine number; duplicate machine number refused). Profile > "Login & password" card: Change login email, Set password. Login screen "Forgot password?" = "ask your admin"; `requestPasswordReset` refuses. **Login email `name@ambrits.com` has no mailbox. HR mail goes to "Personal email"**; `recipientEmail()` never returns an `@ambrits.com` address.
**Payroll:** formal payslip, payslip archive by month, 27th-day unused-leave pay (OFF by default), per-day wage calculator, appraisal grant/undo + history, incentives filter, owner separation from payroll (10-16).
**Attendance:** Hikvision-driven; admin manual punches; holidays no longer counted absent (10-17); `computeAttendanceState`.
**Leave:** dynamic admin custom leaves + full-page employee leave portal (10-16); apply-leave in ESS sidebar.
**Removed per client (10-15/16):** Team and Performance modules from navigation; ESS directory option; Goals tab.
**Branding:** client logo from PDF everywhere; favicon/app icons = full logo (`?v=2` cache bust); "Ambrits Training Hub" everywhere incl. WhatsApp link preview (og tags come from `hrms-web/scripts/hrms-html.cjs`, not the page body).
**Misc:** global LTR input normalization; reversible "corporate separation" engine (10-18).

---
## 6. Biometric (Hikvision) as it really works

`Hikvision device (LAN) -> biometric-sync/hikvision-sync-service.js (office PC, polls ISAPI every 5 min) -> hikvisionWebhook -> users.hikvisionId match -> attendance/{date}/records`.
- Match key = `users.hikvisionId` (machine number). **Unknown number = webhook auto-creates a login** (`name@ambrits.local`, shared default password, next AMB id), limited to 5/hour (extra scans dropped). 0 such logins today; all 5 staff correctly linked; 1 unmapped log of ~1000.
- **BUG for branches:** `hikvisionLogs.deviceSerial` stores the per-event sequence number (`acEvent.serialNo`), not the device identity. Cannot tell machines apart. Fix before a 2nd device.
- Webhook secret: local `functions/index.js` rejects requests without header `x-webhook-secret`. **Live webhook is the Sept version with no check.** On the day the webhook is deployed, set the SAME value on the sync PC (env `HIKVISION_WEBHOOK_SECRET`) or every punch 401s. Value: `firebase functions:secrets:access HIKVISION_WEBHOOK_SECRET | Set-Clipboard`.
- **Planned, NOT built (user said earlier "do it", never approved the webhook change):** stop auto-creating logins; store unknown scans as unmapped (nothing dropped); HR "Unmapped biometric IDs" list with Map / Ignore / Unmap; link key = machine identity + number, several numbers per employee, one employee per number; back-fill mapped scans through the SAME code path as live scans; skip pre-joining dates; flag (don't change) Paid months; release number on exit; unique event id (device+number+time) for dedupe; machine registry in Settings so a new branch needs no code. Client answers: 1 machine now, branches "maybe later", all staff already mapped.

---
## 7. Open problems (priority order, the user's real pain)

1. **19 commits unpushed.** User runs the push. (An older context section wrongly claimed 4 of them were pushed.)
2. **Leaked passwords still in git history** (old shared/admin/test passwords in removed scripts and docs, the AIMS password, an earlier `.env`). Removing files did not erase them. **Rotate the real accounts.** Not done as far as known.
3. **ATS stage "password guard" is not security.** Default + master passwords are constants compiled into the public JS (`AtsEmailService.js MASTER_PASSWORDS`, `DEFAULT_ATS_PASSWORD`); the custom password is in localStorage + Firestore `hrms_settings/ats_settings`. Any visitor can read them. Treat as a speed-bump only, or move the check server-side (needs a decision from the user/client).
4. **AIMS login password is compiled into the public site** (`VITE_AIMS_*`). Make that account read-only at least; better: proxy through a Cloud Function.
5. **Deploy gaps:** `fc526f1` hosting, `1977d77` functions-alerts (§3). Ask the user for "deploy".
6. **Biometric mapping not built;** `deviceSerial` bug (§6).
7. **Test data in prod:** blank junk row in `hrms_employees` (checked 10-20, still there); test asset `AST-4012`; test letters; 4 ATS cards named "ZZ TEST - delete me" (status unknown). User deletes or approves a delete.
8. **Handover leftovers:** fill the 7 blanks in the credentials .docx; remove branches `UI_1`, `branch1`; local `main` is ~97 commits behind `hrms/main`; rename `Attendance-App` (+`git worktree repair`); move `04-builds` keystore credentials; decide fate of `legacy-attendance-app/`. The Android app and old web attendance app are NOT in use (user, 10-14).
9. Old Android app still has its own forgot-password that can email reset links; anyone knowing a login email can request one from Firebase directly (those addresses have no inbox, so harmless).
10. No rate limit / App Check / CAPTCHA on the apply form (honeypot only).
11. Meta lead tracking: manager ruled **out of scope** (10-15). Plan kept in `docs/planning/hiring_form_lead_tracking_plan.md`. Facts to repeat to the client: views can be counted but viewers cannot be named; Meta Lead Ads gives names only for the in-Facebook form; our own form already gives every submitted applicant.

---
## 7b. Loop review of the 10-15..10-20 work (2026-10-20): found, fixed, still open

Method: read the user's own sections (§36/§37 of the old log), then maker/checker loop: failing test -> fix -> build + full suite. Commits `d24d348`, `92aa1c8`, `1de124a`, all local, undeployed.
**Fixed (each with tests):**
1. Interview result -> candidate: `candidate.rating` is 1-5 stars but the raw 1-10 score was written into it (now `ceil(score/2)`, `interviewSync.js`); handler updated the screen before saving and swallowed errors (now saves first, throws so the modal stays open); Fail rejected silently, bypassing the mandatory reason (now opens the reject modal pre-filled); Pass could drag an Offer/Joined candidate back to Selected (rolling back a Joined one withdraws the employee). Dead `recordFeedback` removed.
2. Offer letter record saved as `status:'Issued'` BEFORE the email (unknown to HR Letters; counted a failed email as sent). Now built after sending via `offerLetterRecord.js` with the shared `statusPatch` ('Sent by email' + sentVia/sentAt/sentBy, else Draft); a failed save now warns HR.
3. Owner identity: ~6 hand-copied checks (`name.includes('rashad')`, any `role==='admin'`) merged a namesake like "Rashad Khan" into the Director record (name, email, role admin, biometric 1, owner uid) and a "final safeguard" deleted namesake rows. Now `isOwnerAccount` / `keepSingleOwner` / `OWNER` in `hrmsAccountUtils.js` (exact employee id, email, uid or exact full name). Both owner logins verified in prod: `EMP001` and `EMP001-ALT`.
4. Separation: "On Notice Period" set `Separated` at once; no date logic; only EmployeeDatabase knew `Separated/Absconded`, while 17 other places (attendance roster, HR dashboard, HR Reports headcounts, staff lists, leave, org, shifts, team, grace) only skipped `Relieved`. Now `isSeparatedEmployee` is effective-dated, `isInactiveEmployee` is the one filter, notice keeps status `Notice Period`.
5. `functions-alerts`: candidate mail no longer forwards caller-supplied `html` (sent from the company mailbox). Not deployed (see §3).
6. EmployeeSeparationModal ran hooks after an early return (Rules of Hooks).

**Phases 2-4 (commit `ebf9f55` + cleanup, local, UNDEPLOYED as of 2026-10-20 16:40):**
- ATS/letters: letter salary is monthly (no >100000 annual guess); ApplyPage saves real `jobId` for slug links; `getInterviews` returns real data; pass/fail uses recorded outcome; Reopen clears rejection; email retry only on unknown-kind; offer modal no longer invents salary.
- Payroll (`payrollRules.js`): saved docs now belong to a cycle (`cycleEndDate` stamp). A new cycle drops per-cycle fields (copied to `previousCycle`). RISK: old Paid docs with no `paidDate` or paid before cycle end show Pending in the current cycle -> check against payslip archive before first payroll run. Also: HR incentive beats AIMS, LOP days computed, ESS net pay uses admin formula, leaves without employeeId are hidden.
- Identity: namesakes no longer merge (exact name/email only); notice/resigned effective-dated; `emergencyMigrate` export removed from functions (deploy may ask to delete the live function); CI runs rules + functions-alerts tests; new-hire password random (shared default still in bundle via `useSharedPasswordForNewHires.js`).
- Gates at commit: build ok, vitest 75 files / 798 pass, functions-alerts 25 pass, rules 154 pass. Production payroll data NOT inspected (read blocked by the permission classifier).
- Still open: payroll status filter for separated staff (needs rule), server-side ATS/AIMS password guards, move shared default password to server, rotate leaked old passwords, appraisal writes not cycle-stamped, some Phase 2 tests are source-text checks, reject-reason edit untested.

**Found, NOT changed (needs a user/client decision):**
- **Payroll has no status filter** (`HrmsFirestoreAdapter` ~line 909 filters only `isExcludedFromPayroll`): Relieved/Separated/Absconded staff still get payroll rows every month. Rule needed: pay through the separation month (final settlement), then stop.
- ATS stage password guard is client-side only (see §7 item 3). Candidate `email` is overwritten by the offer modal's recipient override (hurts duplicate detection by email).
- `EmployeeProfile.jsx` also returns before its hooks (same pattern; safe only because it is rendered conditionally).
- `index.css` forces `direction: ltr !important` on every input (deliberate; breaks right-to-left typing such as Urdu names).
- Owner display values (phone, uid, email) are still constants in code (`OWNER`); acceptable for now, ideally data.

---
## 8. Gotchas (do not re-derive)

- **Emulator != prod, twice:** (a) `verifyAdmin` crashed on cold start: `admin.apps.length` non-empty but default app missing in prod -> use `try { admin.app() } catch { admin.initializeApp() }`. (b) `admin.firestore.FieldValue` is undefined at runtime with firebase-admin 13 -> `require('firebase-admin/firestore').FieldValue`. Both made callables fail with bare `INTERNAL`. Read real errors from Cloud Logging (`logging.googleapis.com/v2/entries:list`), CLI logs truncate stacks.
- CSP `connect-src` must list new hosts in BOTH `hrms-web/index.html` and `firebase.json`. A blocked callable shows `INTERNAL`.
- Google rejects requests > 32 MB (PDF base64 mail). Guard tests: `letterPdfSize`, `cspFunctions`.
- Functions emulator: needs Java 21 (`C:\Users\SHAZ\.jdks\jdk-21.0.11+10`, default 17 fails), and a gitignored `functions/.secret.local` with `HIKVISION_WEBHOOK_SECRET=emulator-only` (delete after). `firebase emulators:start --only auth,firestore,functions --project demo-hrms`.
- Dev port fixed 3000 (Auth authorizes only it); stale PWA service worker causes fake `auth/wrong-password`: unregister SW + clear caches. Emulator wipes on exit -> re-seed. `npm run emulator:seed` writes TODAY's attendance: never before a client demo.
- Windows antivirus mail shield (Avast) breaks local SMTP TLS; production unaffected. WhatsApp caches link previews: append `?x=1` to re-fetch.
- jsPDF: RGBA PNG without compression = huge. `Select-String`/PowerShell quoting breaks on `$`; use here-strings. Bash `sleep` chains are blocked by the harness: use background + notification.
- `firebase functions:secrets:set` creates a new version each time; destroy leaked ones with `functions:secrets:destroy NAME@version --force`. A functions deploy validates the WHOLE codebase and demands every declared secret.
- Never name two files by letter case only. Bundle >1 MB warning is pre-existing.

---
## 9. Settled decisions (do not re-litigate)

- No staging Firebase project. Two environments: emulator and prod (look, don't touch). Never seed test data into prod.
- Careers intake writes Firestore directly under rules (no function); spam = honeypot (App Check later).
- Emulate Firestore + Auth + RTDB only; functions/webhook tested separately.
- Storage region asia-south1; Firestore backups on.
- Employee login = admin-created only; HR mail to personal email; client logo and "Training Hub" naming everywhere.
- Directly asked and declined/ruled out: Bitwarden/vault (user wants a plain Word register), lead tracking (manager).

---
## 10. Tests and how to run

- Web: `cd hrms-web ; npx vitest run` (68 files / 716). Add tests next to code (`__tests__`).
- Rules: `npm run test:rules` (root, emulator up). Alerts: `cd functions-alerts ; node --test`.
- Greybox suites (Playwright against emulator, `GREYBOX_URL=http://localhost:3000`, in `hrms-web/tests/greybox/*.cjs`): wage-calculator, appraisal-undo, form-ribbon-extra, apply-rules-load, apply-resilience, ats-scale, candidate-delete, plus older recruitment/payroll/leave suites. Poll, don't fixed-wait; connect Storage emulator on every handle.
- Emulator recipe: `npm run emulator` ; `npm run emulator:seed` ; `cd hrms-web ; npm run dev:emulator` ; stop with `npm run emulator:stop`. Test login `admin@ambrits.test` (fake, emulator only).

## 11. Where to look next

`README.md` (public overview, secrets table, gotchas) · `docs/HANDOVER.md` (older, attendance-era) · `docs/planning/` (plans, client change requests, form specs, schemas; paths in old notes predate the rename) · `docs/planning/archive/` (full old log) · `git log` for anything newer than 2026-10-20.

## 2026-10-22 handover pass
- ATS stage password set in prod hrms_secure/ats_password (hash of the agreed password; changeable in ATS settings). Not read back (classifier blocked) - verify by moving one stage.
- HR mail password: not in code; read from Secret Manager HR_MAIL_PASSWORD (functions-alerts/index.js). Nothing to remove.
- Payroll: Mark Paid / Undo are now ONE transaction (db.settlePayment / db.undoPayment): status + payslip + loan together, second click refused ("Already paid"). Money patches validated in adapter; Paid row of current cycle is locked (undo first). Text/negative amounts count as 0 in payrollBreakdown.
- Leave: overlap/bad-date/half-day-on-range validation (leaveLedger.validateLeaveRequest), withdrawn leave cannot be approved. Offboarding rule fixes.
- Rules: leave/expense/ticket creates can no longer forge another employee's id; adminAlerts allows employee `payslip_request` (id payslipreq_<emp>_<YYYY-MM>).
- Payslips: employee month list with "Request payslip"; admin sees requests + "Generate payslip for month" (PayslipGenerateForm).
- ATS email: idempotent per stage+candidate+recipient, invalid address = error, no silent generic-PDF fallback for Offer, Resend chip (FailedMailBar). Selected/Shortlisted still generic notice PDF (no official template exists).
- Gates: web 882, rules 172 (run via firebase emulators:exec --only firestore,database,storage), functions-alerts 36, build OK.
- Final pass 10-22: gates web 897, rules 172 (kill stale java before rerun: leftover emulator holds ports 8080/9000 and fails all tests), functions-alerts 36. Added render tests for PayslipArchive (request/generate) and half-day leave; fixed half-day 'Duration Breakdown' showing 1 day (now 0.5). Removed prod console.log that dumped payroll names.
- OPEN SECURITY (user decision): AIMS login (VITE_AIMS_AUTH_*) is inlined in the public bundle AND its password equals the HRMS admin account password; same password literal sits in tracked e2e/test/seed scripts and git history (remote hrms). Fix = rotate that admin password + give AIMS a read-only account. Not done (user skipped HR password rotation). The old ATS stage password is in git history (commit 1977d77): rotate via ATS settings if desired.
- Minor PII logs left: AuthContext.jsx:111 (login email), AimsExpensesPipeline.js:43, HikvisionAutoProvisioningService.js:251.
- Ponytail-review cleanups NOT applied (optional, post-handover): merge ESS branch of PayslipArchive, sendStageMail helper in RecruitmentModule, drop unused payslipReqId, it.each in attack tests.
- Deploy needed: firestore:rules + hosting. NOT browser-tested: payslip request UI, Resend chip wiring, half-day page.

## 2026-10-22/23 handover: AIMS link, secrets cleanup, payroll (READ THIS FIRST for AIMS work)
State on 2026-10-23: HRMS main = d6371d0 (GitHub mohammed-shaz9/Ambrits-HRMS), hosting + functions:alerts deployed and verified live.

### Secrets
- Git history rewritten 2026-10-22 (all 4 remote branches force-pushed): admin/AIMS password, ATS password, old 'Adm..' password -> `REDACTED*`. Local pre-scrub backup: C:\Users\SHAZ\hrms-git-backup-2026-10-22.git (contains passwords; delete). Other old clones (intern-frontend, interns) still have old history: re-clone, never push from them. GitHub cached views not purged (needs GitHub Support).
- No password in hrms-web/src or dist. Test/seed scripts read env: TEST_ADMIN_PASSWORD, HRMS_ADMIN_PASSWORD, ATS_PASSWORD, HRMS_ADMIN_CURRENT_PASSWORD (gitignored scripts fail fast if empty).
- AIMS's OWN code still hardcodes the admin password (AmbritsMain src/contexts/AuthContext.tsx SUPER_ADMIN_PASSWORD, ~20 scripts) -> public in AIMS bundle. Other developer's; client should change the password.
- Shared employee password Employee@123 untouched (client rule).

### HRMS <-> AIMS (ambrits-training-hub) — server side, no browser login, no password
- functions-alerts/aims.js + index.js: second Admin SDK app `initializeApp({projectId:'ambrits-training-hub'},'aims')`.
  - `aimsData` (callable, us-central1): admin-only (assertAdmin); returns {users, students, incentives(status Active|Pending)}; Timestamps -> ISO strings; 60s in-memory cache. Client AimsAdapter.js calls it (60s client cache) for staff merge, incentives, enrollment count.
  - `aimsSalarySync` (onDocumentWritten hrms_payslips/{id}, retry:false): payslip written with real paidDate -> upsert AIMS `expenses/hrms_salary_pay-<employeeId>_<YYYY-MM>` {title, category 'Salaries', amount, paymentMode, expenseDate=paidDate, description, createdBy 'hrms-functions', createdAt, source 'HRMS', employeeId, employeeName, monthKey, hrmsPayrollId, paidAt}; payslip deleted (Undo) -> AIMS doc deleted. Validation: real date, 0..1e9, names clipped, '/' or >1500-byte id skipped.
- Access = IAM, not password: `847313092876-compute@developer.gserviceaccount.com` has roles/datastore.user on project ambrits-training-hub (set in Console). Cloud Run service `aimsdata` set to "Allow public access" manually (first deploy build failed and skipped the invoker binding; callable still checks admin). If a redeploy breaks calls with "request was not authenticated", re-set that.
- Removed from client: AIMS Firebase client app/auth, VITE_AIMS_* usage, ConnectAimsBar, client-side AIMS writes, AuthContext AIMS handoff.
- Cost: IAM free; functions far under free tier; AIMS reads ~500 per payroll open (cached 60s), free tier 50k/day. Run `firebase functions:artifacts:setpolicy` once. Budget alert ₹150/project recommended (not set).

### Payroll
- Mark Paid/Undo atomic (settlePayment/undoPayment); paidAt (click time) stamped on payroll + payslip; double-click Paid/Undo guarded (payBusy before status branch).
- Cycle semantics (UNCHANGED, by design): payroll shows the FINISHED payable cycle = salaryDay last month .. salaryDay-1 this month (calcPayrollCycleWindow). On 23 Oct with salary day 19 -> 19 Sep–18 Oct. Admissions after the cycle end count next cycle.
- d6371d0: payroll sheet Incentives cell shows display-only "Running cycle <start> – <end> so far: ₹X (n admissions) · paid next cycle" (runningCycleIncentives; stripped from payslips).
- Verified live 23 Oct: aimsData returns 357 students; 13 admissions after 15 Oct (none on 16–18), all with counselorId.

### AIMS repo (other developer's): ambritstrainninginstitute-collab/AmbritsMain
- Our work only on branch `feature/hrms-salary-kpi` (local worktree C:\Users\SHAZ\OneDrive\Desktop\AmbritsMain-kpi), based on their main 210d93d. Commits: 7636eaa KPI card, 5ae7dbb history (replaced), 9e8d55b en-IN format, 8248148 month filter + employee search, d35e2b1 Expenses page super_admin+accountant only (route + sidebar). Hosting deployed FROM THIS BRANCH -> if they deploy from main without merging, the card disappears. PR: /pull/new/feature/hrms-salary-kpi.
- AIMS rules NOT changed: catch-all lets any staff read/write expenses (salary rows readable by counselors via Firestore SDK; page hidden). Bill Reminders 'Salaries' category visible to counselors with canViewBillsReminder.
- The other developer's uncommitted work in C:\Users\SHAZ\OneDrive\Desktop\AmbritsMain (attendance-filters branch) untouched.
- AIMS test suite: 4 pre-existing failures (pte-portal, accounting-phase8) unrelated.

### Gates (last run)
hrms-web vitest 905 pass, build OK; functions-alerts 43 pass + emulator test; AIMS KPI tests 12 pass + expenses-access test; browser E2E on emulators for HRMS payroll and AIMS card passed.

### 2026-10-23 edge-case review fixes (deployed: functions:alerts + hosting, pushed 333d443; AIMS 69faa90)
- b35a333 C1: `aimsData` returned whole AIMS docs incl. staff plain-text `password` (AIMS AddStaffModal stores it) + student idNumber/address/dob. Now server-side field whitelist (FIELDS in aims.js), incentives queried `status in [Active,Pending]`, callable limited to payroll admins (owner emails or users.role 'admin'; shared assertAdmin unchanged for other callables). AIMS owner should reset staff passwords; AIMS dev should stop storing them.
- 88a87f1 I1: aimsData failure no longer = silent ₹0 incentive. AIMS-linked rows (aimsUid match / counselor alias list / "counsel" in designation|role) show "incentives unknown" and Mark Paid is blocked until AIMS answers. Ceiling: a counselor matching none of those is not flagged -> add explicit employee flag if needed.
- 333d443 I2: "Save paid payslips to archive" creates only missing payslips, never overwrites a paid one; Mark Paid freezes customIncentive + loan EMI. After Undo the frozen incentive stays on the payroll doc (same as frozenBonus).
- 38b91aa I3: manual "Generate payslip" writes `source:'manual'`, aimsSalarySync skips manual payslips (create and delete); paid date has no default.
- AIMS 69faa90: card search no-match text, selected month kept after Undo, row shows "for <payroll month>".
- Still open (owners): AIMS rules let staff read/forge expenses; AIMS plain-text staff passwords; 12 minor review items (scratch review, not in repo); local unpushed commit 36dfd80 in Desktop\AmbritsMain attendance-filters = superseded first KPI attempt, never push/deploy from there.
- Gates: hrms-web vitest 915/915, build OK; functions-alerts 44 pass; AIMS card tests 18/18, build OK. Live verified: bundles match, aimsData unauthenticated -> 401 "Please sign in." (public invoker intact).

## 2026-10-31 sync (from Claude + Antigravity chats and read-only checks; no code changed)
Checked today: git, live site, certificate. Not checked: live Firestore rules, prod data.

### State
- `ui/hrms-reskin` HEAD = `fee1fe4` (10-24 17:01 IST: route isolation, emergency web punch, Firestore checkout; touches `firestore.rules`). **1 commit ahead of `hrms/main` (`18cb449`): not pushed.**
- Live bundle on both domains = `index-DKGJfJ_E.js`, Last-Modified 10-24 17:03 IST, so probably the `fee1fe4` build (inferred from timing). **Whether its `firestore.rules` change was deployed is unknown: diff live vs repo before relying on it.**
- `hrms-web/dist` = `index-jcA51FyU.js` (built 10-27 23:33 from uncommitted code). **Not live. Do not deploy it by accident; rebuild from a committed tree.**
- `old-attendance-app` is the OLD checkout (`feature/hikvision-integration`, b310c4a, 176 commits behind `hrms/main`). Its `HRMS_Planning/context_2026-09-15.md` has §36/§37 written 10-20; those paths say `hrms-web/`, so they describe this worktree's code. This file wins.

### Uncommitted in this worktree (Antigravity, 10-27): walk-in email
`AddCandidateModal`, `AtsEmailTemplatesModal`, `RecruitmentModule`, `candidateIntake`, `AtsEmailService`, the 3 adapters (`updateCandidate`), new `__tests__/walkInEmail.test.jsx`. Adds a "Send acknowledgment email" tick box and a `walkin` template. Not live (string absent from the live bundle). Tests not re-run in this sync.

### Incentive report (10-24)
User: AL Hannan's payroll still showed the old ~₹8,600 after his cycle ended; must restart from 0 on 19 Oct and work for future counselors too. That Claude chat died on an expired login, but `bd3e313` ("dynamic salary cycle rollover and refreshed counselor incentives") and `892fc8b` (tests) landed the same day and are on `hrms/main`. **Not confirmed by the user on the live payroll screen.**

### Change requests (10-27, pending management scope decision)
Source: Antigravity `brain/b0b8c02c.../HRMS_Change_Request_Document.md`. 13 items, ~16 working days: 1 candidate-reply notification; 2 offer letter format toolbar; 3 custom email per candidate; 4 "send email" tick box on stage move; 5 polite rejection email (never the internal reason); 6 auto emails at Applied + Screening; 7 early-leaving count; 8 Super Admin / Admin / Manager (Manager = ATS only); 9 Mark Paid: password + GPay proof or Cash + AIMS sync; 10 editable org chart; 11 DD/MM/YYYY everywhere; 12 pro-rata payslip on mid-month exit; 13 auto LOP for absent days.
Status: wait for the scope decision. Text search of the live bundle finds none of the labels for 4, 7, 8, 9, 12 (rough check only, labels may differ). Items 1-3, 5, 6, 10, 11, 13 not checked.

### SSL report (10-27)
Manager reported an expired certificate + "Page Not Found" on the home page. Not reproducing on 10-31: `hrms.ambrits.com` cert valid (Google Trust, to 2027-01-02); `ambrits.com` and `www` return 200 with the real title and verify OK. Cause not established.

### Tooling
OmniRoute 3.8.52 + 5 skills installed by the user 10-23. `omniroute configure claude` sends all Claude traffic through a third-party proxy; not run as far as known.

### 2026-10-31 build: requirements plan
Plan + decisions + status: `docs/planning/REQUIREMENTS_2026-10-31_PLAN.md` (13 items, groups G0-G5). G0 and G1 (roles: super admin / restricted_admin + moduleAccess, hiring-only manager) are built and tested, NOT deployed. Next: G2 hiring mail, G3 LOP + day-wise payslip, G4 Mark Paid, G5 screens. Rules tests run with `firebase emulators:exec --only firestore,database,storage --project demo-hrms "npx jest --config tests/jest.rules.config.js --runInBand --forceExit --testTimeout=60000"` (cold emulator times out at the default 5 s; a stale java on 8080 breaks it: `npm run emulator:stop`).

### 2026-11-01 six-team test audit (emulator and fake data, NOT deployed, NOT client sign-off)
All merged on `ui/hrms-reskin`. Monthly paid leave quota per employee (`monthlyPaidLeave`, per salary cycle, no carry-forward, default 1) replaces the running balance for absences. Browser stack: `firebase.e2e.json` recipe in the plan, vite on 3001 (`npx vite --mode emulator --port 3001 --strictPort`). Deploy and rollback: `docs/DEPLOY_RUNBOOK.md` (rules for firestore, database and storage, plus indexes).

Owner decided: employees keep one common password, no forced change.
Owner decisions open: (1) require verified owner email for admin; (2) who edits bank details; (3) staff-wide reads of attendance, onboarding, offboarding; (4) move common password out of the bundle (needs new callable and production secret); (5) yearly leave check vs monthly quota: `EmployeeLeavePage.jsx:215`; (6) joiner payslip shows LOP days with 0 absent; (7) typed LOP wording; (8) is a 0.5 quota allowed.
Open after the 2026-11-02 fixes: `EmployeeDetailScreen` (the only "Convert to Leave" button) is imported in `App.jsx:18` but has no route, so HR cannot reach absent-to-leave in the portal: decide whether to restore it. A forgotten checkout is still closed at 23:59 with those hours and flagged for HR: business policy, unchanged. Check-in location stays client-only by the owner's choice. Audit advisories left, all needing a major upgrade and not tried: moderate react-router, exceljs and firebase-admin 14; dev-only vite, vitest, jest, nyc, eslint. firebase-web's remaining advisory is grpc-js, which the browser bundle does not use.
Fixed 2026-11-02, emulator and fake data, NOT deployed: midnight job kept a real biometric checkout instead of overwriting it with 23:59 (it used to, proved by test; `functions/index.js` closeOpenRecord). nodemailer 10, firebase 12, zod 4.6.7, body-parser patched. Client error log (`clientErrors`, read-only list in Settings for super admin). Bare accounts lose RTDB group chats; messages editable per message by sender or admin only; `allocateEmployeeId` needs a super admin; password guesses counted in a transaction; CSP has no inline or eval script, and the meta copy in index.html is gone so `firebase.json` holds the one policy. Portal subtitle, true "salary cycle" wording (a cycle is 28 to 31 days, 26 is only the pay divisor), interview date and time not cut off at 1280. Candidate delete no longer closes the next popup HR opened.

Payroll reads: every HRMS page used to load payroll on mount, a whole cycle of everyone's attendance. Now rows load on the first screen that shows them (payroll, dashboards, reports); the read stops at the last cycle's end; a closed day comes from an IndexedDB copy (`services/payDayStore.js`) while its stamp in `config/attendanceChanges` matches. The `onAttendanceRecordWritten` trigger in functions-alerts moves the stamp on any write to a past day from any device, and copies expire after 7 days in case a trigger is lost. Before the trigger is deployed nothing is reused, so deploy order is safe. Payment: `attendanceChangedSince` re-reads that person's cycle from the server, about 31 reads, and refuses and refreshes the row if it differs (`pay-fresh` proves it, including a payroll-only login). Counted with `tests/greybox/read-count.cjs`: 50 staff, before 2,969 on every page open, after 2,251 first open, 236 reopened, 258 attendance page, 236 dashboard. 500 staff, before 24,102 cold and 1,602 warm (owner's baseline); after, reopened 2,036, indicative only, the same parts as 50 staff scaled by ten; cold NOT measured, the emulator did not finish that read in the counting window, about 22,000 by scaling. Estimate against the 50,000 free reads a day: at 500 staff about 24 reopens, or about 16 while the open cycle includes today and yesterday (1,000 more each), and each browser pays about 22,000 once a week and again after every sign-out, which clears the copies from a possibly shared PC; at 50 staff about 200 reopens. Not a cap: every other screen, every other user and the check-in flow share the same allowance.

Last run on this code: `npm run verify` passes (build, vitest 1400, functions 64 + 1 skipped, rules 470). Browser: careers-ats 29, past-candidates 16, walkin-candidates 75, payroll-status 13, manual-attendance 24, payroll 17, pay-undo-refresh 5, pay-and-sections 22, hiring-e2e 31, page-sweep 46, attendance 13, candidate-delete 16, pay-fresh 7, absent-to-leave 4, early-left 4, trainer-apply 16 (the real signed-out apply form with uploads), error-log 7, ui-1280 4, csp 15. Deploy needs `scripts/backfill_rtdb_users.cjs` first: group chats now need each person's RTDB entry (see the runbook; not run against production).
Unproven: live indexes, cache headers, backups and rollback, real Hostinger send, script execution in a browser, `functions/` callables live, the convertAbsentToLeave callable in a browser (rules-level test only: its codebase's triggers call FCM, so it stays off this stack).

### 2026-11-02 to 11-05: review fixes + 5 parallel audits (merged on `ui/hrms-reskin`, HEAD `b12d962`, NOT pushed or deployed)
How it ran: independent read-only review, then fixer branches `qa/reviewfix`, `qa/paymath`, `qa/biometric`, `qa/access`, `qa/hiring`, `qa/prodready`, merged via `qa/integrate`, fast-forwarded to main. All fixes test-first.
- Payroll reads: closed days cached in IndexedDB (`services/payDayStore.js`), reused only while `config/attendanceChanges` stamp matches (trigger `onAttendanceRecordWritten`, functions-alerts). Payment gate `attendanceChangedSince(rowId)` re-reads that person's attendance AND approved leave before paying; `payGateMessage` in payrollRules. 50 staff: 2,969 -> 2,251 first open, 236 reopen.
- Review fixes: gate keyed by row id (legacy docs no longer block pay); stale leave approval blocks pay; summary-only logins load payroll; CSP allows `https://www.gstatic.com/firebasejs/` (service worker) and our RTDB host (long-poll); in-flight pay read dropped on invalidate.
- Pay: leaver Saturday-before-Sunday cut; EMI capped at available net; dashboard/report net = sheet; automatic LOP capped at fixed salary; F&F final month uses the last cycle's attendance; web check-in + biometric on one day merged (`dayRecordOf`).
- Biometric (`functions/index.js`): poller eventType kept (next deploy would have dropped every punch); replayed/late scans no longer move checkout or overwrite HR times; same-name takeover, guessed numbers, UTC dates, night-shift checkout fixed; sync retries failed punches; leave day not flagged as forgot-checkout.
- Access: deleted login signed out; unmatched employee no longer sees a colleague's record; toggles apply without reload; error log strips passwords/JSON.
- Hiring: corrected email used; dd/mm/yyyy in mails; `{{ x }}` tokens filled; HR bell failure no longer stops applied mail; delete removes interviews; `a@b.com,` refused.
- Ready: build checks all 6 Firebase keys; Excel chunk reload; zod 4 messages; approvals start empty (no demo); biometric cards show last punch, not "Online"; part-period payslip row "Days Not Payable (part period)"; missing `/assets/*` returns 404 (rewrite `!/assets/**`, hosting emulator OK, live unverified, runbook step).
- Gates on `b12d962`: `npm run verify` pass (build, vitest 1492, functions-alerts 66 + 1 skipped, rules 470). Browser: full 35-suite rerun in progress 11-05 16:03 (`%TEMP%\final\regress2.txt`); careers-ats failed 2 checks on a cold stack, rerun pending.
- Open, owner decides: the 8 decisions above; yearly leave cards vs monthly quota; relieved staff scans still record; night staff false 23:59 alert; separated staff keep logins; Rejected skips stage password; upload-then-failed-save orphans files; offer copy stays in HR Letters; embed code blocked by `frame-ancestors`; F&F notice-pay policy.
- Deploy: follow `docs/DEPLOY_RUNBOOK.md`: indexes, RTDB backfill, rules, `functions:alerts`, named default functions (`processMidnightAutoCheckout`, `scheduledMidnightAutoCheckout`, `allocateEmployeeId`; hikvisionWebhook only with the sync secret), hosting; then the after-deploy checks.
- Saving limit: start a new chat per big task ("read docs/CONTEXT.md and continue"); don't poll long runs; max 2-3 parallel agents in separate worktrees; browser suites run one at a time.

### Still open
Push `fee1fe4`; commit or drop walk-in email; user confirms incentives on live payroll; scope decision on the 13 items; AIMS: merge `feature/hrms-salary-kpi`, reset staff passwords, stop plain-text storage; delete `Downloads\ambrits-attendance-firebase-adminsdk-*.json` and `C:\Users\SHAZ\hrms-git-backup-2026-10-22.git` if still present (not checked); ₹100-150 budget alert; webhook secret on the office PC before any `hikvisionWebhook` deploy; separated-staff payroll rule (partly touched by item 12).
