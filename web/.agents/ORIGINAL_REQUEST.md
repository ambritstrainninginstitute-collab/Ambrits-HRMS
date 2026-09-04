# Original User Request

## 2026-07-31T19:33:21Z

<USER_REQUEST>
Verify build production configurations and setup E2E test code coverage reporting for the Attendance App PWA.

Working directory: c:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\web
Integrity mode: development

## Requirements

### R1. Verify Hosting Configurations
- Validate build output compatibility (`npm run build`).
- Verify routing rewrites and headers configurations inside `firebase.json` to ensure clean navigation in the deployed environment.

### R2. Playwright E2E Test Coverage Reporting
- Integrate coverage instrumentation (e.g. via `vite-plugin-istanbul`) into the Vite PWA dev configuration.
- Update Playwright E2E configuration and specs to collect, merge, and save code coverage data during test execution.
- Generate standard coverage reports (e.g. HTML, lcov).

## Acceptance Criteria

### Verification & Coverage
- [ ] Production build succeeds with 0 compile warnings or errors.
- [ ] Running E2E tests generates a coverage report in the `coverage` directory.
- [ ] Overall test coverage percentage metrics are successfully outputted to the terminal or report files.
</USER_REQUEST>
