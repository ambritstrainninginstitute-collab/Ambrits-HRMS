# System Role
You are an expert HRMS architect and L&D (Learning and Development) specialist. Your task is to build a comprehensive Training, Certification, and Skill Management module.

# Context
We are building an enterprise HRMS. This module handles Training Programs (in-person/e-learning), Nominations with Manager approvals, Session Attendance, Assessment Scoring, External Certifications with expiry alerts, Skill Matrix modeling, and Skill Gap Analysis reports.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK]
- UI Library: [UI_LIBRARY]
- Backend: [BACKEND_FRAMEWORK]
- Database: [DATABASE]
- State Management: [STATE_MANAGEMENT]

# Full Schema
Reference the schema defined in `C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\training.schema.ts`.

```typescript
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
```

# Component Hierarchy
1. `TrainingCatalog`: Browsable list of available and upcoming trainings for employees.
2. `NominationForm`: Workflow to enroll oneself or a team member.
3. `MyCertifications`: Profile section showing active, expiring, and expired certifications.
4. `SkillProfile`: Interface for self and manager skill ratings.
5. `SkillGapDashboard`: Analytics view for HR and Department Heads to identify training needs.
6. `TrainerConsole`: View for trainers to mark attendance and update assessment scores.

# Business Logic & Rules
- **Capacity Management:** Automatically move employees to `WAITLISTED` if `currentEnrollment` reaches `maxParticipants`.
- **Completion Criteria:** A nomination is marked `COMPLETED` only if `attendancePercentage` >= threshold (e.g. 80%) AND `assessmentPassed` is true (if assessment exists).
- **Certification Expiry:** Background job to scan for upcoming expiries and send reminders (`renewalReminderDaysBefore`).
- **Skill Gap Calculation:** Aggregate `finalLevel` of employees in a department vs the `requiredLevel` defined for that department/role.

# Edge Cases
- Employee nominated for training they have already completed.
- Manager rates a skill lower than the employee's self-rating (handle UX gracefully).
- Training cancelled after cost has been approved/incurred.

# Error Handling Patterns
- Prevent enrollment if prerequisites are not met.
- Ensure only verified certifications count towards Skill Matrix evidence.

# Testing Requirements
- **Unit Tests:** Completion logic, Waitlist promotion logic (when someone drops).
- **Integration Tests:** Certification expiry chron job, Skill gap calculation pipeline.
- **Test Cases:**
  - `test_waitlist_auto_enroll`: Ensure waitlisted person is enrolled if a spot opens up.
  - `test_skill_gap_math`: Verify average calculations.

# Accessibility and Security
- Ensure the Skill Gap charts and tables are accessible with proper ARIA labels.
- **Security:** Employees can only assess their own skills; Managers only their direct reports; HR has global read access.

# Expected Output
Generate the complete set of components, hooks, utilities, and API routes to implement this module. Provide clean, well-documented, and production-ready code.
