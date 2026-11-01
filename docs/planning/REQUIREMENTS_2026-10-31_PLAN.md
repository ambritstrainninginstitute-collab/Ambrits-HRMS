# Requirements plan, 2026-10-31

Status: PLAN ONLY. No code until the user says go. Answers to section 3 are needed first.
Read `docs/CONTEXT.md` first. All paths are from `hrms-ui-preview`. `hrms-web/src/modules/hrms/` is written as `hrms/`.
Line numbers checked 2026-10-31 on `fee1fe4` plus the uncommitted walk-in work. Re-grep before editing.

## 1. Each requirement against the code

| # | Requirement | What exists today | Gap |
|---|---|---|---|
| R1 | Offer letter toolbar: bold, italic, font, size, left/center/right | HR Letters has B, I, bullet (`letters/letterFormat.js`, `HRLetters.jsx:597`). Offer popup is a plain textarea (`AtsOfferModal.jsx:334`). Both use `layoutLetter` (`letters/letterLayout.js:67`) | No font, size or alignment anywhere. No toolbar in the offer popup. Layout draws one font (Times) at one size (11.5), left aligned |
| R2 | Custom or global mail per candidate | Global templates only (`AtsEmailTemplatesModal.jsx`, `services/AtsEmailService.js:9`) | No per-candidate wording. The send guard (`AtsEmailService.js:313`) would also block a second mail at the same stage |
| R3 | Send-mail tick box on every move | Interview and Offer popups have one. Password popup does not (`AtsStagePasswordModal.jsx`). Shortlisted and Selected always send (`RecruitmentModule.jsx:623,646`) | Add the tick box to the password popup |
| R4 | Rejection mail, polite, custom or global, reason never sent | Reason popup only (`RejectCandidateModal.jsx`), no mail at all (`RecruitmentModule.jsx:781`) | No template, no send. `mergedVars` (`AtsEmailService.js:345`) passes every extra field into the template, so the reason could leak |
| R5 | Mail at Applied and Screening | Walk-in mail only, uncommitted. Screening is silent (`RecruitmentModule.jsx:668`). Public form sends nothing to the applicant (`functions-alerts/applicationAlert.js`: HR bell + push only) | Form applicants are signed out, so their mail must go from the server trigger `onApplicationSubmitted` (`functions-alerts/index.js:66`) |
| R6 | Early-left count on Shifts page, per month | Nothing. No early-leave logic anywhere | New rule plus a column in `schedule/ShiftManagement.jsx:211` |
| R7 | Super admin, admin with chosen modules, manager = ATS only | One admin level (`HrmsPortal.jsx:72`). `NAV_SECTIONS` is fixed (`HrmsAdminPortal.jsx:62`) | No access control below full admin. Details in section 2 G1 |
| R8 | Mark Paid: password, GPay + screenshot or Cash, then AIMS | Date + mode dialog (`HrmsAdminPortal.jsx:3591`), atomic `settlePayment`, AIMS sync already works (`functions-alerts/aims.js`) | No password, no GPay, no proof upload. AIMS modes are Cash, UPI, Card, else Bank (`aims.js:9`), so "Google Pay" would be booked as Bank unless mapped |
| R9 | Org chart dynamic, editable, clear lines | Built from `emp.manager` free text (`OrgChart.jsx:99`), with substring name match and hardcoded fallbacks to Hannan, Habiba, Syid, Sabita (`OrgChart.jsx:125+`). Lines are 2px `#d1d5db` (`HrmsPortal.css:1913`) | Not truly dynamic. No reports-to editor in Settings. Pale lines |
| R10 | dd/mm/yyyy everywhere | No shared helper. 34 files mix `dd MMM yyyy`, `en-IN` long forms and others | One helper, then sweep |
| R11 | Day-wise payslip on mid-cycle exit | Row stays through the exit cycle (`payrollRules.js:8`) but pays full salary. Per-day wage exists (`services/wageBasis.js`) | No pro-rata. Payroll shows the finished cycle, so an exit today is not payable until that cycle ends |
| R12 | Auto LOP per absent day | LOP days are counted (`payrollRules.js:67`, adapter `:1193`) and shown, but money is `lopDeduction = 0` (adapter `:1213`). HR applies it by hand in the wage calculator | Auto amount. Count bugs below must be fixed first or staff get wrongly cut |

