import { describe, it, expect } from 'vitest';
import {
  OTHER_ROLE, applicantsFor, buildWalkIn, driveLinks, findDuplicates, isWalkIn, localDate, phoneKey, sourceCounts, validateWalkIn,
} from '../candidateIntake';

const NOW = new Date(2026, 9, 7, 15, 30); // 7 Oct 2026, local time
const TODAY = localDate(NOW);
const JOB = { id: 'JOB-1', title: 'IELTS Trainer', department: 'Academic Faculty', screeningSet: 'trainer' };
const form = { name: 'Ayesha Khan', phone: '98765 43210', email: '', jobId: 'JOB-1', otherRole: '', experience: '', salary: '', date: TODAY, stage: 'Applied', notes: '' };

describe('phone + duplicate matching (form applicants and walk-ins are one list)', () => {
  it('one phone, any way it is typed', () => {
    ['9876543210', '+91 98765 43210', '098765 43210', '91-9876543210'].forEach((p) => expect(phoneKey(p)).toBe('9876543210'));
    expect(phoneKey('12345')).toBe('');
    expect(phoneKey(undefined)).toBe('');
  });

  it('finds a match by phone or email across both sources, never by name alone', () => {
    const list = [
      { id: 'a', name: 'Form Person', phone: '9876543210', email: 'x@y.com', source: 'Careers Site' },
      { id: 'b', name: 'Walk Person', phone: '+91 91234 56789', email: '', source: 'Walk-in' },
      { id: 'c', name: 'Ayesha Khan', phone: '9000000000', email: 'other@y.com' },
    ];
    const ids = (q) => findDuplicates(list, q).map((c) => c.id);
    expect(ids({ phone: '+91 98765 43210', email: '' })).toEqual(['a']);
    expect(ids({ phone: '', email: ' X@Y.COM ' })).toEqual(['a']);
    expect(ids({ phone: '9123456789', email: '' })).toEqual(['b']);
    expect(ids({ phone: '12345', email: '' })).toEqual([]); // too short to compare
    expect(ids({ phone: '', email: '' })).toEqual([]);
    expect(ids({ phone: '9111111111', email: 'new@y.com' })).toEqual([]);
  });
});

describe('counts', () => {
  const list = [
    { id: '1', jobId: 'JOB-1', source: 'Careers Site' },
    { id: '2', jobId: 'JOB-1', source: 'Walk-in' },
    { id: '3', jobId: 'JOB-2', source: 'Walk-in' },
    { id: '4', jobId: '', position: 'IELTS Trainer', source: 'Walk-in' }, // walk-in for a role by name only
    { id: '5', jobId: '', position: 'Receptionist', source: 'Walk-in' },
    { id: '6', source: 'Google Form Applicant', position: 'Counselor' },
  ];
  it('a vacancy counts its form applicants and its walk-ins together', () => {
    expect(applicantsFor(list, JOB).map((c) => c.id)).toEqual(['1', '2', '4']);
    expect(applicantsFor(list, { id: 'JOB-9', title: 'Receptionist' }).map((c) => c.id)).toEqual(['5']);
  });
  it('source split adds up to the total', () => {
    expect(sourceCounts(list)).toEqual({ total: 6, walkIn: 4, online: 2 });
    expect(list.filter(isWalkIn)).toHaveLength(4);
  });
});

