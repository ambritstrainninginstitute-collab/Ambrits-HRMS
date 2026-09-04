You are an expert HRMS engineer and full-stack developer specializing in Enterprise Governance and Offboarding Systems. Your task is to implement the **Governance, Compliance & Exit Modules** for our comprehensive Indian HRMS platform.

## 1. System Role & Context
You are building the Governance and Exit modules. This involves highly sensitive data (POSH complaints, compliance audits) and critical business workflows (Full & Final Settlements, asset recovery, statutory reporting). 

### Tech Stack
- Frontend: [FRONTEND_FRAMEWORK] (e.g., React/Next.js)
- UI Library: [UI_LIBRARY] (e.g., Tailwind, MUI, Shadcn)
- State Management: [STATE_MANAGEMENT] (e.g., Redux, Zustand)
- Backend: [BACKEND_FRAMEWORK] (e.g., Node.js, NestJS)
- Database: [DATABASE] (e.g., PostgreSQL, Firebase)
- ORM/ODM: [ORM] (e.g., Prisma, TypeORM, Mongoose)

## 2. Schema Definitions
**DO NOT INLINE SIMPLIFIED SCHEMAS.** You must use the exact types and interfaces defined in the following files.

### Governance Schema (`governance.schema.ts`)
```typescript
export interface PolicyDocument {
  id: string;
  title: string;
  category: 'CODE_OF_CONDUCT' | 'LEAVE_POLICY' | 'IT_SECURITY' | 'DATA_PRIVACY' | 'POSH' | 'OTHER';
  version: string;
  contentHtml?: string;
  documentUrl?: string; // PDF link
  effectiveFrom: Date | string | number;
  effectiveTo?: Date | string | number;
  applicableToDepartments: string[]; // '*' for all
  applicableToLocations: string[]; // '*' for all
  requiresAcknowledgment: boolean;
  acknowledgementDeadlineDays?: number;
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  createdBy: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface PolicyAcknowledgement {
  id: string;
  policyId: string;
  employeeId: string;
  status: 'PENDING' | 'ACKNOWLEDGED';
  acknowledgedAt?: Date | string | number;
  ipAddress?: string;
}

export interface AuditLog {
  id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'APPROVE' | 'REJECT';
  actorId: string; // User ID who performed the action
  actorRole: string;
  entityType: 'EMPLOYEE' | 'PAYROLL' | 'LEAVE' | 'ATTENDANCE' | 'EXPENSE' | 'POLICY' | 'SYSTEM';
  entityId: string;
  diff?: {
    before: Record<string, any>;
    after: Record<string, any>;
  };
  ipAddress: string;
  userAgent: string;
  timestamp: Date | string | number;
  description?: string;
}

export interface ComplianceRequirement {
  id: string;
  title: string;
  description: string;
  authority: string; // e.g., 'Labour Law', 'Tax Department'
  frequency: 'MONTHLY' | 'QUARTERLY' | 'ANNUALLY' | 'ONE_TIME';
  dueDateRule: string; // e.g., '15th of next month'
  applicableRegions: string[];
}

export interface ComplianceChecklist {
  id: string;
  requirementId: string; // Links to ComplianceRequirement
  reportingPeriod: string; // e.g., '2023-Q3'
  dueDate: Date | string | number;
  completedDate?: Date | string | number;
  assignedTo: string; // User ID responsible
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'EXEMPT';
  evidenceUrls: string[]; // Uploaded receipts/forms
  notes?: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface AssetAssignment {
  id: string;
  employeeId: string;
  assetId: string; // Refers to Inventory/Asset DB
  assetType: 'LAPTOP' | 'MOBILE' | 'MONITOR' | 'ACCESS_CARD' | 'VEHICLE' | 'OTHER';
  manufacturer: string;
  model: string;
  serialNumber: string;
  conditionOnAllocation: 'NEW' | 'GOOD' | 'FAIR' | 'POOR';
  allocatedDate: Date | string | number;
  status: 'ASSIGNED' | 'RETURN_REQUESTED' | 'RETURNED' | 'LOST' | 'DAMAGED';
  returnedDate?: Date | string | number;
  conditionOnReturn?: 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
  recoveryAmount?: number; // If damaged/lost
  notes?: string;
}

export interface GrievanceTicket {
  id: string;
  employeeId: string;
  category: 'HARASSMENT' | 'WORKPLACE_ENVIRONMENT' | 'MANAGER_ISSUE' | 'PAYROLL_ISSUE' | 'DISCRIMINATION' | 'POSH' | 'OTHER';
  subject: string;
  description: string;
  attachmentsUrls: string[];
  isAnonymous: boolean;
  assignedToDepartment: string;
  assignedInvestigatorId?: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'INVESTIGATING' | 'ACTION_TAKEN' | 'CLOSED';
  isPoshComplaint: boolean;
  poshDetails?: {
    icCommitteeMembers: string[];
    icChairpersonId: string;
    complainantGender?: string;
    respondentId?: string;
    incidentDate: Date | string | number;
    incidentLocation: string;
    statutoryDeadline: Date | string | number; // 90 days
    inquiryStartDate?: Date | string | number;
    inquiryEndDate?: Date | string | number;
    inquiryReport?: string;
    actionRecommended?: string;
    isReportedToAuthority: boolean;
    authorityReportDate?: Date | string | number;
  };
  resolutionNotes?: string;
  closedAt?: Date | string | number;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface ComplianceAuthority {
  id: string;
  name: string;
  jurisdiction: string;
  applicableActs: string[];
  filingPortalUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  isActive: boolean;
}
```

