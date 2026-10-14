/**
 * Governance, Compliance & Core Utilities Schemas
 */

export interface PolicyDocument {
  id: string;
  title: string;
  category: 'CODE_OF_CONDUCT' | 'LEAVE_POLICY' | 'IT_SECURITY' | 'DATA_PRIVACY' | 'POSH' | 'OTHER';
  version: string;
  
  contentHtml?: string;
  documentUrl?: string; // PDF link
  
  effectiveFrom: Date | string | number;
  effectiveTo?: Date | string | number;
  
  applicableToDepartments: string[]; // '*' for all
  applicableToLocations: string[]; // '*' for all
  
  requiresAcknowledgment: boolean;
  acknowledgementDeadlineDays?: number;
  
  status: 'DRAFT' | 'PUBLISHED' | 'ARCHIVED';
  
  createdBy: string;
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface PolicyAcknowledgement {
  id: string;
  policyId: string;
  employeeId: string;
  status: 'PENDING' | 'ACKNOWLEDGED';
  acknowledgedAt?: Date | string | number;
  ipAddress?: string;
}

export interface AuditLog {
  id: string;
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'LOGIN' | 'LOGOUT' | 'EXPORT' | 'APPROVE' | 'REJECT';
  actorId: string; // User ID who performed the action
  actorRole: string;
  
  entityType: 'EMPLOYEE' | 'PAYROLL' | 'LEAVE' | 'ATTENDANCE' | 'EXPENSE' | 'POLICY' | 'SYSTEM';
  entityId: string;
  
  // JSON string or object representation of changes
  diff?: {
    before: Record<string, any>;
    after: Record<string, any>;
  };
  
  ipAddress: string;
  userAgent: string;
  timestamp: Date | string | number;
  description?: string;
}

export interface ComplianceRequirement {
  id: string;
  title: string;
  description: string;
  authority: string; // e.g., 'Labour Law', 'Tax Department'
  frequency: 'MONTHLY' | 'QUARTERLY' | 'ANNUALLY' | 'ONE_TIME';
  dueDateRule: string; // e.g., '15th of next month'
  applicableRegions: string[];
}

export interface ComplianceChecklist {
  id: string;
  requirementId: string; // Links to ComplianceRequirement
  reportingPeriod: string; // e.g., '2023-Q3'
  
  dueDate: Date | string | number;
  completedDate?: Date | string | number;
  
  assignedTo: string; // User ID responsible
  
  status: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'OVERDUE' | 'EXEMPT';
  
  evidenceUrls: string[]; // Uploaded receipts/forms
  notes?: string;
  
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

export interface AssetAssignment {
  id: string;
  employeeId: string;
  assetId: string; // Refers to Inventory/Asset DB
  
  assetType: 'LAPTOP' | 'MOBILE' | 'MONITOR' | 'ACCESS_CARD' | 'VEHICLE' | 'OTHER';
  manufacturer: string;
  model: string;
  serialNumber: string;
  
  conditionOnAllocation: 'NEW' | 'GOOD' | 'FAIR' | 'POOR';
  allocatedDate: Date | string | number;
  
  status: 'ASSIGNED' | 'RETURN_REQUESTED' | 'RETURNED' | 'LOST' | 'DAMAGED';
  
  returnedDate?: Date | string | number;
  conditionOnReturn?: 'GOOD' | 'FAIR' | 'POOR' | 'DAMAGED';
  recoveryAmount?: number; // If damaged/lost
  
  notes?: string;
}

export interface GrievanceTicket {
  id: string;
  employeeId: string;
  category: 'HARASSMENT' | 'WORKPLACE_ENVIRONMENT' | 'MANAGER_ISSUE' | 'PAYROLL_ISSUE'
    | 'DISCRIMINATION' | 'POSH' | 'OTHER';
  
  subject: string;
  description: string;
  attachmentsUrls: string[];
  
  isAnonymous: boolean; // If true, employeeId should be masked in UI
  
  assignedToDepartment: string; // HR, Legal, IT
  assignedInvestigatorId?: string;
  
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: 'OPEN' | 'INVESTIGATING' | 'ACTION_TAKEN' | 'CLOSED';
  
  /** POSH-specific fields (Prevention of Sexual Harassment Act) */
  isPoshComplaint: boolean;
  poshDetails?: {
    icCommitteeMembers: string[];    // Internal Complaints Committee member IDs
    icChairpersonId: string;
    complainantGender?: string;
    respondentId?: string;           // Accused employee ID (confidential)
    incidentDate: Date | string | number;
    incidentLocation: string;
    statutoryDeadline: Date | string | number; // 90 days from complaint
    inquiryStartDate?: Date | string | number;
    inquiryEndDate?: Date | string | number;
    inquiryReport?: string;
    actionRecommended?: string;
    isReportedToAuthority: boolean;   // District Officer
    authorityReportDate?: Date | string | number;
  };
  
  resolutionNotes?: string;
  closedAt?: Date | string | number;
  
  createdAt: Date | string | number;
  updatedAt: Date | string | number;
}

// ─── Compliance Authority (Master Data) ──────────────────────────────────────

export interface ComplianceAuthority {
  id: string;
  name: string;                  // e.g. 'EPFO', 'ESIC', 'Income Tax Dept', 'Labour Commissioner'
  jurisdiction: string;          // e.g. 'Central', 'State - Maharashtra'
  applicableActs: string[];      // e.g. ['EPF Act 1952', 'ESI Act 1948']
  filingPortalUrl?: string;
  contactEmail?: string;
  contactPhone?: string;
  isActive: boolean;
}
