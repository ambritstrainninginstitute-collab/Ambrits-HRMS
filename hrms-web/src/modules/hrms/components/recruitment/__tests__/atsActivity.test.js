import { describe, it, expect } from 'vitest';
import { summarize, actionForStage, arrivals } from '../atsActivity';

describe('ATS activity', () => {
  it.each([
    ['Applied', 'Rejected', 'reject'], ['Applied', 'No Response', 'no_response'], ['Applied', 'Shortlisted', 'shortlisted'],
    ['Applied', 'Screening', 'stage'], ['Interview Scheduled', 'Selected', 'selected'], ['Interview', 'Offer', 'selected'],
    ['Selected', 'Offer', 'offer'], ['Offered', 'Joined', 'offer'], ['Shortlisted', 'Screening', 'back'], ['Offer', 'Selected', 'back'],
    ['Rejected', 'Applied', 'back'], ['Rejected', 'Rejected', null], [undefined, 'Applied', null], ['Hired', 'Joined', null],
  ])('%s -> %s is %s', (from, to, want) => expect(actionForStage(from, to)).toBe(want));

  it('counts each applicant once per person, and once in the everyone total', () => {
    const r = (uid, action, candidateId) => ({ uid, name: uid, action, candidateId });
    const rows = [r('a', 'view', 1), r('a', 'view', 1), r('a', 'view', 2), r('b', 'view', 1), r('a', 'reject', 1), r('a', 'reject', 1), r('b', 'unknown', 1)];
    const s = summarize(rows);
    expect(s.find((x) => x.uid === 'a')).toMatchObject({ view: 2, reject: 1, selected: 0 });
    expect(s.find((x) => x.uid === 'b')).toMatchObject({ view: 1, reject: 0 });
    expect(summarize(rows.map((x) => ({ ...x, uid: 'all' })))[0].view).toBe(2);
  });

  it('arrivals: only that day, and how many were opened', () => {
    const c = (id, d, h) => ({ id, submittedAt: new Date(2026, 11, d, h).toISOString() });
    expect(arrivals([c('x', 22, 0), c('y', 22, 23), c('z', 21, 23), { id: 'n' }], [{ action: 'view', candidateId: 'x' }, { action: 'view', candidateId: 'z' }], '2026-12-22')).toEqual({ total: 2, opened: 1 });
  });
});
