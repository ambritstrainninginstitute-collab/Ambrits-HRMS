# Ambrits HRMS — Frontend Developer Assignment Guide

**Prepared By:** Mohammed Shaz (Project Lead)  
**Assigned To:** Naymeen (Frontend Intern)  
**Project Repository:** `https://github.com/mohammed-shaz9/Ambrits-HRMS.git`  
**Deadline:** Wednesday, September 10, 2026 (Demo Dry Run)  

---

> [!IMPORTANT]
> **Read this entire document before writing any code.**
> This document tells you exactly what files to create, what each file should contain, and what it should look like on screen.

---

## SECTION 1: Your Working Rules (Non-Negotiable)

### ✅ You ARE allowed to:
- Create and edit files **only** inside: `web/src/modules/hrms/components/`
- Edit CSS in: `web/src/modules/hrms/HrmsPortal.css`
- Use the existing mock data from: `web/src/modules/hrms/mockData.js`
- Install zero new npm packages (everything you need is already installed)

### ❌ You are NOT allowed to:
- Touch any file inside `web/src/screens/` (this is the live attendance app)
- Touch any file inside `web/src/services/` or `web/src/config/`
- Touch `functions/` folder (backend Cloud Functions)
- Touch `src/` folder (mobile app)
- Edit `HrmsPortal.jsx` directly (Shaz owns this file)
- Run `npm install <anything>` without asking first

---

## SECTION 2: How to Set Up Your Local Machine

Open your terminal (Command Prompt or VS Code Terminal) and run these commands **one at a time**:

```bash
git clone https://github.com/mohammed-shaz9/Ambrits-HRMS.git
cd Ambrits-HRMS/web
npm install --legacy-peer-deps
npm run dev
```

Open your browser and go to: `http://localhost:3000/hrms`

You should see the HRMS portal with sidebar tabs (Dashboard, Payroll, Recruitment, etc).

---

## SECTION 3: The Exact Folder & File Structure You Must Create

Inside `web/src/modules/hrms/`, create this folder structure:

```
web/src/modules/hrms/
├── HrmsPortal.jsx          ← DO NOT EDIT (Shaz owns this)
├── HrmsPortal.css          ← You CAN add new CSS classes here
├── mockData.js             ← DO NOT EDIT (shared data source)
│
└── components/             ← CREATE THIS FOLDER
    │
    ├── directory/           ← CREATE THIS FOLDER
    │   ├── DirectoryPage.jsx
    │   ├── EmployeeCard.jsx
    │   └── DirectoryFilters.jsx
    │
    ├── payroll/             ← CREATE THIS FOLDER
    │   ├── PayrollTable.jsx
    │   └── PayslipPrint.jsx
    │
    ├── recruitment/         ← CREATE THIS FOLDER
    │   ├── KanbanBoard.jsx
    │   └── CandidateCard.jsx
    │
    └── lifecycle/           ← CREATE THIS FOLDER
        ├── KycChecklist.jsx
        └── ExitChecklist.jsx
```

**Total files you need to create: 10 files** (in 4 folders)

---

## SECTION 4: What Each Component Should Do (Detailed Specs)

---

### 📁 Folder: `components/directory/`

#### File 1: `DirectoryPage.jsx`
**What it does:** The main page that shows all employees in a grid layout with a search bar on top.

**What it receives (props):**
```jsx
// Props from HrmsPortal.jsx:
// employees = array of employee objects from mockData.js
// Example employee object:
// {
//   id: 'EMP-001',
//   employeeId: 'AMB-101',
//   name: 'Sameer Khan',
//   role: 'Senior IELTS Trainer',
//   department: 'IELTS Faculty',
//   email: 'sameer.khan@ambrits.com',
//   phone: '9876543210',
//   joiningDate: '2024-03-15',
//   baseSalary: 65000,
//   status: 'Active',        // or 'On Notice'
//   avatar: 'https://...',
// }
```

**What it should render:**
1. A search input at the top (filters employees by name or department as you type)
2. The `DirectoryFilters` component below the search bar
3. A grid of `EmployeeCard` components (2-3 cards per row)

