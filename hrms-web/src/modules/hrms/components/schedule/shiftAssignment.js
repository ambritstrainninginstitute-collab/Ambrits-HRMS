import { isInactiveEmployee } from '../../services/hrmsAccountUtils';
// Which catalogue shift an employee is on: the one saved on them, else the per-person shift named for them
// (catalogue entries carry `assignedStaff`), else the catalogue's default (general) shift.
const words = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9 ]/g, ' ').split(/\s+/).filter(Boolean);
const sameName = (a, b) => { const x = words(a), y = words(b); return x.length > 0 && y.length > 0 && (x.every((w) => y.includes(w)) || y.every((w) => x.includes(w))); };
export function resolveShiftId(emp, shifts = []) {
  const byId = (id) => id && shifts.some((s) => s.id === id) ? id : null;
  return byId(emp.workSchedule?.shiftId) || byId(emp.shiftId)
    || shifts.find((s) => s.assignedStaff && sameName(s.assignedStaff, emp.name))?.id
    || (shifts.find((s) => s.isDefault) || shifts.find((s) => s.type === 'General'))?.id
    || null;
}
export function deriveAssignments(employees, shifts) {
  return employees.filter((e) => !isInactiveEmployee(e)).map((e, idx) => ({
    id: `ASG-${e.employeeId || idx + 1}`,
    employeeId: e.employeeId,
    name: e.name,
    shiftId: resolveShiftId(e, shifts),
    effectiveFrom: e.joiningDate || '2026-01-01',
  }));
}
