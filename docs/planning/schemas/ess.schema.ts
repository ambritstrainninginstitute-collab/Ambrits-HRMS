/**
 * Employee Self-Service (ESS) Schemas
 * Covers: Profile update requests, letter requests, letter templates,
 * helpdesk tickets, and employee portal preferences.
 */

// ─── Profile Update Request ──────────────────────────────────────────────────
// When employee wants to change personal/bank info, it goes through HR approval.

export interface ProfileUpdateRequest {
  id: string;
  employeeId: string;

  /** What's being changed */
  fieldCategory: 'PERSONAL_INFO' | 'ADDRESS' | 'BANK_DETAILS' | 'EMERGENCY_CONTACT'
    | 'IDENTIFICATION' | 'EDUCATION' | 'SKILLS';
  fieldsChanged: Array<{
    fieldName: string;           // e.g. 'primaryPhone', 'bankDetails.accountNumber'
    oldValue: string;
    newValue: string;
  }>;

  /** Supporting documents */
  proofDocumentUrls: string[];   // e.g. cancelled cheque for bank change
  reason: string;

  /** Approval */
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  approvalInstanceId?: string;
  reviewedBy?: string;
  reviewedAt?: Date | string | number;
  rejectionReason?: string;

  /** Auto-apply on approval */
  autoApplyOnApproval: boolean;
  appliedToProfile: boolean;
  appliedAt?: Date | string | number;

  requestedAt: Date | string | number;
}

// ─── Letter Template ─────────────────────────────────────────────────────────

export interface LetterTemplate {
  id: string;
  name: string;                  // e.g. "Employment Verification Letter"
  letterType: 'OFFER_LETTER' | 'APPOINTMENT_LETTER' | 'EXPERIENCE_LETTER'
    | 'RELIEVING_LETTER' | 'SALARY_CERTIFICATE' | 'EMPLOYMENT_VERIFICATION'
    | 'INTERNSHIP_CERTIFICATE' | 'PROMOTION_LETTER' | 'TRANSFER_LETTER'
    | 'WARNING_LETTER' | 'TERMINATION_LETTER' | 'INCREMENT_LETTER'
    | 'BONAFIDE_CERTIFICATE' | 'NO_OBJECTION_CERTIFICATE' | 'ADDRESS_PROOF_LETTER'
    | 'VISA_SUPPORT_LETTER' | 'CUSTOM';

  /** Template content (HTML with {{variables}}) */
  contentHtml: string;
  headerHtml?: string;           // Letterhead
  footerHtml?: string;           // Footer with company address, registration

  /** Available variables for this template */
  availableVariables: Array<{
    variable: string;            // e.g. '{{employeeName}}'
    description: string;
    source: string;              // Which schema/field it pulls from
    isRequired: boolean;
  }>;

  /** Signing */
  defaultSignerRole: string;     // e.g. 'HR_HEAD', 'CEO'
  requiresDigitalSignature: boolean;
  requiresCompanyStamp: boolean;

  /** Output */
  paperSize: 'A4' | 'LETTER';
  orientation: 'PORTRAIT' | 'LANDSCAPE';

  isActive: boolean;
  version: number;
  createdBy: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Letter Request (Employee Self-Service) ──────────────────────────────────

export interface LetterRequest {
  id: string;
  employeeId: string;
  letterType: string;            // Maps to LetterTemplate.letterType
  templateId: string;

  /** Purpose */
  purpose: string;               // e.g. "For visa application", "For bank loan"
  urgency: 'NORMAL' | 'URGENT';
  requiredByDate?: Date | string | number;

  /** Additional info from employee */
  additionalFields?: Record<string, string>;
  addressedTo?: string;          // "To Whom It May Concern" or specific entity

  /** Processing */
  status: 'REQUESTED' | 'PROCESSING' | 'GENERATED' | 'SIGNED' | 'DELIVERED' | 'REJECTED';
  rejectionReason?: string;
  processedBy?: string;
  generatedPdfUrl?: string;

  /** Delivery */
  deliveryMode: 'EMAIL' | 'PRINT' | 'BOTH';
  emailSentAt?: Date | string | number;
  printedAt?: Date | string | number;

  /** Reference number */
  letterReferenceNumber?: string;

  requestedAt: Date | string | number;
  completedAt?: Date | string | number;
}

// ─── Employee Helpdesk Ticket ────────────────────────────────────────────────

export interface HelpdeskTicket {
  id: string;
  ticketNumber: string;          // Auto-generated, e.g. "TKT-2026-0142"
  employeeId: string;

  category: 'IT_SUPPORT' | 'HR_QUERY' | 'PAYROLL_QUERY' | 'LEAVE_QUERY'
    | 'ADMIN_REQUEST' | 'ACCESS_REQUEST' | 'HARDWARE_REQUEST' | 'SOFTWARE_REQUEST'
    | 'FACILITY' | 'TRAVEL' | 'OTHER';
  subcategory?: string;

  subject: string;
  description: string;
  attachmentUrls: string[];

  /** Assignment */
  assignedDepartment: string;
  assignedToId?: string;

  /** SLA */
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  slaResponseHours: number;
  slaResolutionHours: number;
  slaBreached: boolean;

  /** Status */
  status: 'OPEN' | 'ASSIGNED' | 'IN_PROGRESS' | 'WAITING_FOR_INFO'
    | 'RESOLVED' | 'CLOSED' | 'REOPENED';

  /** Communication thread */
  comments: Array<{
    commentId: string;
    authorId: string;
    authorName: string;
    authorRole: 'EMPLOYEE' | 'SUPPORT_AGENT';
    body: string;
    attachmentUrls: string[];
    createdAt: Date | string | number;
    isInternal: boolean;         // Internal notes not visible to employee
  }>;

  /** Resolution */
  resolutionSummary?: string;
  satisfactionRating?: number;   // 1-5, employee rates after resolution
  satisfactionFeedback?: string;

  createdAt: Date | string | number;
  firstResponseAt?: Date | string | number;
  resolvedAt?: Date | string | number;
  closedAt?: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Employee Portal Preferences ─────────────────────────────────────────────

export interface EmployeePortalPreferences {
  id: string;
  employeeId: string;

  /** Dashboard customisation */
  dashboardWidgets: Array<{
    widgetId: string;
    widgetType: 'ATTENDANCE_SUMMARY' | 'LEAVE_BALANCE' | 'UPCOMING_HOLIDAYS'
      | 'PAYSLIP_QUICK_VIEW' | 'PENDING_APPROVALS' | 'ANNOUNCEMENTS'
      | 'TEAM_CALENDAR' | 'BIRTHDAY_WIDGET' | 'QUICK_ACTIONS' | 'GOALS_PROGRESS';
    isVisible: boolean;
    order: number;
  }>;

  /** Theme */
  theme: 'LIGHT' | 'DARK' | 'SYSTEM';
  language: string;              // e.g. 'en', 'hi', 'ar'

  /** Quick actions pinned */
  pinnedActions: string[];       // e.g. ['APPLY_LEAVE', 'VIEW_PAYSLIP', 'CLOCK_IN']

  updatedAt: Date | string | number;
}
