# Wrapper Strategy (AIMS & Attendance)

## Concept
Instead of rewriting existing features (Staff Directory, Expenses, Leaves, Shifts), we create **Adapters** in the new HRMS structural layer.

## Architecture
1. **Existing UI (AIMS/Attendance)** remains exactly as is.
2. **HRMS Adapter Layer**: A new TypeScript module intercepts or syncs data from existing Firebase structures.
3. **HRMS Core Engine**: Consumes normalized data from the adapters.

## Interfaces to Define

### `ICoreDirectoryAdapter`
*Reads from AIMS `users` / Attendance `users`.*
```typescript
interface ICoreDirectoryAdapter {
  getEmployee(id: string): HrmsEmployee;
  listActiveEmployees(): HrmsEmployee[];
  onEmployeeTerminated(callback: (id: string) => void): void;
}
```

### `ITimeAttendanceAdapter`
*Reads from Attendance App `attendance_records` & `leave_requests`.*
```typescript
interface ITimeAttendanceAdapter {
  getMonthlyHours(employeeId: string, month: string): number;
  getApprovedLeaves(employeeId: string, month: string): LeaveRecord[];
}
```

### `IExpenseAdapter`
*Reads from AIMS `expenses`.*
```typescript
interface IExpenseAdapter {
  getApprovedReimbursements(employeeId: string, month: string): number;
}
```
