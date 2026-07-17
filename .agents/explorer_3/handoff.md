# Observation

## Build Scripts
`web/package.json` lines 6-10:
```json
  "scripts": {
    "dev": "vite",
    "build": "vite build",
    "preview": "vite preview"
  },
```

## Dev / Build Tools
`web/package.json` devDependencies:
```json
  "devDependencies": {
    "@babel/core": "^7.29.7",
    "@babel/preset-env": "^7.29.7",
    "@babel/preset-react": "^7.29.7",
    "@vitejs/plugin-react": "^4.3.0",
    "babel-jest": "^29.7.0",
    "jest": "^29.7.0",
    "vite": "^5.2.0",
    "vite-plugin-pwa": "^0.20.0",
    "workbox-window": "^7.1.0"
  }
```
`web/capacitor.config.ts` content:
```typescript
import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.ambrits.attendance',
  appName: 'Ambrits Attendance',
  webDir: 'dist',
  android: {
    backgroundColor: '#004AAD',
  },
};

export default config;
```
`web/babel.config.cjs` content:
```javascript
module.exports = {
  presets: [
    ['@babel/preset-env', { targets: { node: 'current' } }],
    ['@babel/preset-react', { runtime: 'automatic' }]
  ]
};
```
Database utility/maintenance scripts:
`web/check_records.js`, `web/check_roles.js`, `web/check_users.js`, `web/create_admin_account.js`, `web/downgrade_ach.js`, `web/fix_roles.js`, `web/list_users.js`, `web/seed.js`, `web/set_single_admin.js`, `web/set_single_admin2.js`, `web/update_admin_password.js`, `web/upgrade_admin.js`.

## Test Configuration
- Test suite located at `web/src/services/__tests__/AttendanceService.web.test.js`.
- No `"test"` script in `web/package.json` `"scripts"`.
- Root `package.json` test scripts:
```json
    "test": "jest --passWithNoTests",
    "test:unit": "jest src/services/__tests__ --verbose",
    "test:rules": "jest tests/firestore-rules.test.js --testEnvironment node --forceExit",
```
- Running `npx jest` inside `web/` output:
```
PASS src/services/__tests__/AttendanceService.web.test.js (10.759 s)
Test Suites: 1 passed, 1 total
Tests:       6 passed, 6 total
```

# Logic Chain
- `web/package.json` has `dev`, `build`, `preview` scripts -> Vite dev server, build bundling, preview execution.
- `web/package.json` has `vite`, `vite-plugin-pwa`, `workbox-window` -> Vite used as bundler; VitePWA configures sw.js, web app manifest, offline asset caching.
- `web/package.json` has `@capacitor/core`, `@capacitor/cli`, `@capacitor/android` -> Capacitor wraps compiled web/dist/ into android APK targeting com.ambrits.attendance.
- `web/package.json` has ESM `type: module` -> allows direct run of node maintenance ESM scripts.
- `web/package.json` has `jest` + `babel-jest` devDependencies without local test script -> unit tests exist but must run via explicit `npx jest` execution.
- Jest resolves `web/babel.config.cjs` -> transforms JSX/React ESM components for Node compatibility during test execution.

# Caveats
- No local PWA E2E tests (Playwright/Cypress) configured inside `web/` folder. Playwright configs exist only at root level (`.playwright-mcp`).

# Conclusion
- Build scripts: `npm run dev` (Vite dev server), `npm run build` (Vite bundle to `dist/`), `npm run preview` (Vite preview).
- Dev/build tools: Vite 5, VitePWA plugin, Capacitor wrapper, Babel, Node ESM database tools.
- Web test configs: Jest unit testing configured via local Babel options, running `npx jest` inside `web/` fires unit tests in `src/services/__tests__/`. All 6 tests pass.

# Verification Method
- Run terminal command: `cd web && npx jest`
- Expected: 6 tests pass.
