## 2026-07-31T14:07:45Z
You are teamwork_preview_worker (Worker 1).
Your working directory for metadata/reports is: c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web\.agents\worker_1
Codebase root: c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web
Project root (for firebase.json): c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App

MANDATORY INTEGRITY WARNING:
DO NOT CHEAT. All implementations must be genuine. DO NOT hardcode test results, create dummy/facade implementations, or circumvent the intended task. A Forensic Auditor will independently verify your work. Integrity violations WILL be detected and your work WILL be rejected.

Your Task:
Read `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web\.agents\explorer_1\analysis.md` and `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web\.agents\explorer_1\handoff.md` and execute the full implementation plan:

1. **Install DevDependencies**:
   Inside `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web`:
   Install `vite-plugin-istanbul` and `nyc` as devDependencies (`npm install --save-dev vite-plugin-istanbul nyc`).

2. **Update `firebase.json`**:
   Location: `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\firebase.json`.
   Verify `rewrites` (`**` -> `/index.html`) and update `headers` to include explicit `Cache-Control: no-cache, no-store, must-revalidate` for `/index.html` and `/manifest.webmanifest`, as well as standard HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`) for all routes.

3. **Update `web/vite.config.js`**:
   Import `vite-plugin-istanbul`, add `istanbul({ include: 'src/*', exclude: ['node_modules', 'e2e/', 'dist/'], extension: ['.js', '.jsx', '.ts', '.tsx'], requireEnv: false })` to Vite plugins, enable `sourcemap: true`, and set `chunkSizeWarningLimit: 1000`.

4. **Create `web/e2e/fixtures.js`**:
   Create custom Playwright fixture extending `test` to retrieve `window.__coverage__` on test teardown and save JSON files to `.nyc_output/coverage-[uuid].json`.

5. **Update Playwright E2E Specs**:
   Update `web/e2e/admin.spec.js` and `web/e2e/employee.spec.js` (and any other spec files in `web/e2e/`) to import `test` and `expect` from `./fixtures`.

6. **Update `web/package.json`**:
   Add `nyc` configuration object and helper scripts (`coverage:clean`, `coverage:report`, `test:e2e:coverage`).

7. **Execute Verification & Generate Coverage**:
   - Run `npm run build` inside `web/` and verify 0 warnings/errors.
   - Run `npm run test:e2e:coverage` (or run Playwright E2E suite with local dev server / preview mode and execute `nyc report`).
   - Verify `coverage/` directory is created containing `index.html` (HTML report), `lcov.info`, and text coverage summary table outputted to terminal.

Write your changes report to `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web\.agents\worker_1\changes.md` and handoff to `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web\.agents\worker_1\handoff.md`. Communicate back via send_message when complete.
