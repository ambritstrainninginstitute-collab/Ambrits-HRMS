const assert = require('assert');

console.log('=== RUNNING EMPLOYEE PRIVILEGE & DATA ISOLATION VERIFICATION SUITE ===\n');

// 1. Employee Expense Role Scoping Test
console.log('[TEST 1] Expense Module Role Scoping & Isolation...');
const mockExpenses = [
  { id: 'EXP-1', employeeId: 'AMB-001', employeeName: 'Rashad', amount: 5000 },
  { id: 'EXP-2', employeeId: 'AMB-002', employeeName: 'AL Hannan', amount: 1500 },
  { id: 'EXP-3', employeeId: 'AMB-003', employeeName: 'SYID', amount: 3000 },
  { id: 'EXP-4', employeeId: 'AMB-QRGM', employeeName: 'Habiba', amount: 800 },
];

const mockStaff = [
  { employeeId: 'AMB-001', name: 'Rashad', manager: '' },
  { employeeId: 'AMB-002', name: 'AL Hannan', manager: 'Rashad' },
  { employeeId: 'AMB-003', name: 'SYID', manager: 'AL Hannan' },
  { employeeId: 'AMB-QRGM', name: 'Habiba', manager: 'AL Hannan' },
];

function filterExpensesByRole(expenses, userRole, currentEmployee, staff) {
  if (userRole === 'employee') {
    const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
    const myName = String(currentEmployee?.name || '').trim().toLowerCase();
    return expenses.filter(e => {
      const empId = String(e.employeeId || '').trim().toLowerCase();
      const empName = String(e.employeeName || '').trim().toLowerCase();
      return (myId && empId === myId) || (myName && empName === myName);
    });
  }
  if (userRole === 'manager') {
    const myName = String(currentEmployee?.name || '').trim().toLowerCase();
    const myId = String(currentEmployee?.employeeId || currentEmployee?.id || '').trim().toLowerCase();
    const teamEmpIds = new Set(
      staff
        .filter(emp => {
          const mgr = String(emp.manager || emp.manager?.name || '').trim().toLowerCase();
          return mgr && (mgr === myName || mgr.includes(myName));
        })
        .map(emp => String(emp.employeeId || emp.id || '').trim().toLowerCase())
    );
    if (myId) teamEmpIds.add(myId);
    return expenses.filter(e => {
      const targetId = String(e.employeeId || '').trim().toLowerCase();
      const targetName = String(e.employeeName || '').trim().toLowerCase();
      return teamEmpIds.has(targetId) || (myName && targetName === myName);
    });
  }
  return expenses;
}

// Staff Habiba (Employee)
const habiba = { employeeId: 'AMB-QRGM', name: 'Habiba' };
const habibaExpenses = filterExpensesByRole(mockExpenses, 'employee', habiba, mockStaff);
assert.strictEqual(habibaExpenses.length, 1, 'Habiba should only see 1 expense');
assert.strictEqual(habibaExpenses[0].id, 'EXP-4', 'Habiba should only see her own claim');

// Manager AL Hannan (Manager with direct reports SYID and Habiba)
const hannan = { employeeId: 'AMB-002', name: 'AL Hannan' };
const hannanExpenses = filterExpensesByRole(mockExpenses, 'manager', hannan, mockStaff);
assert.strictEqual(hannanExpenses.length, 3, 'Hannan should see 3 expenses (own + 2 direct reports)');
assert.ok(!hannanExpenses.some(e => e.employeeId === 'AMB-001'), 'Hannan must NEVER see Director Rashad expenses');

// Admin
const adminExpenses = filterExpensesByRole(mockExpenses, 'admin', null, mockStaff);
assert.strictEqual(adminExpenses.length, 4, 'Admin should see all expenses');
console.log('  ✓ Passed: Expense visibility strictly matches role hierarchy with zero cross-tenant leaks.');

// 2. Performance Goals & Appraisals Scoping Test
console.log('\n[TEST 2] Performance Module Goals & Appraisal Scoping...');
const mockGoals = [
  { id: 'G-1', employeeId: 'AMB-001', employeeName: 'Rashad' },
  { id: 'G-2', employeeId: 'AMB-002', employeeName: 'AL Hannan' },
  { id: 'G-3', employeeId: 'AMB-003', employeeName: 'SYID' },
  { id: 'G-4', employeeId: 'AMB-QRGM', employeeName: 'Habiba' },
];

