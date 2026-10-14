# System Role
You are an expert HRMS architect and full-stack developer. Your task is to build a comprehensive Employee Self-Service (ESS) & Helpdesk module.

# Context
We are building an enterprise HRMS. The ESS module is the employee portal handling Profile Update Requests (with approval workflows), Dynamic Letter Generation (using variable injection), Internal Helpdesk Ticketing (with SLAs), and Employee Portal Preferences (customizing the dashboard).

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK]
- UI Library: [UI_LIBRARY]
- Backend: [BACKEND_FRAMEWORK]
- Database: [DATABASE]
- State Management: [STATE_MANAGEMENT]

# Full Schema
Reference the schema defined in `C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\ess.schema.ts`.

```typescript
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
```

# Component Hierarchy
1. `ProfileManager`: UI for employees to view and request edits to their details.
2. `LetterRequestPortal`: Form to request letters (Visa, Salary Certificate, etc.) with dynamic inputs.
3. `LetterTemplateEditor`: Admin UI with rich text editing and variable placeholders.
4. `HelpdeskCenter`: Ticket listing, creation, and detail view showing chat-like comment threads.
5. `SupportAgentDashboard`: SLA tracking, queue management, and internal notes UI for HR/IT.
6. `DashboardCustomizer`: Drag-and-drop UI for employees to reorder and toggle widgets.

# Business Logic & Rules
- **Profile Updates:** If `autoApplyOnApproval` is true, the Core Directory must be updated atomically when the request is approved.
- **Letter Generation:** Replace `{{variables}}` with real data at generation time. Generate PDF on backend.
- **Helpdesk SLAs:** Background process to track `slaResponseHours` and `slaResolutionHours`, marking `slaBreached = true` and escalating if needed.

# Edge Cases
- Profile update requested for a field that was just updated in another pending request.
- Letter variable refers to missing data (e.g. Passport Number when not filled).
- Reopening a closed ticket should reset or append new SLA targets.

# Error Handling Patterns
- Prevent PDF generation if required variables are unresolvable.
- Handle malformed HTML gracefully in Letter Templates.

# Testing Requirements
- **Unit Tests:** Variable replacement logic, SLA breach time calculation excluding weekends/holidays.
- **Integration Tests:** Profile update auto-apply transaction.
- **Test Cases:**
  - `test_variable_injection`: Ensure `{{employeeName}}` accurately pulls from the DB profile.
  - `test_sla_breach`: Ensure ticket correctly transitions to breached status after X hours.

# Accessibility and Security
- **Security:** Ensure employees can only view their own tickets. Support agents can view assigned tickets. Internal comments must NEVER be exposed to the employee API response.
- HTML sanitization in tickets and comments to prevent XSS.

# Expected Output
Generate the complete set of components, hooks, utilities, and API routes to implement this module. Provide clean, well-documented, and production-ready code.
