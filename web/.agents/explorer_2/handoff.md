# Handoff Report

## 1. Observation
- File: `e2e/admin.spec.js` lines 150-163: `await wfhToggle.click({ force: true })` called directly on `scheduleModal.locator('input[type="checkbox"]').nth(0)`.
- File: `src/components/atoms/Toggle.css` lines 26-31: `.atm-toggle__input` styled with `width: 0; height: 0; opacity: 0; position: absolute;`.
- File: `e2e/employee.spec.js` lines 3-26: `ensureEmployeeLoggedIn` used `localStorage.clear()` & `sessionStorage.clear()`, omitting Firebase Auth `indexedDB` database clearing (`firebaseLocalStorageDb`).
- File: `src/screens/employee/EmployeeDashboard.jsx` lines 252-254: `if (loading) return <div ...>Loading...</div>;` blocked rendering of `<div className="mobile-app-header">` until Firestore subscription completed.

## 2. Logic Chain
1. Clicking a 0x0 hidden input (`.atm-toggle__input`) in Playwright computes center/target coordinates that lie outside the bounding box/viewport of the container, throwing `locator.click: Element is outside of the viewport`.
2. Targeting `.atm-toggle-wrapper` (44x24px visible wrapper) with `scrollIntoViewIfNeeded()` ensures valid viewport coordinates and triggers checkbox toggle behavior via standard label click bubbling.
3. Firebase Auth stores session tokens in browser `indexedDB`. When `admin.spec.js` finishes, `employee.spec.js` starts. Without clearing `indexedDB`, `page.goto('/')` restores the Admin session, bypassing the login form (`input[type="email"]`) and staying on Admin screens.
4. When logging in, `EmployeeDashboard.jsx` suppressed `.mobile-app-header` inside `if (loading)`, causing `expect(page.locator('.mobile-app-header')).toBeVisible()` to time out whenever network/subscription had initial latency.
5. Un-gating `.mobile-app-header` from `loading` state in `EmployeeDashboard.jsx` renders the top header immediately upon route load, ensuring UI consistency and reliable Playwright visibility assertions.

## 3. Caveats
- No direct code edits to `src/` or `e2e/` were performed (read-only Explorer mode).
- Target implementer must apply the patches documented in `analysis.md`.

## 4. Conclusion
The 3 test failures reported by Forensic Audit stem from (1) attempting to click hidden 0x0 input elements inside modal cards instead of visible `.atm-toggle-wrapper` containers, (2) persistent Firebase Auth sessions stored in `indexedDB` across test specs, and (3) conditional component rendering in `EmployeeDashboard.jsx` that hid `.mobile-app-header` during loading. The remediation plan in `analysis.md` provides exact code patches for `e2e/admin.spec.js`, `e2e/employee.spec.js`, and `src/screens/employee/EmployeeDashboard.jsx`.

## 5. Verification Method
1. Apply diffs in `analysis.md` to `e2e/admin.spec.js`, `e2e/employee.spec.js`, and `src/screens/employee/EmployeeDashboard.jsx`.
2. Run `npx playwright test e2e/admin.spec.js`.
3. Run `npx playwright test e2e/employee.spec.js`.
4. Verify all 3 previously failing test scenarios pass cleanly.
