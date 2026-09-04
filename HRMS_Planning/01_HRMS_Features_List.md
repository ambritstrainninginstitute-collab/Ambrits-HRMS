# HRMS Feature Scope & Integration Strategy

## 1. Wrapper Modules (Existing Features)
Strategy: Build lightweight wrappers/adapters. Keep AIMS/Attendance UI, route data through new HRMS structural layer.

- **Staff Directory (AIMS)** -> HRMS Core Directory Adapter
- **Expenses (AIMS)** -> HRMS Expense Adapter
- **Leaves & Shifts (Attendance)** -> HRMS Time & Attendance Adapter
- **Messages/Comms (AIMS)** -> HRMS Notification Adapter

## 2. Net-New Modules (Design Phase Needed)
Strategy: Build fully modular, data-agnostic structures inside Attendance-App/HRMS_Planning.

- **Payroll & Compensation Engine**
  - Salary generation, tax deductions, bonuses.
  - Links to AIMS Expenses & Attendance Shifts/Leaves.
- **ATS (Applicant Tracking System)**
  - Job postings, candidate kanban, interview scheduling.
  - Onboarding pipeline (auto-generates Staff Directory entry).
- **Performance & OKRs**
  - 360 reviews, KPI tracking.
  - Links to AIMS Incentives.
- **Governance & Compliance**
  - Document management, audit logs, policy acknowledgments.

## Next Action
Define data schemas and UI/UX flows for net-new modules, and define adapter interfaces for wrapper modules.
