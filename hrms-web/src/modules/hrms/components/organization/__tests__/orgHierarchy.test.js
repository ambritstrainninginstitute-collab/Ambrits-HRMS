import { describe, it, expect } from 'vitest';
import {
  buildOrgTree,
  wouldCreateCycle,
  reportingPatch,
  reportingOptions,
  reportingValue,
  NOT_SET,
} from '../orgHierarchy';

const DIRECTOR = {
  id: 'uid-director', employeeId: 'EMP001', name: 'RASSHAD AHMED', designation: 'Managing Director',
  department: 'Head Office', role: 'admin', status: 'Active', avatar: 'rasshad.png',
};
const person = (employeeId, name, extra = {}) => ({
  id: `uid-${employeeId}`, employeeId, name, designation: 'Trainer', department: 'Academic Faculty', role: 'Trainer', status: 'Active', ...extra,
});

// The whole tree as one hand-checkable string: EMP001(A B(C)) = A and B report to the Director, C reports to B.
const shape = (node) => (node.children.length ? `${node.employeeId}(${node.children.map(shape).join(' ')})` : node.employeeId);
const flagged = (result) => result.unmatched.map((u) => u.employeeId);

const asha = person('A', 'Asha');
const bina = person('B', 'Bina');
const cara = person('C', 'Cara');

describe('buildOrgTree: who sits where', () => {
  it.each([
    ['no manager at all: under the Director, nothing to fix', [asha, bina], 'EMP001(A B)', []],
    ['reportsTo: under that manager, any depth', [asha, { ...bina, reportsTo: 'A' }, { ...cara, reportsTo: 'B' }], 'EMP001(A(B(C)))', []],
    ['reportsTo wins over a stale manager text', [asha, cara, { ...bina, reportsTo: 'A', manager: 'Cara' }], 'EMP001(A(B) C)', []],
    ['old manager text: exact full name, any case, trimmed', [asha, { ...bina, manager: '  aSHA ' }], 'EMP001(A(B))', []],
    ['old manager text: exact employeeId', [asha, { ...bina, manager: 'a' }], 'EMP001(A(B))', []],
    ['old manager as { name }, as some records store it', [asha, { ...bina, manager: { name: 'Asha' } }], 'EMP001(A(B))', []],
    ['old text that only contains the name is not a match', [asha, { ...bina, manager: 'Asha (Senior Counselor)' }], 'EMP001(A B)', ['B']],
    ['old text that is only part of the name is not a match', [person('A', 'Asha Khan'), { ...bina, manager: 'Asha' }], 'EMP001(A B)', ['B']],
    ['old text naming two people with that name: no guessing', [asha, person('A2', 'Asha'), { ...bina, manager: 'Asha' }], 'EMP001(A A2 B)', ['B']],
    ['old text with the Director spelt Rashad Ahmed', [{ ...asha, manager: 'Rashad Ahmed' }], 'EMP001(A)', []],
    ['old text with the Director spelt RASSHAD AHMED', [{ ...asha, manager: 'rasshad ahmed' }], 'EMP001(A)', []],
    ['old text with the Director id', [{ ...asha, manager: 'emp001' }], 'EMP001(A)', []],
    ['a different Rashad is not the Director', [{ ...asha, manager: 'Rashad Khan' }], 'EMP001(A)', ['A']],
    ['reportsTo at nobody on file', [{ ...asha, reportsTo: 'GONE' }], 'EMP001(A)', ['A']],
    ['reportsTo at someone who left', [person('X', 'Xena', { status: 'Relieved' }), { ...asha, reportsTo: 'X' }], 'EMP001(A)', ['A']],
    ['old text naming someone who left', [person('X', 'Xena', { status: 'Relieved' }), { ...asha, manager: 'Xena' }], 'EMP001(A)', ['A']],
    ['reportsTo at a hiring-manager login, which is not staff', [person('H', 'Hina', { role: 'restricted_admin' }), { ...asha, reportsTo: 'H' }], 'EMP001(A)', ['A']],
    ['reportsTo at the Director', [{ ...asha, reportsTo: 'EMP001' }], 'EMP001(A)', []],
    ['reportsTo at his second login', [{ ...asha, reportsTo: 'EMP001-ALT' }], 'EMP001(A)', []],
  ])('%s', (_label, staff, wantTree, wantFlagged) => {
    const result = buildOrgTree([DIRECTOR, ...staff]);
    expect(shape(result.root)).toBe(wantTree);
    expect(flagged(result)).toEqual(wantFlagged);
  });

  it('nobody is placed by department or by a hardcoded name', () => {
    const result = buildOrgTree([
      DIRECTOR,
      person('AMB-001', 'Habiba', { department: 'Academic Faculty & Counseling' }),
      person('AMB-002', 'AL Hannan', { department: 'Student Counseling & Admissions' }),
      person('AMB-004', 'SYID', { department: 'Overseas & PTE Faculty' }),
      person('AMB-005', 'Sabita', { department: 'Campus Operations' }),
      person('AMB-009', 'New Hire', { department: 'Student Counseling & Admissions' }),
    ]);
    expect(shape(result.root)).toBe('EMP001(AMB-001 AMB-002 AMB-004 AMB-005 AMB-009)');
    expect(result.unmatched).toEqual([]);
  });
});

