# AI Prompt: HRMS ATS & Candidate Flow Module

## System Role
You are an expert HRMS Full-Stack Developer and Prompt Engineer. Your task is to generate production-ready code for the ATS (Applicant Tracking System) Module, heavily focusing on the Candidate-Facing External Flow, based on the provided schemas.

## Context
This module handles the entire recruitment lifecycle, seamlessly integrating internal ATS workflows with public-facing career portals. It includes job requisitions, career page configurations, public job listings, application forms, candidate status tracking, referral systems, interview scheduling, and offer management. Crucially, the candidate flow must operate WITHOUT requiring the candidate to create an account.

## Tech Stack
- Frontend: [FRONTEND_FRAMEWORK] (e.g., React/Next.js)
- UI Library: [UI_LIBRARY] (e.g., Tailwind CSS, Material UI)
- Backend Framework: [BACKEND_FRAMEWORK] (e.g., Node.js/Express, NestJS)
- Database: [DATABASE] (e.g., PostgreSQL, MongoDB)
- Form/Validation: [FORM_LIB] (e.g., Formik, Zod)

## Full Schema Reference

*(Note: Schemas for ATS and Career Portal have been merged into this requirement)*

```typescript
// ─── ATS SCHEMA EXCERPTS ─────────────────────────────────────────────────────

export interface JobRequisition {
  id: string; code: string; title: string; departmentId: string; locationId: string; employmentType: string;
  positionsCount: number; openingsRemaining: number; description: string; requirements: string[]; responsibilities: string[];
  skillsRequired: string[]; experienceMinYears: number; experienceMaxYears: number; budgetMin: number; budgetMax: number; currency: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT'; status: 'DRAFT' | 'PENDING_APPROVAL' | 'OPEN' | 'ON_HOLD' | 'FILLED' | 'CANCELLED';
  hiringManagerId: string; recruiters: string[]; targetHireDate: Date | string | number;
  createdAt: Date | string | number; updatedAt: Date | string | number;
}

export enum CandidateStage {
  APPLIED = 'APPLIED', SCREENING = 'SCREENING', SHORTLISTED = 'SHORTLISTED', INTERVIEW_1 = 'INTERVIEW_1',
  INTERVIEW_2 = 'INTERVIEW_2', INTERVIEW_3 = 'INTERVIEW_3', ASSESSMENT = 'ASSESSMENT', HR_ROUND = 'HR_ROUND',
  OFFER_EXTENDED = 'OFFER_EXTENDED', OFFER_ACCEPTED = 'OFFER_ACCEPTED', OFFER_DECLINED = 'OFFER_DECLINED',
  HIRED = 'HIRED', REJECTED = 'REJECTED', WITHDRAWN = 'WITHDRAWN'
}

export interface Candidate {
  id: string; jobRequisitionId: string;
  personalInfo: { firstName: string; lastName: string; email: string; phone: string; location: string; linkedinProfile?: string; portfolioUrl?: string; };
  professionalInfo: { currentCompany?: string; currentDesignation?: string; totalExperienceYears: number; currentCtc?: number; expectedCtc?: number; noticePeriodDays?: number; };
  resumeUrl: string; coverLetterUrl?: string;
  source: 'CAREERS_PAGE' | 'SHAREABLE_LINK' | 'QR_CODE' | 'GOOGLE_FORM' | 'REFERRAL' | 'AGENCY' | 'LINKEDIN' | 'NAUKRI' | 'INDEED' | 'WALK_IN' | 'OTHER';
  referrerId?: string; applicationSubmissionId?: string;
  currentStage: CandidateStage; rating: number;
  createdAt: Date | string | number; updatedAt: Date | string | number;
}

// ─── CAREER PORTAL SCHEMA EXCERPTS ───────────────────────────────────────────

export interface CareerPageConfig {
  id: string; companyId: string; companyName: string; logoUrl: string; bannerImageUrl?: string; brandColor: string; accentColor: string;
  pageTitle: string; metaDescription: string; aboutCompanyHtml: string;
  hrContactEmail: string; customDomain?: string; slug: string; privacyPolicyUrl: string; dataRetentionDays: number;
  isPublished: boolean;
}

export interface PublicJobListing {
  id: string; requisitionId: string; title: string; departmentName: string; locationName: string; employmentType: string; workMode: string;
  descriptionHtml: string; responsibilities: string[]; requirements: string[]; experienceRange: { min: number; max: number; };
  salaryRange?: { min: number; max: number; currency: string; period: string; }; showSalary: boolean;
  publicUrl: string; googleFormSyncEnabled: boolean; isActive: boolean;
}

export type FormFieldType = 'TEXT' | 'EMAIL' | 'PHONE' | 'TEXTAREA' | 'NUMBER' | 'DATE' | 'SELECT' | 'RADIO' | 'CHECKBOX' | 'FILE_UPLOAD' | 'URL';

export interface ApplicationFormConfig {
  id: string; jobListingId: string;
  requireCoverLetter: boolean; requireLinkedIn: boolean; requirePortfolio: boolean; requireCurrentCTC: boolean; requireExpectedCTC: boolean; requireNoticePeriod: boolean; requireEarliestJoinDate: boolean;
  customFields: any[]; sourceOptions: string[]; enableReferralTracking: boolean; referralCodeFieldEnabled: boolean;
  consentText: string; privacyConsentText: string; captchaEnabled: boolean; captchaProvider: string;
}

export interface PublicApplicationSubmission {
  id: string; referenceNumber: string; jobListingId: string; requisitionId: string;
  personalInfo: any; professionalInfo: any; resumeFileUrl: string; resumeFileName: string; resumeFileSizeBytes: number;
  applicationSource: string; referralEmployeeCode?: string;
  dataConsentGiven: boolean; accuracyConsentGiven: boolean; consentTimestamp: Date | string | number;
  resumeParsed: boolean; aiMatchScore?: number;
  currentStage: string; isConvertedToCandidate: boolean;
  isDuplicate: boolean; duplicateOfApplicationId?: string;
  submittedAt: Date | string | number;
}

export interface ApplicationStatusTracker {
  referenceNumber: string; candidateEmail: string; jobTitle: string; companyName: string;
  currentStage: string; currentStageLabel: string; timeline: any[]; candidateAction?: any; messages: any[];
}

export interface EmployeeReferral {
  id: string; referrerId: string; referrerEmployeeCode: string; candidateEmail: string; candidateName: string; applicationId?: string; jobListingId: string;
  status: string; referralBonusAmount?: number; submittedAt: Date | string | number;
}

export interface InterviewSlot {
  id: string; jobListingId: string; applicationId: string; proposedSlots: any[]; confirmedSlotId?: string; confirmedDateTime?: Date | string | number;
  meetingType: string; meetingLink?: string; calendarEventId?: string;
  candidateConfirmed: boolean; candidateConfirmedAt?: Date | string | number; rescheduleRequested: boolean;
}

export interface CandidateOfferResponse {
  id: string; applicationId: string; offerLetterId: string;
  offeredDesignation: string; offeredCTC: number; joiningDate: Date | string | number; offerExpiryDate: Date | string | number; offerLetterPdfUrl: string;
  response: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'NEGOTIATING' | 'COUNTER_OFFERED';
  documentsRequested: any[]; allDocumentsSubmitted: boolean;
}
```

