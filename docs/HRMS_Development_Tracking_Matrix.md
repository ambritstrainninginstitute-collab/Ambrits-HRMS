# Ambrits HRMS — Master Sprint & Development Tracking Matrix
**Version**: 2.0 (Executive Specification)  
**Target Demo**: Next Thursday  
**Currency Standard**: Indian Rupee (INR / ₹)  
**Core Directives**: 
1. Strict Isolation — Live Attendance Application must NOT be touched or disrupted.
2. Balanced Payroll — Pre-computed draft with editable HR override cells in INR.
3. Attendance Fallback — Master Admin Emergency Manual Punch Toggle (Zero GPS dependencies).
4. Hiring & Forms — Google Form ATS Ingestion for recruitment + Native internal HR forms.

---

## 1. Safety & Architecture Isolation Protocol

To guarantee zero downtime or regression on the live attendance app:
* **Routing Isolation**: All HRMS pages live strictly under `/hrms/*` (e.g. `/hrms/dashboard`, `/hrms/payroll`, `/hrms/onboarding`). Existing `/` and `/admin/*` routes remain 100% untouched.
* **Database Namespace Isolation**: All new HRMS data is saved under dedicated Firestore collections prefixed with `hrms_` (`hrms_employees`, `hrms_payroll`, `hrms_assets`, `hrms_candidates`).
* **Intern Quarantine**: Intern works on an isolated UI sandbox using local mock datasets in INR. Zero production Firebase access granted.

---

## 2. Master Module Hierarchy & Feature Breakdown

```
HRMS Master Architecture
├── Module 1: System Isolation & Access Gateway (/hrms)
├── Module 2: Attendance Biometric Fallback (Admin Emergency Toggle)
├── Module 3: Recruitment Pipeline & Internal Forms Engine
├── Module 4: Employee Onboarding & Lifecycle Management
├── Module 5: Balanced Semi-Automated Payroll Engine (INR / ₹)
└── Module 6: Leave Management & Exit / Offboarding Workflow
```

---

### Module 1: System Isolation & Access Gateway
* **Assignee**: **Shaz (Lead)**
* **Priority**: P0 (Day 1)
| Feature ID | Feature | Sub-Features & Acceptance Scope | Status |
| :--- | :--- | :--- | :--- |
| **IS-01** | Modular Router | • Mount `/hrms` root layout with dedicated sidebar navigation<br>• Isolated state provider ensuring existing Attendance state is untouched | Ready |
| **IS-02** | RBAC Guards | • Super Admin / HR Admin route protection<br>• Prevent non-admin users from accessing `/hrms/payroll` or financial tabs | Ready |

---

### Module 2: Attendance Fallback (Admin Emergency Toggle)
* **Assignee**: **Shaz (Lead)**
* **Priority**: P0 (Day 2)
| Feature ID | Feature | Sub-Features & Acceptance Scope | Status |
| :--- | :--- | :--- | :--- |
| **AT-01** | Master Emergency Toggle | • Master Switch in Admin Settings: `[ Allow Manual Web Check-In: ON / OFF ]`<br>• Saved in Firestore config (`config/officeSettings.allowManualPunch`) | In Progress |
| **AT-02** | Dynamic UI Switching | • **When OFF**: Employees see notice: *"Attendance via Biometric Machine only"*. Manual punch buttons hidden.<br>• **When ON**: Web & Mobile dashboards reveal "Clock In" & "Clock Out" buttons instantly. | In Progress |
| **AT-03** | Reason Tagging | • Manual punches recorded during emergency mode are auto-tagged with `source: 'manual_admin_override'` for audit transparency | In Progress |

---

### Module 3: Recruitment Pipeline & Internal Forms Engine
* **Assignee**: **Shaz (Lead)**
* **Priority**: P0 (Day 3)
| Feature ID | Feature | Sub-Features & Acceptance Scope | Status |
| :--- | :--- | :--- | :--- |
| **FM-01** | Google Form ATS Ingestion | • Existing client Google Form connects via Webhook/Sheet sync<br>• Candidate submissions auto-populate in HRMS Candidate Pipeline (`hrms_candidates`) | In Progress |
| **FM-02** | Candidate Review Pipeline | • Table/Kanban view: New Application → Shortlisted → Interview → Offered → Hired / Rejected<br>• 1-click WhatsApp Launcher link to message candidate directly | In Progress |
| **FM-03** | Internal HR Forms | • Native digital forms for internal staff (Leave dispute, Asset request, Grievance)<br>• Zero Google Forms for internal operations | In Progress |

