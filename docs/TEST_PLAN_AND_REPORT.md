# Ambrits HRMS — Test Plan, Traceability and Test Report

Format follows IEEE 829 / ISO/IEC/IEEE 29119-3 (plan, design/case spec, traceability, summary report).
Version 1.0 · 2026-11-10 · System: `ambrits-attendance` (Firebase) · Repo: `hrms/main`

## 1. Test plan (29119-3 §6.2)

| Item | Value |
|---|---|
| Scope | HRMS web app (`hrms-web`), Firestore rules, Cloud Functions. Out of scope: Hikvision device firmware, Android APK. |
| Levels | L1 build + lint · L2 unit/component (Vitest, `src/**/__tests__`) · L3 integration/browser on Firebase emulator (`tests/greybox/*.cjs`) · L4 security rules (`tests/security/firestore-rules.test.cjs`) · L5 production read-only smoke (`tests/prod-crawl.cjs`, `tests/prod-crosscheck.cjs`) |
| Techniques | Positive, negative (invalid input, denied access), aggressive (bulk/stress, double-click, refresh mid-action), regression test per fixed bug (`[regression]` header) |
| Entry criteria | Code builds; emulator seeded from `tests/greybox/fixtures` |
| Exit / pass criteria | 100% of L1–L4 pass; L5 shows 0 crash, 0 blank page, 0 uncaught console error |
| Suspension | Any L4 failure (security) blocks deploy |
| Environment | Local Firebase emulator (no staging project exists — see §5) |
| Data safety | Prod tested read-only; crawler blocks all write requests (`WRITE_URL`) and dangerous buttons (`DANGER`). Daily Firestore backups, 14-day retention (schedule since 2026-10-11). |
| Roles | Author + tester: developer with AI assistant. Independent reviewer: separate AI reviewer agent (code-only context) 2026-11-10; human reviewer still recommended. Approver: owner. |

## 2. Test case specification (29119-3 §7)

Each test file is the case spec: `describe` = feature, `it` = case with expected result in its name. Run:

```
npm test                       # L2  (vitest)
npm run test:hrms-invariants   # L2  domain invariants
node tests/greybox/<suite>.cjs # L3  one browser suite (emulator)
npm run test:regress           # L3  regression bundle
node tests/security/firestore-rules.test.cjs   # L4
node tests/prod-crawl.cjs      # L5  needs ADMIN_/EMP_ env creds
```

## 3. Requirements → tests traceability

| Requirement area | L2 unit/component | L3 browser (greybox) | L4/L5 |
|---|---|---|---|
| Login, roles, access isolation | `context/__tests__`, `modules/hrms/__tests__/screenAccess`, `test_employee_privilege_isolation.cjs` | employee-login, manager-login, access-live, access-delete, security | rules, prod crawl admin vs employee |
| Employees (add/edit/delete, joiners) | `components/employee/__tests__` (3) | new-joiner, profile-shell, hr-gaps | crawl |
| Separation incl. **Terminated** | `hrmsAccountUtils.test.js` (Terminated offered, → Separated) | offboarding (generic separation flow; Terminated not browser-tested) | — |
| Attendance, calendar, **⚠️ forgot check-out** | `components/__tests__/AttendanceCalendar.missedOut.test.jsx`, `components/attendance` | attendance, manual-attendance, early-left, absent-to-leave, emergency-web, wfh, date-switch | crawl |
| Leave (apply, balance, half-day, withdraw) | `leaveBalance`, `leaveAttackMap`, `components/leave` | leave, unused-leave-pay | crawl (0 prod leave rows) |
| Employee directory listener when access denied | `subscribeEmployeesDenied.test.js` | ess-employee | crawl console check |
| Shifts / schedule | `components/schedule` (2) | shifts-schedule, shift-save-message | — |
| Payroll, payslips, wage | `components/payroll` (10) | payroll, payroll-status, pay-*, payslip-archive, wage-calculator | crosscheck (no prod payslips yet) |
| Letters (letterhead PDF, stamp) | `components/letters` (13) | letters, letters-kinds, letters-long, letters-signature, letters-status | — |
| Recruitment / ATS / forms | `components/recruitment` (20) | careers-ats, hiring-e2e, bulk-*, candidate-*, trainer-apply, forms, job-postings, walkin-candidates | — |
| Onboarding / lifecycle | `components/lifecycle` (2) | onboarding, offboarding | — |
| Performance / appraisal | `components/performance` | performance, appraisal, appraisal-undo | — |
| Assets, documents, expenses, helpdesk, notifications | services tests | assets, documents, expenses, helpdesk, notifications | — |
| Responsive / mobile / usability | — | responsive, mobile-shell, phone-usability, ui-1280, page-sweep | crawl at 390px + 1280px |
| Robustness | — | stress, ats-scale, apply-resilience, read-count, error-log, csp | — |

## 4. Test summary report (29119-3 §7.5) — 2026-11-10

| Level | Result |
|---|---|
| L1 build | Pass |
| L2 unit | 135 files, 1509 tests, all pass |
| L3 browser | Run per change, impact-only (see `docs/CONTEXT.md` for latest runs); no full re-run this cycle |
| L4 rules | Pass |
| L5 prod | Last crawl: admin 4/4 page×width checks OK (attendance, organization at 390/1280px). Employee portal: uncaught snapshot-listener error on Leaves — **fixed** (root cause: employee directory listener had no error handler on permission-denied; now falls back to own profile, test added). `[HRMS] users list denied` log on employee pages is expected (employees may not list staff) — not a defect. |

Defects found and fixed this cycle: 6 (commit 08dfdff), stamp overlap (b310c4a), biometric joiner save (f83abe3), listener crash (this cycle).

## 5. Known gaps / deviations from the standard

| Gap | Risk | Action needed |
|---|---|---|
| No human independent reviewer (IEEE 1012 IV&V) | AI reviewer done 2026-11-10 (1 medium fixed: listener fallback limited to permission-denied) | Owner assigns a second developer to review PRs, or accepts risk |
| No staging environment | Deploys go straight to client | Create 2nd Firebase project `ambrits-attendance-staging` (owner decision, small cost) |
| Leave/payslip not verified with real prod data | Prod has 0 leave requests, SAFA has 0 payslips | Re-run `prod-crosscheck.cjs` after first real leave + first payroll run |
| Write buttons never pressed on prod | Crawl is read-only by design | Covered on emulator (L3); pressing on prod needs owner OK + a test account |
| Shared admin/SAFA passwords | Owner chose to keep | Owner decision recorded |

## 6. Approval

| Role | Name | Signature | Date |
|---|---|---|---|
| Test author | | | |
| Reviewer | | | |
| Owner / approver | | | |
