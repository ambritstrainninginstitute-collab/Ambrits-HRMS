// Who may open which HRMS module.
// Super admin = today's admin (role 'admin', owner emails): everything, no list.
// Section access = users/{uid}.moduleAccess (module keys), set only by a super admin, on a separate login (role 'restricted_admin', not staff) or on an employee's own login.
// firestore.rules / storage.rules / functions-alerts enforce the same list; this file only decides what the screen shows.
// Do NOT reuse role 'admin' or 'manager' for these logins: rules give 'admin' everything and 'manager' already means team lead.

export const ROLE_RESTRICTED = 'restricted_admin';

// Same keys as the sidebar (NAV_SECTIONS in HrmsAdminPortal).
export const MODULES = [
  { key: 'dashboard', label: 'Executive Dashboard' }, { key: 'hrdashboard', label: 'HR Dashboard' },
  { key: 'attendance', label: 'Attendance & Time' }, { key: 'shifts', label: 'Shift & Work Schedule' }, { key: 'leave', label: 'Leave Management' },
  { key: 'employees', label: 'Employee Management' }, { key: 'organization', label: 'Organization' },
  { key: 'payroll', label: 'Payroll Management' }, { key: 'expenses', label: 'Expense Claims' }, { key: 'recruitment', label: 'Recruitment / ATS' },
  { key: 'onboarding', label: 'Onboarding' }, { key: 'offboarding', label: 'Exit / Offboarding' },
  { key: 'documents', label: 'Employee Documents' }, { key: 'letters', label: 'HR Letters' }, { key: 'helpdesk', label: 'HR Helpdesk' },
  { key: 'assets', label: 'Institute Assets' }, { key: 'reports', label: 'HR Reports' }, { key: 'settings', label: 'Policy Rules & Settings' },
];

export const PRESETS = {
  manager: { label: 'Manager (hiring only)', modules: ['recruitment'] },
  admin: { label: 'Admin (choose sections)', modules: [] },
};

const KNOWN = new Set(MODULES.map((m) => m.key));

/**
 * null = no section list applies (super admin is decided by the caller; an ordinary employee just has their portal).
 * Otherwise the Set of sections this login may open. A separate login with an empty list opens nothing;
 * an employee keeps their portal and gets the sections on top.
 */
export function accessFor(profile) {
  const list = Array.isArray(profile?.moduleAccess) ? profile.moduleAccess : [];
  const known = list.filter((k) => KNOWN.has(k));
  if (profile?.role === ROLE_RESTRICTED) return new Set(known);
  return known.length > 0 ? new Set(known) : null;
}

/** access is accessFor()'s result. */
export const canOpen = (access, key) => !access || access.has(key);
export const canOpenAny = (access, keys) => !access || keys.some((k) => access.has(k));
// These screens total up other sections' data, so a login with one of them reads those sections too.
export const SUMMARIES = ['dashboard', 'hrdashboard', 'reports'];
const PAYROLL_SCREENS = new Set(['payroll', ...SUMMARIES]);
// Payroll rows read a whole cycle of everyone's attendance, so they load on the first screen that shows them; opening Payroll itself re-reads.
export const loadsPayroll = (access, tab, loaded) => PAYROLL_SCREENS.has(tab) && canOpenAny(access, ['payroll', ...SUMMARIES]) && (tab === 'payroll' || !loaded);
// Sections that show staff: all but hiring. Rules: canSeeStaff().
export const seesStaff = (access) => !access || [...access].some((k) => k !== 'recruitment');

export const OWNER_EMAILS = ['ambritstraininghub@gmail.com', 'ambritstrainninginstitute@gmail.com'];

/**
 * Matches functions-alerts/aims.js assertPayrollAdmin:
 * Owner email OR users/<uid>.role === 'admin' OR moduleAccess includes one of
 * ['payroll', 'dashboard', 'hrdashboard', 'reports'].
 */
export function canReadAims(profile) {
  if (!profile) return false;
  const email = String(profile.email || '').toLowerCase().trim();
  if (OWNER_EMAILS.includes(email)) return true;
  if (profile.role === 'admin') return true;
  const list = Array.isArray(profile.moduleAccess) ? profile.moduleAccess : [];
  return list.some((m) => ['payroll', ...SUMMARIES].includes(m));
}

/** First module a restricted login can open, in sidebar order; null when none. */
export const firstOpenable = (access) => (access ? MODULES.find((m) => access.has(m.key))?.key ?? null : 'dashboard');
