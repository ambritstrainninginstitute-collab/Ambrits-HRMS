# Forensic Audit Remediation Report

## 1. Executive Summary

Forensic Audit reported 3 test failures across two Playwright E2E spec files: `e2e/admin.spec.js` and `e2e/employee.spec.js`.

| Failure | Spec | Error Description | Root Cause |
|---|---|---|---|
| 1 | `e2e/admin.spec.js` | `locator.click: Element is outside of the viewport` at `await wfhToggle.click({ force: true })` | `Toggle` component (`src/components/atoms/Toggle.jsx`) styles `input[type="checkbox"]` with `width: 0; height: 0; opacity: 0; position: absolute;` (`Toggle.css`). Attempting to click the 0x0 hidden input directly inside `.schedule-editor-card` modal calculates an out-of-bounds target point. |
| 2 & 3 | `e2e/employee.spec.js` | `expect(locator).toBeVisible() failed` (waiting for `.mobile-app-header`) during employee login with `alhannan@ambrits.com` / `REDACTED****` | 1) `ensureEmployeeLoggedIn` only cleared `localStorage` and `sessionStorage`, leaving Firebase Auth token persisted in browser `indexedDB` (`firebaseLocalStorageDb`), causing `page.goto('/')` to restore prior Admin session.<br>2) `EmployeeDashboard.jsx` returned a full-screen `Loading...` div before rendering `.mobile-app-header`, hiding the header until Firestore subscription resolved. |

---

## 2. Detailed Root Cause Analysis

### 2.1 Failure 1: Modal Toggle Click Out of Viewport (`e2e/admin.spec.js`)
- **Location**: `e2e/admin.spec.js` lines 151-156
- **Observation**:
  ```javascript
  const toggles = scheduleModal.locator('input[type="checkbox"]');
  const wfhToggle = toggles.nth(0);
  await wfhToggle.click({ force: true });
  ```
- **Technical Cause**:
  `Toggle.css` defines:
  ```css
  .atm-toggle__input {
    opacity: 0;
    width: 0;
    height: 0;
    position: absolute;
  }
  ```
  Playwright cannot compute valid viewport click coordinates for a 0x0 hidden input element inside a scrollable modal container, triggering `Element is outside of the viewport` even when `{ force: true }` is passed.
- **Remediation**:
  Target the visible `.atm-toggle-wrapper` container (44x24px visible element) and invoke `.scrollIntoViewIfNeeded()` prior to clicking. Assertions should continue checking `.isChecked()` on `input[type="checkbox"]`.

### 2.2 Failures 2 & 3: Employee Login Timeout & Header Visibility (`e2e/employee.spec.js`)
- **Location**: `e2e/employee.spec.js` lines 3-26 & `src/screens/employee/EmployeeDashboard.jsx` lines 252-267
- **Observation**:
  - `ensureEmployeeLoggedIn(page)` timed out waiting for `expect(page.locator('.mobile-app-header')).toBeVisible({ timeout: 30000 })`.
- **Technical Cause**:
  1. **Firebase Session Persistence**: Firebase Auth JS SDK stores persistent tokens in `indexedDB` database `firebaseLocalStorageDb`. `ensureEmployeeLoggedIn` cleared `localStorage` and `sessionStorage`, but NOT `indexedDB`. When `admin.spec.js` finished and `employee.spec.js` executed, `page.goto('/')` immediately restored the Admin authentication session from `indexedDB`. `emailInput` was never visible, employee login steps were skipped, and the test remained on the Admin routes.
  2. **Header Gating on Loading State**: In `EmployeeDashboard.jsx`:
     ```jsx
     if (loading) {
       return <div style={{ padding: 30, textAlign: 'center', color: '#7A7A82' }}>Loading...</div>;
     }
     ```
     Unlike `AdminDashboard.jsx` (which renders `.mobile-app-header` immediately at top level regardless of data fetching state), `EmployeeDashboard.jsx` suppressed `.mobile-app-header` completely during initial Firestore data load, causing the Playwright visibility assertion to fail whenever network/Firestore response had any latency.
- **Remediation**:
  1. Update `ensureEmployeeLoggedIn` and `ensureAdminLoggedIn` in E2E helpers to clear browser `indexedDB` databases (`window.indexedDB.databases()`) alongside `localStorage`/`sessionStorage` to ensure clean unauthenticated state on page load.
  2. Add `await page.waitForURL('**/dashboard', { timeout: 15000 }).catch(() => {})` after login form submission.
  3. Refactor `EmployeeDashboard.jsx` to render `.mobile-app-header` at top level (outside `loading` condition), keeping header visible while internal content cards load.

---

## 3. Exact Code Fixes

### 3.1 Fix 1: `e2e/admin.spec.js`

