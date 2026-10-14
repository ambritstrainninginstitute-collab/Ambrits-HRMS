/**
 * Career Portal & Public Application Schemas
 * Candidate-facing: No login required. Public job listings, application forms,
 * resume uploads, and application status tracking.
 */

// ─── Career Page Configuration ───────────────────────────────────────────────

export interface CareerPageConfig {
  id: string;
  companyId: string;

  /** Branding */
  companyName: string;
  logoUrl: string;
  bannerImageUrl?: string;
  brandColor: string;          // Hex, e.g. '#1E40AF'
  accentColor: string;

  /** SEO & Meta */
  pageTitle: string;           // e.g. "Careers at Ambrits"
  metaDescription: string;
  ogImageUrl?: string;
  faviconUrl?: string;

  /** Content blocks shown on career page */
  aboutCompanyHtml: string;
  cultureSectionHtml?: string;
  benefitsSectionHtml?: string;
  testimonialsEnabled: boolean;
  testimonials?: Array<{
    employeeName: string;
    designation: string;
    photoUrl?: string;
    quote: string;
  }>;

  /** Contact */
  hrContactEmail: string;
  hrContactPhone?: string;

  /** Custom domain or subdomain */
  customDomain?: string;       // e.g. careers.ambrits.com
  slug: string;                // e.g. /careers or /jobs

  /** Privacy & Legal */
  privacyPolicyUrl: string;
  termsUrl?: string;
  gdprConsentText?: string;    // For EU candidates
  dataRetentionDays: number;   // Auto-purge candidate data after X days

  isPublished: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Public Job Listing ──────────────────────────────────────────────────────
// A sanitised subset of JobRequisition safe for public display.
// Strips internal fields: budget, recruiter IDs, hiring manager ID, etc.

export interface PublicJobListing {
  id: string;
  requisitionId: string;       // Internal FK to JobRequisition

  /** Visible to candidates */
  title: string;
  departmentName: string;      // Resolved name, not ID
  locationName: string;        // Resolved name, not ID
  employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN' | 'FREELANCE';
  workMode: 'ON_SITE' | 'REMOTE' | 'HYBRID';

  descriptionHtml: string;     // Rich text job description
  responsibilities: string[];
  requirements: string[];
  preferredSkills: string[];
  qualifications: string[];

  experienceRange: {
    min: number;               // Years
    max: number;
  };

  /** Salary transparency (optional, configurable per listing) */
  salaryRange?: {
    min: number;
    max: number;
    currency: string;
    period: 'ANNUAL' | 'MONTHLY';
  };
  showSalary: boolean;

  /** Application config */
  applicationDeadline?: Date | string | number;
  maxApplications?: number;     // Close listing after N applications
  currentApplicationCount: number;

  /** Sharing */
  publicUrl: string;            // https://careers.company.com/jobs/xyz
  shortUrl?: string;            // Short link for social sharing
  qrCodeUrl?: string;           // QR code image URL for print/WhatsApp

  /** External posting */
  postedToLinkedIn: boolean;
  postedToNaukri: boolean;
  postedToIndeed: boolean;
  externalPostingUrls: Array<{ platform: string; url: string }>;

  /** Google Form fallback */
  googleFormUrl?: string;       // If HR prefers Google Form for this listing
  googleFormSyncEnabled: boolean;

  isActive: boolean;
  publishedAt: Date | string | number;
  closedAt?: Date | string | number;
  closureReason?: 'FILLED' | 'CANCELLED' | 'EXPIRED' | 'ON_HOLD';
}

// ─── Application Form Configuration ─────────────────────────────────────────
// Defines which fields appear on the application form per job listing.

export type FormFieldType =
  | 'TEXT' | 'EMAIL' | 'PHONE' | 'TEXTAREA' | 'NUMBER'
  | 'DATE' | 'SELECT' | 'RADIO' | 'CHECKBOX' | 'FILE_UPLOAD' | 'URL';

export interface ApplicationFormField {
  fieldId: string;
  label: string;
  type: FormFieldType;
  placeholder?: string;
  isRequired: boolean;
  validationRegex?: string;
  validationMessage?: string;
  options?: string[];           // For SELECT/RADIO/CHECKBOX
  maxLength?: number;
  maxFileSizeMb?: number;       // For FILE_UPLOAD
  maxFileCount?: number;         // For FILE_UPLOAD: max files allowed (default 1)
  allowedFileTypes?: string[];  // e.g. ['pdf', 'doc', 'docx']
  order: number;                // Display order
}

export interface ApplicationFormConfig {
  id: string;
  jobListingId: string;

  /** Standard fields (always present, can toggle required) */
  requireCoverLetter: boolean;
  requireLinkedIn: boolean;
  requirePortfolio: boolean;
  requireCurrentCTC: boolean;
  requireExpectedCTC: boolean;
  requireNoticePeriod: boolean;
  requireEarliestJoinDate: boolean;

  /** Custom additional fields defined by HR */
  customFields: ApplicationFormField[];

