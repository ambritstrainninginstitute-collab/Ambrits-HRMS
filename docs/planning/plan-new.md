# Ambrits HRMS — Plan for the client's change requests (October 2026)

Status: PLAN ONLY. Nothing here is built. Written 2026-10-09 from a read-only review of the code in `hrms-ui-preview` (branch `ui/hrms-reskin`, hrms/main = e90486c + daea1cd).
Source of the requests: client meeting notes (12 items), turned into minutes and sent to the client for approval.

---

## 1. How we work (applies to every item)

1. **One work package = one commit (or a few), one release.** Small enough to review and to roll back alone.
2. **Check first, then change.** For each bug-shaped item write the failing check first, watch it fail for the right reason, then fix. The "looks saved but isn't" class has appeared in 5 modules, so every UI action is checked on the screen AND in the database (grey-box suites).
3. **Additive only.** New fields and new statuses, no data migrations. Old records must still render. Production data is never rewritten by a bulk script without a dry run and a backup (same rule as the imports).
4. **The Attendance app shares this code base and this hosting site.** Shared files (`AttendanceService.js`, `EditAttendanceTimeModal`, `index.html`, `src/components/**`) get optional parameters only, and every release runs the leak audit from context §17E.
5. **Money and mail get the most care.** Payroll lines and outgoing mail are what the client and staff actually see. Both ship behind a switch that defaults to the old behaviour until the client signs off.
6. **Security basics.** No secret in the repo, in chat, or in logs. Server functions check the caller's role and validate input. Least privilege on rules. No wider public access.
7. **Phone first.** The client works from phones: every touched screen gets the existing phone-width check (44px targets, no sideways scroll).
8. **Release discipline.** Before each release: unit tests, the touched grey-box suites, a clean production build with no emulator flag. Hosting-only deploys unless a package says otherwise. The user pushes and deploys; the agent cannot.
9. **Record it.** Each package adds a short section to the context file and updates the tester guide if a screen changes.

## 2. What the code review found (these shape the plan)

- **Manual attendance:** HRMS is deliberately forbidden from writing `attendance` (`FORBIDDEN_WRITE_COLLECTIONS` in `hrmsAccountUtils.js`). The existing admin edit goes through the shared `AttendanceService.updateAttendanceTimeByAdmin`, which needs an existing record, so an Absent day (no record) cannot be corrected today. Firestore rules already let an admin create records, so no rules deploy is needed.
- **A trap in the Cloud Functions:** `onAttendanceRecordCreated` creates an admin alert for any record with `status: 'late'` and pushes "you checked in late" to the employee for non-device punches. A manual record must therefore NOT be stored as `late`. Lateness is already derived on screen from the employee's own grace.
- **Employment type:** the profile edit screen already has the dropdown (Full-Time, Part-Time, Contract, Visiting Faculty, Intern). The Add Employee form has no control at all and silently saves Full-Time. HR Letters read `emp.type`, a field that does not exist, so every letter says "Full Time". That is a real bug to fix with this item.
- **Payslip header:** `PayslipPrint.jsx` already uses "Ambrits Training Hub". The address line reads "Hyderabad, Telangana — 500029"; the client now wants Mehdipatnam. The pincode needs confirming (do not guess). The HR Letters constant still says "Ambrits IELTS & PTE Training Institute" (same naming decision, raised earlier).
- **Letters:** statuses today are only Draft and Sent; there is already a check button titled "Mark as Sent manually". The client wants the channel to be explicit (email vs manual).
- **Casual leave is inconsistent today:** Settings has `clQuota` 12, while the leave balance default is `casual: 6`. "Unused CL" cannot be computed until one source of truth is chosen. Settings already has `lopDivisor` 26 and `encashmentPolicy` "On Exit". The older question about `resolveBalanceField` (approved AL/ML/PL/COMP counted against the LOP counter) also still stands.
- **Incentives:** AIMS incentive items already carry a date and an amount, and the incentive popup already has Cycle / All / History tabs. Filtering by date and month is a view over data we already have. No backend work.
- **Mail:** the repo has no mail code and no mail library. `defineSecret` is used once (the Hikvision webhook secret), but Secret Manager was never enabled on the project, so that secret is not deployed. The deployed `hikvisionWebhook` has no secret and the repo copy requires one, so deploying all functions would reject every punch.
- **Photo and consent:** the public application rules cap the answers list at 60 items, and a consent item fits inside it, so no rules change. Candidate cards fetch no photo today; only the popup does. Old-form photos are private Drive links and cannot render inline.
- **Signed-offer preview:** HR can already write under `hrms_documents/<id>/` in Storage, so no Storage rules deploy. The page's CSP has `frame-src 'self' https://www.google.com https://*.firebaseapp.com`, so a PDF in an iframe from Firebase Storage would be blocked. Images preview fine (`img-src` allows it).

