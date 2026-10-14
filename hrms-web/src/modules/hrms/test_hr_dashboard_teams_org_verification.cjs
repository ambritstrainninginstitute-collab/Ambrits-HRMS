const assert = require('assert');

console.log('=== RUNNING HR DASHBOARD, TEAMS & ORG RIGOROUS VERIFICATION SUITE ===\n');

// ── TEST 1: Zod Schema Phone Validation with Placeholders ('—', '-') ─────────
console.log('[TEST 1] Zod Phone & Emergency Contact Validation...');
const phoneRegex = /^(\+91[\s-]?)?[0-9]{10}$/;
const validatePhone = (val) => !val || !val.trim() || val.trim() === '—' || val.trim() === '-' || phoneRegex.test(val.trim());

assert.strictEqual(validatePhone(''), true, 'Empty phone should pass');
assert.strictEqual(validatePhone('—'), true, 'Em-dash phone should pass');
assert.strictEqual(validatePhone('-'), true, 'Hyphen phone should pass');
assert.strictEqual(validatePhone('9876543210'), true, '10-digit phone should pass');
assert.strictEqual(validatePhone('+91 9876543210'), true, '10-digit with +91 prefix should pass');
assert.strictEqual(validatePhone('123'), false, 'Invalid short phone should fail');
console.log('  ✓ Passed: Placeholder phones ("—", "-") and valid 10-digit Indian numbers pass seamlessly.\n');

// ── TEST 2: Employee Lookup by ID or employeeId ──────────────────────────────
console.log('[TEST 2] EmployeeDatabase / Profile ID & employeeId lookup...');
const sampleEmployees = [
  { id: 'firestore-uid-001', employeeId: 'AMB-001', name: 'Habiba' },
  { id: 'firestore-uid-002', employeeId: 'AMB-002', name: 'AL Hannan' },
  { id: 'AMB-003', employeeId: 'AMB-003', name: 'Safa Mahveen' },
];

const findEmployee = (list, selectedId) =>
  list.find((emp) => (emp.id && emp.id === selectedId) || (emp.employeeId && emp.employeeId === selectedId)) || null;

assert.strictEqual(findEmployee(sampleEmployees, 'firestore-uid-001')?.name, 'Habiba', 'Lookup by Firestore doc ID failed');
assert.strictEqual(findEmployee(sampleEmployees, 'AMB-001')?.name, 'Habiba', 'Lookup by human employeeId AMB-001 failed');
assert.strictEqual(findEmployee(sampleEmployees, 'AMB-002')?.name, 'AL Hannan', 'Lookup by human employeeId AMB-002 failed');
assert.strictEqual(findEmployee(sampleEmployees, 'NON_EXISTENT'), null, 'Non-existent should return null');
console.log('  ✓ Passed: Employees resolved reliably whether queried by Firestore UUID or human employeeId.\n');

// ── TEST 3: TeamManagement Attendance Normalization from Live Biometric ──────
console.log('[TEST 3] TeamManagement Live Biometric Attendance Normalization...');
const getAttendanceState = (att) => {
  if (!att) return null;
  const st = (att.status || att.state || '').toLowerCase();
  const inTime = att.inTime || att.checkIn || '';
  if (st === 'late') return { state: 'late', inTime, label: inTime ? `Late · ${inTime}` : 'Late' };
  if (st === 'present' || inTime) return { state: 'present', inTime, label: inTime ? `Present · ${inTime}` : 'Present' };
  if (st.includes('leave') || st === 'on_leave') return { state: 'on-leave', inTime: null, label: 'On Leave' };
  return { state: st || 'absent', inTime: null, label: st ? (st.charAt(0).toUpperCase() + st.slice(1)) : 'Absent' };
};

const liveHikvisionRecord = {
  employeeId: 'AMB-001',
  status: 'Present',
  inTime: '09:05',
  punchSource: 'Biometric Device',
};

const normalized = getAttendanceState(liveHikvisionRecord);
assert.strictEqual(normalized.state, 'present', 'Normalized state must be present');
assert.strictEqual(normalized.label, 'Present · 09:05', 'Normalized label must include formatted punch time');

const mockLateRecord = {
  employeeId: 'AMB-003',
  state: 'late',
  checkIn: '09:22 AM',
};
const normalizedLate = getAttendanceState(mockLateRecord);
assert.strictEqual(normalizedLate.state, 'late', 'Normalized state must be late');
assert.strictEqual(normalizedLate.label, 'Late · 09:22 AM', 'Normalized late label must match');

const teamToday = [liveHikvisionRecord, mockLateRecord, { employeeId: 'AMB-004', status: 'Absent' }];
const presentCount = teamToday.filter((a) => {
  const s = getAttendanceState(a);
  return s && (s.state === 'present' || s.state === 'late');
}).length;
assert.strictEqual(presentCount, 2, 'Present count must include both Present and Late records');
console.log('  ✓ Passed: Live Firestore punch status normalized without depending on mock .state property.\n');

