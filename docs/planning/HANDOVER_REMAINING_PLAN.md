# Handover: what is left, how to fix it, how to test it

Written 2026-10-20 after commit `ccfb85d` (pushed to `hrms` main; hosting and `functions:alerts` deployed).
Audience: the next engineer or AI agent. Goal: finish the last items so the project can be left alone.

HOW TO READ THIS FILE
- Facts marked VERIFIED were read from the code on 2026-10-20 (file and line given; lines drift, re-grep before editing).
- Anything marked VERIFY FIRST was not checked. Do not act on it until you have run the given command.
- Never write a real password into this file, a commit, a chat message or a test. Use environment variables, Secret Manager, or a prompt.

---------------------------------------------------------------------------------------------------

## 0. Ground rules (each one caused a real incident)

1. Work and deploy ONLY from `C:\Users\SHAZ\OneDrive\Desktop\attendance\hrms-ui-preview` (a linked git worktree, branch `ui/hrms-reskin`).
   The sibling folder `Attendance-App` holds the main `.git` and deploys the OLD site if you deploy from it.
2. Never run a bare `firebase deploy` or `firebase deploy --only functions`. Allowed forms:
   - `firebase deploy --only hosting` (after `cd hrms-web; npm run build; cd ..`)
   - `firebase deploy --only functions:alerts` (the `functions-alerts` codebase)
   - `firebase deploy --only functions:default:<exportName>` (one function of the `functions` codebase)
   - `firebase deploy --only firestore:rules` / `database` / `storage` (rules are shared with production: diff live vs repo first)