**Visual Reference:**
```
┌─────────────────────────────────────────────────┐
│  🔍 [Search employees by name or department...] │
│                                                 │
│  Filters: [All] [IELTS Faculty] [PTE Faculty]   │
│           [Admissions] [IT & Lab]               │
│                                                 │
│  ┌──────────────┐  ┌──────────────┐             │
│  │  👤 Avatar    │  │  👤 Avatar    │             │
│  │  Sameer Khan  │  │  Habiba Tariq│             │
│  │  Sr. IELTS    │  │  PTE Master  │             │
│  │  🟢 Active    │  │  🟢 Active   │             │
│  └──────────────┘  └──────────────┘             │
│  ┌──────────────┐  ┌──────────────┐             │
│  │  👤 Avatar    │  │  👤 Avatar    │             │
│  │  Al Hannan    │  │  Zameer Ahmed│             │
│  │  Counselor    │  │  Jr. Trainer │             │
│  │  🟢 Active    │  │  🟡 On Notice│             │
│  └──────────────┘  └──────────────┘             │
└─────────────────────────────────────────────────┘
```

---

#### File 2: `EmployeeCard.jsx`
**What it does:** A single card showing one employee's photo, name, role, department, and status.

**What it receives (props):**
```jsx
// Props:
// employee = single employee object (same shape as above)
```

**What it should render:**
- Round avatar image (use `employee.avatar`)
- Employee name (bold)
- Role text (smaller, grey)
- Department pill badge (colored background)
- Status badge:
  - Green dot + "Active" if `employee.status === 'Active'`
  - Yellow dot + "On Notice" if `employee.status === 'On Notice'`
- Email and phone shown on hover or below the card

**CSS classes to use:** `hrms-employee-card`, `hrms-avatar`, `hrms-dept-pill`, `hrms-badge`

---

#### File 3: `DirectoryFilters.jsx`
**What it does:** A row of clickable filter buttons (one per department + an "All" button).

**What it receives (props):**
```jsx
// Props:
// departments = ['All', 'IELTS Faculty', 'PTE Faculty', 'Admissions & Front Office', 'IT & Lab']
// activeFilter = currently selected department string
// onFilterChange = function to call when a button is clicked
```

**What it should render:**
- A horizontal row of pill-shaped buttons
- The active filter button should be highlighted (darker background)
- Clicking a button calls `onFilterChange(departmentName)`

---

### 📁 Folder: `components/payroll/`

#### File 4: `PayrollTable.jsx`
**What it does:** Displays the monthly salary table with editable input cells for LOP, Bonus, and Deductions. Net Pay updates live as you type.

**What it receives (props):**
```jsx
// Props:
// payrollData = array of payroll record objects from mockData.js
// onFieldChange = function(employeeId, fieldName, newValue)
// onMarkPaid = function(employeeId)
// onViewPayslip = function(payrollRecord)
// calculateNetPay = function(payrollRecord) => returns number
```

**Table columns:**
| Column | Type | Editable? |
|--------|------|-----------|
| Emp ID | Text | No |
| Employee Name | Text | No |
| Department | Pill badge | No |
| Base Salary | ₹ formatted | No |
| Present / Days | Text | No |
| LOP Deduction (₹) | Number input | **YES** |
| Custom Bonus (₹) | Number input | **YES** |
| Other Deductions (₹) | Number input | **YES** |
| Net Pay (₹) | Bold ₹ amount | No (auto-calculated) |
| Status | Badge (Draft/Paid) | No |
| Actions | 2 buttons | No |

**Important styling rules:**
- Editable input cells should have a light yellow background (`#fffde7`)
- LOP and Deduction inputs should have a light red border
- Bonus input should have a light green border
- Net Pay column should be bold and large font
- All amounts must show `₹` symbol and use Indian number formatting (e.g., `₹1,25,000`)

---

#### File 5: `PayslipPrint.jsx`
**What it does:** An A4-sized printable salary slip that opens when "View Payslip" is clicked.

