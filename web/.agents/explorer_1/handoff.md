# Handoff Report — Explorer 1

## 1. Observation
- **Build Execution**: Running `npm run build` inside `web/` builds Vite target in 5.80s and generates 9 output chunks under `web/dist/assets`.
- **Chunk Warning**: `vendor-firebase` bundle is 691.00 kB minified (156.32 kB gzip), triggering Vite chunk size warning `(!) Some chunks are larger than 500 kB after minification.`
- **Firebase Config (`firebase.json`)**:
  - `public` points to `"web/dist"`.
  - `rewrites` maps `"**"` to `"/index.html"`.
  - `headers` rules exist for `/firebase-messaging-sw.js`, `/sw.js`, and static assets (`**/*.@(js|css|...)`), but lack rules for `/index.html`, `/manifest.webmanifest`, and lack HTTP security headers (`X-Content-Type-Options`, `X-Frame-Options`, `X-XSS-Protection`, `Referrer-Policy`).
- **Dependencies (`web/package.json`)**:
  - Playwright version: `@playwright/test` v1.62.1.
  - Missing devDependencies for E2E coverage reporting: `vite-plugin-istanbul` and `nyc`.
- **E2E Specs (`web/e2e/`)**:
  - `e2e/admin.spec.js` and `e2e/employee.spec.js` currently import `test` directly from `@playwright/test`.
  - `playwright.config.js` launches webServer with `npm run dev` on `http://localhost:3000`.

## 2. Logic Chain
1. **PWA & Hosting Caching**: Without explicit `no-cache` headers on `/index.html` and `/manifest.webmanifest`, browsers may serve cached HTML files referencing outdated hashed JS/CSS assets or cached PWA manifest definitions after production deployments. Security headers are also standard best practice for Firebase Hosting.
2. **E2E Coverage Instrumentation**: Vite requires `vite-plugin-istanbul` to instrument source code during `npm run dev` so `window.__coverage__` is present in browser JS memory.
3. **Playwright Data Extraction**: By wrapping Playwright's `test` fixture in `web/e2e/fixtures.js`, every test automatically dumps `window.__coverage__` into `.nyc_output/coverage-[uuid].json` upon completion.
4. **Report Aggregation**: Running `nyc report` merges all JSON files in `.nyc_output/` and generates text summaries, HTML reports (`coverage/index.html`), and `lcov.info`.

## 3. Caveats
- `vite-plugin-istanbul` instruments code during dev server startup. It should be excluded from production builds (or kept conditioned/scoped to test environment) so production bundle sizes remain unaffected.
- If Playwright tests perform hard reloads (`page.goto('/')` without SPA transition), `window.__coverage__` resets for that page. The fixture extracts `window.__coverage__` at the end of the test run, which covers all cumulative coverage up to test completion.

## 4. Conclusion
The codebase is in a healthy state for production builds and E2E test execution. Implementing `vite-plugin-istanbul`, `nyc`, custom Playwright coverage fixtures (`e2e/fixtures.js`), and header optimizations in `firebase.json` will provide complete E2E code coverage reporting and hardened production hosting configurations.

## 5. Verification Method
1. **Production Build Verification**:
   ```bash
   cd web
   npm run build
   ```
   *Expected Output*: Build succeeds without chunk size warning (when `chunkSizeWarningLimit: 1000` is configured).
2. **E2E Coverage Verification**:
   ```bash
   cd web
   npm run test:e2e:coverage
   ```
   *Expected Output*:
   - Playwright tests run and pass.
   - `.nyc_output/` contains JSON coverage files.
   - Terminal prints text coverage summary table.
   - `coverage/index.html` and `coverage/lcov.info` are created.
