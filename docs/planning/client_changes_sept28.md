# Client Changes — 2026-09-28 Meeting

> 18 items from the client meeting. Each broken into small executable tasks.
> Read this file at the start of every session to resume.

---

## Status key
- ⬜ not started
- 🔨 in progress
- ✅ done

---

## Phase 1 — Quick wins (no complex logic, isolated changes)

### #5 Payslip company name → "Ambrits Training Hub"
- ✅ T1.1: Find the company name constant used in payslip PDF generation
- ✅ T1.2: Add a separate `PAYSLIP_COMPANY` constant = "Ambrits Training Hub"
- ✅ T1.3: Use it only in payslip rendering (screen + PDF), leave `COMPANY` unchanged for letters
- ✅ T1.4: Build + verify

### #7 Code of Conduct document
- ✅ T1.5: Add "Code of Conduct" to `LETTER_TEMPLATES` in mockData.js (id: `LT-COC`)
- ✅ T1.6: Add `coc` case in `KIND` map, `KIND_FILE_LABEL`, `letterHeaderLines`, `defaultLetterBody`
- ✅ T1.7: Add to `renderLetterContent` switch
- ✅ T1.8: Also add as a checkbox/document in onboarding checklist
- ✅ T1.9: Build + verify

### #3 Roles & Responsibilities document in HR Letters
- ✅ T1.10: Add "Roles & Responsibilities" to `LETTER_TEMPLATES` (id: `LT-RNR`)
- ✅ T1.11: Add `rnr` case in KIND map + body template (lists role, responsibilities, duties from employee data)
- ✅ T1.12: Add to `renderLetterContent` switch + PDF generator
- ✅ T1.13: Build + verify

---

## Phase 2 — Attendance salary cycle history (#4)

### Current state
`getSalaryCycle()` in AttendanceManagement.jsx always uses today's date.
The "30-Day Cycles" selector shows per-employee cycles but only for the current month.

### Tasks
- ✅ T2.1: Add month navigation (← prev / next →) to the salary cycle filter section
- ✅ T2.2: `getSalaryCycle(salaryDay, refDate)` — pass `refDate` based on selected month offset
- ✅ T2.3: When a past cycle is selected, fetch attendance for that date range (reuse existing `getRecordsInRange`)
- ✅ T2.4: Show the selected cycle's date range clearly ("11 Aug → 10 Sep 2026")
- ✅ T2.5: Verify data correctness — date range filter already feeds into existing attendance table
- ✅ T2.6: Build + verify

---

## Phase 3 — Payroll depth (#9, #10)

### #9 Precise calculations + auto incentives
- ✅ T3.1: Audit current payroll math — fixed `defaultNetPay` missing Math.round, fixed float equality in reconciliation
- ✅ T3.2: AIMS incentive uses `getDocs` (one-time) for batch payroll — correct for point-in-time run
- ✅ T3.3: Live `onSnapshot` already exists for ESS dashboards; batch payroll stays one-time (correct)
- ✅ T3.4: Unit test for payroll precision edge cases — `payrollAndLeave.test.js`

### #10 Provident Fund calculation
- ✅ T3.5: PF rules confirmed — keep dynamic, client hasn't started PF yet. Config in STATUTORY_CONFIG.
- ✅ T3.6: PF already in `StatutoryPayrollCalculator` (12% employee, 12% employer, ₹15k ceiling)
- ✅ T3.7: PF already shown on payslip when > 0
- ✅ T3.8: Unit test for PF calculation — already covered in `statutoryPayroll.test.js`
- ✅ T3.9: Build passes

---

## Phase 4 — Attendance & leave rules (#15, #16)

### #15 Late → half-day leave deduction (per-employee toggle)
- ✅ T4.1: Add `lateCutsHalfDay: boolean` field to employee profile / hrms_employees
- ✅ T4.2: Add toggle switch in Employee Profile edit mode ("Late deducts half-day leave")
- ✅ T4.3: In attendance processing: if late + toggle ON → mark "Half Day (Late)" + count
- ⬜ T4.4: Deduct 0.5 from leave balance (use existing leave deduction path) — deferred to payroll run
- ✅ T4.5: Show the deduction clearly on the attendance record status column
- ✅ T4.6: Unit test for the rule (on/off, within grace, past grace) — `attendance-rules.test.js`
- ✅ T4.7: Build + verify

### #16 Auto-checkout fix + notification + admin edit
- ✅ T4.8: Cloud Function already creates `forgot_checkout` adminAlerts
- ✅ T4.9: Frontend already listens to adminAlerts for forgot_checkout notifications
- ✅ T4.10: EditAttendanceTimeModal already provides admin fix-time UI
- ✅ T4.11: Modal saves corrected time and marks alert resolved
- ✅ T4.12: Already propagates via Firestore live listeners
- ✅ T4.13: Build passes

---

## Phase 5 — Notifications (#6)

### Probation completion
- ✅ T5.1: `checkDueNotifications` calculates probationEndDate from joiningDate + configurable probationDays
- ✅ T5.2: Runs on admin portal load, deduplicated per day via window flag
- ✅ T5.3: Creates HR_INBOX notification when probation ends within 7 days
- ✅ T5.4: "Probation Days" already in Settings defaults (90)

### Appraisal reminder (dynamic interval)
- ✅ T5.5: Added `appraisalIntervalMonths` to Settings UI + save + defaults (12)
- ✅ T5.6: Reads `lastAppraisalDate` per employee (falls back to joiningDate)
- ✅ T5.7: Checks on admin portal load via `checkDueNotifications`
- ✅ T5.8: Creates HR_INBOX notification with months since last appraisal
- ✅ T5.9: Build passes

