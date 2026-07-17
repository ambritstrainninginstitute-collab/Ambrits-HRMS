# Handoff Report - Security Audit & Secret Hardening

## Observation

### 1. Tracked Files Containing Secrets / Firebase Config
- `android/app/google-services.json`
  - Tracked in git.
  - Line 19: `"current_key": "AIzaSyBjXq4PxsaNrRskfsKHBmwlbwnnyUSqSDU"`
- `GoogleService-Info.plist`
  - Tracked in git.
  - Line 6: `<string>AIzaSyDc7XUJu92rmpK6wr9ONoSd4ihtCJXL9E8</string>`
- `android/app/build.gradle`
  - Tracked in git.
  - Lines 34-37:
    ```groovy
    release {
        storeFile file("release.keystore")
        storePassword "Ambrits123"
        keyAlias "ambrits-key"
        keyPassword "Ambrits123"
    }
    ```
- Tracked seed/utility scripts containing API keys and plain-text credentials:
  - `seed.js`
    - Line 14: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
  - `generate_mock_data.js`
    - Line 13: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
    - Line 53: `await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');`
  - `maintenance.js`
    - Line 13: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
    - Line 32: `await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');`
  - `web/seed.js`
    - Line 12: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
    - Line 39: `const TEST_PASSWORD = 'Test@1234';`
  - `web/check_roles.js`
    - Line 5: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
  - `web/check_users.js`
    - Line 6: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
    - Line 17: `await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');`
  - `web/fix_roles.js`
    - Line 6: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
    - Line 17: `await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');`
  - `web/upgrade_admin.js`
    - Line 6: `apiKey: 'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY'`
    - Line 18: `await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');`

### 2. Untracked Files containing Secrets in Workspace
- `accounts.json`
  - Plain-text JSON containing complete Firebase Auth user database export, including email addresses, `passwordHash`, and `salt`.
- `seed_production.cjs`
  - Lines 6, 15: apiKeys `AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8` and `AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY`.
  - Line 49: `await signInWithEmailAndPassword(hubAuth, "ambritstrainninginstitute@gmail.com", "REDACTED****");`
  - Line 90: `const seedAdminPass = 'Test@1234';`
- `seed_realtime_status.cjs`
  - Exact same API keys, emails, and passwords as `seed_production.cjs`.
- `diagnose.js`
  - Firebase config and `signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');`
- `change_password.cjs`
  - Hardcoded password reset: `changePassword("alhannan@ambrits.com", "Ambrits@123")`
- `functions/reset_admin_password.js`
  - Line 4: `process.env.GOOGLE_APPLICATION_CREDENTIALS = 'C:\\Users\\SHAZ\\AppData\\Local\\Temp\\service-account-key.json';`
  - Line 19: `password: 'REDACTED*'`
- `web/create_admin_account.js`
  - Firebase config and admin email `ambritstrainninginstitute@gmail.com` with password `REDACTED*`.
- `web/update_admin_password.js`
  - Firebase config, current password `REDACTED*`, and new password `REDACTED****`.

### 3. Git History Exposure
- Commit `25b3f33` ("feat: commit mobile source changes for roles, dashboard, rules, and build") changed secure environment-variable loading to hardcoded credentials in `android/app/build.gradle`.

### 4. Gitignore Status
- `.env` files and `*.keystore` are ignored in `.gitignore`.
- Root/subdirectory utility/seeding scripts (`*.js`, `*.cjs`, `accounts.json`) are NOT ignored. Highly likely to be added to git accidentally via `git add .`.

### 5. Dependency Vulnerabilities (npm audit)
- **Root Project**: 66 vulnerabilities (2 low, 54 moderate, 10 high). Vulnerable packages: `tar`, `postcss`, `semver`, `uuid`, `send`.
- **Web App**: 35 vulnerabilities (32 moderate, 3 high). Vulnerable packages: `undici`, `react-router`, `protobufjs`, `tar`.
- **Cloud Functions**: 19 vulnerabilities (1 low, 14 moderate, 3 high, 1 critical).
  - Critical: `protobufjs` prototype pollution & code injection (GHSA-xq3m-2v4x-88gg, GHSA-66ff-xgx4-vchm).
  - High: `@grpc/grpc-js` DoS.

---

## Logic Chain
1. Git check of `android/app/google-services.json` and `GoogleService-Info.plist` -> tracked -> exposing client keys.
2. File inspection of `android/app/build.gradle` -> hardcoded release keystore passwords -> credentials leaked in active tree.
3. Commit check of `25b3f33` -> diff shows transition from secure system variables to plaintext credentials -> git history contains secrets.
4. Workspace walkthrough -> seed scripts (`seed_production.cjs`, `seed.js`, `web/seed.js`, etc.) contain hardcoded admin logins -> potential database takeover.
5. Workspace check of `accounts.json` -> raw password hashes and emails -> user database exposure risk.
6. Git status -> local scripts are untracked but not ignored -> high risk of future commit.
7. `npm audit` results -> multiple critical/high vulnerabilities -> outdated package risk.

---

## Caveats
- Firebase client API keys (`AIzaSy...`) in `google-services.json` are client-side metadata but should ideally be restricted on Firebase console (API restrictions, app check) to prevent unauthorized API calls.

---

## Conclusion
Codebase is highly exposed to credentials leakage. Key findings:
1. Release signing keys in `android/app/build.gradle` hardcoded.
2. Multiple seeder/diagnostic scripts containing root admin credentials tracked in git or untracked in workspace.
3. Git history contains exposed keystore passwords (commit `25b3f33`).
4. Sensitive user data dump (`accounts.json`) is untracked but not ignored.
5. Outdated packages in `functions/` introduce critical prototype pollution vulnerability.

**Remediation Steps**:
1. Remove hardcoded signing configuration from `android/app/build.gradle` and restore env var loading.
2. Extract all hardcoded credentials from helper/seed/diagnostic scripts. Load them via environment variables or CLI arguments.
3. Delete all local database dumps (`accounts.json`) or add them to `.gitignore`.
4. Update `.gitignore` to block all testing/utility scripts (`*.cjs`, `check_*.js`, `seed*.js`, `diagnose.js`, `accounts.json`).
5. Purge commit `25b3f33` history using `git-filter-repo` to erase credentials.
6. Run `npm audit fix` / update packages (`protobufjs`, `undici`, `@grpc/grpc-js`) in root, `web/`, and `functions/`.

---

## Verification Method
1. Check if git ignores `.env` and scripts:
   `git check-ignore web/seed.js accounts.json`
2. Search codebase for hardcoded passwords:
   `Get-ChildItem -Recurse -File -Exclude node_modules, .git | Select-String "Ambrits123"`
3. Verify dependency fixes:
   `npm audit` in root, `web/`, and `functions/`.