describe('buildOrgTree: who is on the chart', () => {
  it.each(['Relieved', 'Separated', 'Resigned', 'Absconded', 'Withdrawn'])('%s staff are left out', (status) => {
    expect(shape(buildOrgTree([DIRECTOR, asha, person('X', 'Xena', { status })]).root)).toBe('EMP001(A)');
  });

  it('someone serving notice stays until the separation date, then goes', () => {
    const staying = person('N', 'Noor', { status: 'Notice Period', separationDate: '2999-01-01' });
    const gone = person('M', 'Mona', { status: 'Notice Period', separationDate: '2000-01-01' });
    expect(shape(buildOrgTree([DIRECTOR, staying, gone]).root)).toBe('EMP001(N)');
  });

  it('a login with role restricted_admin never appears', () => {
    expect(shape(buildOrgTree([DIRECTOR, asha, person('H', 'Hina', { role: 'restricted_admin' })]).root)).toBe('EMP001(A)');
  });

  it("the Director's second login is the same person, not a report", () => {
    const alt = { id: 'uid-alt', employeeId: 'EMP001-ALT', name: 'Rasshad Ahmed', role: 'admin', status: 'Active' };
    expect(shape(buildOrgTree([DIRECTOR, alt, asha]).root)).toBe('EMP001(A)');
  });

  it('one person listed twice appears once', () => {
    expect(shape(buildOrgTree([DIRECTOR, asha, { ...asha }]).root)).toBe('EMP001(A)');
  });

  it("the Director stays the root even if his record names a manager", () => {
    expect(shape(buildOrgTree([{ ...DIRECTOR, reportsTo: 'A' }, { ...asha }]).root)).toBe('EMP001(A)');
  });
});

describe('buildOrgTree: the root', () => {
  it('comes from the real Director record when there is one', () => {
    const { root } = buildOrgTree([asha, DIRECTOR]);
    expect(root).toMatchObject({
      id: 'ORG-ROOT', employeeId: 'EMP001', name: 'RASSHAD AHMED', title: 'Managing Director',
      department: 'Head Office', avatar: 'rasshad.png', tag: 'CEO / Governing Body',
    });
  });

  it('falls back to the known Director, never to a made-up person, when his record is missing', () => {
    const { root } = buildOrgTree([asha]);
    expect(root).toMatchObject({
      id: 'ORG-ROOT', employeeId: 'EMP001', name: 'RASSHAD AHMED', title: 'Director & Founder', department: 'Administration', tag: 'CEO / Governing Body',
    });
    expect(shape(root)).toBe('EMP001(A)');
  });

  it.each([[[]], [undefined], [null]])('an empty list is the Director alone (%j)', (list) => {
    const result = buildOrgTree(list);
    expect(shape(result.root)).toBe('EMP001');
    expect(result.unmatched).toEqual([]);
  });
});

