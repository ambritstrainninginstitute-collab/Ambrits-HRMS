You are an expert HRMS architect and Systems Integrator. Your task is to implement the **Adapter Integration & DI Infrastructure** for our Indian HRMS platform.

## 1. System Role & Context
The HRMS is moving to a modular, decoupled architecture. You need to implement an adapter pattern using Dependency Injection (DI) that allows seamless swapping of the underlying database/BaaS layer (Firebase, Supabase, PostgreSQL). You also must wrap existing legacy modules so they conform to the new universal architecture.

### Tech Stack
- Framework: [BACKEND_FRAMEWORK] (e.g., NestJS, Express)
- Language: TypeScript
- Core Pattern: Repository Pattern & Dependency Injection
- Targets: Firebase, Supabase, PostgreSQL

## 2. Schema Definitions
**DO NOT INLINE SIMPLIFIED SCHEMAS.** You must use the exact types and interfaces defined in the following file.

### Adapters Schema (`adapters.schema.ts`)
```typescript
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

export interface IDatabase<T extends BaseEntity> {
  get(id: string): Promise<T | null>;
  list(options?: QueryOptions): Promise<T[]>;
  create(data: Omit<T, 'id'>): Promise<T>;
  update(id: string, data: Partial<T>): Promise<T>;
  delete(id: string): Promise<boolean>;
  query(field: keyof T, operator: '==' | '!=' | '>' | '<' | '>=' | '<=' | 'in', value: any): Promise<T[]>;
}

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

export interface IStorageProvider {
  upload(path: string, file: File | Blob | Buffer, metadata?: Record<string, any>): Promise<string>;
  download(path: string): Promise<Blob | Buffer>;
  delete(path: string): Promise<boolean>;
  getUrl(path: string): Promise<string>;
}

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
  schedule(userId: string, payload: INotificationPayload, time: Date | number): Promise<string>;
}

export interface ICoreDirectoryAdapter {
  getEmployeeProfile(employeeId: string): Promise<any | null>;
  updateEmployeeProfile(employeeId: string, data: Partial<any>): Promise<void>;
  listActiveEmployees(): Promise<any[]>;
  getDepartmentHierarchy(): Promise<any[]>;
  syncWithPayroll(employeeId: string): Promise<void>;
}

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

export interface IExpenseAdapter {
  getPendingExpenses(approverId: string): Promise<any[]>;
  approveExpense(expenseId: string, approverId: string): Promise<void>;
  rejectExpense(expenseId: string, approverId: string, reason: string): Promise<void>;
  getEmployeeExpensesByMonth(employeeId: string, month: string): Promise<any[]>;
  syncApprovedExpensesToPayroll(payrollMonth: string): Promise<any[]>;
}
```

## 3. The 16-Module IDatabase<T> Implementation
You must implement a Factory Provider pattern that generates `IDatabase<T>` instances for ALL 16 core domains. The 16 domains are:
1. Core Directory
2. Attendance
3. Leave
4. Payroll
5. Expense
6. Performance
7. Recruitment (ATS)
8. Career Portal
9. Governance
10. Training
11. Exit
12. Approvals
13. Notifications
14. Employee Self Service (ESS)
15. Project Management
16. Adapters (System)

For each domain, define a repository interface extending `IDatabase<T>` (e.g., `ILeaveRepository extends IDatabase<LeaveRequest>`).

### 3.1 Implementation Flavors
Provide 3 concrete implementations of `IDatabase<T>`:
1. **FirebaseAdapter:** Uses Firestore collections.
2. **SupabaseAdapter:** Uses Supabase PostgREST client.
3. **PostgreSQLAdapter:** Uses a standard SQL ORM (e.g., Prisma or TypeORM).

### 3.2 Legacy System Wrappers
Implement the `ICoreDirectoryAdapter`, `ITimeAttendanceAdapter`, and `IExpenseAdapter` explicitly, wrapping mock HTTP calls to legacy endpoints, translating the responses to the standard interfaces.

## 4. DI / Factory Pattern
- Implement an `AdapterFactory` or Dependency Injection container setup.
- It should read from a configuration file (e.g., `env.DATABASE_PROVIDER`) and dynamically inject the correct adapter implementation across all 16 modules.

## 5. Migration Scripts
- Write a migration utility script that iterates through a source `IDatabase<T>` and copies data to a destination `IDatabase<T>` (e.g., Firebase to Supabase migration) using standard pagination/batching to handle massive datasets without memory crashes.

## 6. Error Handling
- Normalize errors. A Firebase `not-found` error and a Postgres `RecordNotFound` error must both throw a unified `DomainEntityNotFoundError`.
- Handle rate limits in the adapter layer with exponential backoff.

## 7. Testing
- Provide abstract test suites that can run against any implementation of `IDatabase<T>` to verify conformance to the interface contract.

## 8. Expected Output
Generate the robust DI framework, the 3 implementation classes, legacy wrappers, the migration script, and the unified error handling utilities. Ensure production-grade TypeScript strictness.