```diff
--- e2e/admin.spec.js
+++ e2e/admin.spec.js
@@ -3,11 +3,15 @@
 async function ensureAdminLoggedIn(page) {
   await page.goto('/');
   
-  // Clear browser storage if persistent session exists from another user role
+  // Clear browser storage & indexedDB if persistent session exists from another user role
   const emailInput = page.locator('input[type="email"]');
   const isLoginVisible = await emailInput.isVisible({ timeout: 4000 }).catch(() => false);
   if (!isLoginVisible) {
-    await page.evaluate(() => {
+    await page.evaluate(async () => {
+      if (window.indexedDB && window.indexedDB.databases) {
+        const dbs = await window.indexedDB.databases();
+        dbs.forEach(db => window.indexedDB.deleteDatabase(db.name));
+      }
       localStorage.clear();
       sessionStorage.clear();
     });
@@ -150,14 +154,18 @@
     // Toggle WFH access and Custom Shift Schedule
-    const toggles = scheduleModal.locator('input[type="checkbox"]');
-    const wfhToggle = toggles.nth(0);
-    const customScheduleToggle = toggles.nth(1);
+    const toggleWrappers = scheduleModal.locator('.atm-toggle-wrapper');
+    const wfhToggleWrapper = toggleWrappers.nth(0);
+    const customToggleWrapper = toggleWrappers.nth(1);
+    const inputs = scheduleModal.locator('input[type="checkbox"]');
+    const wfhInput = inputs.nth(0);
+    const customInput = inputs.nth(1);
 
     // Toggle WFH
-    await wfhToggle.click({ force: true });
+    await wfhToggleWrapper.scrollIntoViewIfNeeded();
+    await wfhToggleWrapper.click();
     
     // Toggle Custom Schedule
-    const isCustomCheckedBefore = await customScheduleToggle.isChecked();
-    await customScheduleToggle.click({ force: true });
-    const isCustomCheckedAfter = await customScheduleToggle.isChecked();
+    const isCustomCheckedBefore = await customInput.isChecked();
+    await customToggleWrapper.scrollIntoViewIfNeeded();
+    await customToggleWrapper.click();
+    const isCustomCheckedAfter = await customInput.isChecked();
     expect(isCustomCheckedAfter).toBe(!isCustomCheckedBefore);
```

---

### 3.2 Fix 2: `e2e/employee.spec.js`

```diff
--- e2e/employee.spec.js
+++ e2e/employee.spec.js
@@ -3,11 +3,15 @@
 async function ensureEmployeeLoggedIn(page) {
   await page.goto('/');
   
-  // Clear browser storage to clear any admin session state
+  // Clear browser storage and IndexedDB to wipe any persistent Firebase auth state
   const emailInput = page.locator('input[type="email"]');
   const isLoginVisible = await emailInput.isVisible({ timeout: 4000 }).catch(() => false);
   if (!isLoginVisible) {
-    await page.evaluate(() => {
+    await page.evaluate(async () => {
+      if (window.indexedDB && window.indexedDB.databases) {
+        const dbs = await window.indexedDB.databases();
+        dbs.forEach(db => window.indexedDB.deleteDatabase(db.name));
+      }
       localStorage.clear();
       sessionStorage.clear();
     });
@@ -21,6 +25,7 @@
     await page.locator('input[type="password"]').fill('REDACTED****');
     await page.locator('button[type="submit"]').click();
   }
   
+  await page.waitForURL('**/dashboard', { timeout: 15000 }).catch(() => {});
   // Wait for header to be visible
   await expect(page.locator('.mobile-app-header')).toBeVisible({ timeout: 30000 });
 }
@@ -128,8 +133,9 @@
     // 3. Half day toggle if available
-    const halfDayToggle = page.locator('.half-day-group input[type="checkbox"]');
+    const halfDayToggle = page.locator('.half-day-group .atm-toggle-wrapper');
     if (await halfDayToggle.isVisible({ timeout: 2000 }).catch(() => false)) {
-      await halfDayToggle.click({ force: true });
+      await halfDayToggle.scrollIntoViewIfNeeded();
+      await halfDayToggle.click();
     }
```

---

### 3.3 Fix 3: `src/screens/employee/EmployeeDashboard.jsx`

```diff
--- src/screens/employee/EmployeeDashboard.jsx
+++ src/screens/employee/EmployeeDashboard.jsx
@@ -252,10 +252,6 @@
-  if (loading) {
-    return <div style={{ padding: 30, textAlign: 'center', color: '#7A7A82' }}>Loading...</div>;
-  }
-
   const currentMissed = missedRecords[missedIdx];
 
   return (
     <div className="mobile-emp-dashboard">
       {/* Mobile App Header */}
       <div className="mobile-app-header">
         <div>
           <div className="header-brand-top">Ambrits</div>
           <div className="header-brand-bottom">Attendance</div>
         </div>
         <div className="header-date-badge">{format(now, 'EEE · dd MMM')}</div>
       </div>
 
       <div className="mobile-emp-content">
+        {loading ? (
+          <div style={{ padding: 40, textAlign: 'center', color: '#7A7A82' }}>Loading employee dashboard...</div>
+        ) : (
+          <>
         {/* ── Missed Checkout Resolution Card ── */}
         ...
+          </>
+        )}
       </div>
```

---

## 4. Verification Plan

1. Execute Playwright tests for Admin E2E suite:
   `npx playwright test e2e/admin.spec.js`
2. Execute Playwright tests for Employee E2E suite:
   `npx playwright test e2e/employee.spec.js`
3. Execute combined Playwright run:
   `npx playwright test`
