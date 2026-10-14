/**
 * Abstract Adapters
 * Interfaces to wrap existing systems and provide a generic implementation blueprint.
 */

export interface BaseEntity {
  id: string;
  [key: string]: any;
}

export interface QueryOptions {
  filter?: Record<string, any>;
  sort?: { field: string; order: 'asc' | 'desc' };
  limit?: number;
  offset?: number;
}

/** Generic Database Adapter (abstracts Firebase/Supabase/SQL) */
export interface IDatabase<T extends BaseEntity> {
  get(id: string): Promise<T | null>;
  list(options?: QueryOptions): Promise<T[]>;
  create(data: Omit<T, 'id'>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
  query(field: keyof T, operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in', value: any): Promise<T[]>;
}

/** Generic Auth Adapter */
export interface UserSession {
  uid: string;
  email: string;
  role: string;
  token: string;
}

export interface IAuthProvider {
  login(email: string, password?: string): Promise<UserSession>;
  logout(): Promise<void>;
  getCurrentUser(): Promise<UserSession | null>;
  resetPassword(email: string): Promise<void>;
  verifyToken(token: string): Promise<boolean>;
}

/** Generic Storage Adapter */
export interface IStorageProvider {
  upload(path: string, file: File | Blob | Buffer, metadata?: Record<string, any>): Promise<string>; // Returns URL
  download(path: string): Promise<Blob | Buffer>;
  delete(path: string): Promise<boolean>;
  getUrl(path: string): Promise<string>;
}

/** Generic Notification Adapter */
export interface INotificationPayload {
  title: string;
  body: string;
  data?: Record<string, string>;
}

export interface INotificationProvider {
  send(userId: string, payload: INotificationPayload): Promise<boolean>;
  sendBulk(userIds: string[], payload: INotificationPayload): Promise<boolean>;
  sendEmail(to: string, subject: string, htmlBody: string): Promise<boolean>;
  sendSms(phoneNumber: string, message: string): Promise<boolean>;
  schedule(userId: string, payload: INotificationPayload, time: Date | number): Promise<string>; // Returns Job ID
}

/** 
 * Wrappers for EXISTING AIMS & Attendance App modules.
 * These interfaces ensure new modules interact with old modules abstractly.
 * 
 * PATTERN FOR ALL 16 MODULES:
 * Each module should have its own repository extending IDatabase<T>.
 * Example: ILeaveRepository extends IDatabase<LeaveRequest>
 * Domain-specific methods are added to each repository interface.
 * The generic IDatabase<T> handles standard CRUD.
 * 
 * Modules requiring domain-specific adapters:
 * - Core Directory → ICoreDirectoryAdapter (below)
 * - Attendance → ITimeAttendanceAdapter (below)
 * - Expenses → IExpenseAdapter (below)
 * - Leave, Exit, Payroll, ATS, Career Portal, Performance,
 *   Governance, Training, Approvals, Notifications, ESS,
 *   Project, Timesheet → Use IDatabase<T> with their schema types
 */

/** Wraps existing AIMS Staff Directory */
export interface ICoreDirectoryAdapter {
  /** @returns HrmsEmployee from core_directory.schema.ts */
  getEmployeeProfile(employeeId: string): Promise<import('./core_directory.schema').HrmsEmployee | null>;
  updateEmployeeProfile(employeeId: string, data: Partial<import('./core_directory.schema').HrmsEmployee>): Promise<void>;
  listActiveEmployees(): Promise<import('./core_directory.schema').HrmsEmployee[]>;
  getDepartmentHierarchy(): Promise<import('./core_directory.schema').Department[]>;
  syncWithPayroll(employeeId: string): Promise<void>;
}

/** Wraps existing Attendance App (React Native + Firebase) */
export interface AttendanceRecord {
  date: string;
  clockInTime: string;
  clockOutTime?: string;
  status: 'PRESENT' | 'ABSENT' | 'HALF_DAY' | 'ON_LEAVE' | 'HOLIDAY';
  totalHours: number;
}

export interface ITimeAttendanceAdapter {
  getDailyAttendance(employeeId: string, date: string): Promise<AttendanceRecord | null>;
  getMonthlyAttendanceSummary(employeeId: string, month: string): Promise<{
    totalPresent: number;
    totalAbsent: number;
    totalLeaves: number;
    totalHalfDays: number;
  }>;
  getLeaveBalance(employeeId: string, leaveType: string): Promise<number>;
  applyLeave(employeeId: string, request: any): Promise<void>;
  approveLeave(leaveRequestId: string, managerId: string): Promise<void>;
}

/** Wraps existing AIMS Expenses */
export interface IExpenseAdapter {
  getPendingExpenses(approverId: string): Promise<any[]>;
  approveExpense(expenseId: string, approverId: string): Promise<void>;
  rejectExpense(expenseId: string, approverId: string, reason: string): Promise<void>;
  getEmployeeExpensesByMonth(employeeId: string, month: string): Promise<any[]>;
  syncApprovedExpensesToPayroll(payrollMonth: string): Promise<any[]>;
}
