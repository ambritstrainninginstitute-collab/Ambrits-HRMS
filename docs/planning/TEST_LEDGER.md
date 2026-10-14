# HRMS Test Ledger

Externalised state for the test/fix loop. Survives context limits — read this
first to resume. Newest entries at the bottom of each section.

---

## Environment

| Thing | Status |
|---|---|
| Firestore emulator | ✅ `:8080` |
| Auth emulator | ✅ `:9099` |
| Realtime DB emulator | ✅ `:9000` |
| Emulator UI | ✅ http://127.0.0.1:4000 |
| Dev server (emulator mode) | ✅ `:3001` — `npm run dev:emulator` |
| Dev server (production data) | your own, `:3000` — untouched |
| Docker | ✅ 29.7.2, `strix-sandbox:1.3.0` pulled |
| Strix | ✅ 1.6.2, `STRIX_LLM` + `LLM_API_KEY` set |

### Commands
```
# repo root — start all three emulators
npx firebase emulators:start --only firestore,auth,database --project ambrits-attendance
npm run emulator:seed            # seed fixtures
cd web && npm run dev:emulator   # app on :3000/:3001, emulator-backed
```
Emulator UI (inspect data live): http://127.0.0.1:4000

### Emulator logins (fake, local only)
- `admin@ambrits.test` / `TestAdmin123!` — admin
- `alhannan@ambrits.test` / `TestEmp123!` — manager
- `habiba@ambrits.test` / `TestEmp123!` — employee, **10-min grace**
- `safa@ambrits.test`, `syid@ambrits.test`, `sabita@ambrits.test` / `TestEmp123!`

### Seeded fixture
6 auth users · 6 `users` + 6 `hrms_employees` · **130 attendance records** over
30 days · 4 departments · settings. Edge cases on the last 6 working days:

| Days back | Fixture | Must read as |
|---|---|---|
| 1 | `withinGrace` | PRESENT (Habiba 08:07 on 10-min grace) |
| 2 | `atGraceLimit` | PRESENT (exactly on limit) |
| 3 | `justPastGrace` | LATE (1 min over) |
| 4 | `forgotCheckout` | auto-checkout + HR alert |
| 5 | `normalDay` | ZERO overtime (8h56m on 9h shift) |
| 6 | `realOvertime` | real overtime |

Device always stamps `status: 'late'` for any punch after shift start — the app
must re-derive lateness against per-employee grace. That distinction is the
whole point of the fixture.

---

## Phase log

### Phase 0 — Disarm ✅
- **Deleted** `web/tests/migrate.spec.js` — ran `deleteDoc` on live `users` and
  `attendance` on any bare `npx playwright test`.
- Playwright `baseURL` → localhost; production behind `PW_TARGET=prod`.
- `credentials.js` → env vars, emulator defaults.
- Gitignored + untracked 4 files holding live Firebase session tokens.
- `seed_hrms_firestore.cjs` now refuses to run without emulator or `--production`.

### Phase 1 — Emulator isolation ✅ (verified end to end)

**Two non-obvious blockers, both found by measuring rather than guessing:**

1. **CSP blocked the emulator.** `index.html` ships a Content-Security-Policy
   whose `connect-src` allows Google domains and `'self'`. The emulator is a
   *different origin* (`localhost:8080` vs the dev server port), so the browser
   refused every Firestore request before it left the page — surfacing as
   "Could not reach Cloud Firestore backend", which reads like the emulator is
   down. A Vite plugin widens `connect-src` in emulator mode only; the
   production build's CSP is verified to contain no localhost entry.
2. **Realtime Database was never emulated.** `ChatService` and
   `AttendanceManagement` kept talking to the client's real RTDB. Now on `:9000`.

**Isolation is now verified per-request, not per-host.** The only live calls
are to `ambrits-training-hub` (AIMS — read-only by construction, must stay
live to test incentives). **Zero** requests reach the client's own
`ambrits-attendance` project from any HRMS screen.

Browser-confirmed on `/hrms/attendance`: `5/5 checked in · Active 1 · Left 4 ·
Late 0`. That Late 0 is the point — Safa is past her grace window but has
checked out and checkout wins, while Habiba's 08:07 punch is stamped `late` by
the device and correctly reads as present against her 10-minute grace.


- `firebase.json`: added Auth `:9099`, UI `:4000`, `singleProjectMode`.
- `web/src/config/firebase.js`: `VITE_USE_EMULATOR` switch at the single choke
  point every adapter imports from. AIMS untouched (own named app `aimsApp`).
