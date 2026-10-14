/**
 * Exit / Separation Schemas
 * Covers: Resignation, termination, retirement flows, exit interviews,
 * exit checklists, Full & Final (FnF) settlement, experience/relieving letters.
 */

// ─── Resignation Request ─────────────────────────────────────────────────────

export interface ResignationRequest {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  designationId: string;
  managerId: string;

  /** Resignation details */
  resignationDate: Date | string | number;      // Date employee submits
  requestedLastWorkingDay: Date | string | number;
  noticePeriodDays: number;                      // From employment contract
  actualLastWorkingDay?: Date | string | number; // May differ (early release/buyout)
  noticePeriodServed: number;                    // Actual days served
  noticePeriodShortfall: number;                 // Days NOT served
  noticePeriodBuyoutAmount?: number;             // If company charges for shortfall

  reason: 'BETTER_OPPORTUNITY' | 'PERSONAL' | 'RELOCATION' | 'HIGHER_STUDIES'
    | 'HEALTH' | 'COMPENSATION' | 'WORK_ENVIRONMENT' | 'CAREER_CHANGE' | 'OTHER';
  detailedReason?: string;

  /** Retention */
  retentionAttempted: boolean;
  counterOfferMade: boolean;
  counterOfferDetails?: string;
  counterOfferAccepted: boolean;

  /** Approval chain */
  status: 'SUBMITTED' | 'MANAGER_REVIEW' | 'HR_REVIEW' | 'ACCEPTED'
    | 'WITHDRAWN' | 'RETENTION_SUCCESS' | 'REJECTED';
  managerApprovedAt?: Date | string | number;
  managerComments?: string;
  hrApprovedAt?: Date | string | number;
  hrComments?: string;

  /** Withdrawal */
  withdrawnAt?: Date | string | number;
  withdrawalReason?: string;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Termination Record ──────────────────────────────────────────────────────

export interface TerminationRecord {
  id: string;
  employeeId: string;
  employeeCode: string;

  terminationType: 'VOLUNTARY' | 'INVOLUNTARY' | 'REDUNDANCY' | 'END_OF_CONTRACT'
    | 'PROBATION_FAILURE' | 'RETIREMENT' | 'ABSCONDING' | 'DEATH';

  reason: string;
  detailedNotes: string;

  /** If involuntary */
  warningLetterIds?: string[];   // Prior warning letters
  pipId?: string;                // If terminated after PIP
  legalReview: boolean;
  legalClearanceGiven: boolean;

  effectiveDate: Date | string | number;
  lastWorkingDay: Date | string | number;

  isEligibleForRehire: boolean;
  rehireRestrictionReason?: string;

  initiatedBy: string;           // HR or Manager
  approvedBy: string;
  createdAt: Date | string | number;
}

// ─── Exit Interview ──────────────────────────────────────────────────────────

export interface ExitInterview {
  id: string;
  employeeId: string;
  resignationId?: string;
  terminationId?: string;

  conductedBy: string;           // HR person
  conductedAt: Date | string | number;
  mode: 'IN_PERSON' | 'VIDEO' | 'PHONE' | 'WRITTEN_FORM';

  /** Structured feedback */
  overallExperienceRating: number;   // 1-5
  managerRelationshipRating: number;
  workLifeBalanceRating: number;
  compensationSatisfactionRating: number;
  growthOpportunitiesRating: number;
  cultureRating: number;

  /** Free-form */
  reasonForLeaving: string;
  whatWentWell: string;
  whatCouldImprove: string;
  wouldRecommendCompany: boolean;
  additionalComments?: string;

  /** Confidentiality */
  isConfidential: boolean;       // Only HR leadership can view
  shareWithManager: boolean;     // Anonymised feedback shared with manager

  createdAt: Date | string | number;
}

// ─── Exit Checklist ──────────────────────────────────────────────────────────

export interface ExitChecklistItem {
  id: string;
  taskName: string;
  description: string;
  category: 'IT' | 'ADMIN' | 'FINANCE' | 'HR' | 'MANAGER' | 'EMPLOYEE';
  responsibleDepartment: string;
  responsiblePersonId?: string;

  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'NOT_APPLICABLE';
  completedBy?: string;
  completedAt?: Date | string | number;
  notes?: string;
  dueDate: Date | string | number;
}

export interface ExitChecklist {
  id: string;
  employeeId: string;
  resignationId?: string;
  terminationId?: string;

  lastWorkingDay: Date | string | number;

  items: ExitChecklistItem[];

