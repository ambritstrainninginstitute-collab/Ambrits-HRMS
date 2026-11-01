import { isExcludedAccount, isInactiveEmployee, isOwnerAccount, OWNER } from '../../services/hrmsAccountUtils';

// Who reports to whom, in one place: the chart, the Settings editor and the employee profile all read it from here.
// Stored on the employee: reportsTo = the manager's employeeId, empty = reports to the Director. The old free-text
// `manager` is kept in step because other screens read it, and is only read here while reportsTo is still empty.

const norm = (v) => String(v ?? '').trim().toLowerCase();

export const idOf = (e) => String(e?.employeeId || e?.id || '').trim();

// Select value for someone HR still has to place: picking the Director must count as a change for them too.
export const NOT_SET = '__not_set__';

export const LOOP_MESSAGE = 'That would create a reporting loop: the chosen manager already reports to this person, directly or through others.';

// Everyone below the Director, one record per person.
export function activeStaff(employees) {
  const seen = new Set();
  return (employees || []).filter((e) => {
    const id = norm(idOf(e));
    if (!id || seen.has(id) || isOwnerAccount(e) || isExcludedAccount(e) || isInactiveEmployee(e)) return false;
    seen.add(id);
    return true;
  });
}

const directorOf = (employees) => {
  const record = (employees || []).find((e) => isOwnerAccount(e));
  return {
    employeeId: idOf(record) || OWNER.employeeId,
    name: record?.name || OWNER.name,
    title: record?.designation || OWNER.designation,
    department: record?.department || OWNER.department,
    avatar: record?.avatar || null,
  };
};

// Each person's stored manager as written, before any loop is cut: links maps a person to their manager ('' = the Director).
function readLinks(employees) {
  const staff = activeStaff(employees);
  const director = directorOf(employees);
  const byId = new Map(staff.map((e) => [norm(idOf(e)), e]));
  const isDirector = (ref) => ref === norm(director.employeeId) || ref === norm(director.name) || isOwnerAccount({ employeeId: ref, name: ref });

  // Exact id or exact full name only. A name fragment ("Rashad Khan", "Hannan") is somebody else, or nobody.
  const resolve = (ref) => {
    if (!ref || isDirector(ref)) return '';
    if (byId.has(ref)) return ref;
    const named = staff.filter((e) => norm(e.name) === ref);
    return named.length === 1 ? norm(idOf(named[0])) : null;
  };

  const links = new Map();
  const problems = new Map();
  staff.forEach((e) => {
    const me = norm(idOf(e));
    const stored = norm(e.reportsTo) ? e.reportsTo : (e.manager?.name ?? e.manager);
    const manager = resolve(norm(stored));
    links.set(me, manager ?? '');
    if (manager === null) problems.set(me, `"${String(stored).trim()}" does not match an active employee`);
  });
  return { staff, director, byId, isDirector, links, problems };
}

/**
 * The reporting tree: { root, unmatched }. The Director is the root and every active employee appears exactly once.
 * unmatched = the people placed under the Director only because their stored manager could not be used, so HR can fix them.
 */
export function buildOrgTree(employees) {
  const { staff, director, links, problems } = readLinks(employees);
  const managerOf = new Map(links);
  const unmatched = [];

  // A loop already in the data is cut at the first of its people in the list; the others then hang below them.
  staff.forEach((e) => {
    const me = norm(idOf(e));
    const seen = new Set();
    let at = managerOf.get(me);
    while (at && at !== me && !seen.has(at)) {
      seen.add(at);
      at = managerOf.get(at);
    }
    if (at === me) managerOf.set(me, '');
    const reason = at === me ? 'is in a reporting loop' : problems.get(me);
    if (reason) unmatched.push({ employeeId: idOf(e), name: e.name, reason });
  });

  const reports = new Map();
  staff.forEach((e) => {
    const manager = managerOf.get(norm(idOf(e)));
    reports.set(manager, [...(reports.get(manager) || []), e]);
  });

  const toNode = (e, depth) => {
    const under = reports.get(norm(idOf(e))) || [];
    return {
      id: `ORG-NODE-${idOf(e)}`,
      employeeId: idOf(e),
      name: e.name,
      title: e.designation || e.role || 'Staff Member',
      // From the structure alone: nobody is a head by name or department.
      tag: under.length === 0 ? 'Employee' : depth === 1 ? 'Department Head' : 'Manager',
      department: e.department || '',
      avatar: e.avatar || null,
      children: under.map((child) => toNode(child, depth + 1)),
    };
  };

  return {
    root: { id: 'ORG-ROOT', ...director, tag: 'CEO / Governing Body', children: (reports.get('') || []).map((e) => toNode(e, 1)) },
    unmatched,
  };
}

// Follows the stored links, not the cut tree: a loop cut only for display is still in the data.
export function wouldCreateCycle(employees, employeeId, newManagerId) {
  const me = norm(employeeId);
  const next = norm(newManagerId);
  if (next && me === next) return true;
  const { links, isDirector } = readLinks(employees);
  if (!next || isDirector(next)) return false;
  if (isDirector(me)) return true; // everyone already ends up under him
  const seen = new Set();
  for (let at = next; at && !seen.has(at); at = links.get(at)) {
    if (at === me) return true;
    seen.add(at);
  }
  return false;
}

// What to write when someone's manager changes: the id the chart reads and the name the other screens read.
export function reportingPatch(employees, newManagerId) {
  const { director, byId } = readLinks(employees);
  const manager = byId.get(norm(newManagerId));
  return manager ? { reportsTo: idOf(manager), manager: manager.name } : { reportsTo: '', manager: director.name };
}

// The "Reports to" select's current value: a manager's id, '' for the Director, NOT_SET when HR still has to choose.
export function reportingValue(employees, employeeId) {
  const me = norm(employeeId);
  if (buildOrgTree(employees).unmatched.some((u) => norm(u.employeeId) === me)) return NOT_SET;
  const { byId, links } = readLinks(employees);
  return idOf(byId.get(links.get(me)));
}

export function reportingOptions(employees, employeeId) {
  const me = norm(employeeId);
  return [
    ...(reportingValue(employees, employeeId) === NOT_SET ? [{ value: NOT_SET, label: 'Choose a manager', disabled: true }] : []),
    { value: '', label: `${directorOf(employees).name} (Director)` },
    ...activeStaff(employees).filter((e) => norm(idOf(e)) !== me).map((e) => ({ value: idOf(e), label: e.name })),
  ];
}