  /** Source tracking */
  sourceOptions: string[];      // e.g. ['Career Page', 'LinkedIn', 'Referral', 'Naukri', 'Indeed', 'Other']
  enableReferralTracking: boolean;
  referralCodeFieldEnabled: boolean;

  /** Consent */
  consentText: string;          // "I confirm the information is accurate..."
  privacyConsentText: string;   // "I consent to data processing..."

  /** Anti-spam */
  captchaEnabled: boolean;
  captchaProvider: 'RECAPTCHA_V2' | 'RECAPTCHA_V3' | 'HCAPTCHA' | 'TURNSTILE';
  captchaSiteKey?: string;       // Public site key (secret key stored in env vars, NOT in DB)

  /** Auto-response */
  confirmationEmailEnabled: boolean;
  confirmationEmailTemplateId?: string;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Public Application Submission ───────────────────────────────────────────
// What gets stored when a candidate submits their application.

export interface PublicApplicationSubmission {
  id: string;
  referenceNumber: string;      // Human-readable, e.g. "APP-2026-0042"
  jobListingId: string;
  requisitionId: string;

  /** Candidate info (submitted by candidate, no login needed) */
  personalInfo: {
    fullName: string;
    email: string;
    phone: string;
    location?: string;
    linkedinUrl?: string;
    portfolioUrl?: string;
  };

  professionalInfo: {
    totalExperienceYears: number;
    totalExperienceMonths: number;
    currentCompany?: string;
    currentDesignation?: string;
    currentCtc?: number;
    expectedCtc?: number;
    noticePeriodDays?: number;
    earliestJoinDate?: Date | string | number;
    ctcCurrency?: string;
  };

  /** Uploaded files */
  resumeFileUrl: string;
  resumeFileName: string;
  resumeFileSizeBytes: number;
  coverLetterFileUrl?: string;
  additionalDocumentUrls?: Array<{ name: string; url: string }>;

  /** Source tracking */
  applicationSource: 'CAREERS_PAGE' | 'SHAREABLE_LINK' | 'QR_CODE' | 'GOOGLE_FORM'
    | 'LINKEDIN' | 'NAUKRI' | 'INDEED' | 'REFERRAL' | 'AGENCY' | 'WALK_IN' | 'OTHER';
  referralEmployeeCode?: string;
  referralEmployeeName?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;

  /** Custom field responses */
  customFieldResponses: Array<{
    fieldId: string;
    fieldLabel: string;
    value: string | string[] | number | boolean;
  }>;

  /** Consent */
  dataConsentGiven: boolean;
  accuracyConsentGiven: boolean;
  consentTimestamp: Date | string | number;

  /** AI/Automation */
  resumeParsed: boolean;
  parsedData?: {
    skills: string[];
    educationHistory: Array<{ institution: string; degree: string; year: number }>;
    workHistory: Array<{ company: string; role: string; durationMonths: number }>;
    certifications: string[];
  };
  aiMatchScore?: number;         // 0-100, how well candidate matches job requirements

  /** Internal processing */
  internalCandidateId?: string;  // FK to Candidate entity once HR reviews
  currentStage: ApplicationStage;
  isConvertedToCandidate: boolean;

  /** Duplicate detection */
  isDuplicate: boolean;
  duplicateOfApplicationId?: string;

  /** Metadata */
  submittedFromIp: string;
  submittedFromUserAgent: string;
  submittedAt: Date | string | number;
  lastStatusChangeAt: Date | string | number;
}

export enum ApplicationStage {
  RECEIVED = 'RECEIVED',
  ACKNOWLEDGED = 'ACKNOWLEDGED',
  UNDER_REVIEW = 'UNDER_REVIEW',
  SHORTLISTED = 'SHORTLISTED',
  INTERVIEW_SCHEDULED = 'INTERVIEW_SCHEDULED',
  INTERVIEW_IN_PROGRESS = 'INTERVIEW_IN_PROGRESS',
  EVALUATION = 'EVALUATION',
  OFFER_STAGE = 'OFFER_STAGE',
  HIRED = 'HIRED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN',
  ON_HOLD = 'ON_HOLD',
  ARCHIVED = 'ARCHIVED'
}

// ─── Application Status Tracker (Candidate Self-Service) ─────────────────────
// Candidate uses referenceNumber + email to check status. No login needed.

export interface ApplicationStatusTracker {
  /** Lookup keys (candidate enters these) */
  referenceNumber: string;
  candidateEmail: string;

  /** What candidate sees */
  jobTitle: string;
  companyName: string;
  appliedDate: Date | string | number;
  currentStage: ApplicationStage;
  currentStageLabel: string;     // Human-friendly, e.g. "Under Review by Hiring Team"

  /** Timeline visible to candidate */
  timeline: Array<{
    stage: ApplicationStage;
    label: string;
    timestamp: Date | string | number;
    isCompleted: boolean;
    isCurrent: boolean;
    note?: string;               // Optional message to candidate, e.g. "Interview scheduled for Aug 30"
  }>;

