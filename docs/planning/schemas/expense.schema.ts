/**
 * Expense Claims Schemas
 * Covers: Expense policies, categories, claims, approvals, reimbursement.
 * Separate from payroll reimbursement — this is the employee-facing claim flow.
 */

// ─── Expense Policy ──────────────────────────────────────────────────────────

export interface ExpensePolicy {
  id: string;
  name: string;                  // e.g. "Standard Travel Policy"
  description: string;

  /** Limits */
  rules: Array<{
    categoryId: string;
    categoryName: string;
    maxAmountPerClaim: number;
    maxAmountPerMonth: number;
    maxAmountPerYear: number;
    requiresReceipt: boolean;
    receiptRequiredAbove?: number; // Receipt mandatory if amount > X
    requiresPreApproval: boolean;
    preApprovalAbove?: number;
    currency: string;
  }>;

  /** Applicability */
  applicableToDepartments: string[];
  applicableToDesignationLevels: number[];  // e.g. Level 3+ gets higher limits
  applicableToBranches: string[];

  /** Submission rules */
  submissionDeadlineDays: number; // Must submit within X days of expense
  monthlySubmissionDeadline: number; // Day of month (e.g. 5th)

  isDefault: boolean;
  isActive: boolean;
  effectiveFrom: Date | string | number;
  effectiveTo?: Date | string | number;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Expense Category ────────────────────────────────────────────────────────

export interface ExpenseCategory {
  id: string;
  code: string;                  // e.g. 'TRV', 'FD', 'COMM'
  name: string;                  // e.g. 'Travel', 'Food & Meals', 'Communication'
  description?: string;
  parentCategoryId?: string;     // For sub-categories
  glAccountCode?: string;        // Accounting GL mapping

  /** Subcategories */
  subcategories?: Array<{
    id: string;
    name: string;                // e.g. Under Travel: 'Flight', 'Train', 'Cab', 'Hotel'
    defaultCurrency?: string;
  }>;

  isActive: boolean;
  createdAt: Date | string | number;
}

// ─── Expense Claim ───────────────────────────────────────────────────────────

export interface ExpenseClaimItem {
  id: string;
  categoryId: string;
  categoryName: string;
  subcategoryId?: string;
  subcategoryName?: string;

  expenseDate: Date | string | number;
  description: string;
  amount: number;
  currency: string;
  exchangeRate?: number;         // If foreign currency
  amountInBaseCurrency: number;

  /** Receipt */
  receiptUrls: string[];
  receiptVerified: boolean;

  /** Mileage (for travel) */
  isMileageClaim: boolean;
  distanceKm?: number;
  ratePerKm?: number;

  /** Tax */
  gstAmount?: number;
  gstInvoiceNumber?: string;
  isTaxDeductible: boolean;

  /** Per-item approval */
  itemStatus: 'SUBMITTED' | 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED';
  approvedAmount: number;
  rejectionReason?: string;
}

export interface ExpenseClaim {
  id: string;
  claimNumber: string;           // Auto-generated, e.g. "EXP-2026-0089"
  employeeId: string;
  expensePolicyId: string;

  /** Claim period */
  periodStartDate: Date | string | number;
  periodEndDate: Date | string | number;

  /** Purpose */
  purpose: string;               // e.g. "Client meeting travel", "Team dinner"
  projectId?: string;            // Charge to project
  costCenterId?: string;         // Charge to cost center
  isTravelClaim: boolean;
  travelDetails?: {
    fromCity: string;
    toCity: string;
    travelDates: string;
    travelPurpose: string;
  };

  /** Line items */
  items: ExpenseClaimItem[];
  totalClaimedAmount: number;
  totalApprovedAmount: number;
  currency: string;

  /** Advance adjustment */
  advanceTaken: number;          // If employee took a cash advance
  advanceAdjusted: number;
  balancePayable: number;        // Total approved - advance adjusted
  balanceRecoverable: number;    // If advance > approved (employee owes company)

  /** Approval */
  status: 'DRAFT' | 'SUBMITTED' | 'MANAGER_APPROVED' | 'FINANCE_REVIEW'
    | 'APPROVED' | 'PARTIALLY_APPROVED' | 'REJECTED' | 'PAID' | 'CANCELLED';
  approvalInstanceId?: string;

  /** Payment */
  paymentMode?: 'SALARY_ADJUSTMENT' | 'SEPARATE_TRANSFER' | 'PETTY_CASH';
  paymentDate?: Date | string | number;
  paymentReferenceNumber?: string;
  payrollRunId?: string;         // If paid through payroll

  /** Audit */
  submittedAt?: Date | string | number;
  approvedAt?: Date | string | number;
  paidAt?: Date | string | number;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Cash Advance ────────────────────────────────────────────────────────────

export interface CashAdvance {
  id: string;
  employeeId: string;
  amount: number;
  currency: string;
  purpose: string;

  /** Approval */
  status: 'REQUESTED' | 'APPROVED' | 'DISBURSED' | 'SETTLED' | 'REJECTED';
  approvalInstanceId?: string;
  approvedBy?: string;
  approvedAt?: Date | string | number;

  /** Disbursement */
  disbursedDate?: Date | string | number;
  disbursementMode: 'BANK_TRANSFER' | 'CASH' | 'CHEQUE';

  /** Settlement */
  settledAgainstClaimId?: string;
  settledAmount: number;
  balanceAmount: number;         // Positive = company owes employee, Negative = employee owes
  settlementDeadline: Date | string | number;
  isOverdue: boolean;

  requestedAt: Date | string | number;
}
