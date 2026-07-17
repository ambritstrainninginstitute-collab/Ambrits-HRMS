# Handoff Report - Security Audit & Secret Hardening

## 1. Observation

### A. Environment Files and Git Status
- `.env` and `web/.env` ignored in `.gitignore` (line 59: `.env`, line 61: `.env.*`).
- Root `.env` contains plaintext keystore credentials:
  ```
  KEYSTORE_PASSWORD=ambritsrelease123
  KEY_ALIAS=ambrits-alias
  KEY_PASSWORD=ambritsrelease123
  ```
- No `.env` or `web/.env` in git commit history (`git log --oneline -- .env` and `git log --oneline -- web/.env` returned empty).

### B. Tracked Firebase Configurations containing API Keys
- `GoogleService-Info.plist` (tracked in git) contains API key:
  ```xml
  <key>API_KEY</key>
  <string>AIzaSyDc7XUJu92rmpK6wr9ONoSd4ihtCJXL9E8</string>
  ```
- `android/app/google-services.json` (tracked in git) contains API key:
  ```json
  "api_key": [
    {
      "current_key": "AIzaSyBjXq4PxsaNrRskfsKHBmwlbwnnyUSqSDU"
    }
  ]
  ```

### C. Hardcoded Master Credentials & Fallback Keys
- Multiple utility scripts (`.cjs`) in root directory contain hardcoded master developer credentials:
  - Email: `ambritstrainninginstitute@gmail.com`
  - Password: `REDACTED****`
  - Verbatim snippet from `fetch_hannan.cjs` (and 10 other files):
    ```javascript
    await signInWithEmailAndPassword(authAtt, "ambritstrainninginstitute@gmail.com", "REDACTED****");
    ```
- `src/context/AuthContext.js` contains hardcoded Firebase API keys:
  ```javascript
  const API_KEY = auth().app.options.apiKey || 
                  (Platform.OS === 'ios' 
                    ? 'AIzaSyDc7XUJu92rmpK6wr9ONoSd4ihtCJXL9E8' 
                    : 'AIzaSyBjXq4PxsaNrRskfsKHBmwlbwnnyUSqSDU');
  ```
  and hardcoded Web API key for synchronization:
  ```javascript
  const WEB_API_KEY = 'AIzaSyCK4cDL_X6auBAPTYUK5PoKNPBU_62mRi8';
  ```
- `web/public/firebase-messaging-sw.js` contains hardcoded Firebase credentials:
  ```javascript
  firebase.initializeApp({
    apiKey:            'AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY',
    ...
  });
  ```
- `diagnose.js` contains hardcoded admin test credentials:
  ```javascript
  await signInWithEmailAndPassword(auth, 'seed_admin@ambrits.test', 'Test@1234');
  ```
- `functions/reset_admin_password.js` contains hardcoded reset password:
  ```javascript
  await auth.updateUser(user.uid, { password: 'REDACTED*' });
  ```

### D. Plaintext Password Storage in Firestore
- `src/context/AuthContext.js` stores plaintext password during sync with Web Firestore (lines 255-257):
  ```javascript
  body: JSON.stringify({
    fields: {
      ...
      password: { stringValue: password },
      ...
    }
  })
  ```
- `change_password.cjs` stores plaintext password (lines 37-39):
  ```javascript
  if (!snap.empty) {
    await snap.docs[0].ref.update({ password: newPassword });
    console.log(`✅ Saved plaintext password to Web Dashboard Firestore so Admin can view it later.`);
  }
  ```

### E. Untracked Sensitive Files & Incomplete Gitignore
- `accounts.json` in root directory contains JSON dump of user accounts (emails, password hashes, salts). File is untracked but not listed in `.gitignore`.
- Root `.cjs` utility files containing credentials are untracked but not listed in `.gitignore`.
- Missing service account file references in `.gitignore` (e.g. `*-service-account.json`, `*-firebase-adminsdk-*.json`).

### F. Dependency Vulnerability Scans (`npm audit`)
- **Root (React Native / Expo)**: 66 vulnerabilities (2 low, 54 moderate, 10 high). Vulnerable packages include `semver`, `tar`, `uuid`, `metro`.
- **Web (React)**: 35 vulnerabilities (32 moderate, 3 high). Vulnerable packages include `undici`, `react-router`.
- **Functions**: 19 vulnerabilities (1 low, 14 moderate, 3 high, 1 critical). Critical vulnerability in `protobufjs` (prototype pollution / RCE).

---

## 2. Logic Chain
1. Git history and ignored file statuses show `.env` and `web/.env` are not tracked in git (A).
2. However, firebase client credentials/API keys are hardcoded in tracked files `GoogleService-Info.plist` and `android/app/google-services.json` (B) as well as fallback strings in source code (C).
3. Plaintext password storage in Firestore collection exists in registration sync flow and change password script (D). This compromises user credential integrity since Firestore document fields are stored unhashed.
4. Untracked files containing developer credentials/passwords (`*.cjs` scripts, `accounts.json`) are currently vulnerable to accidental commit because they are missing from `.gitignore` (E).
5. Vulnerability scan reports outdated dependencies containing high and critical vulnerabilities, particularly in Firebase functions using old `protobufjs` version (F).

---

## 3. Caveats
- Firebase client API keys (AizaSy...) are generally public client-side identifiers needed to connect to Firebase. However, hardcoding them directly in source control exposes them to metadata extraction.
- External API limits/quotas and Firestore security rules were not verified.

---

## 4. Conclusion
The repository has critical security weaknesses:
1. **Plaintext Password Exposure**: User passwords stored in plaintext in the Firestore `users` collection.
2. **Hardcoded Credentials**: Master developer credential (`ambritstrainninginstitute@gmail.com` / `REDACTED****`) and admin credentials are hardcoded across multiple utility scripts.
3. **Weak Git Ignore Configuration**: Sensitive files like `accounts.json` and credential-heavy utility scripts are untracked but not ignored.
4. **Vulnerable Dependencies**: 1 critical and 16 high vulnerabilities across root, web, and functions projects.

### Proposed Remediation Steps:
1. **Remove Plaintext Password Saving**: Remove `password` field from the Firestore user profile document write/update logic in `src/context/AuthContext.js` and `change_password.cjs`.
2. **Move Secrets to Environment/EAS**: Move `KEYSTORE_PASSWORD` and `KEY_PASSWORD` to EAS Secrets for mobile build, and use environment variables for fallback API keys.
3. **Harden `.gitignore`**: Append the following to `.gitignore`:
   ```gitignore
   # Sensitive credential files
   accounts.json
   *-service-account.json
   *-firebase-adminsdk-*.json
   
   # Untracked admin scripts
   *.cjs
   ```
4. **Upgrade Dependencies**: Update `protobufjs`, `undici`, and `semver` dependencies via `npm update` or manual package updates.

---

## 5. Verification Method
1. Run `git status` to verify `accounts.json` and root `.cjs` files are no longer listed as untracked once `.gitignore` is updated.
2. Run `npm run test` in root directory to execute Jest tests:
   ```powershell
   npm run test
   ```
3. Run `npm audit` inside `functions/` directory to verify critical vulnerabilities are resolved after updates.
