# Loop state — road to production

Each item goes through the same loop: build → unit tests → rules tests →
grey-box suite → commit. Run grey-box suites one at a time, never in
parallel: they share one emulator.

| # | Item | Status |
|---|---|---|
| 1 | Hiring flow (careers → ATS → onboarding → offboarding) | done, careers-ats 23/23 |
| 2 | Grey-box: helpdesk | done, 11/11 |
| 3 | Grey-box: assets | done, 13/13 (includes the offboarding return) |
| 4 | Grey-box: letters | done, 10/10 |
| 5 | Grey-box: performance / goals | todo |
| 6 | Stress: concurrent approve, double-click, disconnect | todo |
| 7 | Strix scan (emulator only) | todo |
| 8 | Mock-fallback removal | **needs user OK** |
| 9 | Announcements, team goals real | todo |
| 10 | Manual tester pass | user |
| 11 | Deploy after sign-off | user |

## Findings log
(newest first)
- **Letters never worked.** The template ids (`LT-SAL`) never matched the
  renderer keys (`salary`), so every letter printed "No template selected".
  It also read `emp.salary`, which never existed, so CTC showed ₹0; the value
  is now monthly `baseSalary` × 12. Removed the fake letterhead address, the
  invented 50/20/30 salary split, the pre-filled 10% raise and
  generatedBy "Admin". The page was written for Tailwind, which this project
  does not ship, so it rendered as raw HTML; it now uses the design system.
- **Looks saved but isn't, in 5 handlers** (onboarding: tick, access, training;
  offboarding: advance, mark returned). Each handler captured the saved value
  inside a React 18 state updater, but React often runs the updater later, so
  the value was still null when the save ran. The screen changed and nothing
  was written. Fix: map the current state directly. Pinned by careers-ats
  "checklist tick persisted" and assets "returned asset freed".
- Assets: "recently added" was always 0 (`new Date(Timestamp)` is an invalid
  date). The fake "QR Code Placeholder" is removed.
- Helpdesk: the HR listener re-subscribed on every snapshot while a ticket was
  open (a read loop). ESS fetched tickets once, so HR's resolution never
  reached the employee until reload. The resolution note is now shown to the
  employee.
- Rules: any signed-in user could file a helpdesk ticket in a colleague's
  name. Staff may now create only under their own id (3 rules tests).
- Harness: `go()` retries once when the post-login redirect interrupts a
  navigation (a slow-machine flake).
