# Quick Start: Play Store Build & Deployment

## 🎯 TL;DR - One-Time Setup

### 1. Generate Release Keystore (ONE TIME)
```batch
# Windows Command Prompt or PowerShell
mkdir Attendance-App\android\keystores

cd Attendance-App\android\keystores

keytool -genkey -v -keystore release.keystore ^
  -alias ambrits_key ^
  -keyalg RSA -keysize 2048 ^
  -validity 10000
```

**When prompted, enter:**
- First/Last Name: `Ambrits Training Hub`
- Organization: `Ambrits`
- State: `your_state` (e.g., Maharashtra)
- Country: `IN` (or your country code)
- Keystore Password: `YOUR_STRONG_PASSWORD` ← **SAVE THIS!**
- Key Password: `YOUR_STRONG_PASSWORD` (same as above)

### 2. Create Firestore Admin Code (ONE TIME)
In Firebase Console:
1. Go to Firestore → Create Collection → `config`
2. Add Document → `adminCode`
3. Add Field:
   - Name: `value`
   - Type: String
   - Value: `ADMIN_CODE_HERE` (create a strong code, e.g., `AMBRITS_SECURE_2024`)

### 3. Set Environment Variables (BEFORE EACH BUILD)

#### Windows PowerShell:
```powershell
$env:KEYSTORE_FILE = "C:\Users\YourUser\Attendance-App\android\keystores\release.keystore"
$env:KEYSTORE_PASSWORD = "YOUR_STRONG_PASSWORD"
$env:KEY_ALIAS = "ambrits_key"
$env:KEY_PASSWORD = "YOUR_STRONG_PASSWORD"

# Verify they're set:
echo $env:KEYSTORE_FILE
```

#### Windows Command Prompt (cmd.exe):
```batch
set KEYSTORE_FILE=C:\Users\YourUser\Attendance-App\android\keystores\release.keystore
set KEYSTORE_PASSWORD=YOUR_STRONG_PASSWORD
set KEY_ALIAS=ambrits_key
set KEY_PASSWORD=YOUR_STRONG_PASSWORD

REM Verify:
echo %KEYSTORE_FILE%
```

#### Linux/Mac:
```bash
export KEYSTORE_FILE="/home/user/Attendance-App/android/keystores/release.keystore"
export KEYSTORE_PASSWORD="YOUR_STRONG_PASSWORD"
export KEY_ALIAS="ambrits_key"
export KEY_PASSWORD="YOUR_STRONG_PASSWORD"

# Verify:
echo $KEYSTORE_FILE
```

---

## 🔨 Build Release APK

### Option A: Using npm (Easiest)
```bash
cd Attendance-App

# Full clean build
npm run android -- --mode=release

# Or just build without installing:
cd android
./gradlew app:assembleRelease
```

### Option B: Using Gradle Directly
```bash
cd Attendance-App/android

# Full build
./gradlew app:assembleRelease

# Or debug output:
./gradlew app:assembleRelease --info

# Or with better error messages:
./gradlew app:assembleRelease --stacktrace
```

**Output Location**: `Attendance-App/android/app/build/outputs/apk/release/app-release.apk`

---

## ✅ Verify Release APK is Correctly Signed

```bash
# Check APK signing certificate
keytool -printcert -jarfile app-release.apk

# Windows alternative (if keytool not in PATH):
"C:\Program Files\Java\jdk1.8.0_xxx\bin\keytool" -printcert -jarfile app-release.apk

# You should see:
#   Owner: CN=Ambrits Training Hub, O=Ambrits, ...
#   NOT: CN=Android Debug
```

---

## 📦 Upload to Google Play Store

1. **Create App Listing** (First time only)
   - Go to: https://play.google.com/console
   - Create new app → "Attendance App" or "Ambrits Training Hub"
   - Fill required fields (description, screenshots, etc.)

2. **Upload Release APK**
   - Go to Release section → Production
   - Upload `app-release.apk`
   - Fill in release notes

