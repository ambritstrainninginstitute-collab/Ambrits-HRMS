# Ambrits Attendance Management System — Complete Engineering Chronicles (15-8-context.md)

---

## 📖 Executive Summary & System Overview

The **Ambrits Attendance Management System** is an enterprise-grade, multi-platform attendance, workforce management, and communication ecosystem built for Ambrits. It bridges physical hardware biometric devices (Hikvision Face Recognition Terminals) with cross-platform mobile apps (React Native / Android / iOS) and an administrative Web PWA (React + Vite + Firebase).

### Primary System Components
1. **Mobile Android & iOS Application** (`Attendance-App/src`):
   - React Native 0.73.6 + Hermes engine.
   - Low Energy Bluetooth (BLE) background advertising & scanning for office geofencing.
   - Employee dashboard, live check-in timer, missed checkout claims, leave requests, real-time company chat.
   - Client-side 1-page executive Excel report generator (`ExcelJS`, `react-native-fs`, `react-native-share`).
2. **Administrative Web Application** (`Attendance-App/web/src`):
   - React 18 + Vite SPA hosted on Firebase Hosting (`https://ambrits-attendance.web.app`).
   - Executive Analytics Dashboard, Interactive Pie Charts, Daily Attendance Bar Graphs, Shift Schedule Editor.
   - 1-Page Consolidated Excel `.xlsx` workbook exporter.
   - Time correction modals, WFH approval gates, and multi-department communication hub.
3. **Hardware Biometric Terminal Integration Layer** (`hikvision_poller.js`, `functions`):
   - ISAPI XML polling & webhook receiver for Hikvision face recognition terminals.
   - Multi-identifier identity resolver (`hikvisionId` $\leftrightarrow$ `employeeId` $\leftrightarrow$ `email` $\leftrightarrow$ `authUid`).
   - Timezone reconciliation (IST UTC+5:30 vs Firestore UTC timestamps).
4. **Cloud Backend & Database** (`Firebase Firestore`, `Realtime Database`, `Cloud Functions`):
   - Serverless event-driven architecture with atomic transactions, security rules, and midnight auto-checkout cron jobs.

---

## 🏛️ Comprehensive Architecture & Data Schemas

### 1. Firestore Collections Architecture

#### A. Collection: `users/{userId}`
Stores employee profiles, authentication metadata, and custom shift schedules.
```typescript
interface UserProfile {
  id: string;                         // Firebase Auth UID
  name: string;                       // Full name (e.g. "SAFA", "AL HANNAN")
  email: string;                      // Login email
  role: 'admin' | 'employee';         // Access control role
  employeeId: string;                 // Standardized ID (e.g. "AMB-001", "AMB-002")
  hikvisionId?: string | number;      // Biometric Machine ID (e.g. 1, 2, 3, 4, 5, 6, 9)
  department: string;                 // e.g. "Engineering", "Design", "Sales", "HR"
  jobTitle?: string;                  // e.g. "Senior Trainer", "Counselor"
  phone?: string;                     // Contact phone number
  allowWFH: boolean;                  // Whether remote WFH check-in is allowed
  authorizedDeviceId?: string;        // Bound hardware UUID for mobile check-in anti-spoofing
  workSchedule?: {
    useCustomSchedule: boolean;       // If true, overrides company office defaults
    startHour: number;                // Fallback shift start hour (e.g. 9)
    startMinute: number;              // Fallback shift start minute (e.g. 0)
    endHour: number;                  // Fallback shift end hour (e.g. 18)
    endMinute: number;                // Fallback shift end minute (e.g. 0)
    lateGraceMinutes: number;         // Grace period in minutes (e.g. 15)
    salaryDay: number;                // Salary cutoff anchor day (e.g. 10th of month)
    weeklySchedule?: {
      [dayOfWeek: string]: {          // 'monday', 'tuesday', 'wednesday', etc.
        isOff: boolean;               // True for rest days (e.g. Sunday)
        startHour: number;            // e.g. 8 (for 8:30 AM)
        startMinute: number;          // e.g. 30
        endHour: number;              // e.g. 18 (for 6:30 PM)
        endMinute: number;            // e.g. 30
      };
    };
  };
  createdAt: Timestamp;
}
```