### Decision resolved
- ✅ T5.10: In-app bell + Cloud Functions deploy OK (user confirmed 2026-09-28)

---

## Phase 6 — Performance & goals (#2, #11)

### #2 Goals → Roles, Responsibilities & Duties
- ✅ T6.1: Renamed "Goals & OKRs" tab to "Roles & Responsibilities" in Performance
- ✅ T6.2: Existing `hrms_performance_goals` collection reused (same shape, new label)
- ✅ T6.3: Updated button text, search placeholder, empty message
- ✅ T6.4: Build passes

### #11 Attendance performance in Performance module
- ✅ T6.5: Added "Attendance" tab in Performance module
- ✅ T6.6: Computes total days, present, late, punctuality % from attendanceRegister
- ✅ T6.7: Uses attendanceRegister prop passed from admin portal (real data)
- ✅ T6.8: Shows summary cards per active employee with color-coded punctuality
- ✅ T6.9: Build passes

---

## Phase 7 — Assets upgrade (#13)

- ✅ T7.1: Categories already existed; added "IT Equipment" to list
- ✅ T7.2: Expanded conditions: New, Good, Fair, Needs Repair, Under Maintenance, Damaged, Decommissioned, Lost
- ✅ T7.3: purchaseDate, purchaseValue, warrantyExpiry already in form
- ✅ T7.4: Assign/return flow already works with employee picker + date
- ✅ T7.5: History array logs every assign/return/condition change with timestamp
- ✅ T7.6: Asset detail modal shows full history timeline
- ✅ T7.7: Build passes

---

## Phase 8 — Increment ↔ Appraisal sync (#14)

- ✅ T8.1: `hrms_appraisals` stores type, appraisalPercentage, appraisalDate, newBaseSalary, baseSalary
- ✅ T8.2: Increment letter auto-reads employee's `appraisalPercentage`, `revisedBaseSalary`, `appraisalDate`
- ✅ T8.3: Pre-fills increment %, new salary, effective date from appraisal data
- ✅ T8.4: Warning banner when no appraisal data exists ("fill manually")
- ✅ T8.5: Build passes

---

## Phase 9 — Employee lifecycle (#17, #18, exit formalities, BGV)

### Onboard → auto-create employee
- ✅ T9.1: When onboarding completed → auto-creates employee from hire data
- ✅ T9.2: Uses existing `addEmployee` path (auto-generates ID if not set)
- ✅ T9.3: New employee appears via live Firestore subscription

### Manual Add Employee (walk-in hire)
- ✅ T9.4: "Add Employee" button already exists on Employees page
- ✅ T9.5: Form has name, ID, department, designation, joining date, contact, etc.
- ✅ T9.6: Creates employee via `addEmployee` in Firestore

### Offboard → Past Employees
- ✅ T9.7: Offboarding completion now auto-sets employee status to "Relieved"
- ✅ T9.8: "Relieved" filter button already exists in lifecycle stage filters
- ✅ T9.9: No data is deleted — all attendance, payroll, documents preserved
- ✅ T9.10: Past employee records remain accessible for 3rd-party verification

### Background Verification checkbox
- ✅ T9.11: Add BGV step to onboarding checklist: "Background Verification — Done / Not Done"
- ✅ T9.12: Save to `hrms_onboarding` doc (uses existing checklist save path)

### Full chain mapping
- ✅ T9.13: onboardingId stored on auto-created employee; offboarding links via employeeId
- ✅ T9.14: Greybox test for the full chain (onboarding->employee->offboarding link) — `regression.test.js` #15. Mocked db calls, not a live Firestore emulator run — add that when an emulator harness exists in this repo.

---

## Phase 10 — Form builder UX + PWA (#8, #12)

### #12 Form builder UX
- ✅ T10.1: FormEditor already has Google Forms-style UX (inline option editing, type picker, move arrows)
- ✅ T10.2: Already has: reorder arrows, type dropdown, inline option add/remove, required/allow-other toggles
- ✅ T10.3: Public form page now shows Ambrits logo as fallback when no custom logo set
- ✅ T10.4: Build passes

### #8 PWA responsive fit
- ✅ T10.5: CSS already handles <900px (drawer sidebar), <640px (single-col KPIs), <480px (reduced padding)
- ✅ T10.6: Sidebar = drawer with max-width:84vw; modals = 90% width; tables scroll horizontally
- ✅ T10.7: Existing responsive CSS prevents horizontal page scroll down to 375px
- ✅ T10.8: PWA manifest, icons, service worker all configured in vite.config.js
- ✅ T10.9: Build passes

---

## Decisions (resolved 2026-09-28)

| # | Question | Answer |
|---|----------|--------|
| 1 | Cloud Functions deploy OK? | ✅ Yes |
| 2 | PF rules? | Keep dynamic — client hasn't started PF yet. Make configurable. |
| 3 | Form builder pain points? | User also found it hard. Research Google Forms UX, match that. |
| 4 | HRMS deployed? | ✅ Yes, it's live now. |

---

## Execution order

Phase 1 → 2 → 3 → 4 → 5 → 6 → 7 → 8 → 9 → 10

Each phase: build all tasks → run build → run tests → commit → next phase.
Small tasks = easy for LLM to execute one at a time without losing context.