---

### Module 4: Employee Onboarding & Document Vault
* **Assignee**: **Shaz (Lead)**
* **Priority**: P1 (Day 4–5)
| Feature ID | Feature | Sub-Features & Acceptance Scope | Status |
| :--- | :--- | :--- | :--- |
| **OB-01** | Candidate-to-Employee Conversion | • 1-click "Hire Candidate" moves applicant from ATS to Active Employee Directory<br>• Auto-generates formal Employee ID (`AMB-XXX`) | Pending |
| **OB-02** | KYC & Document Vault | • Digital vault for ID proof, Academic degrees, Experience certificates, Contracts<br>• Verification badge: `[ Verified / Pending ]` | Pending |
| **OB-03** | Asset Handover on Joining | • Assign institute assets (Course Books, Laptops, ID cards) during onboarding<br>• Generates printable joining acknowledgement in INR | Pending |

---

### Module 5: Balanced Semi-Automated Payroll Engine (₹ / INR)
* **Assignee**: **Naymeen (UI) + Shaz (Engine)**
* **Priority**: P0 (Day 2–4)
| Feature ID | Feature | Sub-Features & Acceptance Scope | Status |
| :--- | :--- | :--- | :--- |
| **PY-01** | Draft Payroll Calculation | • Pre-calculates Base Salary, Days Present, Unpaid Leaves in Indian Rupees (`₹`)<br>• Standard formula: `LOP Deduction = (Base Salary / 26) * Unpaid Absent Days` | Pending |
| **PY-02** | HR Interactive Override Grid | • **Editable table cells**: HR can directly adjust LOP, type in Custom Bonuses, add Incentives, or enter custom penalties<br>• Net Pay recalculates live in the browser as HR types | Pending |
| **PY-03** | Approval & Lock Workflow | • Dual-cycle selector (1st of month / 11th of month)<br>• "Approve and Lock Payroll" button freezes payroll sheet against future tampering<br>• Interactive `[✓ Mark as Paid]` status tracker | Pending |
| **PY-04** | Corporate Payslip Generator | • Printable A4 salary slip with Ambrits header, earnings breakdown, deductions, and Net Pay in INR (`₹`)<br>• Print-ready CSS for 1-click PDF download | Pending |

---

### Module 6: Leave Management & Exit / Offboarding Workflow
* **Assignee**: **Naymeen (UI) + Shaz (Engine)**
* **Priority**: P1 (Day 4–5)
| Feature ID | Feature | Sub-Features & Acceptance Scope | Status |
| :--- | :--- | :--- | :--- |
| **LV-01** | Leave Balance Cards & Request | • Leave quota display: Casual (used/remaining), Sick (used/remaining)<br>• Weekend Sandwich Rule detector: auto-flags Friday + Monday leaves | Pending |
| **OF-01** | Resignation & Notice Period Tracker | • Enforces mandatory 60-day notice period<br>• Target exit date auto-calculated from resignation date | Pending |
| **OF-02** | Multi-Department Exit Clearance | • Checklist: Library/Books return, IT Hardware handover, Admin sign-off, Accounts clearance<br>• Exit certificate blocked until all 4 clearances are signed off | Pending |
| **OF-03** | Full & Final (FnF) Settlement | • Auto-generates final settlement statement in INR (`₹`) with pending pay minus unreturned asset penalties | Pending |

---

## 3. 7-Day Sprint Roadmap (Thursday Demo Target)

```
Day 1 (Friday):    [Shaz] Update architecture, setup /hrms sandbox, prepare Naymeen's UI kit.
                   [Naymeen] UI Sandbox walkthrough, local npm run dev setup.

Day 2 (Saturday):  [Shaz] Admin Emergency Toggle implementation (Master punch switch).
                   [Naymeen] Payslip Corporate A4 Print layout in INR (₹).

Day 3 (Sunday):    [Shaz] Google Form Candidate ingestion pipeline & ATS table.
                   [Naymeen] Balanced Payroll Interactive Override Grid UI.

Day 4 (Monday):    [Shaz] Onboarding workflow & KYC Document Vault.
                   [Naymeen] Leave balance cards & application modal.

Day 5 (Tuesday):   [Shaz] Offboarding 60-day notice tracker & clearance checklist.
                   [Naymeen] Asset inventory & return checklist UI.

Day 6 (Wednesday): End-to-End integration, UI assembly, dry-run on localhost.

Day 7 (Thursday):  Working Demo with Hakim Sir.
```