#### B. Collection: `attendance/{dateKey}/records/{recordId}`
Daily attendance document keyed by date string `yyyy-MM-dd` (e.g. `2026-08-14`).
```typescript
interface AttendanceRecord {
  id: string;                         // Document ID (often employeeId or authUid)
  dateKey: string;                    // 'yyyy-MM-dd'
  date: string;                       // 'yyyy-MM-dd'
  userId: string;                     // Firebase Auth UID
  employeeId: string;                 // 'AMB-001'
  employeeName: string;               // Cached employee name
  hikvisionId?: string | number;      // Machine ID if punched via face reader
  status: 'present' | 'late' | 'absent' | 'approved leave' | 'sunday';
  workStatus: 'working' | 'on_break' | 'offline';
  checkInTime: Timestamp | string;    // First punch of the day
  checkOutTime: Timestamp | string | null; // Last punch of the day
  lateMinutes?: number;               // Evaluated delay in minutes past shift start + grace
  autoCheckedOut?: boolean;           // True if closed by midnight cron scheduler
  isWFH?: boolean;                    // True if checked in remotely
  sessions?: Array<{                  // Multi-punch session slices
    checkInTime: string;
    checkOutTime?: string;
  }>;
  statusHistory?: Array<{             // Break and pause slices
    status: 'working' | 'on_break' | 'offline';
    timestamp: string;
    reason?: string;
  }>;
  missedCheckout?: {
    status: 'pending_admin' | 'approved' | 'rejected';
    claimedCheckoutTime: string;
    reason: string;
    reviewedBy?: string;
    reviewedAt?: string;
  };
  correctionReason?: string;          // Admin manual edit remark
}
```

#### C. Collection: `leave_requests/{requestId}`
```typescript
interface LeaveRequest {
  id: string;
  employeeId: string;
  employeeName: string;
  startDate: string;
  endDate: string;
  durationType: 'full_day' | 'half_day';
  halfDayPeriod?: 'AM' | 'PM';
  leaveType: 'casual' | 'sick' | 'annual';
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Timestamp;
}
```

#### D. Collection: `conversations/{convId}` and `conversations/{convId}/messages/{msgId}`
```typescript
interface Conversation {
  id: string;
  type: 'direct' | 'group';
  participants: string[];             // Array of UIDs
  participantNames: { [uid: string]: string };
  lastMessage: string;
  lastMessageTime: Timestamp;
  unreadCounts: { [uid: string]: number };
}
```

---

## 📜 Complete Chronological Development Journey (July 2026 – August 15, 2026)

```mermaid
timeline
    title Ambrits Attendance System Evolution
    July 2026 : React Native BLE Mobile Core : Hermes JNI Patching : Background Foreground Service
    Early August 2026 : Web PWA Architecture : Firestore Real-time Sync : Midnight Auto-Checkout Cloud Function
    Mid August 2026 : Hikvision Hardware Terminal Poller : Multi-Identifier Identity Reconciliation : IST Normalization
    August 14, 2026 : Custom Weekday Shift Scheduling : Accurate Late Minutes Fixes : 1-Page Executive Excel Engine
    August 15, 2026 : Universal Multi-Identifier Login : Android Gradle APK Compilation : Full Cross-Platform Parity
```

---

### Episode 1: Inception, React Native Hermes Engine & BLE Geofencing (July 2026)

#### The Problem:
The mobile attendance app suffered from native Android launch crashes (`UnsatisfiedLinkError`) upon initializing native React Native libraries, and needed a rock-solid geofenced check-in system that did not rely on battery-draining GPS.

#### The Solution:
1. **JNI / Hermes Native Library Resolution**:
   - Diagnosed that React Native 0.73.6 on Android merged native C++ JNI targets into `libreactnative.so`.
   - Updated `MainApplication.kt` to initialize `SoLoader` using `OpenSourceMergedSoMapping`:
     ```kotlin
     SoLoader.init(this, OpenSourceMergedSoMapping)
     ```
   - Eliminated native crash on cold boot.
2. **BLE Geofencing with Battery Optimization**:
   - Built `BLEService.js` and native Android foreground services (`BeaconForegroundService.kt`).
   - The office beacon advertises a dedicated Service UUID.
   - When an employee arrives at the office, the background BLE scanner detects the beacon RSSI ($\ge -75\text{ dBm}$), verifies device binding (`authorizedDeviceId`), and logs attendance securely.
3. **Anti-Buddy Punching & Device Binding**:
   - Each employee account is locked to a single hardware device UUID generated on initial login. Resetting device binding requires administrator approval in `EmployeeDetailScreen`.

---

### Episode 2: Web Administrative Suite & Cloud Backend (Early August 2026)

#### The Problem:
Ambrits management needed a real-time web portal to monitor present/late staff, review punch timelines, approve leaves, and adjust shifts without touching physical mobile devices.