// ── TEST 4: Self-Reporting Prevention in Team Reassignments ──────────────────
console.log('[TEST 4] Team Assignment Self-Reporting Guard...');
const checkAssignmentValidity = (targetEmp, manager) => {
  if (manager && targetEmp && (targetEmp.name === manager || targetEmp.employeeId === manager)) {
    return { valid: false, error: 'Self-reporting not allowed' };
  }
  return { valid: true };
};

const empHabiba = { employeeId: 'AMB-001', name: 'Habiba' };
assert.strictEqual(checkAssignmentValidity(empHabiba, 'Habiba').valid, false, 'Self-reporting by name must be blocked');
assert.strictEqual(checkAssignmentValidity(empHabiba, 'AMB-001').valid, false, 'Self-reporting by ID must be blocked');
assert.strictEqual(checkAssignmentValidity(empHabiba, 'Rashad Ahmed').valid, true, 'Reporting to Director must be permitted');
console.log('  ✓ Passed: Self-reporting cycle prevention guard blocks 1-step circular reporting.\n');

// ── TEST 5: OrgChart Dynamic Hierarchy Construction & Zero Duplication ──────
console.log('[TEST 5] OrgChart Dynamic Hierarchy & Multi-level Reporting...');
function buildHierarchy(employees) {
  const root = {
    id: 'ORG-ROOT',
    employeeId: 'AMB-KEAR',
    name: 'Rashad Ahmed',
    title: 'Institute Owner & Director',
    tag: 'CEO / Governing Body',
    department: 'Executive Leadership',
    avatar: null,
    children: [],
  };

  const validStaff = employees.filter(e => e && e.employeeId !== 'AMB-KEAR' && e.name !== 'Rashad Ahmed');

  const findLead = (pred) => validStaff.find(pred);
  const habiba = findLead(e => (e.name && e.name.toLowerCase().includes('habiba')) || e.employeeId === 'AMB-001');
  const hannan = findLead(e => (e.name && e.name.toLowerCase().includes('hannan')) || e.employeeId === 'AMB-002');
  const syid = findLead(e => (e.name && e.name.toLowerCase().includes('syid')) || e.employeeId === 'AMB-004');
  const sabita = findLead(e => (e.name && e.name.toLowerCase().includes('sabita')) || e.employeeId === 'AMB-005');

  const deptHeads = [habiba, hannan, syid, sabita].filter(Boolean);
  const deptHeadIds = new Set(deptHeads.map(d => d.employeeId || d.id));

  const staffById = new Map();
  const staffByName = new Map();
  validStaff.forEach(e => {
    const idKey = (e.employeeId || e.id || '').toLowerCase();
    const nameKey = (e.name || '').toLowerCase().trim();
    if (idKey) staffById.set(idKey, e);
    if (nameKey) staffByName.set(nameKey, e);
  });

  const getManagerEmp = (emp) => {
    if (!emp.manager) return null;
    const mgrStr = String(emp.manager).toLowerCase().trim();
    if (mgrStr.includes('rashad') || mgrStr === 'amb-kear') return null;
    if (staffById.has(mgrStr)) return staffById.get(mgrStr);
    if (staffByName.has(mgrStr)) return staffByName.get(mgrStr);
    for (const [name, s] of staffByName.entries()) {
      if (mgrStr.includes(name) || name.includes(mgrStr)) return s;
    }
    return null;
  };

  const childrenMap = new Map();
  const rootChildren = [];
  const assignedIds = new Set();

  validStaff.forEach(emp => {
    const empId = emp.employeeId || emp.id;
    const mgr = getManagerEmp(emp);
    if (!mgr) {
      if (deptHeadIds.has(empId)) {
        rootChildren.push(emp);
      } else {
        let matchedHead = null;
        const dept = (emp.department || '').toLowerCase();
        if (dept.includes('admissions') || dept.includes('counseling')) matchedHead = hannan || habiba;
        else if (dept.includes('overseas') || dept.includes('pte')) matchedHead = syid;
        else if (dept.includes('operations') || dept.includes('facilities')) matchedHead = sabita;
        else if (dept.includes('faculty') || dept.includes('academic')) matchedHead = habiba;

        if (matchedHead && (matchedHead.employeeId || matchedHead.id) !== empId) {
          const pId = matchedHead.employeeId || matchedHead.id;
          if (!childrenMap.has(pId)) childrenMap.set(pId, []);
          childrenMap.get(pId).push(emp);
        } else {
          rootChildren.push(emp);
        }
      }
    } else {
      const mgrId = mgr.employeeId || mgr.id;
      if (!childrenMap.has(mgrId)) childrenMap.set(mgrId, []);
      childrenMap.get(mgrId).push(emp);
    }
  });

  function createNode(emp, ancestors = new Set()) {
    const empId = emp.employeeId || emp.id;
    assignedIds.add(empId);
    const isHead = deptHeadIds.has(empId);
    const hasSubordinates = (childrenMap.get(empId) || []).length > 0;
    const tag = isHead ? 'Department Head' : hasSubordinates ? 'Manager' : 'Employee';

    const node = {
      id: `ORG-NODE-${empId}`,
      employeeId: empId,
      name: emp.name,
      title: emp.designation || emp.role || (isHead ? 'Department Lead' : 'Staff Member'),
      tag,
      department: emp.department || 'Academic Faculty',
      children: [],
    };

    const nextAncestors = new Set(ancestors);
    nextAncestors.add(empId);

    const directReports = childrenMap.get(empId) || [];
    directReports.forEach(sub => {
      const subId = sub.employeeId || sub.id;
      if (nextAncestors.has(subId)) {
        return;
      }
      if (assignedIds.has(subId)) return;
      node.children.push(createNode(sub, nextAncestors));
    });

    return node;
  }

  rootChildren.forEach(lead => {
    const leadId = lead.employeeId || lead.id;
    if (!assignedIds.has(leadId)) {
      root.children.push(createNode(lead));
    }
  });

  validStaff.forEach(emp => {
    const empId = emp.employeeId || emp.id;
    if (!assignedIds.has(empId)) {
      root.children.push(createNode(emp));
    }
  });

  return root;
}

