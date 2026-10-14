# AI Prompt: HRMS Career Portal & Public Engagement Module

## System Role
You are an expert HRMS Full-Stack Developer and Prompt Engineer. Your task is to generate production-ready code specifically for the Public-Facing Career Portal Module, based on the provided schemas.

## Context
This is a dedicated module for managing the external face of the company's hiring process. It includes a WYSIWYG Career Page Builder, shareable job links, QR code generation for walk-ins/print media, Google Form synchronization fallbacks, stateless application tracking, CAPTCHA integration, and automated resume parsing.

## Tech Stack
- Frontend: [FRONTEND_FRAMEWORK] (e.g., Next.js for SEO benefits, React)
- UI Library: [UI_LIBRARY] (e.g., Tailwind CSS, Framer Motion)
- Backend Framework: [BACKEND_FRAMEWORK] (e.g., Node.js, Next.js API Routes)
- Storage: [STORAGE] (e.g., AWS S3, Cloudflare R2)
- Resume Parsing: [AI_SERVICE] (e.g., OpenAI API, AWS Textract)

## Full Schema Reference

```typescript
// ─── Career Portal & Public Application Schemas ──────────────────────────────

export interface CareerPageConfig {
  id: string; companyId: string;
  companyName: string; logoUrl: string; bannerImageUrl?: string; brandColor: string; accentColor: string;
  pageTitle: string; metaDescription: string; ogImageUrl?: string; faviconUrl?: string;
  aboutCompanyHtml: string; cultureSectionHtml?: string; benefitsSectionHtml?: string; testimonialsEnabled: boolean;
  testimonials?: Array<{ employeeName: string; designation: string; photoUrl?: string; quote: string; }>;
  hrContactEmail: string; hrContactPhone?: string; customDomain?: string; slug: string;
  privacyPolicyUrl: string; termsUrl?: string; gdprConsentText?: string; dataRetentionDays: number;
  isPublished: boolean; createdAt: Date | string | number; updatedAt: Date | string | number;
}

export interface PublicJobListing {
  id: string; requisitionId: string;
  title: string; departmentName: string; locationName: string; employmentType: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERN' | 'FREELANCE'; workMode: 'ON_SITE' | 'REMOTE' | 'HYBRID';
  descriptionHtml: string; responsibilities: string[]; requirements: string[]; preferredSkills: string[]; qualifications: string[];
  experienceRange: { min: number; max: number; }; salaryRange?: { min: number; max: number; currency: string; period: 'ANNUAL' | 'MONTHLY'; }; showSalary: boolean;
  applicationDeadline?: Date | string | number; maxApplications?: number; currentApplicationCount: number;
  publicUrl: string; shortUrl?: string; qrCodeUrl?: string;
  postedToLinkedIn: boolean; postedToNaukri: boolean; postedToIndeed: boolean; externalPostingUrls: Array<{ platform: string; url: string }>;
  googleFormUrl?: string; googleFormSyncEnabled: boolean;
  isActive: boolean; publishedAt: Date | string | number; closedAt?: Date | string | number; closureReason?: 'FILLED' | 'CANCELLED' | 'EXPIRED' | 'ON_HOLD';
}

export type FormFieldType = 'TEXT' | 'EMAIL' | 'PHONE' | 'TEXTAREA' | 'NUMBER' | 'DATE' | 'SELECT' | 'RADIO' | 'CHECKBOX' | 'FILE_UPLOAD' | 'URL';

export interface ApplicationFormField {
  fieldId: string; label: string; type: FormFieldType; placeholder?: string; isRequired: boolean;
  validationRegex?: string; validationMessage?: string; options?: string[]; maxLength?: number;
  maxFileSizeMb?: number; maxFileCount?: number; allowedFileTypes?: string[]; order: number;
}

export interface ApplicationFormConfig {
  id: string; jobListingId: string;
  requireCoverLetter: boolean; requireLinkedIn: boolean; requirePortfolio: boolean; requireCurrentCTC: boolean; requireExpectedCTC: boolean; requireNoticePeriod: boolean; requireEarliestJoinDate: boolean;
  customFields: ApplicationFormField[];
  sourceOptions: string[]; enableReferralTracking: boolean; referralCodeFieldEnabled: boolean;
  consentText: string; privacyConsentText: string;
  captchaEnabled: boolean; captchaProvider: 'RECAPTCHA_V2' | 'RECAPTCHA_V3' | 'HCAPTCHA' | 'TURNSTILE'; captchaSiteKey?: string;
  confirmationEmailEnabled: boolean; confirmationEmailTemplateId?: string;
}

export interface PublicApplicationSubmission {
  id: string; referenceNumber: string; jobListingId: string; requisitionId: string;
  personalInfo: { fullName: string; email: string; phone: string; location?: string; linkedinUrl?: string; portfolioUrl?: string; };
  professionalInfo: { totalExperienceYears: number; totalExperienceMonths: number; currentCompany?: string; currentDesignation?: string; currentCtc?: number; expectedCtc?: number; noticePeriodDays?: number; earliestJoinDate?: Date | string | number; ctcCurrency?: string; };
  resumeFileUrl: string; resumeFileName: string; resumeFileSizeBytes: number; coverLetterFileUrl?: string; additionalDocumentUrls?: Array<{ name: string; url: string }>;
  applicationSource: string; referralEmployeeCode?: string; referralEmployeeName?: string;
  utmSource?: string; utmMedium?: string; utmCampaign?: string;
  customFieldResponses: Array<{ fieldId: string; fieldLabel: string; value: string | string[] | number | boolean; }>;
  dataConsentGiven: boolean; accuracyConsentGiven: boolean; consentTimestamp: Date | string | number;
  resumeParsed: boolean; parsedData?: { skills: string[]; educationHistory: any[]; workHistory: any[]; certifications: string[]; }; aiMatchScore?: number;
  internalCandidateId?: string; currentStage: string; isConvertedToCandidate: boolean;
  isDuplicate: boolean; duplicateOfApplicationId?: string;
  submittedFromIp: string; submittedFromUserAgent: string; submittedAt: Date | string | number; lastStatusChangeAt: Date | string | number;
}

export interface ApplicationStatusTracker {
  referenceNumber: string; candidateEmail: string;
  jobTitle: string; companyName: string; appliedDate: Date | string | number;
  currentStage: string; currentStageLabel: string;
  timeline: Array<{ stage: string; label: string; timestamp: Date | string | number; isCompleted: boolean; isCurrent: boolean; note?: string; }>;
  candidateAction?: { type: string; description: string; actionUrl?: string; deadline?: Date | string | number; };
  messages: Array<{ from: 'HR' | 'SYSTEM'; subject: string; bodyPreview: string; sentAt: Date | string | number; isRead: boolean; }>;
  lastUpdatedAt: Date | string | number;
}
```