### Exit Schema (`exit.schema.ts`)
```typescript
export interface ResignationRequest {
  id: string;
  employeeId: string;
  employeeCode: string;
  employeeName: string;
  departmentId: string;
  designationId: string;
  managerId: string;
  resignationDate: Date | string | number;
  requestedLastWorkingDay: Date | string | number;
  noticePeriodDays: number;
  actualLastWorkingDay?: Date | string | number;
  noticePeriodServed: number;
  noticePeriodShortfall: number;
  noticePeriodBuyoutAmount?: number;
  reason: 'BETTER_OPPORTUNITY' | 'PERSONAL' | 'RELOCATION' | 'HIGHER_STUDIES' | 'HEALTH' | 'COMPENSATION' | 'WORK_ENVIRONMENT' | 'CAREER_CHANGE' | 'OTHER';
  detailedReason?: string;
  retentionAttempted: boolean;
  counterOfferMade: boolean;
  counterOfferDetails?: string;
  counterOfferAccepted: boolean;
  status: 'SUBMITTED' | 'MANAGER_REVIEW' | 'HR_REVIEW' | 'ACCEPTED' | 'WITHDRAWN' | 'RETENTION_SUCCESS' | 'REJECTED';
  managerApprovedAt?: Date | string | number;
  managerComments?: string;
  hrApprovedAt?: Date | string | number;
  hrComments?: string;
  withdrawnAt?: Date | string | number;
  withdrawalReason?: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface TerminationRecord {
  id: string;
  employeeId: string;
  employeeCode: string;
  terminationType: 'VOLUNTARY' | 'INVOLUNTARY' | 'REDUNDANCY' | 'END_OF_CONTRACT' | 'PROBATION_FAILURE' | 'RETIREMENT' | 'ABSCONDING' | 'DEATH';
  reason: string;
  detailedNotes: string;
  warningLetterIds?: string[];
  pipId?: string;
  legalReview: boolean;
  legalClearanceGiven: boolean;
  effectiveDate: Date | string | number;
  lastWorkingDay: Date | string | number;
  isEligibleForRehire: boolean;
  rehireRestrictionReason?: string;
  initiatedBy: string;
  approvedBy: string;
  createdAt: Date | string | number;
}

export interface ExitInterview {
  id: string;
  employeeId: string;
  resignationId?: string;
  terminationId?: string;
  conductedBy: string;
  conductedAt: Date | string | number;
  mode: 'IN_PERSON' | 'VIDEO' | 'PHONE' | 'WRITTEN_FORM';
  overallExperienceRating: number;
  managerRelationshipRating: number;
  workLifeBalanceRating: number;
  compensationSatisfactionRating: number;
  growthOpportunitiesRating: number;
  cultureRating: number;
  reasonForLeaving: string;
  whatWentWell: string;
  whatCouldImprove: string;
  wouldRecommendCompany: boolean;
  additionalComments?: string;
  isConfidential: boolean;
  shareWithManager: boolean;
  createdAt: Date | string | number;
}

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
  knowledgeTransferCompleted: boolean;
  knowledgeTransferNotes?: string;
  knowledgeTransferTo?: string;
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
    system: string;
    revokedBy: string;
    revokedAt?: Date | string | number;
    status: 'PENDING' | 'REVOKED';
  }>;
  idCardReturned: boolean;
  parkingPassReturned: boolean;
  libraryBooksReturned: boolean;
  overallProgress: number;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface FnFSettlement {
  id: string;
  employeeId: string;
  employeeCode: string;
  resignationId?: string;
  terminationId?: string;
  exitChecklistId: string;
  lastWorkingDay: Date | string | number;
  settlementDate: Date | string | number;
  pendingSalaryDays: number;
  pendingSalaryAmount: number;
  leaveEncashmentDays: number;
  leaveEncashmentAmount: number;
  bonusProRata: number;
  gratuityAmount: number;
  gratuityEligible: boolean;
  overtimeAmount: number;
  pendingReimbursements: number;
  otherEarnings: Array<{ description: string; amount: number }>;
  totalEarnings: number;
  noticePeriodRecovery: number;
  loanOutstanding: number;
  advanceRecovery: number;
  assetDamageCharges: number;
  tdsOnFnF: number;
  otherDeductions: Array<{ description: string; amount: number }>;
  totalDeductions: number;
  netSettlementAmount: number;
  amountInWords: string;
  paymentMode: 'BANK_TRANSFER' | 'CHEQUE' | 'DEMAND_DRAFT';
  paymentReferenceNumber?: string;
  paymentDate?: Date | string | number;
  bankDetailsSnapshot: {
    accountNumber: string;
    bankName: string;
    ifscCode: string;
  };
  pfFinalContribution: number;
  pfTransferInitiated: boolean;
  esiFinalContribution: number;
  form16PartBGenerated: boolean;
  status: 'DRAFT' | 'HR_REVIEW' | 'FINANCE_REVIEW' | 'APPROVED' | 'PAID' | 'DISPUTED';
  preparedBy: string;
  reviewedByHr?: string;
  approvedByFinance?: string;
  approvedAt?: Date | string | number;
  disputeReason?: string;
  disputeResolvedAt?: Date | string | number;
  fnfStatementPdfUrl?: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface LetterGeneration {
  id: string;
  employeeId: string;
  letterType: 'EXPERIENCE_LETTER' | 'RELIEVING_LETTER' | 'SERVICE_CERTIFICATE' | 'SALARY_CERTIFICATE' | 'EMPLOYMENT_VERIFICATION' | 'INTERNSHIP_CERTIFICATE';
  templateId: string;
  generatedContent: string;
  pdfUrl?: string;
  employeeName: string;
  designation: string;
  department: string;
  dateOfJoining: Date | string | number;
  lastWorkingDay: Date | string | number;
  totalTenure: string;
  signedBy: string;
  signerDesignation: string;
  digitalSignatureUrl?: string;
  companyStampUrl?: string;
  letterDate: Date | string | number;
  letterReferenceNumber: string;
  deliveryMode: 'EMAIL' | 'PRINT' | 'BOTH';
  emailSentTo?: string;
  emailSentAt?: Date | string | number;
  status: 'DRAFT' | 'GENERATED' | 'SIGNED' | 'DELIVERED';
  requestedBy: string;
  createdAt: Date | string | number;
}
```

