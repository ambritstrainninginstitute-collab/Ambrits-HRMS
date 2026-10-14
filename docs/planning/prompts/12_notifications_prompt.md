# System Role
You are an expert HRMS architect and communications engineer. Your task is to build a robust Notifications and Communications module.

# Context
We are building an enterprise HRMS. This centralized notification engine handles 35+ trigger events, multi-channel delivery (Email, SMS, Push, In-App, WhatsApp), template management with dynamic variables, background queue processing, delivery tracking, employee communication preferences, and company-wide announcements.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK]
- UI Library: [UI_LIBRARY]
- Backend: [BACKEND_FRAMEWORK]
- Database: [DATABASE]
- State Management: [STATE_MANAGEMENT]

# Full Schema
Reference the schema defined in `C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\notifications.schema.ts`.

```typescript
/**
 * Notification & Communication Schemas
 * Centralised notification engine: email, SMS, push, in-app.
 * Templates, queues, preferences, delivery tracking.
 */

// ─── Notification Template ───────────────────────────────────────────────────

export type NotificationChannel = 'EMAIL' | 'SMS' | 'PUSH' | 'IN_APP' | 'WHATSAPP';

export type NotificationTrigger =
  | 'APPLICATION_RECEIVED'
  | 'APPLICATION_STATUS_CHANGE'
  | 'INTERVIEW_SCHEDULED'
  | 'INTERVIEW_REMINDER'
  | 'OFFER_SENT'
  | 'OFFER_ACCEPTED'
  | 'OFFER_DECLINED'
  | 'ONBOARDING_TASK_ASSIGNED'
  | 'LEAVE_APPLIED'
  | 'LEAVE_APPROVED'
  | 'LEAVE_REJECTED'
  | 'ATTENDANCE_ANOMALY'
  | 'REGULARIZATION_REQUESTED'
  | 'PAYSLIP_PUBLISHED'
  | 'PAYROLL_RUN_COMPLETED'
  | 'PIP_CREATED'
  | 'REVIEW_CYCLE_STARTED'
  | 'GOAL_DUE_REMINDER'
  | 'POLICY_PUBLISHED'
  | 'POLICY_ACKNOWLEDGEMENT_DUE'
  | 'GRIEVANCE_STATUS_CHANGE'
  | 'RESIGNATION_SUBMITTED'
  | 'EXIT_CHECKLIST_ITEM'
  | 'FNF_PROCESSED'
  | 'BIRTHDAY'
  | 'WORK_ANNIVERSARY'
  | 'PROBATION_ENDING'
  | 'DOCUMENT_EXPIRY'
  | 'APPROVAL_PENDING'
  | 'APPROVAL_ESCALATED'
  | 'EXPENSE_APPROVED'
  | 'EXPENSE_REJECTED'
  | 'TRAINING_NOMINATED'
  | 'ANNOUNCEMENT_PUBLISHED'
  | 'TICKET_STATUS_CHANGE'
  | 'CUSTOM';

export interface NotificationTemplate {
  id: string;
  name: string;                  // e.g. "Leave Approved - Employee"
  trigger: NotificationTrigger;
  channel: NotificationChannel;

  /** Template content (supports variables like {{employeeName}}) */
  subject?: string;              // For EMAIL
  bodyHtml?: string;             // For EMAIL
  bodyPlainText: string;         // For SMS, PUSH, IN_APP
  pushTitle?: string;            // For PUSH

  /** Variables available in this template */
  availableVariables: string[];  // e.g. ['employeeName', 'leaveType', 'startDate']

  /** Recipient logic */
  recipientType: 'EMPLOYEE' | 'MANAGER' | 'HR' | 'FINANCE' | 'CUSTOM_ROLE'
    | 'ALL_DEPARTMENT' | 'ALL_COMPANY' | 'CANDIDATE' | 'SPECIFIC_USER';
  specificRecipientIds?: string[];

  /** Scheduling */
  sendImmediately: boolean;
  delayMinutes?: number;         // Send X minutes after trigger
  batchInterval?: number;        // Batch and send every X minutes (digest mode)

  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Notification Queue ──────────────────────────────────────────────────────

export interface NotificationQueueItem {
  id: string;
  templateId: string;
  trigger: NotificationTrigger;
  channel: NotificationChannel;

  /** Recipient */
  recipientId?: string;          // Internal user ID (empty for external candidate)
  recipientEmail?: string;
  recipientPhone?: string;
  recipientPushToken?: string;

  /** Rendered content */
  renderedSubject?: string;
  renderedBody: string;

  /** Delivery */
  status: 'QUEUED' | 'SENDING' | 'SENT' | 'FAILED' | 'BOUNCED' | 'CANCELLED';
  scheduledAt: Date | string | number;
  sentAt?: Date | string | number;
  failureReason?: string;
  retryCount: number;
  maxRetries: number;

  /** Tracking */
  emailOpened?: boolean;
  emailOpenedAt?: Date | string | number;
  linkClicked?: boolean;
  linkClickedAt?: Date | string | number;

  /** Source entity */
  entityType: string;            // e.g. 'LEAVE_REQUEST', 'APPLICATION'
  entityId: string;

  createdAt: Date | string | number;
}

// ─── In-App Notification ─────────────────────────────────────────────────────

export interface InAppNotification {
  id: string;
  recipientId: string;

  title: string;
  body: string;
  icon?: string;                 // Icon name or URL
  actionUrl?: string;            // Where to navigate on click

  /** Categorisation */
  category: 'APPROVAL' | 'LEAVE' | 'ATTENDANCE' | 'PAYROLL' | 'PERFORMANCE'
    | 'ANNOUNCEMENT' | 'SYSTEM' | 'REMINDER' | 'CELEBRATION' | 'OTHER';
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';

  /** Source */
  entityType?: string;
  entityId?: string;

  /** State */
  isRead: boolean;
  readAt?: Date | string | number;
  isArchived: boolean;
  archivedAt?: Date | string | number;

  createdAt: Date | string | number;
  expiresAt?: Date | string | number;
}

// ─── Employee Notification Preferences ───────────────────────────────────────

export interface NotificationPreference {
  id: string;
  employeeId: string;

  /** Per-trigger channel preferences */
  preferences: Array<{
    trigger: NotificationTrigger;
    channels: {
      email: boolean;
      sms: boolean;
      push: boolean;
      inApp: boolean;
      whatsapp: boolean;
    };
  }>;

  /** Global settings */
  doNotDisturbStart?: string;    // e.g. '22:00'
  doNotDisturbEnd?: string;      // e.g. '07:00'
  timezone: string;
  digestMode: boolean;           // Bundle non-urgent notifications
  digestFrequency?: 'HOURLY' | 'DAILY' | 'WEEKLY';

  /** Push token management */
  pushTokens: Array<{
    token: string;
    device: string;              // e.g. 'iPhone 15', 'Chrome Windows'
    platform: 'IOS' | 'ANDROID' | 'WEB';
    lastActiveAt: Date | string | number;
  }>;

  updatedAt: Date | string | number;
}

// ─── Announcement ────────────────────────────────────────────────────────────

export interface Announcement {
  id: string;
  title: string;
  bodyHtml: string;
  bodyPlainText: string;
  category: 'GENERAL' | 'POLICY_UPDATE' | 'EVENT' | 'CELEBRATION' | 'EMERGENCY' | 'HR' | 'IT';
  priority: 'NORMAL' | 'HIGH' | 'URGENT';

  /** Targeting */
  audienceType: 'ALL' | 'DEPARTMENT' | 'BRANCH' | 'CUSTOM';
  audienceDepartmentIds?: string[];
  audienceBranchIds?: string[];
  audienceEmployeeIds?: string[];

  /** Attachments */
  attachmentUrls: string[];
  bannerImageUrl?: string;

  /** Scheduling */
  publishAt: Date | string | number;
  expiresAt?: Date | string | number;
  isPinned: boolean;

  /** Tracking */
  totalRecipients: number;
  readCount: number;
  readPercentage: number;

  /** Notification */
  sendEmailNotification: boolean;
  sendPushNotification: boolean;

  status: 'DRAFT' | 'SCHEDULED' | 'PUBLISHED' | 'EXPIRED' | 'ARCHIVED';
  publishedBy: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface AnnouncementReadReceipt {
  id: string;
  announcementId: string;
  employeeId: string;
  readAt: Date | string | number;
}
```