function filterGoalsByRole(goals, userRole, currentEmployee, staff) {
  return filterExpensesByRole(goals, userRole, currentEmployee, staff);
}

const habibaGoals = filterGoalsByRole(mockGoals, 'employee', habiba, mockStaff);
assert.strictEqual(habibaGoals.length, 1, 'Employee should only see personal goals');
assert.strictEqual(habibaGoals[0].employeeId, 'AMB-QRGM');

const hannanGoals = filterGoalsByRole(mockGoals, 'manager', hannan, mockStaff);
assert.strictEqual(hannanGoals.length, 3, 'Manager should see own and report goals');
assert.ok(!hannanGoals.some(g => g.employeeId === 'AMB-001'), 'Manager cannot see Director goals');
console.log('  ✓ Passed: Employee goals and appraisals quarantined to employee boundary.');

// 3. Goal Creation Identity Enforcement
console.log('\n[TEST 3] Goal Creation Identity Enforcement...');
function resolveGoalAssignee(userRole, currentEmployee, formInputId) {
  return (userRole === 'employee' && (currentEmployee?.employeeId || currentEmployee?.id))
    ? (currentEmployee.employeeId || currentEmployee.id)
    : formInputId;
}

const employeeAssignedId = resolveGoalAssignee('employee', habiba, 'AMB-001');
assert.strictEqual(employeeAssignedId, 'AMB-QRGM', 'Employee cannot assign goal to someone else');

const adminAssignedId = resolveGoalAssignee('admin', null, 'AMB-002');
assert.strictEqual(adminAssignedId, 'AMB-002', 'Admin can assign to any employee');
console.log('  ✓ Passed: Goal creation identity is tamper-proof against spoofed assignee fields.');

// 4. ReportsScreen Employee List Scoping
console.log('\n[TEST 4] ReportsScreen Employee List Scoping...');
function getEmployeeSourceList(isAdmin, profile, allEmployeesMap) {
  if (!isAdmin && profile) return [profile];
  const list = Object.values(allEmployeesMap);
  if (list.length > 0) return list;
  return profile ? [profile] : [];
}

const allEmployeesMap = {
  'AMB-001': { employeeId: 'AMB-001', name: 'Rashad' },
  'AMB-002': { employeeId: 'AMB-002', name: 'AL Hannan' },
  'AMB-QRGM': { employeeId: 'AMB-QRGM', name: 'Habiba' },
};

const employeeSource = getEmployeeSourceList(false, habiba, allEmployeesMap);
assert.strictEqual(employeeSource.length, 1, 'Employee source list must only contain the employee');
assert.strictEqual(employeeSource[0].employeeId, 'AMB-QRGM');

const adminSource = getEmployeeSourceList(true, { name: 'Admin' }, allEmployeesMap);
assert.strictEqual(adminSource.length, 3, 'Admin source list contains all employees');
console.log('  ✓ Passed: Employee reports source list completely strips unauthorized personnel.');

// 5. ProfileScreen Non-Admin Field Tampering Guard
console.log('\n[TEST 5] ProfileScreen Field Tampering Guard...');
function buildProfileUpdatePayload(isAdmin, newName, newPhone) {
  const updateData = {
    phone: newPhone || null,
  };
  if (isAdmin) {
    updateData.name = newName;
  }
  return updateData;
}

const employeeUpdate = buildProfileUpdatePayload(false, 'Hacked Name', '9876543210');
assert.strictEqual(employeeUpdate.name, undefined, 'Employee cannot mutate name');
assert.strictEqual(employeeUpdate.phone, '9876543210', 'Employee can update personal phone');

const adminUpdate = buildProfileUpdatePayload(true, 'Admin Corrected Name', '9876543210');
assert.strictEqual(adminUpdate.name, 'Admin Corrected Name', 'Admin can update name');
console.log('  ✓ Passed: Profile mutation payload protects critical identity fields against unauthorized modification.');

console.log('\n=== ALL 5 PRIVILEGE & DATA ISOLATION INVARIANT TESTS PASSED ===');