### Count bugs that block R12 (found while reading, fix first)
1. `lopDaysInCycle` ignores joining date: a mid-cycle joiner is "absent" before they joined.
2. It ignores exit date: same after exit, which also breaks R11.
3. `statusByDate` reads attendance records only (adapter `:1171-1185`). Approved leave with no attendance record counts as absent, so a paid leave would be cut.
4. Unpaid leave counts as not-LOP (`on_leave` is excluded regardless of paid or unpaid).
5. Half-day leave counts as a whole day. No 0.5.
6. Forgotten punch = absent. Biometric or machine failure would cut pay silently, so HR must see the days before paying.
7. `saved.lopDeduction != null` wins (adapter `:1269`). A saved 0 cannot be told from "HR chose 0", so a `lopManual` flag is needed.
8. `lateCutsHalfDay` shows in Attendance only and never reaches payroll (`AttendanceManagement.jsx:499`).

### Bugs in the uncommitted walk-in work
- `getAtsSettings` and `initAtsSettingsSync` merge 4 fixed keys (`AtsEmailService.js:216,266`), so an edited `walkin` template is dropped. New templates would hit the same bug.
- `saveWalkIn` uses the stage as the template key (`RecruitmentModule.jsx:802`). A walk-in added at Screening fails with "No email template".

## 2. Build order, shared foundation first

One group per chat. Each group: failing test first on money and permission logic, then build -> vitest -> rules tests -> greybox -> commit -> update `CONTEXT.md`. Push and deploy only on the user's go.

### G0 Clean start
- Fix the two walk-in bugs, run tests, commit. Push `fee1fe4` (user). Compare live rules with repo.
- Add `hrms/services/dateFormat.js` `fmtDate()` so new code in all groups uses it.

### G1 Roles (R7), first because mail and payroll both depend on it
- **Trap:** do not use `role: 'admin'` or `role: 'manager'` for the new logins. Rules give `admin` everything (`firestore.rules:17`), and `manager` already means team lead with leave and expense rights (`firestore.rules:26`, `HrmsEmployeePortal.jsx:77`).
- Data: `users/{uid}.role = 'restricted_admin'`, `moduleAccess: ['recruitment', ...]`. Manager = preset `['recruitment']`. Super admin = owner emails plus existing admin roles.
- Rules: new `hasModule('recruitment')` on `hrms_candidates`, `hrms_application_answers`, `hrms_application_files`, `hrms_interviews`, `hrms_job_postings`, `hrms_letters`, `hrms_screening_sets`, `hrms_settings/ats_settings`, HR bell. Same for each other module. `storage.rules`: `careers_uploads`, `form_assets`.
- Escalation: a restricted admin must never edit `role` or `moduleAccess`, own or anyone's. Only super admin touches `users`. Rules test required.
- Callables: `assertAdmin` in `sendHrMail` and `verifyAtsStagePassword` must accept the recruitment module. `setAtsStagePassword` stays super admin.
- Portal: `HrmsPortal.jsx:72`, filter `NAV_SECTIONS` + `VALID_TABS` (`HrmsAdminPortal.jsx:173`). Loads at `:273-479` (payroll, leaves, expenses, assets) must run only when the module is allowed, or each hits permission-denied. `watchUsers` off for restricted logins.
- UI: Settings > User access, super admin only: create login (`AuthContext.adminCreateUser`), tick modules.
- Gate: rules tests for every collection as manager; greybox login as manager sees ATS only and direct `/hrms/payroll` is refused.

### G2 Hiring mail (R2, R3, R4, R5)
- `AtsEmailService.js`: new templates `applied`, `screening`, `rejected`, `joined`. Merge all keys, not 4. `sendAtsCandidateEmail` takes `{ customSubject, customBody }`; guard key includes the body so a new custom mail can send.
- Plain mail, no PDF, for Applied, Screening, Rejected, using existing kind `candidate_email` (`functions-alerts/hrMail.js:200`).
- New `recruitment/MailChoice.jsx`: tick box, Global / Custom, editable subject and body, filled from the template. Used in the password popup and reject popup.
- Interview and Offer: tick from the password popup carries into their own existing tick box, so HR is not asked twice.
- Backward moves: tick off by default, no "you moved to Screening" mail when stepping back.
- Rejection: reject popup keeps the mandatory reason, adds mail choice. No password added, same as today.
- Server: `onApplicationSubmitted` sends the Applied mail once, marks `ackMailSentAt`, only for `source: 'Careers Site'`. Old imports are skipped. Trigger needs the `HR_MAIL_PASSWORD` secret.
- Invariant test: `rejectionReason` never appears in subject or body, even if a template contains `{{rejectionReason}}`. Whitelist template variables.
- Deploy: `functions:alerts` + hosting. No schedule added.

