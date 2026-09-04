# Changes Report — Worker 1

## Summary of Changes

1. **DevDependencies Installation (`web/package.json`)**:
   - Installed `vite-plugin-istanbul` (^9.0.1) and `nyc` (^18.0.0) as devDependencies.

2. **Firebase Hosting Header Configuration (`firebase.json`)**:
   - Updated `hosting.headers` in `c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\firebase.json`.
   - Added explicit `Cache-Control: no-cache, no-store, must-revalidate` for `/index.html` and `/manifest.webmanifest` (in addition to existing `/sw.js` and `/firebase-messaging-sw.js`).
   - Maintained long-term immutable caching for static assets (`**/*.@(js|css|png|jpg|svg|woff2)`).
   - Added global standard HTTP security headers across all routes (`**`):
     - `X-Content-Type-Options: nosniff`
     - `X-Frame-Options: DENY`
     - `X-XSS-Protection: 1; mode=block`
     - `Referrer-Policy: strict-origin-when-cross-origin`

3. **Vite Configuration Update (`web/vite.config.js`)**:
   - Imported `vite-plugin-istanbul`.
   - Added `istanbul({ include: 'src/*', exclude: ['node_modules', 'e2e/', 'dist/'], extension: ['.js', '.jsx', '.ts', '.tsx'], requireEnv: false })` to Vite plugins array.
   - Updated build options: set `sourcemap: true` and `chunkSizeWarningLimit: 1000`.

4. **Custom Playwright Fixture Creation (`web/e2e/fixtures.js`)**:
   - Extended Playwright's base `test` fixture to evaluate `window.__coverage__` on test page teardown.
   - Saves coverage JSON objects to `.nyc_output/coverage-[uuid].json`.

5. **Playwright Spec Imports Update (`web/e2e/admin.spec.js` and `web/e2e/employee.spec.js`)**:
   - Updated imports from `@playwright/test` to `./fixtures` in `web/e2e/admin.spec.js` and `web/e2e/employee.spec.js`.

6. **Package Scripts & NYC Config (`web/package.json`)**:
   - Added `nyc` configuration section targeting `src/**/*`.
   - Added scripts:
     - `"test:e2e": "playwright test"`
     - `"coverage:clean": "node -e \"fs.rmSync('.nyc_output',{recursive:true,force:true});fs.rmSync('coverage',{recursive:true,force:true})\""`
     - `"coverage:report": "nyc report --reporter=html --reporter=text --reporter=lcov --report-dir=coverage"`
     - `"test:e2e:coverage": "npm run coverage:clean && npm run test:e2e && npm run coverage:report"`

7. **Verification & Report Generation**:
   - Executed `npm run build`: built in 10.29s with 0 warnings (no chunk size warnings, sourcemaps generated).
   - Executed `npm run test:e2e:coverage`: 4/4 Playwright tests passed cleanly in 1.0m.
   - Generated coverage artifacts in `web/coverage/` (`index.html`, `lcov.info`, and text summary table).