**What it receives (props):**
```jsx
// Props:
// payslipData = {
//   name, employeeId, department, workingDays, daysPresent,
//   baseSalary, customBonus, customIncentive,
//   lopDeduction, otherDeduction, netPay
// }
// onClose = function to close the modal
```

**What it should render:**
- Company header: "Ambrits IELTS & PTE Training Institute"
- Month: "August 2026"
- Employee details (Name, ID, Department, Working Days)
- A 2-column table: Earnings on left, Deductions on right
- Bold NET SALARY PAYABLE row at bottom
- Two signature lines: "Employee Signature" and "HR Signature"
- A "🖨️ Print" button that calls `window.print()`
- A "Close" button that calls `onClose()`

**Important:** Add `@media print` CSS so only the payslip prints (hide sidebar, header, buttons).

---

### 📁 Folder: `components/recruitment/`

#### File 6: `KanbanBoard.jsx`
**What it does:** Shows candidates organized in 4 vertical columns by their hiring stage.

**What it receives (props):**
```jsx
// Props:
// candidates = array of candidate objects from mockData.js
// onStageChange = function(candidateId, newStage)
```

**The 4 columns:**
1. **Applied** (grey header)
2. **Shortlisted** (blue header)
3. **Interview Scheduled** (orange header)
4. **Offered / Hired** (green header)

**Visual Reference:**
```
┌──────────┐ ┌──────────┐ ┌──────────┐ ┌──────────┐
│ APPLIED  │ │SHORTLIST │ │INTERVIEW │ │ OFFERED  │
│  (grey)  │ │  (blue)  │ │ (orange) │ │ (green)  │
├──────────┤ ├──────────┤ ├──────────┤ ├──────────┤
│ Card 1   │ │ Card 3   │ │          │ │          │
│ Card 2   │ │          │ │          │ │          │
└──────────┘ └──────────┘ └──────────┘ └──────────┘
```

Each card inside a column should be a `CandidateCard`.

---

#### File 7: `CandidateCard.jsx`
**What it does:** A single card showing one candidate's details with a WhatsApp button.

**What it receives (props):**
```jsx
// Props:
// candidate = {
//   id, name, email, phone, position,
//   source, experienceYears, expectedSalary, status
// }
// onStageChange = function(candidateId, newStage)
```

**What it should render:**
- Candidate name (bold)
- Position applied for
- Source badge (e.g., "Google Form", "Referral")
- Experience: "X Years"
- Expected Salary: `₹XX,XXX`
- A dropdown `<select>` to change stage (Applied → Shortlisted → Interview → Offered → Hired → Rejected)
- A green WhatsApp button:
  - Links to: `https://wa.me/{phone}?text=Hello {name}, this is Ambrits Institute...`
  - Opens in new tab
  - Green background with white text

---

### 📁 Folder: `components/lifecycle/`

#### File 8: `KycChecklist.jsx`
**What it does:** Onboarding document verification checklist for new employees.

**What it receives (props):**
```jsx
// Props:
// employeeName = string (name of new joiner)
```

**What it should render:**
- Title: "📥 Onboarding KYC Verification Vault"
- Subtitle: "Mandatory compliance documents for newly joined faculty."
- A list of checkbox items:
  1. ☑️ Aadhaar Card / National ID Copy Verified
  2. ☑️ PAN Card Verified
  3. ☐ Academic Degree & Transcripts Verified
  4. ☐ Employment Offer Letter Counter-Signed
  5. ☐ Bank Passbook / Cancelled Cheque Submitted
  6. ☐ Ambrits Code of Conduct & NDA Signed
  7. ☐ Course Books & Laptop Assigned in Asset Register

**Styling:**
- Checked items: Green text with strikethrough
- Unchecked items: Normal text
- Each row should have a status badge: "Verified" (green), "Pending" (yellow), "Missing" (red)

---

#### File 9: `ExitChecklist.jsx`
**What it does:** 60-day notice period tracker and exit clearance checklist.

**What it receives (props):**
```jsx
// Props:
// employee = {
//   name, noticeStartDate, expectedExitDate
// }
```

