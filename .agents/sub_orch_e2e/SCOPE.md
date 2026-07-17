# Scope: E2E Testing Track

## Architecture
- React Native Mobile App: Expo-managed with native android/ folder.
- Web PWA: Vite-based React application in `web/` folder.
- Test runner: Jest for integration/rules tests, WebdriverIO/Appium configured for mobile E2E.

## Milestones
| # | Name | Scope | Dependencies | Status |
|---|------|-------|-------------|--------|
| 1 | Test Environment Exploration | Explore existing test suites, run tests via workers, and analyze how to run E2E tests. | None | DONE |
| 2 | Tier 1-4 Test Design | Design detailed test cases for Tiers 1-4 covering all features, boundaries, combinations, and real-world scenarios. | M1 | DONE |
| 3 | E2E Test Suite Implementation | Write Jest-based integration E2E tests and/or WebdriverIO tests covering Tiers 1-4. | M2 | IN_PROGRESS |
| 4 | Test Execution & Verification | Run the test suite using workers/challengers, verify results, and ensure 100% pass rate. | M3 | PLANNED |
| 5 | Publish TEST_READY.md | Create and write TEST_READY.md at project root. | M4 | PLANNED |

## Interface Contracts
- Tests must be opaque-box, verifying user workflows and security rules.
- Run tests via `npm run test` or specific scripts.
