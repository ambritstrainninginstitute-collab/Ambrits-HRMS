# Project Plan: Production Build Verification & Playwright E2E Code Coverage Reporting

## Target & Scope
- Working directory: `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web`
- Task 1: Verify `firebase.json` routing rewrites, headers, and `npm run build` production compatibility.
- Task 2: Integrate Playwright E2E test code coverage reporting via `vite-plugin-istanbul` or equivalent, collect browser coverage during E2E test execution, and produce coverage metrics in `coverage/`.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Architecture & Codebase Exploration | Inspect package.json, vite config, firebase.json, Playwright setup, and existing E2E specs | None | DONE |
| 2 | Implementation (Build & Coverage) | Configure firebase.json, instrument Vite dev config for istanbul coverage, update Playwright fixtures/config to save `window.__coverage__`, configure coverage generation scripts | M1 | DONE |
| 3 | Review, Verification & Audit | Execute build & E2E tests, verify coverage report generation in `coverage/`, verify output percentage metrics, run Forensic Integrity Audit | M2 | DONE |

## Interface Contracts & Configuration Standards
- Build Command: `npm run build`
- Test Command: `npx playwright test` (or `npm run test:e2E` / equivalent)
- Coverage Output Directory: `coverage/` (HTML, lcov, summary)
- Hosting Config: `firebase.json` (rewrites to index.html for SPA, headers for caching/security)