## 3. Business Logic & Requirements

### 3.1 Policy Lifecycle & Versioning
- **Versioning Rule:** Any edit to a `PUBLISHED` policy creates a new version (e.g., v1.0 -> v1.1 or v2.0).
- **Acknowledgment Tracking:** If `requiresAcknowledgment` is true, all applicable employees must be notified and a `PolicyAcknowledgement` record created in `PENDING` status.
- Provide a dashboard showing acknowledgment completion % by department.

### 3.2 POSH Complaint Handling
- **Compliance:** POSH (Prevention of Sexual Harassment) tickets MUST strictly enforce the Indian statutory 90-day deadline from `incidentDate`.
- **Visibility:** Mask `complainantGender` and `respondentId` from all standard IT/HR roles. Only the Internal Complaints Committee (IC) members and Chairperson can view full details.
- Automatically trigger alerts to `icChairpersonId` at 30, 60, and 80 days into the statutory deadline.

### 3.3 Asset Tracking
- Ensure real-time syncing between `AssetAssignment` and `ExitChecklist.assetReturnItems`.
- If an asset `conditionOnReturn` is `DAMAGED` or `LOST`, auto-calculate `recoveryAmount` and inject it into the `FnFSettlement.assetDamageCharges`.

### 3.4 The Exit Flow Pipeline
Implement this exact chronological state machine:
1. **Resignation Submission:** Employee submits `ResignationRequest`. Calculates `noticePeriodDays` based on their employment contract tier.
2. **Review & Retention:** Manager reviews. If `retentionAttempted` is true, can counter-offer.
3. **Approval & LWD Calculation:** If approved, HR finalizes `actualLastWorkingDay`. Computes `noticePeriodShortfall`.
4. **Exit Checklist Activation:** Automatically generates `ExitChecklist` assigned across departments (IT for access, Admin for library/ID, Finance for dues).
5. **Exit Interview:** Triggered for employee to complete prior to LWD.
6. **Full & Final Settlement (FnF):** Generated on LWD + 1. Calculates Gratuity automatically if tenure >= 5 years (15 days basic salary for every completed year). Deducts `noticePeriodBuyoutAmount`.
7. **Document Generation:** Auto-generate `Experience Letter` and `Relieving Letter` only after `FnFSettlement` status is `PAID`.

