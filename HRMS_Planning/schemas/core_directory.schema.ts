/**
 * Core Directory Schemas
 * Represents foundational HRMS data structures.
 */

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
  A_POS = 'A+',
  A_NEG = 'A-',
  B_POS = 'B+',
  B_NEG = 'B-',
  AB_POS = 'AB+',
  AB_NEG = 'AB-',
  O_POS = 'O+',
  O_NEG = 'O-'
}

export enum EmployeeStatus {
  ACTIVE = 'ACTIVE',
  ON_LEAVE = 'ON_LEAVE',
  SUSPENDED = 'SUSPENDED',
  TERMINATED = 'TERMINATED',
  RESIGNED = 'RESIGNED',
  RETIRED = 'RETIRED'
}

export interface Address {
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  country: string;
  zipCode: string;
}

export interface EmergencyContact {
  name: string;
  relationship: string;
  phoneNumber: string;
  alternatePhoneNumber?: string;
  email?: string;
  address?: Address;
}

export interface BankDetails {
  accountName: string;
  accountNumber: string;
  bankName: string;
  branchName: string;
  ifscCode: string; // Indian specific, generic equivalent is swift/routing
  swiftCode?: string;
  routingNumber?: string;
  accountType: 'SAVINGS' | 'CURRENT' | 'SALARY';
}

export interface Document {
  documentId: string;
  type: 'ID_PROOF' | 'ADDRESS_PROOF' | 'EDUCATION' | 'EXPERIENCE' | 'CERTIFICATION' | 'OTHER';
  name: string;
  fileUrl: string;
  isVerified: boolean;
  verifiedBy?: string;
  verifiedAt?: Date | string | number;
  expiryDate?: Date | string | number;
}

export interface Education {
  institution: string;
  degree: string;
  fieldOfStudy: string;
  startDate: Date | string | number;
  endDate: Date | string | number;
  grade?: string;
}

export interface PastExperience {
  companyName: string;
  designation: string;
  startDate: Date | string | number;
  endDate: Date | string | number;
  reasonForLeaving?: string;
  referenceContact?: string;
}

/**
 * Exhaustive Employee Profile
 */
export interface HrmsEmployee {
  /** Unique Identifier */
  id: string;
  
  /** System generated employee code */
  employeeCode: string;
  
  /** Personal Information */
  personalInfo: {
    firstName: string;
    middleName?: string;
    lastName: string;
    preferredName?: string;
    dateOfBirth: Date | string | number;
    gender: Gender;
    bloodGroup: BloodGroup;
    maritalStatus: MaritalStatus;
    nationality: string;
    primaryEmail: string;
    secondaryEmail?: string;
    primaryPhone: string;
    secondaryPhone?: string;
    currentAddress: Address;
    permanentAddress: Address;
    isSameAsPermanent: boolean;
  };
  
  /** Profile Photo */
  profilePhotoUrl?: string;

  /** Employment Information */
  employmentInfo: {
    status: EmployeeStatus;
    type: EmploymentType;
    dateOfJoining: Date | string | number;
    probationEndDate?: Date | string | number;
    confirmationDate?: Date | string | number;
    noticePeriodDays: number;
    departmentId: string;
    designationId: string;
    branchId: string;
    managerId?: string; // Reports to
    shiftId?: string;
    leavePolicyId?: string;       // FK to LeavePolicy
    expensePolicyId?: string;     // FK to ExpensePolicy
    workEmail: string;
    workPhone?: string;
  };

  /** Skills (cross-ref with training.schema.ts SkillMatrix) */
  skills: string[];               // Skill IDs from SkillDefinition

  /** Identification Numbers (Generic + Indian specific) */
  identification: {
    nationalId?: string; // Aadhar/SSN
    taxId?: string; // PAN
    passportNumber?: string;
    drivingLicense?: string;
    providentFundNumber?: string; // UAN
    esiNumber?: string; // ESIC
  };
  
  emergencyContacts: EmergencyContact[];
  bankDetails: BankDetails;
  documents: Document[];
  education: Education[];
  pastExperience: PastExperience[];
  
  /** Audit fields */
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
  createdBy: string;
  updatedBy: string;
}

export interface Department {
  id: string;
  code: string;
  name: string;
  description?: string;
  headOfDepartmentId?: string;
  parentDepartmentId?: string;
  costCenterId?: string;
  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface Designation {
  id: string;
  code: string;
  title: string;
  description?: string;
  level: number; // Hierarchical level
  departmentId?: string; // Specific to department or generic
  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface Branch {
  id: string;
  code: string;
  name: string;
  address: Address;
  timezone: string;
  contactEmail: string;
  contactPhone: string;
  managerId?: string;
  isActive: boolean;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export enum HistoryAction {
  PROMOTION = 'PROMOTION',
  TRANSFER = 'TRANSFER',
  DEMOTION = 'DEMOTION',
  SALARY_REVISION = 'SALARY_REVISION',
  TERMINATION = 'TERMINATION',
  RESIGNATION = 'RESIGNATION',
  ROLE_CHANGE = 'ROLE_CHANGE'
}

export interface EmploymentHistory {
  id: string;
  employeeId: string;
  action: HistoryAction;
  effectiveDate: Date | string | number;
  
  /** Previous State */
  previousDepartmentId?: string;
  previousDesignationId?: string;
  previousBranchId?: string;
  previousManagerId?: string;
  previousSalary?: number;
  
  /** New State */
  newDepartmentId?: string;
  newDesignationId?: string;
  newBranchId?: string;
  newManagerId?: string;
  newSalary?: number;
  
  reason: string;
  comments?: string;
  approvedBy: string;
  createdAt: Date | string | number;
}