### G3 Payroll day rules (R12, R11), pure functions first
- `payrollRules.js`: fix `lopDaysInCycle` for joining date, exit date, approved paid leave from `leaveRequests`, half-day 0.5.
- Auto LOP amount = per-day wage (`wageBasis.perDayWage`) x LOP days. `lopManual: true` when HR edits; HR value then wins. Paid rows never change.
- Show which days were counted, on the row, so HR can check before paying.
- Pro-rata: `proRataBase()` = per-day wage x payable days, used when the employee has a last working date inside the cycle.
- Applies from the next unpaid cycle. Paid history is never recalculated.
- Tests: joiner, leaver, 12-of-26 example, paid leave, unpaid leave, half day, holiday, Sunday, HR override, Paid frozen. Greybox `payroll.cjs`, `payroll-status.cjs`, `hr-gaps.cjs`.

### G4 Mark Paid (R8)
- Reuse the ATS password code (`functions-alerts/atsHandlers.js`) for `hrms_secure/payroll_password`: `verifyPayrollPassword`, `setPayrollPassword`, same 5-try lockout. Asked on Undo as well, since Undo deletes the AIMS expense.
- Dialog `HrmsAdminPortal.jsx:3591`: password -> mode -> GPay screenshot or Cash confirm -> `settlePayment`.
- `PAY_METHODS` (`payrollRules.js:120`) gets `Google Pay`. `aims.js`: `Google Pay` -> `paymentMode: 'UPI'`, the word stays in `description`. Old payslips keep their mode.
- Screenshot: `storage.rules` new `hrms_payment_proofs/{employeeId}/`, payroll admins only, images only, 10 MB. URL saved on the payslip, viewable from the archive. Not sent to AIMS (other project, no access).
- **Ceiling:** the password is a browser-side gate like the ATS one. Rules still allow any payroll admin to write `hrms_payroll`.
- AIMS date + time already go: `expenseDate` = paid date, `paidAt` = server time.

### G5 Screens (R6, R9, R10, R1)
- R6: `attendanceRules.js` `isEarlyLeave(record, schedule)` against that date's shift end (`SettingsService.getSettingsForUser`). Excludes `autoCheckedOut`, leave days, no checkout. New column in Working Window table, click shows the dates. Uses existing date-partitioned attendance reads.
- R9: store `reportsTo` (employeeId), Settings > Organization: employee -> reports-to dropdown; refuse loops. `OrgChart.jsx`: delete substring match and hardcoded fallbacks; no manager = under the Director. First read: exact-match old `manager` text to an employee, unmatched stay under Director and are listed for HR. Line colour `#0a4ca3`-family, darker and thicker. `EmployeeProfile.jsx:629` uses the same dropdown.
- R10: sweep to `fmtDate` in display, PDFs, payslips, letters, mail. Database keys `yyyy-MM-dd` untouched. "October 2026" stays where it means a month. **Ceiling:** native date inputs show the browser's own format and cannot be forced without a date-picker library.
- R1: extend `letterFormat.js` with markers for font, size, align, keeping the letter a plain string so old letters are unchanged. `layoutLetter` draws them; the PDF and preview share it. Toolbar component shared by `HRLetters.jsx:732` and `AtsOfferModal.jsx:334`. jsPDF built-in fonts only: Times, Helvetica, Courier. Custom fonts would grow every PDF. Signature and stamp position tests must stay green.

## 3. Questions and decisions
The user said "go" without answering, so the recommended default for each question is the decision. Change any of them by saying so.
Q1 popup only, no reply inbox. Q2 toolbar on all HR letters, built-in fonts only. Q3 hiring-only login cannot mark Joined (enforced in UI + rules). Q4 new separate login.
Q5 separate payroll password, also on Undo. Q6 only Google Pay + Cash, screenshot optional, booked in AIMS as UPI. Q7 early left: 0 grace, calendar month.
Q8 pro-rata = present + approved paid leave days x (salary / 26), payable once the last working date is set. Q9 absent without approved paid leave = cut, HR can override.
Q10 late half-day setting also cuts 0.5 day.