  /** Standard exit tasks */
  knowledgeTransferCompleted: boolean;
  knowledgeTransferNotes?: string;
  knowledgeTransferTo?: string;  // Employee ID of successor

  assetsReturned: boolean;
  assetReturnItems: Array<{
    assetId: string;
    assetType: string;
    serialNumber: string;
    returnStatus: 'RETURNED' | 'LOST' | 'DAMAGED' | 'PENDING';
    damageCharges?: number;
    returnedAt?: Date | string | number;
  }>;

  systemAccessRevoked: boolean;
  accessRevocationItems: Array<{
    system: string;             // 'Email', 'Slack', 'GitHub', 'AWS', 'Firestore', etc.
    revokedBy: string;
    revokedAt?: Date | string | number;
    status: 'PENDING' | 'REVOKED';
  }>;

  idCardReturned: boolean;
  parkingPassReturned: boolean;
  libraryBooksReturned: boolean;

  overallProgress: number;       // 0-100 %
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Full & Final Settlement (FnF) ──────────────────────────────────────────

export interface FnFSettlement {
  id: string;
  employeeId: string;
  employeeCode: string;
  resignationId?: string;
  terminationId?: string;
  exitChecklistId: string;

  lastWorkingDay: Date | string | number;
  settlementDate: Date | string | number;

  /** Earnings */
  pendingSalaryDays: number;
  pendingSalaryAmount: number;
  leaveEncashmentDays: number;
  leaveEncashmentAmount: number;
  bonusProRata: number;
  gratuityAmount: number;        // Eligible if 5+ years service
  gratuityEligible: boolean;
  overtimeAmount: number;
  pendingReimbursements: number;
  otherEarnings: Array<{ description: string; amount: number }>;
  totalEarnings: number;

  /** Deductions */
  noticePeriodRecovery: number;  // If notice period not fully served
  loanOutstanding: number;
  advanceRecovery: number;
  assetDamageCharges: number;
  tdsOnFnF: number;
  otherDeductions: Array<{ description: string; amount: number }>;
  totalDeductions: number;

  /** Net payable */
  netSettlementAmount: number;
  amountInWords: string;

  /** Payment */
  paymentMode: 'BANK_TRANSFER' | 'CHEQUE' | 'DEMAND_DRAFT';
  paymentReferenceNumber?: string;
  paymentDate?: Date | string | number;
  bankDetailsSnapshot: {
    accountNumber: string;
    bankName: string;
    ifscCode: string;
  };

  /** Statutory */
  pfFinalContribution: number;
  pfTransferInitiated: boolean;
  esiFinalContribution: number;
  form16PartBGenerated: boolean;

  /** Approvals */
  status: 'DRAFT' | 'HR_REVIEW' | 'FINANCE_REVIEW' | 'APPROVED' | 'PAID' | 'DISPUTED';
  preparedBy: string;
  reviewedByHr?: string;
  approvedByFinance?: string;
  approvedAt?: Date | string | number;

  /** Dispute */
  disputeReason?: string;
  disputeResolvedAt?: Date | string | number;

  /** PDF */
  fnfStatementPdfUrl?: string;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Experience & Relieving Letters ──────────────────────────────────────────

export interface LetterGeneration {
  id: string;
  employeeId: string;
  letterType: 'EXPERIENCE_LETTER' | 'RELIEVING_LETTER' | 'SERVICE_CERTIFICATE'
    | 'SALARY_CERTIFICATE' | 'EMPLOYMENT_VERIFICATION' | 'INTERNSHIP_CERTIFICATE';

  /** Generated content */
  templateId: string;
  generatedContent: string;     // HTML or plain text
  pdfUrl?: string;

  /** Metadata included in letter */
  employeeName: string;
  designation: string;
  department: string;
  dateOfJoining: Date | string | number;
  lastWorkingDay: Date | string | number;
  totalTenure: string;          // e.g. "2 years 3 months"

  /** Signing */
  signedBy: string;
  signerDesignation: string;
  digitalSignatureUrl?: string;
  companyStampUrl?: string;
  letterDate: Date | string | number;
  letterReferenceNumber: string; // e.g. "AMB/HR/EXP/2026/042"

  /** Delivery */
  deliveryMode: 'EMAIL' | 'PRINT' | 'BOTH';
  emailSentTo?: string;
  emailSentAt?: Date | string | number;

  status: 'DRAFT' | 'GENERATED' | 'SIGNED' | 'DELIVERED';
  requestedBy: string;          // Employee or HR
  createdAt: Date | string | number;
}