describe('buildOrgTree: the cards', () => {
  const cards = () => {
    const { root } = buildOrgTree([
      DIRECTOR,
      person('A', 'Asha', { designation: 'Lead Counselor', department: 'Admissions', avatar: 'a.png' }),
      person('B', 'Bina', { reportsTo: 'A', designation: '', role: 'Team Lead' }),
      person('C', 'Cara', { reportsTo: 'B' }),
      person('D', 'Dia', { designation: '', role: '', department: '' }),
    ]);
    const [a, d] = root.children;
    const [b] = a.children;
    return { root, a, b, c: b.children[0], d };
  };

  it('tags follow the structure: Director, his direct reports who lead people, other leads, everyone else', () => {
    const { root, a, b, c, d } = cards();
    expect([root.tag, a.tag, b.tag, c.tag, d.tag]).toEqual(['CEO / Governing Body', 'Department Head', 'Manager', 'Employee', 'Employee']);
  });

  it('carry what the chart shows, without inventing a department', () => {
    const { a, b, d } = cards();
    expect(a).toMatchObject({ id: 'ORG-NODE-A', employeeId: 'A', name: 'Asha', title: 'Lead Counselor', department: 'Admissions', avatar: 'a.png' });
    expect(b.title).toBe('Team Lead');
    expect(d).toMatchObject({ title: 'Staff Member', department: '', avatar: null });
  });
});

describe('buildOrgTree: loops already in stored data', () => {
  it.each([
    ['A -> B -> A: first in the list is cut loose', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'A' }], 'EMP001(A(B))', ['A']],
    ['reporting to oneself', [{ ...asha, reportsTo: 'A' }], 'EMP001(A)', ['A']],
    ['A -> B -> C -> A', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'C' }, { ...cara, reportsTo: 'A' }], 'EMP001(A(C(B)))', ['A']],
    ['someone below a loop stays with their manager', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'A' }, { ...cara, reportsTo: 'B' }], 'EMP001(A(B(C)))', ['A']],
    ['a loop in the old manager text', [{ ...asha, manager: 'Bina' }, { ...bina, manager: 'Asha' }], 'EMP001(A(B))', ['A']],
  ])('%s', (_label, staff, wantTree, wantFlagged) => {
    const result = buildOrgTree([DIRECTOR, ...staff]);
    expect(shape(result.root)).toBe(wantTree);
    expect(flagged(result)).toEqual(wantFlagged);
  });

  it('whatever the data says, every active person appears exactly once', () => {
    // Fixed pseudo-random graphs (same every run), so a failure can be reproduced.
    let seed = 7;
    const next = (n) => { seed = (seed * 31 + 11) % 1009; return seed % n; };
    for (let round = 0; round < 200; round += 1) {
      const ids = Array.from({ length: 8 }, (_, i) => `E${i}`);
      const staff = ids.map((id) => person(id, `Name ${id}`, { reportsTo: next(3) === 0 ? '' : ids[next(8)] }));
      const seen = [];
      const walk = (node) => { seen.push(node.employeeId); node.children.forEach(walk); };
      walk(buildOrgTree([DIRECTOR, ...staff]).root);
      expect(seen.sort()).toEqual(['E0', 'E1', 'E2', 'E3', 'E4', 'E5', 'E6', 'E7', 'EMP001']);
    }
  });
});