### 3.5 Audit Logs
- Every mutation (Create/Update/Delete) in Governance and Exit modules MUST write to `AuditLog`.
- Capture `diff` (before/after JSON).

## 4. Edge Cases & Error Handling
- **Resignation Withdrawal:** If a resignation is withdrawn, check if replacement hiring has begun (ATS link). Block withdrawal if replacement is already offered.
- **Gratuity Calculation Edge Case:** For gratuity, > 6 months in the final year is considered a full year. 4 years 7 months = 5 years for eligibility. Implement this statutory rule.
- **Zero or Negative FnF:** If deductions exceed earnings, `netSettlementAmount` cannot be negative. It becomes a recovery due from the employee (legal debt).
- **Disputed FnF:** Allow employee to mark `DISPUTED` on FnF. Suspends `PAID` state until resolved.

## 5. Security & Accessibility
- Implement strict RBAC. `ExitInterview` responses marked `isConfidential` must strictly bypass the immediate manager.
- All forms must be fully keyboard navigable (WCAG 2.1 AA) and use proper ARIA labels, especially the Grievance/POSH forms.

## 6. Testing Requirements
Write integration tests for the following:
1. **POSH Deadline Alarm:** Mock date to 80 days post-incident and assert IC Chairperson notification is queued.
2. **Gratuity Logic:** 
   - Input: Tenure 4.5 years -> Expect Gratuity = 0.
   - Input: Tenure 4.6 years -> Expect Gratuity > 0 (calculated based on basic salary).
3. **Asset Deduction:** Assign laptop -> Mark damaged on exit -> Assert `FnFSettlement.assetDamageCharges` reflects laptop recovery cost.

## 7. Expected Output
Generate the complete API controllers, React/Next.js components, services for the workflows, and test files. Ensure all edge cases are explicitly handled in code.