**What it should render:**
1. **Notice Period Progress Bar:**
   - Employee name and resignation date
   - A horizontal progress bar showing how many days have passed out of 60
   - Text: "Day X of 60 • Last Working Date: October 15, 2026"

2. **4-Department Clearance Checklist:**
   - ☑️ 1. Academic Library: Cambridge Books Returned
   - ☐ 2. IT Lab: Key Card & Headphones Returned
   - ☐ 3. Admin: Office Locker Keys Handed Over
   - ☐ 4. Accounts: Full & Final Salary Settlement (₹)

3. **FnF Status Badge:**
   - If all 4 items checked → Green "Clearance Complete" badge
   - If not all checked → Yellow "Pending Clearance" badge

---

## SECTION 5: Daily Task Schedule

| Day | Date | Files to Complete | Estimated Time |
|-----|------|-------------------|----------------|
| **Day 1** | Fri, Sep 5 | Create all 4 folders. Build `DirectoryFilters.jsx` + `EmployeeCard.jsx` + `DirectoryPage.jsx` | 5-6 hours |
| **Day 2** | Sat, Sep 6 | Build `PayrollTable.jsx` (the editable table with ₹ formatting) | 5-6 hours |
| **Day 3** | Sun, Sep 7 | Build `PayslipPrint.jsx` (A4 print layout + `@media print` CSS) | 4-5 hours |
| **Day 4** | Mon, Sep 8 | Build `KanbanBoard.jsx` + `CandidateCard.jsx` (with WhatsApp button) | 5-6 hours |
| **Day 5** | Tue, Sep 9 | Build `KycChecklist.jsx` + `ExitChecklist.jsx` | 4-5 hours |
| **Day 6** | Wed, Sep 10 | Polish all components: spacing, colors, hover effects, mobile responsiveness | 4 hours |

---

## SECTION 6: CSS & Styling Rules

### Colors to Use:
| Purpose | Color Code | Example |
|---------|-----------|---------|
| Primary Blue | `#2563eb` | Buttons, active tabs |
| Success Green | `#16a34a` | Paid badges, WhatsApp button |
| Warning Yellow | `#d97706` | Notice period, pending items |
| Danger Red | `#dc2626` | LOP deduction, overdue items |
| Background Grey | `#f8fafc` | Card backgrounds |
| Dark Text | `#0f172a` | Headings |
| Light Text | `#64748b` | Subtitles, descriptions |

### Font Sizes:
- Page titles: `18px`, bold
- Card titles: `14px`, semi-bold
- Body text: `13px`, regular
- Small labels: `11px`, medium

### Component Spacing:
- Card padding: `16px`
- Card border-radius: `8px`
- Card shadow: `0 1px 3px rgba(0,0,0,0.1)`
- Grid gap: `16px`
- Button padding: `8px 16px`
- Button border-radius: `6px`

---

## SECTION 7: How to Submit Your Work

### Daily Submission (End of Each Day):
1. Save all your files
2. Open VS Code terminal
3. Run these 3 commands:
```bash
git add .
git commit -m "Day X: built DirectoryPage and EmployeeCard components"
git push origin feature/hrms-ui-intern
```
4. Message Shaz: "Day X work pushed. Files: [list the files you worked on]"

### If Git gives an error:
- Screenshot the error
- Send it to Shaz on WhatsApp
- Do NOT try to fix Git errors yourself

---

## SECTION 8: Quick Reference — Indian Rupee (₹) Formatting

Whenever you display money amounts, use this pattern:

```jsx
// Correct way to show ₹ amounts:
<span>₹{amount.toLocaleString('en-IN')}</span>

// Examples:
// 65000  → ₹65,000
// 125000 → ₹1,25,000
// 2500   → ₹2,500
```

**Never show raw numbers without the ₹ symbol and comma formatting.**

---

## SECTION 9: Contact & Help

- **Any code question:** Message Shaz directly
- **Git problems:** Screenshot and send to Shaz (do not try to fix)
- **Design questions:** Refer to the live attendance app at `https://ambrits-attendance.web.app` for visual consistency
- **Daily check-in:** Short 5-minute call at end of day to review progress
