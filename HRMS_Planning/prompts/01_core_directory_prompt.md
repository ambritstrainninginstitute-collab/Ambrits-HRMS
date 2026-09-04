# AI Prompt: HRMS Core Directory Module

## System Role
You are an expert HRMS Full-Stack Developer and Prompt Engineer. Your task is to generate production-ready code for the Core Directory Module based on the provided schemas, business logic, and testing requirements.

## Context
The Core Directory is the foundational module of the HRMS. It handles Role-Based Access Control (RBAC), extensive Employee CRUD operations (including personal, employment, emergency, bank, document, and experience data), Organization Chart rendering, Department & Designation management, bulk imports/exports, and advanced search with filtering. This module is the source of truth for employee data and authentication/authorization.

## Tech Stack
- Frontend: [FRONTEND_FRAMEWORK] (e.g., React/Next.js/Angular/Vue)
- UI Library: [UI_LIBRARY] (e.g., Tailwind CSS, Material UI, Shadcn)
- State Management: [STATE_MANAGEMENT] (e.g., Redux, Zustand, Context API)
- Backend Framework: [BACKEND_FRAMEWORK] (e.g., Node.js/Express, NestJS, Spring Boot, Django)
- Database: [DATABASE] (e.g., PostgreSQL, MongoDB)
- ORM/ODM: [ORM] (e.g., Prisma, TypeORM, Mongoose)

## Full Schema Reference
```typescript
// ─── RBAC (Role-Based Access Control) ────────────────────────────────────────

export type PermissionAction = 'CREATE' | 'READ' | 'UPDATE' | 'DELETE' | 'APPROVE' | 'EXPORT' | 'ADMIN';

export type PermissionResource =
  | 'EMPLOYEE' | 'DEPARTMENT' | 'DESIGNATION' | 'BRANCH'
  | 'ATTENDANCE' | 'LEAVE' | 'PAYROLL' | 'PAYSLIP'
  | 'ATS' | 'CANDIDATE' | 'OFFER' | 'CAREER_PAGE'
  | 'PERFORMANCE' | 'REVIEW' | 'PIP' | 'GOAL'
  | 'POLICY' | 'AUDIT_LOG' | 'GRIEVANCE' | 'ASSET'
  | 'EXPENSE' | 'TRAINING' | 'PROJECT' | 'TIMESHEET'
  | 'APPROVAL' | 'NOTIFICATION' | 'REPORT' | 'SETTINGS';

export interface Permission {
  resource: PermissionResource;
  actions: PermissionAction[];
  scope: 'OWN' | 'DEPARTMENT' | 'BRANCH' | 'ALL'; // Data visibility scope
}

export interface Role {
  id: string;
  name: string;                  // e.g. 'SUPER_ADMIN', 'HR_MANAGER', 'MANAGER', 'EMPLOYEE'
  displayName: string;
  description: string;
  permissions: Permission[];
  isSystem: boolean;             // System roles can't be deleted
  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface UserRole {
  id: string;
  userId: string;                // FK to HrmsEmployee.id or auth UID
  roleId: string;
  assignedBy: string;
  assignedAt: Date | string | number;
  expiresAt?: Date | string | number; // Temporary role elevation
}

export enum EmploymentType {
  FULL_TIME = 'FULL_TIME',
  PART_TIME = 'PART_TIME',
  CONTRACT = 'CONTRACT',
  INTERN = 'INTERN',
  FREELANCE = 'FREELANCE',
  PROBATION = 'PROBATION'
}

export enum Gender {
  MALE = 'MALE',
  FEMALE = 'FEMALE',
  NON_BINARY = 'NON_BINARY',
  PREFER_NOT_TO_SAY = 'PREFER_NOT_TO_SAY'
}

export enum MaritalStatus {
  SINGLE = 'SINGLE',
  MARRIED = 'MARRIED',
  DIVORCED = 'DIVORCED',
  WIDOWED = 'WIDOWED'
}

export enum BloodGroup {
  A_POS = 'A+', A_NEG = 'A-', B_POS = 'B+', B_NEG = 'B-',
  AB_POS = 'AB+', AB_NEG = 'AB-', O_POS = 'O+', O_NEG = 'O-'
}

export enum EmployeeStatus {
  ACTIVE = 'ACTIVE', ON_LEAVE = 'ON_LEAVE', SUSPENDED = 'SUSPENDED',
  TERMINATED = 'TERMINATED', RESIGNED = 'RESIGNED', RETIRED = 'RETIRED'
}

export interface Address {
  addressLine1: string; addressLine2?: string; city: string; state: string; country: string; zipCode: string;
}

export interface EmergencyContact {
  name: string; relationship: string; phoneNumber: string; alternatePhoneNumber?: string; email?: string; address?: Address;
}

export interface BankDetails {
  accountName: string; accountNumber: string; bankName: string; branchName: string;
  ifscCode: string; swiftCode?: string; routingNumber?: string; accountType: 'SAVINGS' | 'CURRENT' | 'SALARY';
}

export interface Document {
  documentId: string; type: 'ID_PROOF' | 'ADDRESS_PROOF' | 'EDUCATION' | 'EXPERIENCE' | 'CERTIFICATION' | 'OTHER';
  name: string; fileUrl: string; isVerified: boolean; verifiedBy?: string; verifiedAt?: Date | string | number; expiryDate?: Date | string | number;
}

export interface Education {
  institution: string; degree: string; fieldOfStudy: string; startDate: Date | string | number; endDate: Date | string | number; grade?: string;
}

export interface PastExperience {
  companyName: string; designation: string; startDate: Date | string | number; endDate: Date | string | number; reasonForLeaving?: string; referenceContact?: string;
}

export interface HrmsEmployee {
  id: string; employeeCode: string;
  personalInfo: {
    firstName: string; middleName?: string; lastName: string; preferredName?: string; dateOfBirth: Date | string | number;
    gender: Gender; bloodGroup: BloodGroup; maritalStatus: MaritalStatus; nationality: string;
    primaryEmail: string; secondaryEmail?: string; primaryPhone: string; secondaryPhone?: string;
    currentAddress: Address; permanentAddress: Address; isSameAsPermanent: boolean;
  };
  profilePhotoUrl?: string;
  employmentInfo: {
    status: EmployeeStatus; type: EmploymentType; dateOfJoining: Date | string | number; probationEndDate?: Date | string | number;
    confirmationDate?: Date | string | number; noticePeriodDays: number; departmentId: string; designationId: string; branchId: string;
    managerId?: string; shiftId?: string; leavePolicyId?: string; expensePolicyId?: string; workEmail: string; workPhone?: string;
  };
  skills: string[];
  identification: {
    nationalId?: string; taxId?: string; passportNumber?: string; drivingLicense?: string; providentFundNumber?: string; esiNumber?: string;
  };
  emergencyContacts: EmergencyContact[]; bankDetails: BankDetails; documents: Document[]; education: Education[]; pastExperience: PastExperience[];
  createdAt: Date | string | number; updatedAt: Date | string | number; createdBy: string; updatedBy: string;
}

export interface Department {
  id: string; code: string; name: string; description?: string; headOfDepartmentId?: string; parentDepartmentId?: string; costCenterId?: string; isActive: boolean;
  createdAt: Date | string | number; updatedAt: Date | string | number;
}

export interface Designation {
  id: string; code: string; title: string; description?: string; level: number; departmentId?: string; isActive: boolean;
  createdAt: Date | string | number; updatedAt: Date | string | number;
}

export interface Branch {
  id: string; code: string; name: string; address: Address; timezone: string; contactEmail: string; contactPhone: string; managerId?: string; isActive: boolean;
  createdAt: Date | string | number; updatedAt: Date | string | number;
}

export enum HistoryAction { PROMOTION = 'PROMOTION', TRANSFER = 'TRANSFER', DEMOTION = 'DEMOTION', SALARY_REVISION = 'SALARY_REVISION', TERMINATION = 'TERMINATION', RESIGNATION = 'RESIGNATION', ROLE_CHANGE = 'ROLE_CHANGE' }

export interface EmploymentHistory {
  id: string; employeeId: string; action: HistoryAction; effectiveDate: Date | string | number;
  previousDepartmentId?: string; previousDesignationId?: string; previousBranchId?: string; previousManagerId?: string; previousSalary?: number;
  newDepartmentId?: string; newDesignationId?: string; newBranchId?: string; newManagerId?: string; newSalary?: number;
  reason: string; comments?: string; approvedBy: string; createdAt: Date | string | number;
}
```