## 3a. USER'S ANSWERS, 2026-10-31 (these OVERRIDE section 3 wherever they differ)
A1 Absent with paid leave left: the absence converts to paid leave automatically. Paid leave finished: it is an absence, and that day's salary is cut (salary / 26).
A2 One day's pay = monthly salary / 26.
A3 Leaver: per-day salary x the days they worked. Weekly offs are not paid.
A4 Forgot to punch: auto-cut, HR sees the days first. When HR corrects absent to present in the calendar, the whole system must follow immediately, payroll included.
A5 Late half-day: NO pay cut. The client only wants to SEE who is late. Display only.
A6 Payment options: UPI or Cash. UPI needs a screenshot as proof, stored in Firebase. Cash is a plain confirm.
A7 The UPI / Google Pay screenshot is COMPULSORY.
A8 Separate payroll password (also on Undo).
A9 A hiring manager MAY permanently delete candidates. Keep as is.
A10 Rejection mail UNTICKED by default: HR ticks to send.
A11 "Pop up and reply" = popup with the tick box only. After a candidate's form is saved in our system, a professional "we received your details, thank you for applying" mail goes to them. Screening mail keeps them updated. No reply inbox.
A12 Early left: show how many minutes before shift end AND, in the working window, hours worked and minutes short of completing it. Both, tied to each person's own custom shift.
NEW N1 Salary Paid History (does not exist): HR opens a cycle, clicks a person, sees paid date, mode, and for online payments the stored screenshot, to show as proof if an employee disputes payment.
NEW N2 Super admin can create many admins/managers and give ANY login a toggle for EVERY sidebar feature. On = shown, off = hidden. Example: give an employee the hiring section so they call candidates and take interviews instead of the client. "Next phase" greying is no longer acceptable: all modules must work.
Instruction: if an existing part of the system design is missing or weak, correct it at the same time.

## 3b. Status
- G0 DONE (f9332e9): walk-in mail, template merge fix.
- G1 DONE, not deployed: roles. `config/accessControl.js`, `hasModule()` in `firestore.rules`, `canRecruit()` in `storage.rules`, `assertModule` in `functions-alerts/index.js`, portal gating in `HrmsPortal.jsx` / `HrmsAdminPortal.jsx`, Settings > User access (`components/settings/UserAccess.jsx`).
  Tests: rules 182/182 (new: 7 Firestore + 3 Storage), functions-alerts 45 pass, web 960 pass + build, greybox `manager-login.cjs` 16/16.
  Only `recruitment` is rule-backed (`RULES_READY`). The picker lists the other modules greyed "next phase": giving an Admin login payroll or leave needs `hasModule` added to those collections first, one module at a time.
  Ceilings: a hiring login can send any letter/candidate mail from hr@ambrits.com (the mail callable allows kinds letter, candidate_email); the HR bell is hidden for it; it cannot see the HR Letters gallery.
  Deploy order when approved: `firestore:rules` + `storage:rules` first (additive, nothing existing loosened except for the new role), then `functions:alerts`, then hosting. Diff live rules against the repo before deploying.
- G2 DONE, not deployed: hiring mail (R2-R5). New templates `applied`, `screening`, `rejected` (editable in ATS email templates). Password popup and reject popup carry a tick box + "standard template / write my own" (`MailChoice.jsx`, `mailChoiceRules.js`). Defaults: ticked on forward moves and rejections when an email exists, unticked when stepping back. Interview and Offer keep their own popups. The rejection reason is stripped from every mail variable and the popup never passes it to the mail. Careers-site applicants get a thank-you mail from `onApplicationSubmitted` (`functions-alerts/applicantAck.js`, claim-then-send so a re-delivered event cannot double send).
  Tests: web 977, functions-alerts 49, build clean. NOT proven end to end: the stage password and the mail callable need the Functions emulator / real SMTP, so a real send is verified only after `functions:alerts` is deployed. Trap hit: never name `MailChoice.jsx` and `mailChoice.js` together (Windows picks the wrong one).
  Deploy adds: `functions:alerts` must be redeployed (trigger now binds the HR_MAIL_PASSWORD secret) before hosting.