describe('wouldCreateCycle', () => {
  it.each([
    ['reporting to oneself', [asha], 'A', 'A', true],
    ['A -> B, then B -> A', [{ ...asha, reportsTo: 'B' }, bina], 'B', 'A', true],
    ['A -> B -> C, then C -> A', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'C' }, cara], 'C', 'A', true],
    ['the chain runs through old manager text', [{ ...asha, manager: 'Bina' }, bina], 'B', 'A', true],
    ['ids in another case are the same person', [{ ...asha, reportsTo: 'B' }, bina], 'b', ' a ', true],
    ['the chain runs through a loop already stored', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'A' }, { ...cara, reportsTo: 'A' }], 'B', 'C', true],
    ['someone with no link to them', [asha, bina], 'A', 'B', false],
    ['their own report moving sideways', [{ ...asha, reportsTo: 'C' }, { ...bina, reportsTo: 'C' }, cara], 'A', 'B', false],
    ['back to the Director, as the empty choice', [{ ...asha, reportsTo: 'B' }, bina], 'B', '', false],
    ['back to the Director, by id', [{ ...asha, reportsTo: 'B' }, bina], 'B', 'EMP001', false],
    ['a loop elsewhere does not hang the walk', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'A' }, cara], 'C', 'A', false],
    ['a link to someone who left goes nowhere', [{ ...asha, reportsTo: 'X' }, person('X', 'Xena', { status: 'Relieved', reportsTo: 'B' }), bina], 'B', 'A', false],
    ['the Director reporting to his own staff', [asha], 'EMP001', 'A', true],
  ])('%s', (_label, staff, employeeId, newManagerId, want) => {
    expect(wouldCreateCycle([DIRECTOR, ...staff], employeeId, newManagerId)).toBe(want);
  });
});

describe('what a change of manager writes', () => {
  it('to a person: their id for the chart, their full name for the screens that read the text', () => {
    expect(reportingPatch([DIRECTOR, asha, bina], 'B')).toEqual({ reportsTo: 'B', manager: 'Bina' });
  });

  it("to the Director: an empty id and the Director's name", () => {
    expect(reportingPatch([DIRECTOR, asha], '')).toEqual({ reportsTo: '', manager: 'RASSHAD AHMED' });
  });

  it('what is written reads back to the same place with nothing to fix', () => {
    const staff = [DIRECTOR, { ...asha, manager: 'Old text nobody matches' }, bina];
    const movedToBina = staff.map((e) => (e === staff[1] ? { ...e, ...reportingPatch(staff, 'B') } : e));
    const movedToDirector = staff.map((e) => (e === staff[1] ? { ...e, ...reportingPatch(staff, '') } : e));
    expect(shape(buildOrgTree(movedToBina).root)).toBe('EMP001(B(A))');
    expect(buildOrgTree(movedToBina).unmatched).toEqual([]);
    expect(shape(buildOrgTree(movedToDirector).root)).toBe('EMP001(A B)');
    expect(buildOrgTree(movedToDirector).unmatched).toEqual([]);
  });
});

describe('the "Reports to" choices', () => {
  it('Director first, then the other active staff, never themselves', () => {
    const list = [DIRECTOR, asha, bina, cara, person('X', 'Xena', { status: 'Relieved' }), person('H', 'Hina', { role: 'restricted_admin' })];
    expect(reportingOptions(list, 'B')).toEqual([
      { value: '', label: 'RASSHAD AHMED (Director)' },
      { value: 'A', label: 'Asha' },
      { value: 'C', label: 'Cara' },
    ]);
  });

  it('someone HR still has to place gets a "choose" entry on top, so even picking the Director is a real change', () => {
    const options = reportingOptions([DIRECTOR, { ...asha, manager: 'Nobody' }], 'A');
    expect(options[0]).toMatchObject({ value: NOT_SET, disabled: true });
    expect(options[1].value).toBe('');
  });

  it.each([
    ['a person', [{ ...asha, reportsTo: 'B' }, bina], 'A', 'B'],
    ['a person named in the old text', [{ ...asha, manager: 'Bina' }, bina], 'A', 'B'],
    ['the Director', [asha], 'A', ''],
    ['nobody to match', [{ ...asha, manager: 'Nobody' }], 'A', NOT_SET],
    ['someone gone', [{ ...asha, reportsTo: 'GONE' }], 'A', NOT_SET],
    ['the person cut out of a loop', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'A' }], 'A', NOT_SET],
    ['their report, whose link stands', [{ ...asha, reportsTo: 'B' }, { ...bina, reportsTo: 'A' }], 'B', 'A'],
  ])('current choice when they report to %s', (_label, staff, employeeId, want) => {
    expect(reportingValue([DIRECTOR, ...staff], employeeId)).toBe(want);
  });
});