- `web/.env.emulator` + `dev:emulator` script (Vite `--mode`, no new dependency).
- `scripts/seed_emulator.cjs` — localhost-only guard, firebase-admin modular API.
- `vite.config.js`: PWA dev service worker **off** in emulator mode (it
  intercepts fetch and breaks Firestore's long-poll to the emulator).

**Verified:** authenticated SDK read returns all 6 seeded employees and the
correct edge-case attendance. Firestore rules ARE enforced in the emulator
(unauthenticated reads correctly denied at `firestore.rules:215`).
Browser traffic to live Firestore: **NONE**.

### Phase 2 — White box, payroll first ✅
53 new cases against the four modules that had **zero** coverage.

**Statutory payroll** (28) — EPF ₹15,000 ceiling → ₹1,800 cap · ESI
0.75%/3.25% at the ₹21,000 threshold · Telangana PT slabs · New-Regime TDS.
Two subtle rules pinned explicitly: **ESI Act s.2(22)** (overtime excluded when
testing the ceiling, included in the contribution once eligible) and **§87A
marginal relief** (4% cess applies *after* relief — verified against current
guidance, not assumed).

> Six failed on first run. **All six were my wrong assertions, not defects** —
> the breakdown returns `professionalTax` not `pt`, and a rounded monthly TDS
> figure ×12 needs a tolerance. The calculator was correct throughout,
> including both subtle rules. Good signal on this module's quality.

**Approval engine + leave days** (25) — self-approval blocking under both
`employeeId` and legacy `empId` spellings · admin master-bypass asserted as
deliberate (a single-director institute would otherwise deadlock) ·
terminal-state immutability · transitions never mutate the caller's record
(the UI rolls back optimistic updates from that copy) · sandwich rule
(Fri+Mon = 4 days, lone Friday = 1, wider gap = two separate leaves).

**Suite: 129 passing / 14 files** (was 76 / 12).

---

## Bugs found & fixed

**2026-09-24 — tester-reported Attendance & Time bugs, all fixed and regression-tested:**
1. **Out Time showing the shift's scheduled end time instead of the real punch** — root cause was in the emulator seed generator (`scripts/seed_emulator.cjs`), not the app: its checkout-time math went negative for shifts ending on the hour, producing malformed timestamps (e.g. `"22:-4"`), and several fixtures never varied checkout at all so it always matched shift-end exactly. Fixed the generator so checkout is always realistic and never invalid.
2. **Date picker in Attendance & Time not updating** — real app bug in `AttendanceService.getRecordsInRange`: once a past date returned zero records, that empty result was cached to `localStorage` permanently, so re-seeding or switching dates never re-checked Firestore for that day again. Fixed to only trust non-empty cached results.
3. **Form not submitting** — ran the full 17-test forms suite (create → public apply → save → hiring-board display → hide/duplicate/close) against a freshly-seeded emulator; all pass. No app bug found — points to the tester's local emulator having stale/empty data (same root cause as #2).

Verified: attendance greybox suite 13/13, forms greybox suite 17/17, vitest unit suite 150/150 — all after the fixes.

## Regression tests pinned
- `web/src/modules/hrms/components/attendance/__tests__/attendance-rules.test.js` (12)
- `web/src/modules/hrms/components/ess/__tests__/ess-leave-apply.test.js` (12)
- `web/src/modules/hrms/components/performance/__tests__/kpi.test.js` (5)
- `web/src/modules/hrms/services/__tests__/leaveBalance.test.js`
- Suite total at Phase 1 close: **76 passing / 12 files**

## Next up (Phase 3 — grey box)
The missing layer, and where this app's entire bug history lives: every bug so
far has been "button works, screen updates, **nothing saved**". Playwright
against localhost+emulator, each spec asserting the **Firestore document**
after the UI action, not just the pixels.

Order by blast radius: attendance → payroll → leave → balance → LOP →
approval → payslip → payment → expenses → documents → helpdesk.

Reuse `web/e2e/authHelper.js` (parameterised, handles cache invalidation —
better than the active `tests/helpers/auth.js`) and wire up
`tests/helpers/global-setup.js`, which already writes storage states that
nothing currently consumes.

## Known gaps (not yet addressed)
- `hrmsAccountUtils.js` — `computeAttendanceState` still has no direct unit
  test (covered indirectly by `attendance-rules.test.js`).
- No test at any layer asserts a Firestore document after a UI action. Phase 3.
- Phase 4 not started: concurrency (two HR approving at once — does
  `applyLeaveBalanceDelta`'s `runTransaction` actually hold?), rapid
  double-click idempotency, mid-write interruption, Firestore rules tests via
  the already-installed `@firebase/rules-unit-testing`, and Strix for the
  security surface (Docker + image ready, LLM keys set).
- CI runs only on `main`/`master`, so branch work is untested. Phase 5.
- 20 legacy Playwright specs in `web/tests/` still assert pixels only and were
  written against production; they now default to localhost but need rewriting.
- Production still holds E2E leave rows from earlier verification (reason
  contains "E2E automated check"). Cleanup offered, not yet approved.
- Leaked production password remains in git history — rotating it is your call.