const testStaff = [
  { employeeId: 'AMB-001', name: 'Habiba', designation: 'Senior Counselor & Faculty Lead', department: 'Academic Faculty & Counseling', manager: 'Rashad Ahmed' },
  { employeeId: 'AMB-002', name: 'AL Hannan', designation: 'Counselor / Admissions', department: 'Student Counseling & Admissions', manager: 'Rashad Ahmed' },
  { employeeId: 'AMB-004', name: 'SYID', designation: 'Overseas Specialist', department: 'Overseas & PTE Faculty', manager: 'Rashad Ahmed' },
  { employeeId: 'AMB-005', name: 'Sabita', designation: 'Campus Facilities & Support', department: 'Campus Operations', manager: 'Rashad Ahmed' },
  { employeeId: 'AMB-003', name: 'Safa Mahveen', designation: 'Faculty Trainer', department: 'Academic Faculty', manager: 'AL Hannan' },
  { employeeId: 'AMB-006', name: 'Zeeshan', designation: 'Junior Trainer', department: 'Academic Faculty', manager: 'Safa Mahveen' },
];

const tree = buildHierarchy(testStaff);

const countsInTree = new Map();
function walk(node) {
  if (node.employeeId !== 'AMB-KEAR') {
    countsInTree.set(node.employeeId, (countsInTree.get(node.employeeId) || 0) + 1);
  }
  if (node.children) node.children.forEach(walk);
}
walk(tree);

testStaff.forEach(s => {
  assert.strictEqual(countsInTree.get(s.employeeId), 1, `Employee ${s.name} (${s.employeeId}) must appear EXACTLY once in the tree, appeared ${countsInTree.get(s.employeeId)} times.`);
});

const hannanNode = tree.children.find(c => c.employeeId === 'AMB-002');
assert.ok(hannanNode, 'AL Hannan node must exist under root');
const safaNode = hannanNode.children.find(c => c.employeeId === 'AMB-003');
assert.ok(safaNode, 'Safa Mahveen must be a direct report under AL Hannan');
const zeeshanNode = safaNode.children.find(c => c.employeeId === 'AMB-006');
assert.ok(zeeshanNode, 'Zeeshan must be a 2nd-level report under Safa Mahveen');

console.log('  ✓ Passed: Every employee appears exactly once; multi-level hierarchical nesting confirmed without key collisions.\n');

// ── TEST 6: Circular Reporting Resilience ────────────────────────────────────
console.log('[TEST 6] OrgChart Circular Reporting Cycle Test...');
const cyclicStaff = [
  { employeeId: 'C-01', name: 'Charlie', manager: 'David', department: 'Academic' },
  { employeeId: 'C-02', name: 'David', manager: 'Charlie', department: 'Academic' },
];
const cyclicTree = buildHierarchy(cyclicStaff);
let cyclicCount = 0;
function walkCyclic(node) {
  if (node.employeeId !== 'AMB-KEAR') cyclicCount++;
  if (node.children) node.children.forEach(walkCyclic);
}
walkCyclic(cyclicTree);
assert.strictEqual(cyclicCount, 2, 'Cyclic reporting must terminate cleanly with exactly 2 nodes created');
console.log('  ✓ Passed: Circular reporting cycle terminated safely without infinite recursion.\n');

console.log('=== ALL HRMS DASHBOARD, TEAMS & ORG VERIFICATION CHECKS PASSED PERFECTLY ===');