3. **Add App Permissions & Policies**
   - Privacy Policy URL
   - Permissions explanation
   - Data handling disclosure

4. **Submit for Review**
   - Click "Review"
   - Google reviews in 24-48 hours

---

## 🧪 Testing Before Submission

### Password Validation Testing
```
✓ Try password "test" → FAILS (too short)
✓ Try password "test@123" → FAILS (no uppercase)
✓ Try password "Test123" → FAILS (no special char)
✓ Try password "Test@123" → SUCCESS ✅
```

### Employee ID Testing
```
Register new employee → Should get ID: AMB-001
Register another → Should get ID: AMB-002
(Not TZ-001, TZ-002)
```

### Admin Registration Testing
```
✗ Try admin code "WRONG" → FAILS
✗ Try admin code "ADMIN2024" → FAILS (hardcoded removed)
✓ Try correct admin code from Firestore → SUCCESS ✅
```

### Core Workflow Testing
```
✓ Login works
✓ Check-in with beacon works
✓ Check-out works
✓ Leave request workflow works
✓ Chat/announcements work
✓ Notifications bell works
✓ Admin dashboard works
✓ Employee management works
```

---

## 📝 Version & Build Numbers

Current:
- `package.json`: version "1.0.0"
- `build.gradle`: versionCode 2, versionName "1.1"

For next release:
- Update both to same version
- Increment versionCode by 1 for each Play Store release

---

## ❓ Troubleshooting

### Q: "ERROR_SET_ENVIRONMENT_VARIABLES" error during build
**A**: Environment variables not set. Check:
```bash
# Windows PowerShell:
$env:KEYSTORE_FILE        # Should show path to keystore

# Linux/Mac:
echo $KEYSTORE_FILE        # Should show path to keystore
```

### Q: "Keystore not found" error
**A**: Check path exists:
```bash
# Windows:
dir "C:\Users\YourUser\Attendance-App\android\keystores\release.keystore"

# Linux/Mac:
ls -la /path/to/keystores/release.keystore
```

### Q: Admin registration fails with any code
**A**: Check Firestore `/config/adminCode` document:
1. Firebase Console → Firestore
2. Verify collection "config" exists
3. Verify document "adminCode" exists
4. Verify field "value" has your admin code

### Q: APK still signed with debug keystore
**A**: Verify release build was used:
```bash
# Check which keystore was used:
keytool -printcert -jarfile app-release.apk | findstr "Owner"

# If it shows "Android Debug", the build used debug keystore
# Make sure env variables were set BEFORE building
```

### Q: Build fails with "Gradle sync failed"
**A**: Clean build:
```bash
cd Attendance-App/android
./gradlew clean
./gradlew app:assembleRelease
```

---

## 📊 Build Output Locations

```
Attendance-App/
├── android/
│   ├── keystores/
│   │   └── release.keystore          ← Your release signing key (KEEP SAFE!)
│   └── app/
│       └── build/
│           └── outputs/
│               └── apk/
│                   ├── debug/
│                   │   └── app-debug.apk    ← For testing on device
│                   └── release/
│                       └── app-release.apk  ← For Play Store ✅
```

---

## 🔒 Security Reminders

⚠️ **NEVER:**
- Commit `release.keystore` to git
- Expose `KEYSTORE_PASSWORD` in logs
- Share keystore with untrusted people
- Use debug keystore for Play Store releases

✅ **DO:**
- Store keystore in secure location
- Use strong, unique password
- Set environment variables before each build
- Keep backup of keystore (you can't regenerate it)
- Update admin code in Firestore periodically

---

## 📞 Support

For detailed information, see:
- `PLAY_STORE_SECURITY.md` - Full setup guide
- `android/app/build.gradle` - Build configuration
- `firestore.rules` - Security rules
- `src/context/AuthContext.js` - Auth implementation

---

**Build & deploy with confidence! ✅**
