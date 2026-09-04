/**
 * Applicant Tracking System (ATS) Schemas
 */

export interface JobRequisition {
  id: string;
  code: string;
  title: string;
  departmentId: string;
  locationId: string;
  employmentType: string; // FULL_TIME, etc.
  
  positionsCount: number;
  openingsRemaining: number;
  
  description: string;
  requirements: string[];
  responsibilities: string[];
  skillsRequired: string[];
  
  experienceMinYears: number;
  experienceMaxYears: number;
  
  budgetMin: number;
  budgetMax: number;
  currency: string;
  
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'OPEN' | 'ON_HOLD' | 'FILLED' | 'CANCELLED';
  
  hiringManagerId: string;
  recruiters: string[]; // User IDs
  
  targetHireDate: Date | string | number;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export enum CandidateStage {
  APPLIED = 'APPLIED',
  SCREENING = 'SCREENING',
  SHORTLISTED = 'SHORTLISTED',
  INTERVIEW_1 = 'INTERVIEW_1',
  INTERVIEW_2 = 'INTERVIEW_2',
  INTERVIEW_3 = 'INTERVIEW_3',
  ASSESSMENT = 'ASSESSMENT',
  HR_ROUND = 'HR_ROUND',
  OFFER_EXTENDED = 'OFFER_EXTENDED',
  OFFER_ACCEPTED = 'OFFER_ACCEPTED',
  OFFER_DECLINED = 'OFFER_DECLINED',
  HIRED = 'HIRED',
  REJECTED = 'REJECTED',
  WITHDRAWN = 'WITHDRAWN'
}

export interface Candidate {
  id: string;
  jobRequisitionId: string;
  
  personalInfo: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    location: string;
    linkedinProfile?: string;
    portfolioUrl?: string;
  };
  
  professionalInfo: {
    currentCompany?: string;
    currentDesignation?: string;
    totalExperienceYears: number;
    currentCtc?: number;
    expectedCtc?: number;
    noticePeriodDays?: number;
  };
  
  resumeUrl: string;
  coverLetterUrl?: string;
  
  /** Source of candidate. Aligned with career_portal.schema.ts ApplicationSource */
  source: 'CAREERS_PAGE' | 'SHAREABLE_LINK' | 'QR_CODE' | 'GOOGLE_FORM'
    | 'REFERRAL' | 'AGENCY' | 'LINKEDIN' | 'NAUKRI' | 'INDEED' | 'WALK_IN' | 'OTHER';
  referrerId?: string; // If source is REFERRAL
  
  /** FK to PublicApplicationSubmission (career_portal.schema.ts) if applied online */
  applicationSubmissionId?: string;
  
  currentStage: CandidateStage;
  rating: number; // Average rating out of 5
  
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface InterviewRound {
  id: string;
  candidateId: string;
  jobRequisitionId: string;
  
  roundName: string; // e.g., 'Technical Round 1', 'Culture Fit'
  roundType: 'PHONE' | 'VIDEO' | 'IN_PERSON' | 'ASSESSMENT';
  
  panelistIds: string[]; // User IDs
  scheduledAt: Date | string | number;
  durationMinutes: number;
  meetingLink?: string;
  location?: string;
  
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED' | 'NO_SHOW';
  
  feedback: {
    strengths: string;
    weaknesses: string;
    technicalRating: number;
    cultureRating: number;
    overallRating: number;
    recommendation: 'STRONG_HIRE' | 'HIRE' | 'NO_HIRE' | 'STRONG_NO_HIRE';
    comments: string;
    submittedBy: string; // Panelist ID
    submittedAt: Date | string | number;
  }[];
}

export interface OfferLetter {
  id: string;
  candidateId: string;
  jobRequisitionId: string;
  
  offeredDesignationId: string;
  offeredDepartmentId: string;
  
  compensation: {
    annualCtc: number;
    monthlyGross: number;
    signingBonus?: number;
    currency: string;
  };
  
  joiningDate: Date | string | number;
  expiryDate: Date | string | number;
  
  documentUrl: string; // Generated PDF
  
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'SENT' | 'ACCEPTED' | 'DECLINED' | 'REVOKED';
  declineReason?: string;
  
  generatedBy: string;
  approvedBy?: string;
  createdAt: Date | string | number;
}

export interface OnboardingTask {
  id: string;
  title: string;
  description: string;
  assigneeId: string; // User ID responsible for task (e.g., IT setup)
  dueDate: Date | string | number;
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'BLOCKED';
  completedAt?: Date | string | number;
}

export interface OnboardingChecklist {
  id: string;
  candidateId: string; // Or employeeId if already converted
  departmentId: string;
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
  tasks: OnboardingTask[];
  overallProgressPercentage: number;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}
