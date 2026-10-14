/**
 * Training, Learning & Development Schemas
 * Covers: Training programs, nominations, certifications, skill matrix.
 */

// ─── Training Program ────────────────────────────────────────────────────────

export interface TrainingProgram {
  id: string;
  title: string;
  description: string;
  category: 'TECHNICAL' | 'SOFT_SKILLS' | 'COMPLIANCE' | 'ONBOARDING' | 'LEADERSHIP'
    | 'DOMAIN' | 'SAFETY' | 'CERTIFICATION_PREP' | 'OTHER';

  /** Delivery */
  mode: 'IN_PERSON' | 'VIRTUAL' | 'E_LEARNING' | 'BLENDED';
  trainerName?: string;
  trainerCompany?: string;       // If external trainer
  isExternalTrainer: boolean;

  /** Schedule */
  startDate: Date | string | number;
  endDate: Date | string | number;
  totalHours: number;
  sessions: Array<{
    sessionId: string;
    date: Date | string | number;
    startTime: string;
    endTime: string;
    topic: string;
    location?: string;
    meetingLink?: string;
  }>;

  /** Capacity */
  maxParticipants: number;
  currentEnrollment: number;
  waitlistCount: number;

  /** Eligibility */
  applicableDepartments: string[];
  applicableDesignations: string[];
  mandatoryForNewJoiners: boolean;
  prerequisiteTrainingIds?: string[];

  /** Assessment */
  hasAssessment: boolean;
  passingScorePercentage?: number;

  /** Cost */
  costPerParticipant?: number;
  totalBudget?: number;
  currency: string;

  /** Feedback */
  feedbackFormEnabled: boolean;

  /** Materials */
  materialUrls: string[];

  status: 'DRAFT' | 'PUBLISHED' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
  createdBy: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Training Nomination / Enrollment ────────────────────────────────────────

export interface TrainingNomination {
  id: string;
  trainingProgramId: string;
  employeeId: string;
  nominatedBy: string;           // Manager or self-nominated
  isSelfNominated: boolean;

  /** Approval (for paid trainings) */
  requiresApproval: boolean;
  approvalInstanceId?: string;   // FK to ApprovalInstance
  status: 'NOMINATED' | 'APPROVED' | 'REJECTED' | 'ENROLLED' | 'WAITLISTED'
    | 'COMPLETED' | 'FAILED' | 'DROPPED' | 'NO_SHOW';

  /** Attendance per session */
  sessionAttendance: Array<{
    sessionId: string;
    attended: boolean;
  }>;
  attendancePercentage: number;

  /** Assessment results */
  assessmentScore?: number;
  assessmentPassed?: boolean;
  assessmentAttempts: number;

  /** Feedback */
  feedbackSubmitted: boolean;
  feedbackRating?: number;       // 1-5
  feedbackComments?: string;

  /** Certificate */
  certificateId?: string;        // FK to Certification if completed

  completedAt?: Date | string | number;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Certification ───────────────────────────────────────────────────────────

export interface Certification {
  id: string;
  employeeId: string;
  name: string;                  // e.g. "AWS Solutions Architect", "PMP"
  issuingBody: string;           // e.g. "Amazon", "PMI"
  credentialId?: string;
  credentialUrl?: string;

  /** Source */
  source: 'INTERNAL_TRAINING' | 'EXTERNAL_CERTIFICATION' | 'COURSE_COMPLETION';
  trainingProgramId?: string;    // If from internal training

  /** Validity */
  issuedDate: Date | string | number;
  expiryDate?: Date | string | number;
  isExpired: boolean;
  renewalReminderSent: boolean;
  renewalReminderDaysBefore: number;

  /** Proof */
  certificateFileUrl: string;

  /** Reimbursement */
  examCost?: number;
  reimbursed: boolean;
  reimbursementClaimId?: string;

  /** Verification */
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: Date | string | number;

  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Skill Matrix ────────────────────────────────────────────────────────────

export interface SkillDefinition {
  id: string;
  name: string;                  // e.g. "JavaScript", "Project Management", "Communication"
  category: 'TECHNICAL' | 'FUNCTIONAL' | 'SOFT_SKILL' | 'DOMAIN' | 'TOOL' | 'LANGUAGE';
  description?: string;
  proficiencyLevels: Array<{
    level: number;               // 1-5
    label: string;               // 'Beginner', 'Intermediate', 'Advanced', 'Expert', 'Master'
    description: string;
  }>;
  isActive: boolean;
}

export interface EmployeeSkill {
  id: string;
  employeeId: string;
  skillId: string;
  skillName: string;

  /** Self-assessed */
  selfRatedLevel: number;        // 1-5
  selfRatedAt: Date | string | number;

  /** Manager-assessed */
  managerRatedLevel?: number;
  managerRatedBy?: string;
  managerRatedAt?: Date | string | number;

  /** Final (used for reporting) */
  finalLevel: number;

  /** Growth tracking */
  targetLevel?: number;
  targetDate?: Date | string | number;

  /** Supporting evidence */
  certificationIds: string[];
  trainingIds: string[];
  projectIds: string[];          // Projects where skill was demonstrated

  lastUpdatedAt: Date | string | number;
}

// ─── Skill Gap Analysis (Read Projection) ────────────────────────────────────

export interface SkillGapReport {
  departmentId: string;
  departmentName: string;
  generatedAt: Date | string | number;

  skillGaps: Array<{
    skillId: string;
    skillName: string;
    requiredLevel: number;
    averageCurrentLevel: number;
    gap: number;                 // required - average
    employeesBelow: number;      // Count below required
    totalEmployees: number;
    recommendedTrainings: string[];
  }>;
}
