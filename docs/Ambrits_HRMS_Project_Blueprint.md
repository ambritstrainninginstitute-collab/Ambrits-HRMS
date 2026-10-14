# Ambrits HRMS & Attendance App: Master Project Blueprint

**Author:** Mohammed Shaz  
**Date:** September 4, 2026  
**Target Delivery Date:** Thursday, September 11, 2026 (Management Demo with Hakim Sir)  

---

## 1. Executive Summary: What Is Happening & Why?

Ambrits Training Institute currently uses an automated mobile & web attendance application. While the attendance engine works well, management (Hakim Sir) needs a comprehensive **Human Resource Management System (HRMS)** to handle the entire employee lifecycle—hiring, onboarding, payroll processing in Indian Rupees (₹), attendance fallbacks, and exit clearances.

### The Golden Rule: The Strangler Pattern
To guarantee **zero downtime** and **zero disruptions** to current employees checking in daily:
- The existing attendance system remains **100% untouched and functional**.
- The new HRMS system is built as an independent, modular portal mounted under `/hrms`.
- When the HRMS is fully tested and approved, it smoothly connects to the attendance database behind the scenes.

---

## 2. Changes Already Completed (What Has Been Done So Far)

### A. Closed Firebase Billing Leak (Saved Money & Prevented Cost Runaway)
- **The Problem:** The client was paying unexpected monthly Firebase bills (~₹298/month) caused by a runaway Cloud Function (`scheduledShiftReminders`) running every 5 minutes 24/7, combined with live `onSnapshot` real-time database listeners triggering over 245,000 Firestore reads every single day.
- **The Fix:**
  1. Permanently deleted the runaway cron function from Google Cloud via Firebase CLI.
  2. Converted Firestore user lookups in `web/src/screens/admin/AdminDashboard.jsx` from continuous live listeners to cached, one-time reads (`getDocs`).
  3. Redeployed the optimized web app to Firebase Hosting (`https://ambrits-attendance.web.app`).

### B. Created New Isolated GitHub Repository
- **The Problem:** The original client repository (`Attendance-App`) contains production branches and client history. Working directly on it risks breaking production code.
- **The Fix:**
  1. Created a dedicated repository: `https://github.com/mohammed-shaz9/Ambrits-HRMS.git`.
  2. Set up a secure `.gitignore` to guarantee that **no production API keys, `.env` files, or `accounts.json` credentials can ever be pushed**.
  3. Pushed the clean baseline code to the new repository for intern collaboration.

### C. Fixed GitHub Actions CI/CD Pipeline
- **The Problem:** When code was pushed to the new repo, the automated GitHub Actions build failed with `ERESOLVE` peer dependency errors because older testing libraries (`vite-plugin-istanbul` and `vitest`) conflicted with Vite 5.
- **The Fix:**
  1. Removed the unused Istanbul coverage plugin and Vitest conflict from `web/package.json`.
  2. Cleaned over 1,000 conflicting lines from `web/package-lock.json`.
  3. Added the `--legacy-peer-deps` flag to the GitHub workflow (`.github/workflows/ci.yml`).
  4. Updated `web/vite.config.js` so build validation passes smoothly in CI environments.

### D. Built the HRMS Foundation & Sandbox
- Created the modular entry point at `web/src/modules/hrms/HrmsPortal.jsx`.
- Designed standard Indian Rupee (`₹` INR) mock datasets covering payroll calculations, candidate pipelines, KYC documents, and employee directories in `mockData.js`.
- Packaged an isolated sandbox (`Ambrits_HRMS_Intern_Sandbox.zip`) so the intern can develop UI components instantly without needing complex local database setups.

---

## 3. What Are We Keeping vs. What Are We Adding?