## 3. Work packages

### WP1 — Quick wins (hosting only, no backend)

**1a Employment type.** One shared options list (the existing five, in one place) used by the profile, the Add Employee form (add the missing dropdown), the onboarding hire card, and HR Letters. Fix HR Letters to read `employmentType`. A stored value that is not in the list (old data) must still show and stay selectable, never blank. Check: add an employee with each type and read the database; the appointment letter shows the chosen type.

**1b Payslip header.** Change the address line in `PayslipPrint.jsx` only. Confirm the exact wording and pincode with the client first. Do not touch past payslip data. Decide in the same breath whether HR Letters should also read "Ambrits Training Hub".

**1c Blank letterhead.** A "Blank letterhead" button in HR Letters that downloads an A4 PDF made from the existing letterhead image, with no text. Reuse the page constants from `letterLayout.js`. Check: one page, no text runs, opens in a viewer.

**1d Letter sending status.** Statuses become Draft, Sent by email, Sent manually, each with who and when (and an optional note for manual). Legacy "Sent" keeps showing as "Sent". Replace the single check button with an explicit choice. Check twice: the history filter and the KPI counts that read `status`.

**1e Incentive filters.** Add a month picker and a from-to date range inside the incentive popup, over the items already loaded, with totals for the selection. Label it clearly as a view; it must never change the amount that goes into pay. Items with no date go in a visible "No date" group, not dropped. Use the local-date helpers (the UTC date trap has bitten this project before). Check: a pure filter function with unit tests (month edges, 31st, missing dates), plus the phone layout.

### WP2 — Manual in/out and Absent to Present (hosting only, highest data risk)

Approach: add `createManualAttendance` to the shared `AttendanceService` (additive), and in the HRMS attendance screen add "Add punch" on an Absent day and let the existing Correct dialog turn Absent into Present. Do NOT loosen the HRMS write guard.

