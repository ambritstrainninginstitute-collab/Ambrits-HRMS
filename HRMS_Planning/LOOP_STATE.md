# Loop state — road to production

Each item goes through the same loop: build → unit tests → rules tests →
grey-box suite → commit. Run grey-box suites one at a time, never in
parallel: they share one emulator.

| # | Item | Status |
|---|---|---|
| 1 | Hiring flow (careers → ATS → onboarding → offboarding) | done, careers-ats 23/23 |
| 2 | Grey-box: helpdesk | todo |
| 3 | Grey-box: assets | todo |
| 4 | Grey-box: letters | todo |
| 5 | Grey-box: performance / goals | todo |
| 6 | Stress: concurrent approve, double-click, disconnect | todo |
| 7 | Strix scan (emulator only) | todo |
| 8 | Mock-fallback removal | **needs user OK** |
| 9 | Announcements, team goals real | todo |
| 10 | Manual tester pass | user |
| 11 | Deploy after sign-off | user |

## Findings log
(newest first)