```
┌────────────────────────────────────────────────────────────────────────┐
│                        AMBRITS UNIFIED PLATFORM                        │
├──────────────────────────────────┬─────────────────────────────────────┤
│   KEEPING (Existing Attendance)  │      ADDING (New HRMS Modules)      │
├──────────────────────────────────┼─────────────────────────────────────┤
│ • Biometric / Hikvision Hardware │ 1. Master Employee Directory        │
│ • Web & Mobile Check-In / Punch  │ 2. Balanced Payroll in INR (₹)      │
│ • Shift Timing & Grace Periods   │ 3. Recruitment / ATS Pipeline       │
│ • Leave Requests & Monthly View  │ 4. Employee Lifecycle (KYC & Exit)  │
│ • Admin Attendance Reports       │ 5. Emergency Attendance Toggle      │
│ • Role-based User Logins         │ 6. Executive HRMS Dashboard         │
└──────────────────────────────────┴─────────────────────────────────────┘
```

---

## 4. The 6 Final Modules Explained in Plain Language

### Module 1: Master Employee Directory (Priority: High / P0)
- **What it is:** A searchable, filterable address book of all staff across all departments.
- **Key Features:**
  - Search by Name, Employee ID, Designation, or Department.
  - Status badges: *Active*, *On Leave*, *Notice Period*, *Terminated*.
  - Employee profile cards showing contact info, emergency contacts, and joining dates.

### Module 2: Balanced Payroll Engine in INR (₹) (Priority: Critical / P0)
- **What it is:** Hakim Sir’s core requirement. An automated monthly salary draft that HR can manually review and adjust before releasing payslips.
- **Key Features:**
  - All amounts strictly formatted in Indian Rupees (`₹`).
  - Automatic calculation: `Net Salary = Gross Salary - (LOP + PF + ESI + PT + Tax) + Bonus`.
  - **Editable override cells:** HR can click and edit Loss of Pay (LOP) days, performance bonuses, and deductions directly in the table. The Net Salary column updates instantly on screen.
  - **One-Click Printable Payslip:** An A4-sized, professional salary slip that opens in a clean browser print view with the Ambrits header, earnings/deductions breakdown, and signature block.

### Module 3: Recruitment & Applicant Tracking (ATS) (Priority: High / P0)
- **What it is:** A hiring tracker that ingests candidate resumes from the institute's Google Forms or manual entry into a structured hiring pipeline.
- **Key Features:**
  - 4-stage Kanban visual board: *Applied* ➔ *Screening* ➔ *Interview Scheduled* ➔ *Offered*.
  - Candidate detail cards with resume links, experience, and current CTC.
  - **Direct WhatsApp button:** One click opens WhatsApp Web (`https://wa.me/<number>`) with a pre-filled interview invite message.

### Module 4: Employee Lifecycle (Onboarding & Offboarding) (Priority: Medium / P1)
- **What it is:** Digital management of employee paperwork when joining and leaving the company.
- **Key Features:**
  - **KYC Document Vault (Onboarding):** Checklist tracking employee submissions: Aadhaar Card, PAN Card, Bank Passbook, Degree Certificate. Badges show *Verified*, *Pending*, or *Missing*.
  - **Exit Clearance (Offboarding):** 60-day notice period countdown timer, handover task checklist (returning company laptop, ID card, account deactivation), and Final Settlement (FnF) clearance.

### Module 5: Master Emergency Attendance Toggle (Priority: Medium / P1)
- **What it is:** A fail-safe switch inside Admin Settings.
- **Key Features:**
  - If biometric hardware goes offline or staff cannot scan their finger/face, Admin flips this toggle to **"Emergency Web Punch Mode"**.
  - All staff can instantly clock in directly from their phones or laptops without being blocked by GPS geofencing or device sync delays.

### Module 6: Executive HRMS Dashboard (Priority: Low / P2)
- **What it is:** An overview screen for management showing high-level company health.
- **Key Features:**
  - Metric cards: Total Headcount, Monthly Payroll Total (₹), Active Open Job Positions, Staff on Leave Today.
  - Simple department distribution chart.

