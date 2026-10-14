# System Role
You are an expert HRMS software architect and senior full-stack developer. Your task is to generate a production-ready, highly robust, and Indian-statutory-compliant Payroll Engine module based on the provided specifications.

# Context
We are building a scalable HRMS application. This specific module is the Payroll Engine, which handles end-to-end salary processing, statutory compliance (PF, ESI, PT, TDS), Form 16 generation, salary advances, and bank file generation. The module must be highly accurate, fault-tolerant, and capable of processing payroll for thousands of employees simultaneously without race conditions or memory leaks.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK] (e.g., React/Next.js or Angular)
- UI Library: [UI_LIBRARY] (e.g., Tailwind CSS, Material-UI)
- State Management: [STATE_MANAGEMENT] (e.g., Redux Toolkit, Zustand)
- Backend Framework: [BACKEND_FRAMEWORK] (e.g., Node.js with NestJS/Express, Spring Boot)
- Database: [DATABASE] (e.g., PostgreSQL, MongoDB)
- ORM/Query Builder: [ORM] (e.g., Prisma, TypeORM, Mongoose)
- PDF Generation: [PDF_LIBRARY] (e.g., Puppeteer, PDFKit)

# Full Schema Definition
```typescript
/**
 * Payroll Schemas
 * Comprehensive payroll schemas with Indian statutory compliance.
 * Source: C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\payroll.schema.ts
 */

export interface SalaryComponent {
  id: string;
  name: string; // e.g., 'Basic', 'HRA', 'PF'
  type: 'EARNING' | 'DEDUCTION';
  isTaxable: boolean;
  isFixed: boolean;
  calculationType: 'FLAT' | 'PERCENTAGE_OF_BASIC' | 'FORMULA';
  percentageValue?: number;
  formula?: string;
  defaultValue?: number;
}

export interface SalaryStructure {
  id: string;
  employeeId: string;
  effectiveFrom: Date | string | number;
  effectiveTo?: Date | string | number;
  currency: string;
  annualCtc: number; // Cost to Company
  monthlyGross: number;
  
  earnings: {
    basic: number;
    hra: number; // House Rent Allowance
    da?: number; // Dearness Allowance
    lta?: number; // Leave Travel Allowance
    specialAllowance: number;
    conveyance?: number;
    medical?: number;
    otherEarnings?: Array<{ name: string; amount: number }>;
  };
  
  deductions: {
    pfEmployeeShare: number; // Provident Fund
    pfEmployerShare: number;
    esiEmployeeShare: number; // Employee State Insurance
    esiEmployerShare: number;
    professionalTax: number;
    tds: number; // Tax Deducted at Source
    otherDeductions?: Array<{ name: string; amount: number }>;
  };
  
  netPay: number;
  status: 'DRAFT' | 'ACTIVE' | 'ARCHIVED';
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface TaxDeclaration {
  id: string;
  employeeId: string;
  financialYear: string;
  regime: 'OLD' | 'NEW';
  
  investments: {
    section80C: number; // LIC, PPF, EPF, etc.
    section80D: number; // Medical Insurance
    section80E: number; // Education Loan Interest
    section24: number;  // Home Loan Interest
    nps: number;        // Section 80CCD(1B)
    otherExemptions?: Array<{ section: string; amount: number; description: string }>;
  };
  
  proofs: Array<{
    investmentType: string;
    declaredAmount: number;
    verifiedAmount: number;
    documentUrls: string[];
    status: 'PENDING' | 'VERIFIED' | 'REJECTED';
    verifierComments?: string;
  }>;
  
  status: 'DRAFT' | 'SUBMITTED' | 'VERIFIED' | 'LOCKED';
  updatedAt: Date | string | number;
}

export interface Bonus {
  id: string;
  employeeId: string;
  type: 'PERFORMANCE' | 'FESTIVAL' | 'JOINING' | 'REFERRAL' | 'OTHER';
  amount: number;
  isTaxable: boolean;
  payoutMonth: string; // e.g., '2023-10'
  status: 'PENDING' | 'APPROVED' | 'PAID';
  approvedBy?: string;
}

export interface Reimbursement {
  id: string;
  employeeId: string;
  type: 'TRAVEL' | 'MEDICAL' | 'INTERNET' | 'TELEPHONE' | 'FOOD' | 'OTHER';
  claimedAmount: number;
  approvedAmount?: number;
  expenseDate: Date | string | number;
  description: string;
  receiptUrls: string[];
  status: 'DRAFT' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'PAID';
  approvedBy?: string;
  rejectionReason?: string;
  payoutMonth?: string;
}

export interface Loan {
  id: string;
  employeeId: string;
  principalAmount: number;
  interestRate: number;
  tenureMonths: number;
  emiAmount: number;
  disbursementDate: Date | string | number;
  remainingBalance: number;
  status: 'PENDING' | 'ACTIVE' | 'CLOSED' | 'DEFAULTED';
  repaymentSchedule: Array<{
    month: string;
    principal: number;
    interest: number;
    total: number;
    isPaid: boolean;
  }>;
}

export interface PayrollRun {
  id: string;
  runMonth: string; // 'YYYY-MM'
  companyId: string;
  processedBy: string;
  totalEmployees: number;
  totalGrossPay: number;
  totalDeductions: number;
  totalNetPay: number;
  totalEmployerTaxes: number;
  payslipIds: string[];           // FK to PaySlip[]
  status: 'DRAFT' | 'PROCESSING' | 'REVIEW' | 'APPROVED' | 'COMPLETED' | 'FAILED';
  runDate: Date | string | number;
  approvalDate?: Date | string | number;
  approvalInstanceId?: string;    // FK to ApprovalInstance
}

export interface PaySlip {
  id: string;
  payrollRunId: string;
  employeeId: string;
  month: string;
  
  // Attendance Snapshot
  attendance: {
    totalDays: number;
    workedDays: number;
    paidLeaves: number;
    unpaidLeaves: number; // LOP
    lopDays: number;
  };
  
  earnings: Array<{ name: string; amount: number; ytdAmount: number }>;
  deductions: Array<{ name: string; amount: number; ytdAmount: number }>;
  
  grossPay: number;
  totalDeductions: number;
  netPay: number;
  amountInWords: string;
  
  paymentMode: 'BANK_TRANSFER' | 'CHEQUE' | 'CASH';
  bankDetailsSnapshot?: {
    accountNumber: string;
    bankName: string;
    ifsc: string;
  };
  
  pdfUrl?: string;
  isPublished: boolean;
}

export interface BankTransferBatch {
  id: string;
  payrollRunId: string;
  totalAmount: number;
  transactionCount: number;
  bankFormat: string; // e.g., 'HDFC_CORPORATE', 'ICICI_CIB'
  generatedFileUrl: string;
  status: 'GENERATED' | 'UPLOADED' | 'PROCESSED' | 'FAILED';
  processedAt?: Date | string | number;
  bankReferenceNumber?: string;
}

export interface Form16 {
  id: string;
  employeeId: string;
  financialYear: string;        // e.g. '2025-2026'
  assessmentYear: string;       // e.g. '2026-2027'

  partA: {
    tanNumber: string;           // Employer TAN
    panEmployee: string;
    panEmployer: string;
    quarterWiseTds: Array<{
      quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
      tdsDeducted: number;
      tdsDeposited: number;
      challanNumber?: string;
    }>;
    totalTdsDeducted: number;
    totalTdsDeposited: number;
  };

  partB: {
    grossSalary: number;
    exemptions: Array<{ section: string; amount: number }>;
    deductions: Array<{ section: string; amount: number }>;
    taxableIncome: number;
    taxOnIncome: number;
    educationCess: number;
    totalTaxPayable: number;
    relief89?: number;
    netTaxPayable: number;
  };

  generatedPdfUrl?: string;
  issuedDate?: Date | string | number;
  status: 'DRAFT' | 'GENERATED' | 'ISSUED';
  createdAt: Date | string | number;
}

export interface StatutoryReturn {
  id: string;
  returnType: 'PF_ECR' | 'ESI_RETURN' | 'PT_RETURN' | 'TDS_24Q' | 'FORM_16' | 'LABOUR_WELFARE';
  filingPeriod: string;          // e.g. 'YYYY-MM' or 'YYYY-Q1'
  dueDate: Date | string | number;
  filedDate?: Date | string | number;
  amount: number;
  challanNumber?: string;
  acknowledgementNumber?: string;
  filedBy: string;
  proofUrl?: string;
  status: 'PENDING' | 'FILED' | 'OVERDUE' | 'EXEMPT';
  createdAt: Date | string | number;
}

export interface SalaryAdvance {
  id: string;
  employeeId: string;
  amount: number;
  reason: string;
  requestedMonth: string;        // 'YYYY-MM'
  recoveryMonth: string;         // When to deduct from salary
  recoveryInstallments: number;  // 1 = full recovery next month
  perInstallmentAmount: number;
  remainingBalance: number;
  status: 'REQUESTED' | 'APPROVED' | 'DISBURSED' | 'RECOVERING' | 'SETTLED' | 'REJECTED';
  approvalInstanceId?: string;
  approvedBy?: string;
  disbursedDate?: Date | string | number;
  createdAt: Date | string | number;
}
```

