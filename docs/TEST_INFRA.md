# E2E Test Infra: Attendance App

## Test Philosophy
- Opaque-box, requirement-driven. Evaluates app behavior from user perspectives.
- Methodology: Category-Partition + Boundary Value Analysis + Pairwise + Workload Testing.

## Feature Inventory
| # | Feature | Source (requirement) | Tier 1 | Tier 2 | Tier 3 |
|---|---------|---------------------|:------:|:------:|:------:|
| 1 | Auth & Registration | ORIGINAL_REQUEST §R1, R2 | 5 | 5 | ✓ |
| 2 | Attendance Check-In | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ |
| 3 | Attendance Check-Out | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ |
| 4 | Leave Workflow | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ |
| 5 | Chat & Announcements | ORIGINAL_REQUEST §R2 | 5 | 5 | ✓ |

## Test Architecture
- Test runner: Jest (runs integration E2E suite under `__tests__/e2e_tiers.test.js`).
- Database verification: Runs against in-memory mocked Firestore and security rules verification.
- Directory layout:
  - Mobile App E2E Tests: `__tests__/e2e_tiers.test.js`
  - Firestore Security Rules: `tests/firestore-rules.test.js`
  - Web PWA Tests: `hrms-web/src/services/__tests__/AttendanceService.web.test.js`

## Real-World Application Scenarios (Tier 4)
| # | Scenario | Features Exercised | Complexity |
|---|----------|--------------------|------------|
| 1 | Standard Workday | Login, Check-in, Break, Check-out | Low |
| 2 | Late Entry & Leave | Late Check-in, Sick Leave submit, Admin approve | Medium |
| 3 | Overtime Check-out | Check-in, Overtime status, Check-out total hours | Medium |
| 4 | BLE Beacon Reconnect | Beacon disconnect, Beacon reconnect, Check-out | High |
| 5 | Security Violations | Blocked admin page access, invalid credentials, rules block | High |

## Coverage Thresholds
- Tier 1: ≥5 per feature (25 total)
- Tier 2: ≥5 per feature (25 total)
- Tier 3: pairwise coverage of major feature interactions (5 total)
- Tier 4: ≥5 realistic application scenarios (5 total)
