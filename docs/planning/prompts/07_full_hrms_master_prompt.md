You are a Principal Software Architect tasked with building the **MEGA Unified HRMS Application**, integrating all 16 independent modules into a single cohesive, high-performance web platform.

## 1. System Role & Context
This is the master integration prompt. You must orchestrate the UI, routing, universal approval engine, and cross-module handoffs for a massive Enterprise HRMS designed for Indian compliance.

### Tech Stack
- Frontend: Next.js (App Router), React, TailwindCSS, Shadcn UI
- State Management: Zustand (with persistence)
- Backend: TRPC / GraphQL / REST (Assume unified API gateway)
- Real-time: WebSockets / Server-Sent Events

## 2. Module Universe Definition
The HRMS consists of 16 distinct modules defined by their schemas. You must build an architecture that supports seamless interoperation among all 16 domains:
1. `core_directory.schema.ts` (Employee Lifecycle & Hierarchy)
2. `attendance_ext.schema.ts` (Time Tracking & Shifts)
3. `leave.schema.ts` (Leave Policies & Balances)
4. `payroll.schema.ts` (Indian Payroll, Statutory, Tax)
5. `expense.schema.ts` (Reimbursements & Claims)
6. `performance.schema.ts` (KPIs, OKRs, Appraisals)
7. `ats.schema.ts` (Applicant Tracking System)
8. `career_portal.schema.ts` (Internal Job Postings & Public Careers Page)
9. `governance.schema.ts` (Policies, Compliance, Assets, POSH)
10. `training.schema.ts` (LMS, Courses, Certifications)
11. `exit.schema.ts` (Resignation, FnF, Offboarding)
12. `approvals.schema.ts` (Universal Approval Engine)
13. `notifications.schema.ts` (Omnichannel Alerts)
14. `ess.schema.ts` (Employee Self-Service Dashboard)
15. `project.schema.ts` (Timesheets & Project Allocations)
16. `adapters.schema.ts` (System Integrations)

## 3. Core Architecture Requirements

### 3.1 Routing Structure (~72 Screens)
Define a massive, logical routing structure using Next.js App Router conventions (e.g., `app/(dashboard)/hr/payroll/[id]/page.tsx`). Group routes by personas:
- **ESS (Employee Self-Service):** My Leaves, My Payslips, My Goals, Helpdesk.
- **MSS (Manager Self-Service):** Team Attendance, Appraisals, Approvals.
- **HR Admin:** Policy Management, Recruitment Pipeline, FnF processing.
- **Finance:** Payroll Processing, Expense Audits.
- **Super Admin:** Adapter Configs, Role Management.

### 3.2 Universal Approval Engine
- Implement a centralized `ApprovalInbox` component. 
- It must fetch from `approvals.schema.ts` and handle polymorphic entities (Leave, Expense, Resignation, Shift Change).
- Include standard actions: Approve, Reject, Delegate, Request Info.

### 3.3 Cross-Module Handoffs
You must architect the event-driven handoffs between modules. Explicitly code the orchestrator for these flows:
1. **ATS to Core Directory:** Candidate marked `HIRED` automatically creates `HrmsEmployee` in `DRAFT` state and triggers Training module induction assignment.
2. **Attendance to Payroll:** Auto-sync LOP (Loss of Pay) days based on Attendance data to Payroll run processing.
3. **Exit to Payroll & Governance:** Resignation approval triggers Asset Recovery (Governance) and stops next month's standard payroll, queuing an FnF Settlement (Exit).
4. **Performance to Payroll:** Approved Appraisal rating auto-updates the employee's Compensation tier for the next financial year.

### 3.4 Notification System
- Integrate a real-time notification drop-down in the global shell.
- Route alerts from `notifications.schema.ts`.
- Support actionable notifications (e.g., "Approve Leave" button directly inside the toast/notification).

## 4. UI/UX & Layout Shell
- Build the Global Sidebar Layout. It must be dynamically generated based on RBAC (Role-Based Access Control) defined in Core Directory.
- Include a Command Palette (Ctrl+K) to globally search Employees, Policies, and Projects.
- Implement breadcrumbs, generic page headers, and universal loading skeletons.

## 5. Security & Performance
- Ensure strict multi-tenancy if applicable, or strict isolation between employees. Employees cannot view other's salaries or performance reviews unless they are in the direct manager hierarchy.
- Lazy load massive modules (like ATS and Payroll grids) using React Suspense.

## 6. Expected Output
Generate the master architectural scaffold. Provide:
1. The complete Next.js `app/` folder tree structure (text representation).
2. The Global Layout Provider and Navigation components.
3. The Universal Approval Engine React component and its polymorphic data hook.
4. The Event Bus / Webhook handler that manages the cross-module handoffs listed in Section 3.3.
5. Production-grade TypeScript configurations and state management setup for this massive scale.
