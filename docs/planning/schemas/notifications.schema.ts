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