describe('validateWalkIn', () => {
  const bad = (patch) => validateWalkIn({ ...form, ...patch }, TODAY);
  it('accepts a complete entry and a bare minimum one', () => {
    expect(bad({})).toBe('');
    expect(bad({ email: 'a@b.co', experience: '3.5', salary: '25000', notes: 'Referred by Imran' })).toBe('');
  });
  it('names the first thing wrong', () => {
    expect(bad({ name: ' a ' })).toMatch(/full name/);
    expect(bad({ phone: '12345' })).toMatch(/mobile/);
    expect(bad({ phone: '1'.repeat(14) })).toMatch(/mobile/);
    expect(bad({ email: 'not-an-email' })).toMatch(/email/);
    expect(bad({ jobId: '' })).toMatch(/role/);
    expect(bad({ jobId: OTHER_ROLE, otherRole: '  ' })).toMatch(/role/);
    expect(bad({ experience: '-1' })).toMatch(/Experience/);
    expect(bad({ experience: '61' })).toMatch(/Experience/);
    expect(bad({ salary: '-5' })).toMatch(/salary/);
    expect(bad({ date: '' })).toMatch(/date/);
    expect(bad({ date: '2999-01-01' })).toMatch(/date/);
    expect(bad({ notes: 'x'.repeat(501) })).toMatch(/Notes/);
  });
});

describe('buildWalkIn', () => {
  it('writes the same keys the careers form writes, plus the walk-in extras', () => {
    const row = buildWalkIn({ ...form, email: ' a@b.co ', experience: '2', salary: '30000', notes: ' hi ' }, JOB, NOW);
    expect(row).toMatchObject({
      name: 'Ayesha Khan', email: 'a@b.co', phone: '98765 43210', position: 'IELTS Trainer', jobId: 'JOB-1',
      department: 'Academic Faculty', screeningSet: 'trainer', documents: [], status: 'Applied', stage: 'Applied',
      source: 'Walk-in', walkInDate: TODAY, experienceYears: 2, expectedSalary: 30000, notes: 'hi',
    });
    expect(row.submittedAt).toBe(NOW); // today = the moment HR saved it
  });
  it('leaves blank numbers out: Firestore rejects undefined', () => {
    const row = buildWalkIn(form, JOB, NOW);
    expect('experienceYears' in row).toBe(false);
    expect('expectedSalary' in row).toBe(false);
    expect(Object.values(row).every((v) => v !== undefined)).toBe(true);
  });
  it('"other role" keeps the typed role and no form link', () => {
    const row = buildWalkIn({ ...form, jobId: OTHER_ROLE, otherRole: ' Receptionist ' }, undefined, NOW);
    expect(row).toMatchObject({ position: 'Receptionist', jobId: '', department: '', screeningSet: '' });
  });
  it('an earlier walk-in date is logged at midday of that day, not today', () => {
    const row = buildWalkIn({ ...form, date: '2026-10-05' }, JOB, NOW);
    expect(localDate(row.submittedAt)).toBe('2026-10-05');
    expect(row.submittedAt.getHours()).toBe(12);
  });
  it('can start straight in a closed outcome (Past Candidates entry)', () => {
    expect(buildWalkIn({ ...form, stage: 'No Response' }, JOB, NOW)).toMatchObject({ status: 'No Response', stage: 'No Response' });
  });
});

describe('Drive links of imported old-form applicants', () => {
  const D = (id) => `https://drive.google.com/open?id=${id}`;
  it('lists photo, CV, certificates in that order, however the database orders the keys', () => {
    const c = { driveFiles: { certificates: [D('c1')], cv: [D('v1')], photo: [D('p1')] } };
    expect(driveLinks(c)).toEqual([{ label: 'Photo', url: D('p1') }, { label: 'CV', url: D('v1') }, { label: 'Certificate', url: D('c1') }]);
  });
  it('numbers several certificates', () => {
    expect(driveLinks({ driveFiles: { certificates: [D('a'), D('b')] } }).map((l) => l.label)).toEqual(['Certificate 1', 'Certificate 2']);
  });
  it('never turns a non-Drive address into a button', () => {
    const c = { driveFiles: { photo: ['http://drive.google.com/x', 'https://evil.example/open?id=1', 'javascript:alert(1)'], cv: [D('ok')] } };
    expect(driveLinks(c)).toEqual([{ label: 'CV', url: D('ok') }]);
  });
  it('a candidate with no Drive files (form applicant, walk-in) gets nothing', () => {
    expect(driveLinks({})).toEqual([]);
    expect(driveLinks(undefined)).toEqual([]);
  });
});
