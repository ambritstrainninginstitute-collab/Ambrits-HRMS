// Who may open which HRMS module.
// Super admin = today's admin (role 'admin', owner emails): everything, no list.
// Restricted admin = users/{uid}.role 'restricted_admin' + users/{uid}.moduleAccess (a list of module keys), set only by a super admin.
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

// Modules whose Firestore/Storage rules already honour moduleAccess. A module outside this list is hidden for restricted logins even if
// ticked: the rules would refuse its data anyway. Add a key here only in the same change that adds hasModule('<key>') to the rules.
export const RULES_READY = ['recruitment'];

export const PRESETS = {
  manager: { label: 'Manager (hiring only)', modules: ['recruitment'] },
  admin: { label: 'Admin (choose modules)', modules: [] },
};

const KNOWN = new Set(MODULES.map((m) => m.key));

/** null = everything (super admin); otherwise the Set of module keys this login may open (possibly empty = no access). */
export function accessFor(profile) {
  if (profile?.role !== ROLE_RESTRICTED) return null;
  const list = Array.isArray(profile.moduleAccess) ? profile.moduleAccess : [];
  return new Set(list.filter((k) => KNOWN.has(k) && RULES_READY.includes(k)));
}

/** access is accessFor()'s result. */
export const canOpen = (access, key) => !access || access.has(key);

/** First module a restricted login can open, in sidebar order; null when none. */
export const firstOpenable = (access) => (access ? MODULES.find((m) => access.has(m.key))?.key ?? null : 'dashboard');
