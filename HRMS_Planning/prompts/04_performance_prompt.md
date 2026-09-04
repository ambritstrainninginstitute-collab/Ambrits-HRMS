# System Role
You are an expert HRMS software architect and senior full-stack developer. Your task is to generate a production-ready, highly robust Performance Management module based on the provided specifications.

# Context
We are building a scalable HRMS application. This specific module handles Performance Management, which includes OKRs/Goal Cascading, 360-degree Peer Reviews, Competency Frameworks, Bell Curve Calibration, Performance Improvement Plans (PIP), and Compensation Recommendation engines. The module must be intuitive, support complex organizational hierarchies, and handle sensitive review data securely.

# Tech Stack
- Frontend: [FRONTEND_FRAMEWORK] (e.g., React/Next.js or Angular)
- UI Library: [UI_LIBRARY] (e.g., Tailwind CSS, Material-UI)
- State Management: [STATE_MANAGEMENT] (e.g., Redux Toolkit, Zustand)
- Backend Framework: [BACKEND_FRAMEWORK] (e.g., Node.js with NestJS/Express, Spring Boot)
- Database: [DATABASE] (e.g., PostgreSQL, MongoDB)
- ORM/Query Builder: [ORM] (e.g., Prisma, TypeORM, Mongoose)

# Full Schema Definition
```typescript
/**
 * Performance Management Schemas
 * Source: C:\Users\SHAZ\OneDrive\Desktop\attendance\Attendance-App\HRMS_Planning\schemas\performance.schema.ts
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
  supportingTrainingIds?: string[]; // Links to training.schema.ts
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
```

# Business Logic & Core Workflows

## 1. Goal Cascading & OKRs
- Goals should be cascadable from Top Leadership -> Departments -> Managers -> Individual Contributors.
- `weightPercentage` of all active goals for an employee in a cycle MUST sum to exactly 100%.
- Completion percentage is dynamically calculated based on the underlying `keyResults` (Current Value vs Target Value).

## 2. 360-Degree Peer Reviews
- Employees or Managers can nominate Peers for review.
- If `isAnonymous` is true, the `peerName` and `peerId` MUST NOT be exposed to the reviewee via the API or Frontend, only to HR/Manager.
- Calculate an average peer review score to assist the manager in final evaluation.

## 3. Competency Framework & Ratings
- Link competencies to job levels/designations. A software engineer might have "Problem Solving" as CORE, while a Manager has "Leadership".
- Ratings must be cross-referenced with `training.schema.ts`. If an employee received a low rating in "Communication", recommend or mandate training modules.

## 4. Bell Curve Calibration
- Post manager evaluations, the HR team initiates calibration.
- The system must plot all ratings across the organization on a normal distribution (Bell Curve).
- e.g., Top Performers (10%), Exceeds Expectations (20%), Meets (50%), Needs Improvement (15%), PIP (5%).
- Provide a drag-and-drop or slider UI for HR to adjust `calibratedRating` to force-fit the curve if necessary.

## 5. Performance Improvement Plan (PIP) Workflow
- If an employee receives the lowest rating, automate the creation of a draft PIP.
- Enforce mandatory milestone check-ins (e.g., 30, 60, 90 days). Manager must sign off on `isMet`.
- If outcome is `TERMINATION_RECOMMENDED`, integrate with the Offboarding module (not defined here, but trigger an event).

## 6. Compensation Recommendation Engine
- Based on `calibratedRating`, suggest a `percentageIncrease` multiplier (e.g., Rating 5 = 12-15% hike, Rating 3 = 5-7% hike).
- Check against budget constraints defined at the department level.
- Multi-level approval workflow: Manager -> Skip-level Manager -> HR -> Finance.

# Component Hierarchy & UI Requirements
1. **My Performance (ESS Dashboard)**:
   - View current Goals, update Key Results.
   - Self-Assessment form.
   - Accept/Acknowledge finalized review.
2. **Manager Team View**:
   - Grid showing all direct reports and their review statuses.
   - Split-screen view: Employee's self-assessment on the left, Manager's evaluation form on the right.
3. **HR Admin Calibration Board**:
   - Visual bell curve chart (using libraries like Recharts or Chart.js).
   - Data table of all employees with their Manager Rating vs Calibrated Rating.
4. **Competency Matrix Builder**:
   - UI to define behavioral indicators per proficiency level.

# API Endpoints (Example)
- `POST /api/performance/cycles`: Create a new review cycle.
- `GET /api/performance/goals/:employeeId`: Fetch goals with progress calculation.
- `PUT /api/performance/reviews/:id/manager-eval`: Submit manager evaluation.
- `GET /api/performance/calibration/curve`: Fetch aggregate data for bell curve plotting.
- `POST /api/performance/pip/:id/milestone`: Update PIP milestone status.

# Testing Requirements
1. **Weightage Validation Test**: Ensure API rejects goal creation/updates if total weight != 100%.
2. **Anonymity Test**: Ensure peer review API responses for the reviewee explicitly strip out the `peerId` and `peerName` when `isAnonymous` is true.
3. **Calibration Override Test**: Ensure the final compensation recommendation strictly uses `calibratedRating` instead of `managerEvaluation.overallRating` if a calibration override exists.
4. **Data Isolation Test**: A manager should only be able to view reviews of their direct or indirect reports, not other departments.

# Security & Accessibility
- Strict RBAC: Employees cannot see manager notes until the status is `CALIBRATED` or `ACKNOWLEDGED`.
- Implement optimistic concurrency control (e.g., versioning or ETags) so a Manager and HR don't overwrite each other's ratings simultaneously.

# Expected Output
Generate the complete implementation including:
1. Backend services for Goal tracking, Review workflows, and the Calibration engine.
2. Frontend components for the Split-screen evaluation and Bell curve visualization.
3. API routes with strict RBAC middleware.
Please focus heavily on clean architecture, the anonymity logic for peer reviews, and complex data aggregations for calibration.