3. The user pushes to GitHub: `git push hrms ui/hrms-reskin:main`. (On 2026-10-20 the agent's push worked; do not assume it will.)
4. Production Firestore reads/writes by the agent were blocked by the permission classifier. Ask the user to run read-only checks, or to grant a rule.
5. Run slow suites once at the end. Run only the suites of the screens you touched while iterating.
6. Gates for every change, in order: (L1) `npm run build` in `hrms-web`; (L2) `npx vitest run`; (L3) domain test for the rule you changed.
7. Write the failing test FIRST, watch it fail, then fix.

---------------------------------------------------------------------------------------------------

## 1. State at handover

VERIFIED:
- Hosting live, built from `ccfb85d`. `functions:alerts` live (hrMail no longer forwards caller `html`).
- Firestore/RTDB/Storage rules hardened and live since the earlier deploy (commit `f21e2bb`).
- Test totals at last full run: build OK; vitest 75 files / 798 tests (plus 3 added later in `payrollRules.test.js`); `functions-alerts` `node --test` 25 pass; rules 154 pass (one earlier run exited 1 for an uncaptured reason, the rerun was clean).
- NOT deployed: removal of the `emergencyMigrate` export from `functions/index.js` (the old function is still live in `ambrits-attendance`).
- Payroll rows for staff separated before the current cycle are dropped (`separatedBeforeCycle` in `hrms-web/src/modules/hrms/services/payrollRules.js`, used in `HrmsFirestoreAdapter.js` `getPayrollRecords`).

NOT VERIFIED (never inspected):
- Production `hrms_payroll` contents versus the new cycle rollover (see Workstream A).
- GitHub Actions run of the new CI steps.

---------------------------------------------------------------------------------------------------

## 2. Work list, in priority order

| ID | Item | Owner | Effort | Blocks handover |
|----|------|-------|--------|-----------------|
| A  | Check live payroll docs against the cycle rollover | user (read) + agent (analysis) | 15 min | YES |
| B  | Rotate leaked passwords | user only | 30 min | YES |
| C  | ATS stage password: move check server-side | **DONE + DEPLOYED 2026-10-20** (rules, functions:alerts, hosting); user must set first password; uncommitted | deploy + user sets first password | security debt |
| D  | Shared new-hire password: move to server | agent | 45-60 min + deploy | security debt |
| E  | AIMS login credentials out of the browser bundle | agent + user (needs service account) | 90+ min | security debt |
| F  | Delete `emergencyMigrate` from production | user confirms, agent runs | 5 min | no |
| G  | Admin-created logins via server instead of public sign-up | agent | 90 min + deploy | hardening |
| H  | Weak/missing tests and CI first run | agent | 45 min | no |
| I  | Housekeeping (junk rows, folder rename, stray scripts) | user + agent | 30 min | no |

Do A and B first. C and D can be one change. E cannot start without the user.

---------------------------------------------------------------------------------------------------

## A. Payroll rollover check (before the next payroll run)

WHY: Phase 3 tied each payroll doc to a salary cycle (`cycleEndDate`). A doc with no stored cycle that is `Paid` now belongs to the
current cycle only if `paidDate` is after the current cycle end; otherwise it is treated as a previous cycle and shows Pending.
Old Paid docs with no `paidDate`, or paid before their cycle ended, will therefore show as Pending: risk of paying twice.

RULE LIVES IN: `hrms-web/src/modules/hrms/services/payrollRules.js` (`savedBelongsToCycle`, `savedForCycle`, `PER_CYCLE_FIELDS`).
First-write-of-new-cycle behaviour: `updatePayrollRecord` in `HrmsFirestoreAdapter.js` deletes old per-cycle fields and copies them to `previousCycle`.

COLLECTION: `hrms_payroll` (VERIFIED from the adapter's own log message "Failed to query hrms_payroll"; the adapter references it as `C.payroll`).
Fields used by the rule: `status`, `paidDate`, `cycleEndDate`, `cycleStartDate`.

STEPS (user runs, read-only, in Firebase console or with their own credentials):
1. List every doc in `hrms_payroll` with `status == 'Paid'`.
2. For each, record `paidDate` and `cycleEndDate`.
3. Flag: (a) `cycleEndDate` missing AND `paidDate` missing; (b) `cycleEndDate` missing AND `paidDate` earlier than the end of the cycle it paid.
4. Compare the flagged ones with the payslip archive. If they were paid, stamp them: set `cycleEndDate` to the real cycle end so they stay Paid for that cycle.
5. Only then let HR open the current cycle.

AGENT'S PART: if the user pastes the list (no passwords in it), compute which docs will flip to Pending using `savedBelongsToCycle`.
Add a one-off script under `scripts/` only if asked; do not run it against production without the user.

TEST (already exists): `hrms-web/src/modules/hrms/services/__tests__/payrollRules.test.js`.
Run: `cd hrms-web; npx vitest run src/modules/hrms/services/__tests__/payrollRules.test.js`

DONE WHEN: user confirms no Paid doc flipped wrongly, or every flagged doc has been stamped.

---------------------------------------------------------------------------------------------------

## B. Rotating leaked passwords (user action; agent may write the account checklist only)

WHAT LEAKED (VERIFIED by `git grep` at HEAD, names only, no values shown here):
Literal password strings still exist in tracked files at HEAD:
- `functions/index.js`
- `hrms-web/src/modules/hrms/services/AtsEmailService.js` (ATS default password and five master passwords, lines 8-9)
- `hrms-web/src/modules/hrms/components/recruitment/AtsEmailTemplatesModal.jsx`
- `hrms-web/src/modules/hrms/hooks/useSharedPasswordForNewHires.js` (the shared employee password constant)
- `hrms-web/tests/greybox/wfh.cjs`, `scripts/set_employee_passwords.cjs`
- tests: `AddEmployeeLogin.test.jsx`, `SeparationLifecycle.test.jsx`, `useSharedPasswordForNewHires.test.js`, `AtsEmailService.test.js`
- Git history: `git log --all -S<string>` found 3 commits touching the ATS default string. The repo is on GitHub, so treat all history values as public.

Because history cannot be cleaned safely once pushed, ROTATION IS THE FIX. Removing the strings from HEAD is only hygiene.

ACCOUNTS TO ROTATE (verify each exists before touching):
1. Every Firebase Auth employee account that still has the shared employee password (reset through the admin UI or the `resetEmployeePassword` callable; do it per person, not with a hardcoded value).
2. Admin / owner Firebase accounts if their passwords ever appeared in the old log (archived at `docs/planning/archive/context_2026-09-15_FULL_LOG.md`, already redacted; the unredacted values are in git history).
3. ATS stage password and the five master passwords (they become irrelevant once Workstream C removes them, but the old values are public).
4. AIMS login used by `VITE_AIMS_AUTH_EMAIL` / `VITE_AIMS_AUTH_PASSWORD`.
5. Hostinger mailbox `hr@ambrits.com` (secret `HR_MAIL_PASSWORD` in Secret Manager; rotate the mailbox, then `firebase functions:secrets:set HR_MAIL_PASSWORD` with a prompt, never on the command line).
6. Hikvision webhook secret: already rotated to v3 on 2026-10-20 (v2 destroyed, v1 enabled but unused). Disable v1 once the device config is confirmed to use v3.

PROCEDURE: change in the system first, then store the new value in the credentials register (the Word file kept outside git), never in the repo.

AFTER ROTATION (agent): remove the literals from HEAD as part of Workstreams C and D, and replace test literals with obvious dummies such as `test-only-password`.

CHECK THAT NOTHING NEW LEAKS: `git grep -n -I -E "password\s*[:=]\s*['\"][^'\"]{6,}" -- . ':!docs' ':!*.lock'` and review every hit.

DONE WHEN: user confirms every account above is rotated; `git grep` shows no real credential at HEAD.

---------------------------------------------------------------------------------------------------

## C. ATS stage password: server-side

CURRENT DESIGN (VERIFIED):
- `hrms-web/src/modules/hrms/services/AtsEmailService.js`
  - line 8: `DEFAULT_ATS_PASSWORD` constant.
  - line 9: `MASTER_PASSWORDS` array of five constants.
  - `verifyAtsPassword(entered, custom)` at ~line 104: true if equal to the custom password or any master password.
  - `getAtsSettings()` (~line 199) reads settings from `localStorage`; `saveAtsSettings()` writes `localStorage` AND Firestore `hrms_settings/ats_settings`; `initAtsSettingsSync()` copies the Firestore value back into `localStorage`.
- `hrms-web/src/modules/hrms/components/recruitment/AtsStagePasswordModal.jsx` lines ~20-23: compares the typed password to `settings.password` in the browser.
- `RecruitmentModule.jsx`: `pendingStageMove` state (~line 456), applied around lines 486-487, modal rendered around lines 1492-1497.
- `AtsEmailTemplatesModal.jsx` lines ~7, 38, 47, 89 let HR view and set the password in plain text.
- `firestore.rules`: `hrms_settings/{id}` is `allow read: if isAuthenticated()` and `allow write: if isAttendanceAdmin()` (VERIFIED). So the plain-text ATS password in `hrms_settings/ats_settings` is readable by every logged-in employee, in addition to being in the bundle.

WHY IT IS WEAK: the check runs in the browser; the answer is shipped to the browser; any staff member can read it from Firestore.

TARGET DESIGN (smallest change that is actually secure):
1. New callable `verifyAtsStagePassword` in `functions-alerts/index.js` (same codebase as `sendHrMail`, so the deploy command stays `functions:alerts`).
   - Reuse `assertAdmin(db, req.auth)` (defined at `functions-alerts/index.js` ~line 84).
   - Input: `{ password }`. Output: `{ ok: boolean }`. Never return or log the password.
   - Compare against a SALTED HASH stored in a doc that clients cannot read, e.g. `hrms_secure/ats_password` with fields `{ salt, hash, updatedAt }`. Use Node `crypto.scryptSync` and `crypto.timingSafeEqual`.
   - Add rate limiting: reuse the pattern in `functions/src/rateLimit.js` (VERIFY FIRST how it is used before copying; it lives in the other codebase).
2. New callable `setAtsStagePassword` (admin only): takes `{ newPassword }`, writes the new salted hash. Enforce a minimum length of 8.
3. Firestore rules: add a block for `hrms_secure/{id}` with `allow read, write: if false;` (only the Admin SDK in functions can touch it). Add rules tests proving a normal employee AND an admin client both fail to read it.
4. Client:
   - `AtsStagePasswordModal.jsx`: replace the local compare with `httpsCallable(functions, 'verifyAtsStagePassword')`; show "Incorrect authorization password" on `ok:false`; show a generic error on network failure (fail CLOSED: a failed call must never let the move through).
   - `AtsEmailService.js`: delete `DEFAULT_ATS_PASSWORD`, `MASTER_PASSWORDS`, `verifyAtsPassword`; stop storing `password` in `localStorage` and in `hrms_settings/ats_settings` (templates stay).
   - `AtsEmailTemplatesModal.jsx`: the password field becomes a "set new password" box that calls `setAtsStagePassword`; never displays an existing value.
5. One-time migration (user step): the user sets the first real password through the new box. Until then `verifyAtsStagePassword` must return `ok:false` for everything (fail closed), and the UI should say "Set an authorization password in ATS settings".
6. Delete the old `password` field from `hrms_settings/ats_settings` (user or one-off script) after deploy.

FILES TO TOUCH:
- `functions-alerts/index.js` (+ new `functions-alerts/atsPassword.js` for the hash logic, so it can be unit tested without Firebase)
- `functions-alerts/test/atsPassword.test.js` (new)
- `firestore.rules`, `tests/security-hardening.test.js` (new cases)
- `hrms-web/src/modules/hrms/services/AtsEmailService.js`
- `hrms-web/src/modules/hrms/components/recruitment/AtsStagePasswordModal.jsx`
- `hrms-web/src/modules/hrms/components/recruitment/AtsEmailTemplatesModal.jsx`
- tests: `hrms-web/src/modules/hrms/services/__tests__/AtsEmailService.test.js` and any recruitment tests that import `verifyAtsPassword` (find with `grep -rn "verifyAtsPassword\|DEFAULT_ATS_PASSWORD\|MASTER_PASSWORDS" hrms-web/src`).

TESTS TO WRITE FIRST:
- Unit (`node --test`): hash then verify returns true; wrong password false; empty false; same password gives different hashes (salt); timing-safe compare used; min length enforced; no password in any thrown error.
- Rules: employee client read/write of `hrms_secure/ats_password` fails; admin client read/write fails.
- Component: wrong password keeps the modal open and does not call `onSuccess`; callable rejection keeps it closed (fail closed); correct password calls `onSuccess` once.

HOW TO CATCH REGRESSIONS FAST: `grep -rn "verifyAtsPassword\|DEFAULT_ATS_PASSWORD\|MASTER_PASSWORDS\|settings.password" hrms-web/src` must return nothing outside tests that assert absence.

DEPLOY ORDER (important, otherwise HR is locked out of moving candidates):
1. Deploy rules (new `hrms_secure` block).
2. `firebase deploy --only functions:alerts`.
3. User sets the password through the new box.
4. Deploy hosting.
Rollback: redeploy the previous hosting release from the Firebase console; the callables are additive.

DONE WHEN: no password literal in the built bundle: `grep -c "<old default>" hrms-web/dist/assets/*.js` returns 0 (run it with the old value from the credentials register, not from this file).

---------------------------------------------------------------------------------------------------

## D. Shared new-hire password: server-side

CURRENT DESIGN (VERIFIED):
- `hrms-web/src/modules/hrms/hooks/useSharedPasswordForNewHires.js`
  - exports `SHARED_EMPLOYEE_PASSWORD` (constant in the bundle).
  - `applySharedPassword(uid)` calls the `resetEmployeePassword` callable with that constant, then sets `users/{uid}.sharedPasswordSet = true`.
  - The hook watches `users` where `autoProvisionedFromHikvision == true` and applies the shared password to each new biometric-created user once.
  - Used by `HrmsAdminPortal.jsx` (and referenced by tests `useSharedPasswordForNewHires.test.js`, `AddEmployeeLogin.test.jsx`, `SeparationLifecycle.test.jsx`).
- `functions/index.js` `resetEmployeePassword` (~line 1490), `requestPasswordReset` (~line 1543), `allocateEmployeeId` (~line 1635), `updateEmployeeEmail` (~line 1289).
- Phase 4 changed the Add Employee form: it now pre-fills a random 10-character password via `crypto.getRandomValues` (`EmployeeDatabase.jsx`). So manual hires are already safe; biometric auto-provisioned hires still get the shared constant.

CLIENT RULE (from the client, do not re-litigate): only an admin creates or changes logins. Employees do not choose passwords. Login email is `name@ambrits.com` (no mailbox); credentials mail goes to the personal email.

PROBLEM: the constant is public in the bundle, and every auto-provisioned employee has the same password.

TARGET DESIGN:
1. Stop applying a shared password at all. When the biometric function auto-provisions a user, generate a random password server-side and store NOTHING readable. Admin then uses the existing "send credentials" flow to set a real one.
   - The auto-provisioning code is in `functions/index.js` `hikvisionWebhook` (starts ~line 959; VERIFY FIRST where `autoProvisionedFromHikvision` is set with `grep -n autoProvisionedFromHikvision functions/index.js`).
2. Delete `useSharedPasswordForNewHires.js`, its test, and its call in `HrmsAdminPortal.jsx` (find with `grep -rn useSharedPasswordForNewHires hrms-web/src`).
3. Show admin a list "New staff without a login password" (users with `autoProvisionedFromHikvision == true` and no `sharedPasswordSet`/`passwordIssuedAt`) with a "Send credentials" action that calls a NEW admin-only callable `issueCredentials` which: generates a random password with `crypto.randomBytes`, sets it via Admin SDK, emails it to the personal email through the existing `sendHrMail` path, writes an audit entry, and returns nothing secret to the browser.
   (If the user prefers the smaller step: keep the existing manual reset flow and only delete the hook. Ask.)

TESTS FIRST:
- Function unit test: `issueCredentials` rejects non-admins; never returns the password; password length >= 12 and from `crypto.randomBytes`.
- UI test: after the hook is removed, rendering `HrmsAdminPortal` does not call `resetEmployeePassword`.
- `grep -rn "SHARED_EMPLOYEE_PASSWORD" hrms-web/src` returns nothing.

DEPLOY: named default function only: `firebase deploy --only functions:default:issueCredentials` (and `functions:default:hikvisionWebhook` if you change it; the live webhook currently has NO secret check and local code requires header `x-webhook-secret`, so DO NOT redeploy `hikvisionWebhook` until the device config sends the secret; see Section 3). Then hosting.

DONE WHEN: no shared-password literal in the bundle; a freshly auto-provisioned test user cannot log in until an admin issues credentials.

---------------------------------------------------------------------------------------------------

## E. AIMS credentials in the browser

CURRENT DESIGN (VERIFIED): `hrms-web/src/modules/hrms/services/AimsAdapter.js`, function `ensureAimsAuth` (~lines 58-90) signs the browser into a SECOND Firebase project (AIMS) with `import.meta.env.VITE_AIMS_AUTH_EMAIL` and `VITE_AIMS_AUTH_PASSWORD`. Vite inlines `VITE_*` values at build time, so both values are in the public bundle. Env names are listed in `hrms-web/.env.example` lines 12-19.
It then reads AIMS `users` and `expenses` collections (`_getAimsStaffSalaries`, ~line 100+). That data includes salaries.

PROBLEM: anyone can read the bundle, sign into AIMS, and read salaries.

TARGET DESIGN: a callable in `functions-alerts` that reads AIMS with a SERVICE ACCOUNT held in Secret Manager, admin-only (`assertAdmin`), returning only what HRMS needs (name, email, salary fields, expense/incentive summary).
- USER INPUT NEEDED: a service-account key (or workload-identity grant) for the AIMS Firebase project. Do not ask for it in chat. Use `firebase functions:secrets:set AIMS_SERVICE_ACCOUNT` with a prompt or `--data-file`.
- Steps: add secret; add `getAimsStaffSalaries` and the other AIMS reads used by `AimsAdapter.js` (find them with `grep -n "getDocs\|getDoc\|collection(" hrms-web/src/modules/hrms/services/AimsAdapter.js`); replace client reads with `httpsCallable`; remove `ensureAimsAuth`, the `VITE_AIMS_AUTH_*` env names and the AIMS client config; rotate the AIMS login (Workstream B) afterwards.
- Tests: function test with a fake AIMS Firestore; non-admin rejected; client test that `AimsAdapter` no longer imports `signInWithEmailAndPassword`.
- If the user cannot provide a service account, the minimum mitigation is: restrict the AIMS Firestore rules so that the shared login can read only what HRMS needs, and rotate that login now. Say clearly that this is a mitigation, not a fix.

DONE WHEN: `grep -c "AIMS_AUTH" hrms-web/dist/assets/*.js` is 0 and AIMS data still loads for an admin.

---------------------------------------------------------------------------------------------------

## F. Remove `emergencyMigrate` from production

STATE: removed from `functions/index.js` in the repo; still deployed. VERIFY FIRST it is still deployed:
`firebase functions:list` (read-only) and look for `emergencyMigrate`.
STEP: `firebase deploy --only functions:default:emergencyMigrate` may prompt "delete function?" Answer yes ONLY after confirming with the user, since deletion is irreversible (code is in git).
ALTERNATIVE: `firebase functions:delete emergencyMigrate --region <its region>` (check the region from the list output).
DONE WHEN: it is absent from `firebase functions:list`.

---------------------------------------------------------------------------------------------------

## G. Admin-created logins without public sign-up (hardening, optional)

CURRENT (VERIFIED): `hrms-web/src/context/AuthContext.jsx` `adminCreateUser` (~line 260) calls the Identity Toolkit REST `accounts:signUp` (~line 274) with the public API key. Used by `EmployeeDatabase.jsx` (~line 157) and `EmployeeManagementScreen.jsx`.
So Firebase Auth public sign-up must stay ENABLED. The new rules mean a self sign-up can neither create a `users` doc nor read data, but unused accounts can accumulate.
TARGET: an admin-only callable `createEmployeeLogin` using the Admin SDK `createUser`, writing the `users/{uid}` doc in the same call; then disable public sign-up in the Firebase console (Authentication > Settings > User actions).
ORDER: deploy callable -> switch both callers -> test in emulator -> deploy hosting -> user disables sign-up. Disabling first breaks Add Employee.
TESTS: callable rejects non-admin; duplicate email returns a clear error; created user has `role` and `employeeId` set; AddEmployeeLogin.test.jsx updated to mock the callable.

---------------------------------------------------------------------------------------------------

## H. Test debt and CI

1. `hrms-web/src/modules/hrms/components/recruitment/__tests__/atsPhase2Fixes.test.jsx`: some tests only grep source text. Replace with behaviour tests (render the component, fire events).
2. No test for: rejection-reason edit (`editOnly: true` flow in `RecruitmentModule.jsx`) and TalentPool "Reopen" clearing `rejectionReason`/`rejectedAt`. Add both.
3. CI (`.github/workflows/ci.yml`): new steps never ran on GitHub. After the user pushes, open the Actions tab and fix any failure. Known: the existing e2e emulator step still uses project id `ambrits-attendance` (left unchanged); consider `demo-hrms`.
4. Known flaky: `payrollRules.test.js` failed once in a full run and passed alone. If it fails again, run it alone before assuming a bug, and look for timing/date dependence (`new Date()` without a fixed clock).
5. Offer modal overwrites the candidate's `email` with the recipient override (hurts duplicate detection). Fix: store the override on the letter record only.
6. `EmployeeProfile.jsx` returns before some hooks (safe only because it is conditionally rendered). Move hooks above the early return.
7. `index.css` forces `direction: ltr !important` on inputs (breaks right-to-left typing such as Urdu names). Needs a product decision.

---------------------------------------------------------------------------------------------------

## I. Housekeeping

- Delete the junk `hrms_employees` row and any test data (user confirms each).
- `functions/` contains dozens of ad-hoc local scripts (`set_all_passwords.cjs`, `list_all_employee_credentials.cjs`, `update_all_passwords.cjs`, `set_admin_pass.cjs`, ...). VERIFIED: the four named ones are NOT tracked (`git ls-files` returned 0 for them). VERIFY FIRST the rest with `git ls-files functions`. They are local files that may contain credentials: move them out of the repo folder and delete after rotation.
- Rename `Attendance-App` (the folder holding the main `.git`) and repair the worktree with `git worktree repair`; do it with the user, and re-verify `git worktree list` and a hosting dry run afterwards.
- Biometric mapping feature (employee <-> Hikvision id mapping UI) was discussed and NOT built.

---------------------------------------------------------------------------------------------------

## 3. Facts an agent will otherwise get wrong

- Two function codebases: `functions` (default) and `functions-alerts` (alerts). They deploy separately.
- Live `hikvisionWebhook` is the September code with NO secret check; the repo version requires header `x-webhook-secret`. Secret `HIKVISION_WEBHOOK_SECRET` v3 is active. Deploying the repo version without updating the device will make the biometric feed return errors.
- `assertAdmin` in `functions-alerts/index.js` hardcodes two Gmail addresses as admins in addition to `users/{uid}.role` admin or `canManageAttendance`. Keep that in mind when writing admin tests.
- Owner identity is matched ONLY by `EMP001`/`EMP001-ALT`, exact emails, UIDs or the exact full name (`OWNER`, `isOwnerAccount` in `hrmsAccountUtils.js`). Never reintroduce substring name matching.
- Separation is effective-dated (`isSeparatedEmployee(emp, today)`); "Notice Period" is still working until `separationDate`.
- Rules tests need Java 21: `C:\Users\SHAZ\.jdks\jdk-21.0.11+10`. Free emulator ports (8080, 9000, 9199, 4400, 4500) if a run reports them taken (`Get-NetTCPConnection`).
- In production, `admin.apps.length` is not a safe guard for `initializeApp` in Gen2 functions; use `try { admin.app() } catch { admin.initializeApp() }` (see `functions/src/authHelpers.js`).

---------------------------------------------------------------------------------------------------

## 4. Command reference (Windows, run from `hrms-ui-preview`)

Build and unit tests (PowerShell):
```
cd hrms-web
npm run build
npx vitest run
```
One file: `npx vitest run src/modules/hrms/services/__tests__/payrollRules.test.js`

functions-alerts tests: `cd functions-alerts; node --test`

Syntax check of default functions: `node --check functions/index.js`

Rules tests (needs Java 21 on PATH):
```
$env:JAVA_HOME="C:\Users\SHAZ\.jdks\jdk-21.0.11+10"; $env:Path="$env:JAVA_HOME\bin;$env:Path"
firebase emulators:exec --only firestore,database,storage --project demo-hrms "npm run test:rules"
```
Expected: 2 suites, 154 tests passing (more once you add cases).

Deploy: see Section 0 rule 2. Push (user): `git push hrms ui/hrms-reskin:main`.

---------------------------------------------------------------------------------------------------

## 5. Definition of done for the whole handover

1. A: no Paid payroll doc flips wrongly; B: all listed accounts rotated.
2. C, D, E: no credential literal in `hrms-web/dist/assets/*.js` (check with values from the credentials register).
3. F: `emergencyMigrate` gone from production.
4. Full gates green: build, vitest, functions-alerts tests, rules tests.
5. `docs/CONTEXT.md` updated (section 3 live state, section 7b results) and this file's table updated.
6. User has pushed; CI green on GitHub.