#### The Solution:
1. **Modern Responsive Web Architecture**:
   - Developed `Attendance-App/web` using React 18, Vite, and Vanilla CSS design tokens.
   - Implemented `ReportsScreen.jsx`, `AdminDashboard.jsx`, `EmployeeDetailScreen.jsx`, and `EmployeeManagement.jsx`.
2. **Real-time Synchronization via Web SDK**:
   - Connected Web SPA to Firestore collections (`users`, `attendance`, `leave_requests`, `conversations`).
   - Setup reactive `onSnapshot` listeners so web charts update instantly whenever a mobile or biometric punch occurs.
3. **Serverless Midnight Auto-Checkout Scheduler**:
   - Created Firebase Cloud Function `scheduledMidnightAutoCheckout` running at `23:59 IST` daily (`59 23 * * *`):
   - Scans for unclosed attendance records where `checkOutTime === null` and closes them with `autoCheckedOut: true` and `checkOutTime: endOfDay`.

---

### Episode 3: Hardware Hikvision Biometric Terminal Sync (Mid August 2026)

#### The Problem:
Employees punching at the physical Hikvision Face Recognition Terminal were creating disconnected records because the machine emitted raw integers (`hikvisionId: 1, 2, 3...`) without Firebase Auth UIDs. Previous scripts created duplicate user accounts (`emp_1`, `emp_2`, `AMB-001`, `EMP001`), leading to fragmented attendance history.

#### The Solution:
1. **Multi-Identifier Identity Reconciliation**:
   - Built unified mapping matrix across all staff members:
     * **EMP 1 / AMB-001 / Hikvision 2**: Habiba (`habiba@ambrits.com`)
     * **EMP 2 / AMB-002 / Hikvision 3**: Al Hannan (`alhannan@ambrits.com`)
     * **EMP 3 / AMB-003 / Hikvision 4**: Safa (`safa@ambrits.com`)
     * **EMP 4 / AMB-004 / Hikvision 5**: Syid (`syid@ambrits.com`)
     * **EMP 5 / AMB-005 / Hikvision 6**: Sabita (`sabita@ambrits.com`)
     * **EMP 9 / AMB-009 / Hikvision 9**: Shaz (`ambritstraininghub@gmail.com`)
2. **Database Cleansing & Normalization**:
   - Removed orphaned legacy test documents (`emp_1`, `emp_2`, `unknown_user`).
   - Standardized all attendance records to reference the canonical Firebase Auth UIDs.
3. **IST Timezone Precision**:
   - Fixed timestamp offset calculation so Hikvision raw IST strings (`2026-08-14 08:35:10`) correctly map to UTC ISO timestamps (`2026-08-14T03:05:10.000Z`) without hour-shifting errors.

---

### Episode 4: Shift Schedules, Custom Hours & Accurate Late Calculation (August 14, 2026)

#### The Problem:
Staff members have different contracted working hours and shift start times:
- **Safa**: Monday–Friday 08:30 AM to 06:30 PM, Saturday 10:00 AM to 04:00 PM.
- **Sabita**: Monday–Saturday 11:00 AM to 06:00 PM.
- **Habiba**: Monday–Friday 08:00 AM / 09:00 AM.
- **Al Hannan**: Monday–Friday 09:00 AM.

Previous reports evaluated all employees against a hardcoded 9:00 AM start time, resulting in false late flags or showing raw cumulative minutes like `596 mins late` instead of clean hours and minutes.

#### The Solution:
1. **Dynamic Shift-Start Resolution Engine**:
   ```javascript
   function calculateLateMinutes(rec, emp) {
     if (!rec || !rec.checkInTime) return 0;
     if (rec.lateMinutes && Number(rec.lateMinutes) > 0) return Number(rec.lateMinutes);

     const d = toDate(rec.checkInTime);
     if (!d) return 0;

     const dayName = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][d.getDay()];
     const sched = emp?.workSchedule || {};
     const weekly = sched.weeklySchedule || {};
     const dayConfig = weekly[dayName];

     let startH = 9, startM = 0;
     let graceM = sched.lateGraceMinutes ? Number(sched.lateGraceMinutes) : 15;

     if (sched.useCustomSchedule && dayConfig && !dayConfig.isOff) {
       startH = Number(dayConfig.startHour ?? 9);
       startM = Number(dayConfig.startMinute ?? 0);
     } else if (sched.useCustomSchedule && sched.startHour !== undefined) {
       startH = Number(sched.startHour);
       startM = Number(sched.startMinute ?? 0);
     }

     const shiftStartMins = startH * 60 + startM;
     const checkInMins = d.getHours() * 60 + d.getMinutes();
     const diff = checkInMins - shiftStartMins;

     return (diff > graceM || (rec.status || '').toLowerCase() === 'late') ? Math.max(1, diff) : 0;
   }
   ```
