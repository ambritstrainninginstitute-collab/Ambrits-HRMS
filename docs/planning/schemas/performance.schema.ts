/**
 * Performance Management Schemas
 */

export interface ReviewCycle {
  id: string;
  name: string; // e.g., 'Annual Performance Review 2023'
  type: 'ANNUAL' | 'BI_ANNUAL' | 'QUARTERLY' | 'PROBATION_CONFIRMATION' | 'PROJECT_BASED';
  
  periodStartDate: Date | string | number;
  periodEndDate: Date | string | number;
  
  initiationDate: Date | string | number;
  selfAssessmentDeadline: Date | string | number;
  managerReviewDeadline: Date | string | number;
  closureDate: Date | string | number;
  
  status: 'DRAFT' | 'ACTIVE' | 'CALIBRATION' | 'CLOSED' | 'CANCELLED';
  
  departmentsIncluded: string[]; // '*' for all
  employeesIncluded?: string[]; // Empty if all in department
  
  createdAt: Date | string | number;
}

export interface Goal {
  id: string;
  employeeId: string;
  reviewCycleId?: string; // Optional if goals are continuous
  
  title: string;
  description: string;
  category: 'FINANCIAL' | 'CUSTOMER' | 'PROCESS' | 'LEARNING' | 'INDIVIDUAL';
  
  weightPercentage: number; // Total for an employee should be 100
  
  startDate: Date | string | number;
  targetDate: Date | string | number;
  
  status: 'NOT_STARTED' | 'ON_TRACK' | 'AT_RISK' | 'OFF_TRACK' | 'ACHIEVED' | 'DROPPED';
  completionPercentage: number;
  
  keyResults: Array<{
    id: string;
    description: string;
    targetValue: number;
    currentValue: number;
    unit: string; // e.g., '%', '$', 'units'
  }>;
  
  managerComments?: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface Review {
  id: string;
  reviewCycleId: string;
  revieweeId: string;
  reviewerId: string; // Usually Manager
  
  status: 'NOT_STARTED' | 'SELF_ASSESSMENT_SUBMITTED' | 'MANAGER_REVIEW_IN_PROGRESS' | 'SUBMITTED' | 'CALIBRATED' | 'ACKNOWLEDGED';
  
  // Section 1: Self Assessment
  selfAssessment?: {
    achievements: string;
    challenges: string;
    supportNeeded: string;
    rating: number;
    submittedAt: Date | string | number;
  };
  
  // Section 2: Manager Evaluation
  managerEvaluation?: {
    goalScore: number; // Calculated from goals
    competencyScore: number; // Calculated from behavior/values
    overallRating: number; // E.g., 1 to 5 scale
    strengths: string;
    areasForImprovement: string;
    promotionRecommended: boolean;
    submittedAt: Date | string | number;
  };

  // Section 3: Peer Reviews (360-degree)
  peerReviews?: Array<{
    peerId: string;
    peerName: string;
    isAnonymous: boolean;
    collaborationRating: number;    // 1-5
    communicationRating: number;
    technicalRating?: number;
    overallRating: number;
    strengths: string;
    areasForImprovement: string;
    submittedAt: Date | string | number;
  }>;

  // Calibration (HR/Leadership override)
  calibratedRating?: number;
  
  // Final Employee Acknowledgment
  employeeAcknowledgment?: {
    comments: string;
    acknowledgedAt: Date | string | number;
  };
  
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Competency Framework ────────────────────────────────────────────────────

export interface CompetencyDefinition {
  id: string;
  name: string;                  // e.g. 'Leadership', 'Problem Solving', 'Communication'
  category: 'CORE' | 'LEADERSHIP' | 'FUNCTIONAL' | 'BEHAVIORAL';
  description: string;
  proficiencyLevels: Array<{
    level: number;               // 1-5
    label: string;               // e.g. 'Developing', 'Proficient', 'Expert'
    behavioralIndicators: string[];
  }>;
  applicableDesignationLevels: number[];
  isActive: boolean;
  createdAt: Date | string | number;
}

export interface EmployeeCompetencyRating {
  id: string;
  employeeId: string;
  reviewCycleId: string;
  competencyId: string;
  selfRating?: number;
  managerRating?: number;
  finalRating: number;
  comments?: string;
  /** Cross-ref: link training completions that improved this competency */
  supportingTrainingIds?: string[];
}

export interface PIP {
  id: string;
  employeeId: string;
  managerId: string;
  
  startDate: Date | string | number;
  endDate: Date | string | number; // Usually 30/60/90 days
  
  reasonForPip: string;
  expectedImprovements: string[];
  actionItems: string[];
  supportProvided: string;
  
  milestones: Array<{
    date: Date | string | number;
    reviewComments: string;
    isMet: boolean;
  }>;
  
  outcome?: 'SUCCESSFULLY_COMPLETED' | 'EXTENDED' | 'TERMINATION_RECOMMENDED';
  finalComments?: string;
  
  status: 'DRAFT' | 'ACTIVE' | 'COMPLETED' | 'CANCELLED';
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface CompensationRecommendation {
  id: string;
  reviewId: string;
  employeeId: string;
  managerId: string;
  
  currentSalary: number;
  recommendedSalary: number;
  percentageIncrease: number;
  
  recommendedBonusAmount?: number;
  recommendedEquityUnits?: number;
  
  justification: string;
  
  status: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED' | 'MODIFIED';
  approvedBy?: string;
  approvedSalary?: number; // Might differ from recommended
  
  effectiveDate: Date | string | number;
  createdAt: Date | string | number;
}