- Senior review of G0-G2 (2026-10-31), fixed with tests:
  1. restricted_admin logins appeared as staff (roster, attendance, payroll, headcount): `isExcludedAccount` now excludes them; greybox checks employee, payroll and attendance pages.
  2. Their audit entries were silently refused: 17 callers log the actor as the word 'admin', and rules accept a non-admin entry only under their own email. `auditActor()` now logs the signed-in email for everyone, so admin entries change from 'admin' to the real email.
  3. Public form + thank-you mail could be used to mail-bomb a stranger from hr@ambrits.com: one per normalised address per 24 h (`ackKey`, `ackDue`, doc in `hrms_alert_state`). Ceiling: `a+1@gmail.com` style aliases count as new addresses; App Check is still the real fix.
  4. "Remove access" deleted the user doc, but the sign-in survived and the email could never be added again: it now clears the module list.
  5. Reopening a Rejected or past candidate counted as a forward move and ticked "thank you for applying": fixed.
  6. HR's manual mail button sent form applicants at Applied the walk-in "thank you for visiting" text: fixed.
  7. A blocked duplicate reported "emailed": it now says not sent again.
  8. Stage Lock Password tab showed for a login the server refuses: hidden.
  Known, left: a hiring login can create an LT-OFF letter naming any employeeId; it can email any address from hr@ambrits.com (offer modal allows an override); rejection mail is ticked by default and cannot be recalled; UserAccess ticks save one by one, so very fast clicks could lose one (only one module is selectable today). A manager stage move has not been driven in a browser (needs the Functions emulator); audit-entry acceptance is covered by the unit test and the existing rule, not an end-to-end run.
- Independent audit + real end-to-end run (2026-10-31). "G0-G2 complete" was overstated. Fixed:
  - Send guard blocked a rescheduled interview or revised offer yet reported "sent", and filed the letter as sent. It now stops only an identical mail within 60 s.
  - Manual stage mail used default salary, date and time: it now sends the saved terms. A walk-in gets the walk-in text only at Applied.
  - Manager could reject a Joined person, leaving the employee active: blocked.
  - Bypasses of password + tick box closed: Schedule Interview form (it also silently revived Rejected candidates) and interview Pass auto-advance.
  - A mail could go before the stage write settled: stage handler reports the result, and mail waits for it.
  - Tick box + custom wording now on all 7 board stages. `joined` template added. Interview and Offer popups start from the choice.
  - Hiring login: AIMS call removed, add-employment-type hidden (shared settings). Past walk-ins get no "we will get in touch" mail. Templates re-read after sign-in.
  Requirement status: R2, R3, R4, R5 done, with the limits below. R7 partial: Manager done; "Admin chooses features" works only for Recruitment until other modules get rules. R8 partial: only the AIMS leg. NOT started: R1, R6, R9, R10, R11, R12. `dateFormat.js` from G0 was never created; do it in G5.
  Limits on R2: no custom wording on the manual re-send button or the walk-in acknowledgment. Scheduling an extra round for someone already at Interview still sends no mail. Rejection has no password, as planned. No Response has no mail.
  Open client decision: a hiring login can permanently delete candidates.
- E2E with functions: `hrms-web/tests/greybox/hiring-e2e.cjs` 31/31, real password + mail + trigger functions, fake SMTP inside the script. Recipe: temp `firebase.e2e.json` = firebase.json without hosting, only codebase `alerts`, `emulators.functions.port` 5001, UI off. `functions-alerts/.env.local` and `.secret.local` as in the suite header. Use the GLOBAL firebase CLI (15.x) with JDK 21 (`C:\Users\SHAZ\.jdks\jdk-21.0.11+10`): local firebase-tools 13 cannot run firebase-functions v7. Delete the 3 temp files afterwards.
- Not proven: a real send through Hostinger; deployed rules and functions; the two rerouted paths (Schedule form, interview Pass) in a browser (route is by code reading only); the `joined` mail as an admin in a browser; rule-level hiring access for the template save beyond the rules tests.
- Stale since the 10-16 reject popup and 10-18 stage password, not caused by this work, not updated yet: `past-candidates.cjs` (1/3, aborts), `walkin-candidates.cjs` (39/41, aborts before its later checks), `careers-ats.cjs`. Their coverage of those later steps is currently missing.
- Stale suites found, not caused by this work: `careers-ats.cjs` (stage moves now need the server password check; the stack has no functions emulator) and `ess-employee.cjs` "bonus shows in payslip" (the ESS card shows only paid payslips since 10-21). Both last edited 10-14.

## 4. Not doing unless asked
Candidate replies inside HRMS (needs a timed mailbox check, a new schedule, against the user's cost rule) unless Q1 says so. New rich-text editor library. Full Word features.