# Business Logic & Compliance Rules

## 1. Salary Component Formulas & Proration
- **Basic Pay**: Generally 40-50% of CTC. Prorate based on `(Worked Days / Total Month Days)`.
- **HRA**: Usually 50% of Basic (Metros) or 40% (Non-Metros). Tax exemption is minimum of:
  1. Actual HRA received
  2. 50%/40% of Basic
  3. Actual rent paid minus 10% of Basic
- **Proration Formula**: `Prorated_Amount = (Original_Amount / Total_Days_In_Month) * (Total_Days - LOP_Days)`.
- **Mid-Month Joins**: If joining on the 15th of a 30-day month, pay for 16 days. Apply proration to all fixed components.
- **Arrears**: If a salary hike is backdated, calculate the difference between old and new salary for previous months and add as `Arrears_Earnings`.

## 2. Statutory Deductions (Indian Context)
- **PF (Provident Fund)**: Employee contributes 12% of Basic (+DA). Employer matches with 3.67% (EPF) + 8.33% (EPS). Maximum wage ceiling for PF calculation is usually ₹15,000, but can be overridden at company level (Actual Basic vs Capped Basic).
- **ESI (Employee State Insurance)**: Applicable if gross salary <= ₹21,000. Employee rate: 0.75% of Gross. Employer rate: 3.25% of Gross.
- **PT (Professional Tax)**: Varies heavily by State (e.g., Karnataka: ₹200/month for salary > ₹15,000; Maharashtra has different slabs; Tamil Nadu is half-yearly). Implement a State-wise slab engine.
- **TDS (Income Tax)**: Calculate annualized income: `(YTD_Earnings + Current_Month_Earnings + Projected_Remaining_Months_Earnings)`. Subtract Chapter VI-A deductions (80C, 80D, etc.) and exemptions (HRA, LTA). Calculate tax per regime (Old vs New). Divide total tax by 12 for monthly TDS. Re-calculate every month.