## Component Hierarchy
- `CoreDirectoryLayout`: Main layout with sidebar navigation.
- `EmployeeDirectoryView`: List/Grid view of employees with advanced search & filters.
- `EmployeeProfilePage`: Detailed multi-tab view (Personal, Employment, Bank, Documents, History).
- `EmployeeForm`: Multi-step wizard for adding/editing employees.
- `OrganizationChart`: Visual tree of the organizational hierarchy.
- `DepartmentManagement`: CRUD for departments.
- `DesignationManagement`: CRUD for designations.
- `RoleManagement`: RBAC configuration interface.
- `BulkImportExport`: Drag-and-drop CSV upload and export options.

## Business Logic
1.  **RBAC & Permissions**:
    -   Permissions define `resource`, `actions`, and `scope`.
    -   `Scope` logic: `OWN` restricts to the user's data; `DEPARTMENT` restricts to the user's department; `BRANCH` restricts to the user's branch; `ALL` allows global access.
    -   Role caching is required for fast authorization checks.
2.  **Employee Management**:
    -   Multi-step onboarding: Personal -> Employment -> Bank -> Docs.
    -   Automatically populate `permanentAddress` if `isSameAsPermanent` is checked.
    -   Indian Statutory compliance: Require UAN, PAN (taxId), and Aadhar (nationalId) depending on employment type and salary.
    -   `IFSC` code format validation (4 letters, 0, 6 alphanumeric).
3.  **Org Chart**:
    -   Recursive tree generation based on `managerId`.
    -   Handle circular references gracefully (detect and throw error on save).
4.  **Bulk Operations**:
    -   CSV template download.
    -   Client-side validation before server upload.
    -   Batch processing on backend to avoid timeouts (queue based if > 1000 records).

## Edge Cases
-   Manager loop in Org Chart (A reports to B, B reports to C, C reports to A).
-   Concurrent edits on the same employee profile.
-   Date validation: `dateOfJoining` cannot be in the future (unless explicitly configured), `probationEndDate` must be after `dateOfJoining`.
-   Updating `managerId` must log an entry in `EmploymentHistory`.

## Testing Requirements
-   **Unit Tests**:
    -   Verify RBAC scope resolution.
    -   Validate IFSC code regex pattern.
-   **Integration Tests**:
    -   Create Employee -> Assign Manager -> Check Org Chart.
    -   Bulk import 500 rows, verify partial failure handling.
-   **End-to-End Tests**:
    -   Login as HR -> Go to Directory -> Add New Employee -> Fill all steps -> Save -> Search and find new employee.

## Security & Accessibility
-   PII Data (Bank accounts, National IDs) must be encrypted at rest.
-   File uploads (Documents) must have strict MIME type checking and virus scanning before storage in S3/Blob storage.
-   All forms must be fully keyboard navigable and screen-reader friendly (ARIA labels).

## Expected Output
Generate the necessary API routes, service layer logic, frontend components, and state management hooks to implement this module fully based on the provided parameters.
