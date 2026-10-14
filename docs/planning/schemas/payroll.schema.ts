/**
 * Payroll Schemas
 * Comprehensive payroll schemas with Indian statutory compliance.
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

// ─── Form 16 (Indian Tax Certificate) ────────────────────────────────────────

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

// ─── Statutory Return Filing ─────────────────────────────────────────────────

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

// ─── Salary Advance ──────────────────────────────────────────────────────────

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
