# Investigation Report — Project Testing Environment

## 1. Observation
- File `Attendance-App/package.json` scripts:
  - `"test": "jest --passWithNoTests"`
  - `"test:unit": "jest src/services/__tests__ --verbose"`
  - `"test:rules": "jest tests/firestore-rules.test.js --testEnvironment node --forceExit"`
- Command `npm run test` executed 11 test suites. 10 passed, 1 failed:
  - `PASS src/services/__tests__/AttendanceService.test.js`
  - `PASS web/src/services/__tests__/AttendanceService.web.test.js`
  - `PASS src/services/__tests__/BLEService.test.js`
  - `PASS __tests__/rbac_sync.test.js`
  - `PASS __tests__/cloud_functions.test.js`
  - `PASS __tests__/integration_smoke.test.js`
  - `PASS src/context/__tests__/AuthContext.test.js`
  - `PASS __tests__/aggressive.test.js`
  - `PASS src/screens/auth/__tests__/LoginScreen.test.js`
  - `PASS src/screens/chat/__tests__/ChatScreen.test.js`
  - `FAIL tests/firestore-rules.test.js`
- Verbatim SyntaxError in `npm run test`:
  ```
  C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\node_modules\@firebase\util\dist\postinstall.mjs:2
  export { getDefaultsFromPostinstall };
  ^^^^^^
  SyntaxError: Unexpected token 'export'
    at Object.require (tests/firestore-rules.test.js:18:5)
  ```
- Command `npm run test:rules` output:
  ```
  TypeError: fetch failed
  TypeError: Cannot read properties of undefined (reading 'clearFirestore')
    at Object.clearFirestore (tests/firestore-rules.test.js:45:17)
  ```
- Command `npx firebase emulators:exec "npm run test:rules" --only firestore --project ambrits-attendance-test` output:
  ```
  Error: firebase-tools no longer supports Java version before 21. Please install a JDK at version 21 or above to get a compatible runtime.
  ```
- Command `java -version` output:
  ```
  java version "17.0.11" 2024-04-16 LTS
  Java(TM) SE Runtime Environment (build 17.0.11+7-LTS-207)
  Java HotSpot(TM) 64-Bit Server VM (build 17.0.11+7-LTS-207, mixed mode, sharing)
  ```
- Directory `C:\Program Files\Java` subdirectories:
  - `jdk-1.8`, `jdk-17`, `jdk1.8.0_251`, `jre1.8.0_421`, `jre1.8.0_471`, `latest`
- File `device-tracking/package.json` contains:
  - `"test": "jest --passWithNoTests"`
- Search for test files in `device-tracking/` returned 0 JS/TS files.

## 2. Logic Chain
- `npm run test` executes Jest -> 10 suites pass -> unit/integration coverage for services, screens, contexts, offline sync verified.
- `tests/firestore-rules.test.js` imports `@firebase/rules-unit-testing` -> pulls ESM file `@firebase/util/dist/postinstall.mjs` -> Jest standard Node environment lacks ESM compiler loader configuration for node_modules -> SyntaxError.
- `--testEnvironment node` option in `npm run test:rules` bypasses ESM transpilation syntax error -> connects to localhost:8080 -> emulator absent -> `TypeError: fetch failed`.
- `npx firebase emulators:exec` starts local emulator -> checks host JDK version -> JDK version 17 < 21 -> process exits.

## 3. Caveats
- Firestore Security Rules tests (`tests/firestore-rules.test.js`) not verified because emulator failed to start.
- `device-tracking/` app has no automated test coverage.

## 4. Conclusion
- Testing framework: Jest (v29.7.0).
- Outcome: 10 suites pass (241 tests), 1 suite fails (22 tests blocked).
- Actionable recommendation: Upgrade host JDK to version 21+ to run Firestore Security Rules.

## 5. Verification Method
- Execute `npm run test` in `Attendance-App/` to verify unit and integration tests.
- Upgrade JDK to 21+ -> run `npx firebase emulators:exec "npm run test:rules" --only firestore --project ambrits-attendance-test` to verify firestore rules tests.