2. **Late Duration Formatting Everywhere**:
   - Replaced raw numbers with formatted duration strings:
     * `25` $\rightarrow$ **`25m late`**
     * `75` $\rightarrow$ **`1h 15m late`**
     * `596` $\rightarrow$ **`9h 56m late`**
   - Synced across `ReportsScreen.jsx`, `DayCard.jsx`, `EmployeeDetailScreen.jsx`, and the Excel Exporter.

---

### Episode 5: 1-Page Consolidated Executive Excel Reporting Engine (August 14, 2026)

#### The Problem:
The user requested: *"fix the details and numberds in xlxs sheet all wrong mix up and all keppp in 1 page not 3. Remove Verification Mode and Admin Remarks from the sheet and add How many minutes late, Average minutes late, and How many times late. Both should be also present in that. And late arrival also must be counted in present but with a late remark."*

#### The Solution:
Engineered `attendanceExcelExport.js` using `ExcelJS` featuring a 1-Page consolidated layout:

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                   AMBRITS ATTENDANCE MANAGEMENT SYSTEM                      │
│      Consolidated Attendance Ledger • Period: 01-Aug-2026 to 14-Aug-2026    │
├───────────────┬─────────────────┬─────────────────┬──────────────┬──────────┤
│  TOTAL STAFF  │ ATTENDANCE RATE │ TOTAL ATTENDED  │  TIMES LATE  │  TOTAL   │
│       6       │       84%       │  68 days (12 L) │ 12 (avg 25m) │ 540h 30m │
├───────────────┴─────────────────┴─────────────────┴──────────────┴──────────┤
│ 1. EMPLOYEE ATTENDANCE & LATE ARRIVALS SUMMARY ROSTER                       │
├─────────┬───────────────┬────────────┬─────────┬──────────┬────────┬────────┤
│ Emp ID  │ Employee Name │ Department │ Present │ On-Time  │ Late   │ AvgLate│
├─────────┼───────────────┼────────────┼─────────┼──────────┼────────┼────────┤
│ AMB-001 │ HABIBA        │ Training   │   12    │    10    │   2    │  18m   │
│ AMB-002 │ AL HANNAN     │ Management │   14    │    11    │   3    │  24m   │
│ AMB-003 │ SAFA          │ Admin      │   13    │    11    │   2    │  20m   │
│ AMB-004 │ SYID          │ Support    │   12    │    10    │   2    │  15m   │
│ AMB-005 │ SABITA        │ Counselor  │   14    │    12    │   2    │  22m   │
│ AMB-009 │ SHAZ          │ Director   │    3    │     2    │   1    │  12m   │
├─────────┼───────────────┼────────────┼─────────┼──────────┼────────┼────────┤
│ TOTALS  │ 6 Employees   │ —          │   68    │    56    │  12    │  25m   │
├─────────┴───────────────┴────────────┴─────────┴──────────┴────────┴────────┤
│ 2. DETAILED DAILY ATTENDANCE & PUNCH LOGS                                   │
├────────────┬───────────┬───────────────┬──────────────────┬────────┬────────┤
│ Date       │ Day       │ Employee Name │ Status           │ Late   │ In/Out │
├────────────┼───────────┼───────────────┼──────────────────┼────────┼────────┤
│ 14-08-2026 │ Friday    │ SAFA          │ PRESENT (ON-TIME)│ On-Time│08:28 AM│
│ 14-08-2026 │ Friday    │ AL HANNAN     │ PRESENT (LATE)   │25m late│09:25 AM│
│ 14-08-2026 │ Friday    │ SABITA        │ PRESENT (ON-TIME)│ On-Time│10:55 AM│
└────────────┴───────────┴───────────────┴──────────────────┴────────┴────────┘
```

1. **Section 1 (Summary Roster)**:
   - Includes columns: `Emp ID`, `Employee Name`, `Department`, `Total Present (Attended)`, `On-Time Days`, `Times Late`, `Avg Late Duration`, `Absent Days`, `Approved Leaves`, `Attendance %`, `Total Worked Duration`.
   - Late arrivals counted within `Total Present` while explicitly tracked in `Times Late` and `Avg Late Duration`.
2. **Section 2 (Daily Punch Logs)**:
   - Chronological table showing exact check-in/out, status badge (`PRESENT (ON-TIME)`, `PRESENT (LATE)`, `ABSENT`), and exact `Late Duration`.
3. **Multi-Platform Deployment**:
   - Web PWA: Direct browser `.xlsx` binary blob download.
   - Mobile App: Uses `Buffer` + `RNFS.writeFile` + `RNShare.open` for native Android sharing.

---

### Episode 6: Universal Multi-Identifier Login & Android Release Compilation (August 15, 2026)

#### The Problem:
1. Employees frequently forgot their full `@ambrits.com` email addresses or preferred logging in using their Employee ID (`AMB-001`), Biometric ID (`1`, `2`, `3`), or First Name.
2. The user requested bringing 100% of the Web PWA features into the compiled Android mobile app.

#### The Solution:
1. **Universal Identifier Resolution**:
   - Added `resolveIdentifierToEmail` in `Attendance-App/src/context/AuthContext.js`:
     ```javascript
     const resolveIdentifierToEmail = async (identifier) => {
       const raw = String(identifier || '').trim();
       if (!raw || raw.includes('@')) return raw.toLowerCase();

       const usersSnap = await firestore().collection('users').get();
       const normInput = raw.toLowerCase().replace(/[^a-z0-9]/g, '');

       for (const doc of usersSnap.docs) {
         const d = doc.data() || {};
         const empId = String(d.employeeId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
         const hikId = String(d.hikvisionId || '').toLowerCase().replace(/[^a-z0-9]/g, '');
         const name = String(d.name || '').toLowerCase().replace(/[^a-z0-9]/g, '');

         if (empId === normInput || hikId === normInput || name === normInput || (normInput.length >= 3 && name.includes(normInput))) {
           if (d.email) return d.email.toLowerCase();
         }
       }
       return raw.toLowerCase();
     };
     ```
   - Employees can enter `AMB-001`, `1`, `habiba`, or `habiba@ambrits.com` with their password to log in seamlessly on mobile and web.
2. **Android Gradle Deprecation Fix & Packaging**:
   - Resolved deprecated `project.ext.react` block in `android/app/build.gradle` in favor of standard `react {}`.
   - Executed `gradlew assembleRelease` $\rightarrow$ **`BUILD SUCCESSFUL in 3m 48s`**.
   - Output release binaries generated at root:
     * `Attendance-App/AttendanceApp-release.apk` *(68.7 MB)*
     * `Attendance-App/app.apk` *(68.7 MB)*

---

## 🗺️ System Directory & Key Files Map

| File Path | Role & Purpose |
|:---|:---|
| `Attendance-App/src/utils/attendanceExcelExport.js` | Mobile React Native 1-page Excel workbook generator (`ExcelJS` + `RNFS` + `RNShare`) |
| `Attendance-App/web/src/utils/attendanceExcelExport.js` | Web PWA 1-page Excel workbook generator (`ExcelJS` + Browser File Saver) |
| `Attendance-App/src/context/AuthContext.js` | Mobile Authentication Context with Universal Identifier resolution |
| `Attendance-App/src/screens/admin/ReportsScreen.js` | Mobile Admin Reports screen with Excel export dialog & KPI cards |
| `Attendance-App/src/screens/admin/EmployeeDetailScreen.js` | Mobile Employee Detail screen with single-employee `.xlsx` export |
| `Attendance-App/web/src/screens/admin/ReportsScreen.jsx` | Web Administrative Reports Dashboard & Analytics |
| `Attendance-App/web/src/components/DayCard.jsx` | Web Day Card with formatted late badge (`Late (+25m)`) |
| `Attendance-App/src/utils/helpers.js` | Time, shift calculation, and `formatLateDuration` utilities |
| `Attendance-App/android/app/build.gradle` | Android native build configuration & release signing |
| `Attendance-App/AttendanceApp-release.apk` | Compiled Android release binary |
| `hikvision_poller.js` & `hikvision-sync-service.js` | Hardware biometric face terminal sync engine |

---

## 🎯 Verification & Integrity Summary

1. **Unit Testing**: 56/56 React Native unit tests passing (`npm run test:unit`).
2. **Web Deployment**: Built and deployed live to Firebase Hosting (`https://ambrits-attendance.web.app`).
3. **Android Build**: Compiled via Gradle (`BUILD SUCCESSFUL in 3m 48s`).
4. **Database State**: 6 clean active staff records synced to biometric face terminal IDs.
5. **Excel Engine**: 1-Page consolidated layout with accurate KPI summaries, per-employee roster metrics, and daily punch rows.
