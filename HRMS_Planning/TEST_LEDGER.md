# HRMS Test Ledger

Externalised state for the test/fix loop. Survives context limits — read this
first to resume. Newest entries at the bottom of each section.

---

## Environment

| Thing | Status |
|---|---|
| Firestore emulator | ✅ `:8080` |
| Auth emulator | ✅ `:9099` |
| Emulator UI | ✅ http://127.0.0.1:4000 |
| Dev server (emulator mode) | ✅ `:3001` — `npm run dev:emulator` |
| Dev server (production data) | your own, `:3000` — untouched |
| Docker | ✅ 29.7.2, `strix-sandbox:1.3.0` pulled |
| Strix | ✅ 1.6.2, `STRIX_LLM` + `LLM_API_KEY` set |

### Commands
```
npm run emulator          # start Firestore + Auth (repo root)
npm run emulator:seed     # seed fixtures (repo root)
cd web && npm run dev:emulator   # app on :3001, emulator-backed
```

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

### Phase 1 — Emulator isolation ✅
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

### Open — app login against emulator
App UI login does not complete on `:3001` (bounces back to the login screen),
while the same credentials authenticate fine via the SDK directly. Suspect
`AuthContext` profile-lookup path. Not a blocker for the SDK/greybox layer.
Next action: trace `AuthContext.jsx` against the emulator.

---

## Bugs found & fixed
_(none yet this phase — Phase 2 onward)_

## Regression tests pinned
- `web/src/modules/hrms/components/attendance/__tests__/attendance-rules.test.js` (12)
- `web/src/modules/hrms/components/ess/__tests__/ess-leave-apply.test.js` (12)
- `web/src/modules/hrms/components/performance/__tests__/kpi.test.js` (5)
- `web/src/modules/hrms/services/__tests__/leaveBalance.test.js`
- Suite total at Phase 1 close: **76 passing / 12 files**

## Known gaps (not yet addressed)
- `StatutoryPayrollCalculator.js`, `HrmsEngine.js`, `ApprovalWorkflowEngine.js`,
  `hrmsAccountUtils.js` — **zero** unit coverage. Phase 2 target, payroll first.
- No test at any layer asserts a Firestore document after a UI action. Phase 3.
- CI runs only on `main`/`master`, so branch work is untested. Phase 5.
- Production still holds E2E leave rows from earlier verification (reason
  contains "E2E automated check"). Cleanup offered, not yet approved.
