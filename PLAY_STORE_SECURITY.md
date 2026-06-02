# Play Store Security & Build Checklist

## ✅ Security Updates Applied

### 1. Employee ID Format Changed: TZ → AMB
- **File**: `src/context/AuthContext.js`
- **Change**: Employee IDs now use `AMB-001` prefix instead of `TZ-001`
- **Impact**: All new employee registrations will have the new format
- **Note**: Existing `TZ-*` IDs won't auto-convert; consider data migration if needed

### 2. Hardcoded Admin Code Removed
- **File**: `src/context/AuthContext.js`
- **Change**: Removed hardcoded fallback `ADMIN2024`. Admin code must now exist in Firestore config.
- **Impact**: Stronger security; prevents default admin registration

### 3. API Key Security Comments
- **File**: `src/context/AuthContext.js`
- **Change**: Added security comments explaining API key usage
- **Impact**: Developers aware of the exposure; key is restricted to Sign Up only in Firebase console
- **Next Step**: Implement Cloud Function backend for user creation in production

### 4. Password Validation Strengthened
- **Files**: `src/utils/helpers.js`, `src/screens/auth/RegisterScreen.js`, `src/screens/admin/EmployeeManagement.js`
- **Requirements**: 8+ chars, 1 uppercase, 1 number, 1 special character
- **Impact**: Prevents weak passwords; aligns with Play Store security standards

### 5. Firestore Security Rules Tightened
- **File**: `firestore.rules`
- **Changes**:
  - Employee counter (employeeCounter) restricted to admins only → prevents ID manipulation
  - User read access restricted to own profile + admin reads all → prevents user enumeration
- **Impact**: Significantly improved data security

### 6. Android Build Configuration Secured
- **File**: `android/app/build.gradle`
- **Changes**:
  - Removed debug keystore hardcoding
  - Moved to environment variables: `KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`
  - Enabled ProGuard minification and shrinking for release builds
  - Set `debuggable = false` for release builds
- **Impact**: Can now build release APKs properly signed for Play Store

### 7. ProGuard Rules Enhanced
- **File**: `android/app/proguard-rules.pro`
- **Changes**:
  - Added sensitive class preservation (auth, services)
  - Enabled logging stripping in production
  - Added crash reporting line numbers
- **Impact**: Better obfuscation while preserving critical code; smaller APK size

### 8. Firestore Admin Code Validation
- **File**: `src/context/AuthContext.js`
- **Change**: Admin registration now requires config document in Firestore
- **Setup Required**: Add to Firestore `/config/adminCode` document:
  ```json
  {
    "value": "YOUR_STRONG_ADMIN_CODE_HERE"
  }
  ```
- **Impact**: Admins cannot bypass registration without proper configuration

---

## 🔧 Setup Instructions for Release Builds

### Step 1: Create Release Keystore
```bash
# On Windows (in Project folder):
keytool -genkey -v -keystore android/keystores/release.keystore ^
  -alias ambrits_key ^
  -keyalg RSA -keysize 2048 ^
  -validity 10000 ^
  -storetype JKS

# On Linux/Mac:
keytool -genkey -v -keystore android/keystores/release.keystore \
  -alias ambrits_key \
  -keyalg RSA -keysize 2048 \
  -validity 10000 \
  -storetype JKS
```

When prompted:
- **First/Last Name**: Ambrits Training Hub
- **Organization**: Ambrits (or your company)
- **State**: Your State
- **Country Code**: Your Country
- **Keystore Password**: Create a STRONG password (save this!)
- **Key Password**: Same as keystore password

### Step 2: Set Environment Variables
#### Windows (PowerShell):
```powershell
$env:KEYSTORE_FILE = "C:\Users\YourUser\path\to\Attendance-App\android\keystores\release.keystore"
$env:KEYSTORE_PASSWORD = "your_keystore_password"
$env:KEY_ALIAS = "ambrits_key"
$env:KEY_PASSWORD = "your_keystore_password"
```

#### Linux/Mac (bash):
```bash
export KEYSTORE_FILE="/path/to/Attendance-App/android/keystores/release.keystore"
export KEYSTORE_PASSWORD="your_keystore_password"
export KEY_ALIAS="ambrits_key"
export KEY_PASSWORD="your_keystore_password"
```

### Step 3: Build Release APK
```bash
cd Attendance-App

# Clean build
npm run android -- --mode=release --no-packager

# Or using Gradle directly:
cd android
./gradlew app:assembleRelease
```

APK will be generated at: `android/app/build/outputs/apk/release/app-release.apk`

---

## 📋 Pre-Play Store Submission Checklist

- [ ] Test login with strong password (8+ chars, uppercase, number, symbol)
- [ ] Test employee registration — verify new employees get AMB-XXX ID
- [ ] Test admin registration with correct admin code from Firestore
- [ ] Verify admin code from hardcoded value FAILS (security check)
- [ ] Test leave request workflow (no breaks expected)
- [ ] Test attendance check-in/out with beacon
- [ ] Test chat and announcements
- [ ] Verify no sensitive data in logs (Release build)
- [ ] Build release APK successfully with environment variables set
- [ ] Verify APK is signed with release keystore (not debug)

### Verify Release Build:
```bash
# Check APK signing
keytool -printcert -jarfile app-release.apk | findstr "Owner"

# Should show your Ambrits company info, NOT "Android Debug"
```

---

## ⚠️ Important Notes

### Admin Code Setup
Before deploying to production, create the admin code in Firestore:
1. Go to Firebase Console → Firestore
2. Create collection: `config`
3. Create document: `adminCode`
4. Add field: `value` (string) = your strong random code (e.g., `ADMIN_SEC_2024_STRONG`)

### API Key Security
The Firebase Web API key (`AIzaSyDkb5ypDDKTVdfP0SQ8ODk9MC4u2jui2sY`) is currently used for user creation. This is safe because:
- The key is **restricted** to "Identity Toolkit API" sign-up method only in Firebase Console
- In production, migrate this to a **Cloud Function backend** for better security

### Password Requirements
Users must now create passwords with:
- Minimum 8 characters
- At least 1 uppercase letter
- At least 1 number
- At least 1 special character (!@#$%^&*...)

Example valid passwords: `MyPass@123`, `Ambrits!2024`

### Firestore Rules Enforcement
The new Firestore rules prevent:
- Direct employee ID counter manipulation
- User profile enumeration (employees can't see other employee IDs)
- Unauthorized data access

**Test these rules before submission!**

---

## 🐛 Troubleshooting

### Release Build Fails: "ERROR_SET_ENVIRONMENT_VARIABLES"
**Solution**: Set the four environment variables (see Step 2 above)

### Keystore Not Found
**Solution**: Ensure `android/keystores/release.keystore` exists and path is correct

### APK Not Signing
**Solution**: Verify keystore password and alias are correct:
```bash
keytool -list -v -keystore android/keystores/release.keystore
```

### Admin Registration Fails
**Solution**: Check Firestore `/config/adminCode` document has `value` field with your code

---

## ✨ Next Steps for Production

1. **Cloud Function for User Creation**: Move `adminCreateUser()` to a backend Cloud Function
   - Removes API key from client
   - Better audit logging
   - More secure token handling

2. **Email Verification**: Add mandatory email verification on registration

3. **Two-Factor Authentication**: Optional 2FA for admin accounts

4. **Rate Limiting**: Implement rate limits on authentication endpoints

5. **Penetration Testing**: Before Play Store launch, conduct security audit