## Component Hierarchy
### Candidate Facing (No Auth Required)
- `PublicCareerPage`: Main listing of all active jobs.
- `PublicJobDetail`: Details of a specific job with "Apply Now" button.
- `ApplicationForm`: Dynamic form driven by `ApplicationFormConfig`.
- `StatusTrackerPortal`: Enter Ref# + Email to view `ApplicationStatusTracker`.
- `InterviewBooking`: View proposed slots and confirm/reschedule.
- `OfferAcceptancePortal`: View offer letter, accept/decline, upload pre-joining documents.

### Internal ATS (Auth Required)
- `JobRequisitionManager`: Create/approve jobs and generate `PublicJobListing`.
- `ATS Kanban Board`: Drag and drop candidates across `CandidateStage`.
- `InterviewScheduler`: Propose slots to candidates.
- `OfferGenerator`: Create offers and send links.

## Business Logic
1.  **Candidate Flow**:
    -   Candidate browses jobs -> Submits application -> Receives email with `referenceNumber` and tracking link.
    -   HR reviews -> Moves to Interview -> Candidate gets email to pick slot -> Confirms.
    -   HR extends offer -> Candidate gets secure link to review PDF -> Accepts -> Uploads documents.
2.  **Stateless Access**: Use `ApplicationToken` (short-lived JWT or UUID) delivered via email for actions like confirming interviews or viewing offers to ensure security without account creation.
3.  **Application Config**: The form must adapt based on `ApplicationFormConfig` (e.g., making CTC fields required or adding custom fields).
4.  **Referral System**: If candidate applies with `referralEmployeeCode`, link to `EmployeeReferral` and track for bonus payout upon `HIRED` + 90 days.

## Edge Cases
-   Candidate applies twice to the same job (detect via email/phone and flag as `isDuplicate`).
-   Interview slot picked by candidate is no longer available (concurrency issue).
-   Offer link expires before candidate responds.

## Testing Requirements
-   **Unit**: Duplicate detection logic.
-   **Integration**: Complete end-to-end candidate flow from submission to offer acceptance using API endpoints.

## Security & Accessibility
-   Public forms must have rate limiting and CAPTCHA.
-   Resume uploads must be restricted by size (`maxFileSizeMb`) and scanned.
-   Tracking portal must prevent brute-forcing of `referenceNumber` + `candidateEmail`.

## Expected Output
Generate the backend services, controllers, and frontend components to build this entire flow. Focus especially on bridging the public-facing submissions with the internal ATS workflows smoothly.