# Component Hierarchy
1. `NotificationCenter`: Dropdown or side-panel showing unread In-App notifications.
2. `TemplateEditor`: Admin UI for managing email/SMS templates with variable injection.
3. `PreferencesPanel`: ESS view for employees to toggle channels and set DND hours.
4. `AnnouncementBanner`: Prominent display for pinned/high-priority announcements.
5. `AnnouncementManager`: Admin UI for drafting, targeting, and publishing announcements.

# Business Logic & Rules
- **Template Engine:** Compile `{{variables}}` safely at runtime before enqueuing.
- **Queue Processing:** Implement robust worker queues (e.g., Redis/BullMQ) to process `NotificationQueueItem`. Handle retries and exponential backoff for external API failures.
- **Preferences & DND:** Respect employee DND windows based on their timezone. Delay non-urgent messages until DND ends.
- **Batching/Digest:** If digest mode is enabled, aggregate low-priority notifications into a single email.
- **Tracking:** Embed tracking pixels in emails to record `emailOpenedAt`.

# Edge Cases
- Trigger fires but recipient has opted out of all channels.
- Missing variable in the template payload.
- Sending an announcement to an empty department.

# Error Handling Patterns
- Fallback channels (e.g., if Push fails, send Email).
- Mark queue item as FAILED after `maxRetries` is reached, do not crash the worker.

# Testing Requirements
- **Unit Tests:** Template rendering, DND time boundary calculations, queue retry logic.
- **Integration Tests:** End-to-end flow from trigger event -> enqueue -> worker process -> mocked API call.
- **Test Cases:**
  - `test_dnd_respect`: Ensure notifications sent during DND are scheduled for after DND ends.
  - `test_template_variable_substitution`: Ensure missing variables are handled cleanly (e.g., stripped or replaced with default).

# Accessibility and Security
- **Security:** Ensure users cannot read others' In-App notifications or modify templates unless they are Admins.
- **Sanitization:** Strict sanitization of `bodyHtml` to prevent XSS.

# Expected Output
Generate the complete set of components, hooks, utilities, and API routes to implement this module. Provide clean, well-documented, and production-ready code.