---

## 5. Division of Work: Who Does What?

### You (Senior Engineer — Backend, Data Architecture & Core Logic)
1. **Firestore Database Schema:** Set up collections for `hrms_employees`, `payroll_runs`, `candidates`, `onboarding_checklists`, and `admin_settings`.
2. **Payroll Calculation Engine:** Write the exact salary calculation formulas (converting CTC into Basic, HRA, PF, PT, LOP proration, and Net Pay).
3. **Data Bridge:** Link the existing attendance `users` collection to the new HRMS employee database so data stays in sync.
4. **Security & Validation:** Ensure only authenticated Admins can view payroll numbers and edit employee salaries.
5. **Code Reviews & Integration:** Review the intern’s pull requests, merge clean frontend code into `main`, and manage deployment.

### Intern (Frontend UI Developer — Visual Components & Interaction)
1. **Directory Page:** Build the search bar, department dropdown, and employee card grid.
2. **Payroll Table UI:** Build the editable table inputs (LOP days, bonus, deduction inputs) with real-time total recalculation and the A4 printable payslip layout.
3. **Recruitment Kanban:** Build the 4-column drag-and-drop / card layout with the WhatsApp button.
4. **Lifecycle Checklists:** Build the KYC verification toggle pills and notice period countdown timer.
5. **UI Polish:** Ensure clean spacing, responsive layout on mobile/desktop, and consistent fonts/colors matching the Ambrits design system.

---

## 6. Day-by-Day Roadmap to Thursday's Demo

| Day | Date | Your Goals (Backend / Fullstack) | Intern's Goals (Frontend UI) |
|---|---|---|---|
| **Day 1 (Fri)** | Sep 5 | Finalize Firestore schemas & security rules. Seed `hrms_employees`. Create CRUD services. | Review live attendance app UI. Build Directory search & filter components. |
| **Day 2 (Sat)** | Sep 6 | Build Payroll calculation engine & payroll run API. | Build editable Payroll UI table & dynamic recalculation using mock data. |
| **Day 3 (Sun)** | Sep 7 | Build ATS candidate APIs & Lifecycle checklist storage. | Build ATS Kanban pipeline board & WhatsApp link trigger. |
| **Day 4 (Mon)** | Sep 8 | Connect intern's UI to live Firestore services. Build Emergency Toggle backend. | Build Lifecycle KYC vault & exit checklist UI. Connect to live services. |
| **Day 5 (Tue)** | Sep 9 | Build Executive Dashboard aggregation queries. Performance & error checks. | Build Dashboard summary cards & Emergency Toggle switch UI. |
| **Day 6 (Wed)** | Sep 10 | **Full System Integration Dry Run:** Test end-to-end with realistic Indian payroll & candidate data. | Fix UI bugs, alignments, mobile responsiveness, and print layout. |
| **Day 7 (Thu)** | Sep 11 | **Management Demo Day (Hakim Sir):** Walk through the live portal showing working payroll, ATS, and attendance toggle. | Stand by for demo feedback and UI tweaks. |

---

## 7. How the Intern Should Work (Zero-Risk Setup)

To keep the intern unblocked and prevent any risk of breaking existing code:

1. **Working Directory:** All intern work happens **exclusively** inside `web/src/modules/hrms/`.
2. **Never Touch:** The intern must **never** edit files inside `src/` (mobile app), `functions/` (backend functions), or `web/src/screens/` (existing attendance screens).
3. **Git Workflow:**
   - Always branch off `main`: `git checkout -b feature/hrms-ui-intern`.
   - Never push directly to `main`.
   - Create a GitHub Pull Request for you to review before merging.
4. **Local Running:**
   - In terminal: `cd web` ➔ `npm install --legacy-peer-deps` ➔ `npm run dev`.
   - View the existing attendance app at `http://localhost:3000/`.
   - View the new HRMS development portal at `http://localhost:3000/hrms`.
