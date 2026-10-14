# Net-New Modules Design Plan

The following modules do NOT exist in AIMS or Attendance and must be designed and built from scratch as part of the HRMS core.

## 1. Payroll Engine
**Purpose:** Automate monthly salary calculations, factoring in base pay, deductions (unpaid leaves, late marks), bonuses, and reimbursements.
**Key Components:**
- Salary Structure Configurator (Base, HRA, Allowances)
- Tax & Compliance Rules Engine
- Monthly Payroll Run Generator (Generates Payslips)
- Bank Export Formatter

## 2. Applicant Tracking System (ATS)
**Purpose:** Manage hiring pipelines from job posting to onboarding.
**Key Components:**
- Job Requisition Builder
- Candidate Kanban Board (Applied -> Phone Screen -> Interview -> Offer)
- Interview Feedback Forms
- Offer Letter Generator & e-Sign tracking
- Onboarding Checklist (converts Candidate to Employee via `ICoreDirectoryAdapter`)

## 3. Performance & OKRs
**Purpose:** Track employee performance and organizational goals.
**Key Components:**
- Goal Setting (Company -> Dept -> Individual)
- 360-Degree Review Cycles
- Manager 1-on-1 Notes
- Compensation Adjustment Recommendations

## 4. Governance & Documents
**Purpose:** Centralize HR compliance and company documents.
**Key Components:**
- Employee Document Vault (ID proofs, contracts)
- Policy Acknowledgements (e.g., "I have read the IT Policy")
- Asset Tracking (Laptops, ID cards)

## Next Steps for Planning Team
- Draft UI mockups for **Payroll Engine** and **ATS Kanban**.
- Define Firestore database schema for `payroll_runs` and `ats_candidates`.