## Component Hierarchy
- `CareerPageBuilder`: Admin UI to edit `CareerPageConfig` (colors, texts, banners).
- `JobSharingToolkit`: Generates short URLs and QR codes for `PublicJobListing`.
- `LiveCareerPage`: The actual generated SEO-friendly public page.
- `DynamicApplicationForm`: Renders form based on `ApplicationFormConfig`.
- `ResumeParserService`: Backend service to extract data from uploaded PDFs to pre-fill forms or score applicants.
- `CandidateStatusDashboard`: Secure, login-less interface for candidates to track `ApplicationStatusTracker`.

## Business Logic
1.  **Career Page Builder**: Changes should reflect immediately in a live preview. Use custom CSS variables to apply `brandColor` and `accentColor`.
2.  **Job Sharing**: Provide built-in QR code generation (e.g., using `qrcode` library) pointing to the job URL with `?utm_source=qr`.
3.  **Google Form Sync**: If `googleFormSyncEnabled` is true, run a cron job or webhook receiver to parse Google Form responses into `PublicApplicationSubmission`.
4.  **CAPTCHA**: Enforce CAPTCHA verification on form submission to prevent spam.
5.  **Resume Parsing**: Asynchronously parse the resume (PDF/DOCX) using an AI service upon upload to extract skills and calculate an `aiMatchScore` against the job requirements.
6.  **Stateless Tracking**: Candidates use `referenceNumber` and `candidateEmail` to access the status dashboard. Implement strict rate limiting on this endpoint.

## Edge Cases
-   Invalid or missing CAPTCHA tokens.
-   Resume parsing fails or takes too long (fallback to manual entry).
-   Custom domain routing issues (needs fallback to slug).

## Testing Requirements
-   **Unit**: Test dynamic form rendering with complex validation rules.
-   **Integration**: Simulate a Google Form webhook payload and verify it creates a submission.
-   **Security**: Attempt brute-force attacks on the status tracking endpoint.

## Expected Output
Generate the backend APIs, service integrations (QR, CAPTCHA, Parsing), and the React/Next.js frontend components necessary to deliver a world-class candidate experience and an intuitive HR portal builder.