- Store the record like a normal punch (same document key convention, so a later device punch or the employee's own check-in cannot create a duplicate), with `status: 'present'` (never `late`, see section 2), `source: 'manual_admin'`, `editedByAdmin: true`, a mandatory reason, who and when.
- Guards: no future dates; check-out after check-in; warn when the day is an approved leave day; block or require an explicit confirm when the day falls in a payroll cycle already marked Paid for that person (it would change a paid month's LOP).
- Side effects: notify the employee (reuse the existing `time_adjusted` notification) and write an audit entry. Payroll and dashboards read attendance at view time, so no backfill.
- Checks (grey-box, `attendance.cjs` style): the absent day becomes Present with the typed times and a "Manual" tag; the Firestore record has the expected fields; no late alert or push is created; lateness still follows the employee's grace; negative cases (out before in, future date, paid cycle). Phone check on the dialog.

### WP3 — Recruitment: photo and consent (hosting only)

**3a Consent.** On the public form, a short privacy statement plus a required tick box next to the photo question ("used only for hiring, kept confidential, never shared"). Stored as one extra answer with the text version and time, which fits the existing rules. Wording comes from the client. It applies to the live forms the moment it is deployed, so test the public page at phone width before release.

**3b Photo visibility.** A small photo thumbnail on the board card and the Past Candidates card, loaded lazily (only cards on screen) and cached, so a long list does not fire hundreds of requests. The popup already shows the photo. Never widen the public read rules.

**3c (optional, separate) Old-form photos inside HRMS.** Needs the real files: the client runs a short Google Apps Script that copies each Drive file into one folder named by row; we upload them to Storage and write the file records for those candidates. Until then the Drive link buttons stay.

### WP4 — Mail platform (the biggest and most security-sensitive piece)

One server function, `sendHrMail` (Cloud Functions Gen2, callable), that sends through the client's own Hostinger mailbox over SMTP with Nodemailer.

- **Credentials:** the mailbox password lives in Secret Manager (`defineSecret`), never in the repo, Firestore or chat. This needs Secret Manager enabled on the project (a console action by the owner, negligible cost). If the client refuses, the fallback is a server-only document that rules deny to every client, which is weaker and should be a conscious choice.
- **Server settings:** host and port come from the mailbox settings page in Hostinger (expected `smtp.hostinger.com`, SSL/TLS; confirm, do not assume). The sender and reply-to are the client's mailbox.
- **Not an open relay:** the function checks the caller is an admin, validates recipient format and subject/body length, accepts only a PDF attachment under a size cap, uses fixed server-side templates by kind (`letter`, `asset_assigned`), and applies a simple per-user rate limit.
- **No silent failures:** every send writes a result to a server-only `hrms_mail_log` (no bodies or attachments in logs). The screen always shows success or a safe error message, with a Retry button. A double click must not send twice (idempotency key, same pattern as letter generation).
- **Switch and fallback:** a Settings switch "Send from company email", off by default. While off, or if sending fails, the current Gmail-compose flow still works.
- **Check twice, PDF size:** the letterhead is a 300 dpi image on every page, so a letter PDF can be several MB. Measure it. If it is too big for the request, downsample the letterhead for the emailed copy only, and keep the print copy as is.
- **Deploy carefully:** `firebase deploy --only functions:sendHrMail`, never the whole functions folder (it would break the live punch webhook, section 2). The user runs it; the agent is blocked from production deploys.
- **Tests:** keep the mail logic in a plain module so it is unit-testable without the functions emulator (the project chose not to emulate functions): message building with Nodemailer's JSON transport, validation, the admin check with a fake caller. Integration against a local SMTP sink, so tests never send real mail. After deploy, one real send to the owner's own address.

### WP5 — Letters through company mail, and signed offer preview

**5a Send from HR Letters.** A "Send email" button builds the PDF as today, calls `sendHrMail`, and on success sets "Sent by email" with recipient, time and message id. On failure the letter stays as it is and HR sees why. Recipient defaults to the personal email, then the company email (as the current flow does).

**5b Signed offer copy and preview.** After the candidate signs, HR uploads the signed copy (PDF or photo). It goes to `hrms_documents/cand-<id>/`, which HR can already write to, and is recorded on the candidate and onboarding documents (replacing the bare "signed" tick with a file). Images preview in a dialog. For PDFs choose one: allow `https://firebasestorage.googleapis.com` in `frame-src` (a small CSP change in the shared `index.html`, run through the leak audit), or open the PDF in a new tab (no CSP change). Recommendation: the new tab first, the dialog only if the client insists. When the hire becomes an employee, the same file is linked to their document folder.

### WP6 — Asset assignment email and instructions

When an asset is assigned or transferred, send the employee an email (and the existing in-app notice) with the asset name, tag, serial, condition and date, plus the usage instructions for that category. The instruction text per category is stored in settings and editable by HR, with client-supplied defaults. Rules: the assignment itself must never fail because mail failed (best effort, with a visible "email not sent" note); an employee with no email is skipped with a warning. Reuses `sendHrMail` kind `asset_assigned`. Checks: assign saves and a mail attempt is made; a forced mail failure does not block the assignment; template unit test.

### WP7 — Unused casual leave added to pay (last, payroll, needs decisions first)

Do not start coding until the decisions in section 5 are made. Then:

- A pure, unit-tested function `unusedCasualLeavePay` (like the statutory calculator): inputs balance, monthly basic, `lopDivisor`, policy and period; output days, rate and amount. The per-day rate uses the same divisor as LOP (26 by default) so the two are consistent.
- A new visible payroll column "CL Encashment", included in Gross and printed on the payslip. Money fields are never hidden by default. The 23-column CSS contract, the totals row, the phone card labels and the payroll test (23 becomes 24) change together.
- HR can override the amount like other custom fields. Each payout stores its basis (days x rate x period) and a "paid for period" marker, so it cannot be paid twice for the same period.
- Policy switch in Settings: Off, On Exit (today's default), or Cycle/Year End. Default stays as it is until the client signs off.
- First run is a dry-run report (who would get how much) for HR and the client to read before anything reaches a payslip. Past cycles are never recalculated.
- Check twice: the 12 vs 6 quota mismatch, the leave-ledger accounting rule, tax and PF treatment of encashment (ask the accountant; the earlier deferral note says statutory rules need the accountant's input).

## 4. Order and releases

| Release | Contains | Needs from outside | Deploy |
|---|---|---|---|
| R1 | WP1 (1a to 1e), WP3a, WP3b | Address and pincode, employment type list, privacy wording | Hosting |
| R2 | WP2 | Decision: who may edit, reason mandatory | Hosting |
| R3 | WP4, WP5, WP6 | Hostinger mailbox, Secret Manager enabled, asset instruction text | One function + hosting |
| R4 | WP7 | Leave policy decisions, accountant's view | Hosting |
| Optional | WP3c | Client runs the Drive copy script | Data import + hosting |

Why this order: R1 is low risk and visible quickly. R2 is next because it touches live attendance and payroll inputs but needs no new infrastructure. R3 depends on the client's mailbox, so it can be prepared while R1 and R2 ship. R4 touches pay and waits on decisions.

## 5. Decisions and inputs needed

Blocking:
1. Hostinger mailbox address and the password (entered as a secure setting, never in chat); Secret Manager enabled.
2. Casual leave rule: entitlement per year (12 or 6), which year (calendar, April to March, or from joining), proration for new joiners, when it is paid (monthly, year end, or exit), any cap, and the tax/PF treatment.
3. Final payslip address and pincode.

Non-blocking:
4. Employment type list (default: the existing five).
5. Privacy statement wording and asset usage instruction text.
6. Who may add or change attendance manually, and whether a reason is mandatory (recommended: admins only, reason required).
7. Signed offer: HR uploads a scan, or candidates sign online (assumed: HR uploads).
8. Company name on HR letters ("Ambrits Training Hub" or the longer name).

## 6. Risks

- **Deploying all functions breaks punch recording.** Deploy only the one new function.
- **A manual record stored as late triggers an alert and a push.** Store as present; lateness is derived.
- **Shared-code regressions in the Attendance app.** Optional parameters only, leak audit before each deploy.
- **Mail abuse or double sending.** Admin-only, templates, rate limit, idempotency key, log of results.
- **Mail provider limits or login failures** (app-specific password, daily limits). Surface errors, keep the Gmail fallback.
- **Large PDF for email.** Measure first, downsample for email only.
- **Paying CL twice or from the wrong quota.** Single source of truth, period marker, dry run, default off.
- **CSP change widens the page.** Prefer the new-tab preview; if the iframe is required, allow one host only and note it.

## 7. Definition of done (every package)

- Unit tests for the new logic, and a grey-box check that reads both the screen and the database for each user action, including at least one negative case.
- Touched existing suites re-run and green (attendance, letters, payroll, recruitment as relevant); phone-width check on touched screens.
- Clean production build; leak audit passes; hosting-only deploy (function deploy for R3 only), user runs it.
- Live read-only check after deploy; context file section added; rollback known (Hosting release history, or redeploy the previous commit; for the function, disable by the settings switch first).