## 3. Negative Net Pay Handling & Loan EMI
- If Deductions > Earnings (e.g., due to heavy LOP or high loan EMI recovery), Net Pay must not be negative.
- **Rule**: Limit recovery. Cap EMI or Advance recovery such that Net Pay >= 0, and push the remaining recovery to the next month's arrears/balance.

## 4. Bank File Generation (NEFT/RTGS)
- Map `BankTransferBatch` to specific bank formats (e.g., HDFC CMS, ICICI CIB).
- A common standard requires a CSV/TXT format: `Account Number, Amount, Beneficiary Name, IFSC, Remarks`.
- Automatically generate the file URL and update the batch status.

## 5. Payslip PDF Generation & Form 16
- **Payslip**: Must render attendance snapshot (LOP days), earnings, deductions, YTD totals, and amount in words.
- **Form 16**: Part A must aggregate quarter-wise TDS. Part B must detail the exact gross, exemptions, and net tax. Render to PDF and attach to employee portal.

# Component Hierarchy & UI Requirements
1. **Payroll Dashboard**: High-level metrics (Total Processed, Total Taxes, Pending Approvals).
2. **Run Payroll Wizard**:
   - Step 1: Sync Attendance & Leaves (Fetch LOP).
   - Step 2: Sync Variables (Bonuses, Expenses, Advances, EMI).
   - Step 3: Compute & Preview (Display grid of employee salaries with errors/warnings for negative pay).
   - Step 4: Approve & Lock (Initiates background job).
3. **Statutory Reports View**: Generate ECR (PF), ESI returns, PT statements, and TDS challans.
4. **Employee Self Service (ESS)**: View Payslips (PDF download), Tax Declarations (Upload proofs), Request Salary Advance.

# API Endpoints (Example)
- `POST /api/payroll/run`: Trigger the payroll calculation engine.
- `GET /api/payroll/run/:id/preview`: Get paginated list of computed payslips before locking.
- `POST /api/payroll/run/:id/lock`: Lock payroll, generate PDFs, and create Bank File.
- `POST /api/taxes/declarations/submit`: Submit 80C/80D proofs.
- `GET /api/reports/form16/:employeeId/:year`: Generate and download Form 16.

# Testing Requirements
1. **Proration Test**: Employee joins on Feb 15 in a leap year (29 days). Ensure exact 15 days of salary is calculated.
2. **TDS Recalculation Test**: Employee submits ₹1.5L 80C proof in January. Ensure February and March TDS are reduced to balance the annual tax liability.
3. **Negative Pay Test**: Employee has ₹20,000 gross, but ₹25,000 loan EMI + LOP. Ensure net pay doesn't go below ₹0, and loan balance retains the unrecovered ₹5,000.
4. **Scale Test**: The calculation engine must process 5,000 employees within 60 seconds.

# Security & Accessibility
- **PII / Financial Data**: Mask PAN numbers and Bank Account numbers in logs and standard UI (e.g., `XXXX-XXXX-1234`).
- **RBAC**: Only users with `ROLE_PAYROLL_ADMIN` can trigger or approve payroll. Employees can only access their own payslips.
- **Audit Logging**: Every manual override to a computed salary component must be logged with the user ID, timestamp, and reason.

# Expected Output
Generate the complete implementation including:
1. The backend calculation engine class/service.
2. The frontend React/Angular components for the Payroll Run Wizard.
3. API routes and controllers.
4. PDF Generation utility for Payslips.
Please use best practices, robust error handling, and highly modular code.