  /** Next action for candidate (if any) */
  candidateAction?: {
    type: 'UPLOAD_DOCUMENT' | 'CONFIRM_INTERVIEW' | 'ACCEPT_OFFER' | 'SUBMIT_INFO' | 'NONE';
    description: string;
    actionUrl?: string;
    deadline?: Date | string | number;
  };

  /** Communication log visible to candidate */
  messages: Array<{
    from: 'HR' | 'SYSTEM';
    subject: string;
    bodyPreview: string;
    sentAt: Date | string | number;
    isRead: boolean;
  }>;

  lastUpdatedAt: Date | string | number;
}

// ─── Application Token (for secure stateless access) ─────────────────────────
// Generated when candidate applies. Used for status tracking without login.

export interface ApplicationToken {
  id: string;
  applicationId: string;
  referenceNumber: string;
  candidateEmail: string;
  token: string;                // JWT or UUID, sent in tracking link
  tokenType: 'STATUS_TRACKING' | 'INTERVIEW_CONFIRM' | 'OFFER_RESPONSE' | 'DOCUMENT_UPLOAD';
  expiresAt: Date | string | number;
  isRevoked: boolean;
  usedCount: number;
  maxUses?: number;
  createdAt: Date | string | number;
}

// ─── Referral Tracking ───────────────────────────────────────────────────────

export interface EmployeeReferral {
  id: string;
  referrerId: string;           // Employee who referred
  referrerEmployeeCode: string;
  candidateEmail: string;
  candidateName: string;
  applicationId?: string;       // Linked once candidate applies
  jobListingId: string;

  status: 'SUBMITTED' | 'APPLICATION_RECEIVED' | 'HIRED' | 'REJECTED' | 'BONUS_PAID';
  referralBonusAmount?: number;
  bonusPaidDate?: Date | string | number;
  bonusPayrollRunId?: string;   // FK to PayrollRun for payout tracking

  submittedAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Interview Scheduling (Candidate-Facing) ─────────────────────────────────

export interface InterviewSlot {
  id: string;
  jobListingId: string;
  applicationId: string;

  /** Proposed slots (candidate picks one or HR assigns) */
  proposedSlots: Array<{
    slotId: string;
    dateTime: Date | string | number;
    durationMinutes: number;
    timezone: string;
    isSelected: boolean;
  }>;

  /** Confirmed slot */
  confirmedSlotId?: string;
  confirmedDateTime?: Date | string | number;

  /** Meeting details (sent to candidate after confirmation) */
  meetingType: 'VIDEO' | 'PHONE' | 'IN_PERSON';
  meetingLink?: string;          // Zoom/Meet/Teams link
  meetingLocation?: string;      // Physical address
  meetingDialIn?: string;        // Phone number

  /** Calendar integration */
  calendarEventId?: string;      // Google Calendar / Outlook event ID
  icsFileUrl?: string;           // Downloadable .ics file

  /** Candidate response */
  candidateConfirmed: boolean;
  candidateConfirmedAt?: Date | string | number;
  rescheduleRequested: boolean;
  rescheduleReason?: string;

  /** Reminders */
  reminderSentAt?: Date | string | number;
  reminder24hSent: boolean;
  reminder1hSent: boolean;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Offer Response (Candidate-Facing) ───────────────────────────────────────

export interface CandidateOfferResponse {
  id: string;
  applicationId: string;
  offerLetterId: string;

  /** Offer details visible to candidate */
  offeredDesignation: string;
  offeredCTC: number;
  offeredCTCCurrency: string;
  joiningDate: Date | string | number;
  offerExpiryDate: Date | string | number;
  offerLetterPdfUrl: string;

  /** Candidate's response */
  response: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'NEGOTIATING' | 'COUNTER_OFFERED';
  responseDate?: Date | string | number;

  /** If negotiating */
  counterOfferCTC?: number;
  counterOfferJoiningDate?: Date | string | number;
  negotiationNotes?: string;

  /** If declined */
  declineReason?: 'BETTER_OFFER' | 'PERSONAL_REASONS' | 'RELOCATION' | 'SALARY' | 'ROLE_MISMATCH' | 'OTHER';
  declineDetails?: string;

  /** Document collection (pre-joining) */
  documentsRequested: Array<{
    docType: 'ID_PROOF' | 'ADDRESS_PROOF' | 'EDUCATION_CERT' | 'EXPERIENCE_LETTER'
      | 'RELIEVING_LETTER' | 'SALARY_SLIPS' | 'PASSPORT_PHOTO' | 'BANK_DETAILS' | 'OTHER';
    label: string;
    isRequired: boolean;
    uploadedUrl?: string;
    uploadedAt?: Date | string | number;
    status: 'PENDING' | 'UPLOADED' | 'VERIFIED' | 'REJECTED';
    rejectionReason?: string;
  }>;

  allDocumentsSubmitted: boolean;
  backgroundCheckStatus?: 'NOT_STARTED' | 'IN_PROGRESS' | 'CLEARED' | 'FLAGGED';

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}
