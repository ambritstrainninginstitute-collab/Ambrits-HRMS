import { describe, it, expect } from 'vitest';
import { isValidScore, starsFromScore, interviewFollowUp } from '../interviewSync';

const NOW = '2026-10-20T10:00:00.000Z';
const cand = (status, extra = {}) => ({ id: 'c1', name: 'Safa', status, ...extra });
const run = (over) => interviewFollowUp({ candidate: cand('Interview'), outcome: 'Pass', advanceStage: true, score: 8, feedback: 'Strong demo', interviewer: 'Hannan', now: NOW, ...over });

describe('interview score -> candidate star rating (candidate.rating is 1-5 stars, interview score is 1-10)', () => {
  it('maps every score 1..10 into 1..5 and never above 5', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(starsFromScore)).toEqual([1, 1, 2, 2, 3, 3, 4, 4, 5, 5]);
  });
  it('only whole scores 1..10 are valid', () => {
    expect([1, 10, 5].every(isValidScore)).toBe(true);
    expect([0, 11, 7.5, NaN, '8', null, undefined].some(isValidScore)).toBe(false);
  });
  it('the rating returned for the candidate is stars, not the raw 1-10 score', () => {
    expect(run({ score: 9 }).stars).toBe(5);
    expect(run({ score: 3, outcome: 'Fail' }).stars).toBe(2);
  });
});

describe('interview result -> pipeline move (never skip the rules the board enforces)', () => {
  it('Pass from Interview advances to Selected and carries the evaluation', () => {
    const r = run();
    expect(r.action).toBe('advance');
    expect(r.target).toBe('Selected');
    expect(r.extra).toMatchObject({ interviewScore: 8, interviewResult: 'Pass', interviewEvaluatedBy: 'Hannan', lastInterviewCompletedAt: NOW });
  });
  it.each(['Applied', 'Screening', 'Shortlisted'])('Pass from %s also advances (round recorded early)', (s) => {
    expect(run({ candidate: cand(s) }).action).toBe('advance');
  });
  it.each(['Selected', 'Offer', 'Joined', 'Hired', 'Offered'])('Pass NEVER moves a candidate backwards from %s', (s) => {
    const r = run({ candidate: cand(s) });
    expect(r.action).toBe('none');
    expect(r.note).toMatch(/stays|already/i);
  });
  it('Fail never rejects directly: it asks for the mandatory reason, pre-filled with the feedback', () => {
    const r = run({ outcome: 'Fail', score: 3, feedback: 'Weak class control' });
    expect(r.action).toBe('reject');
    expect(r.reason).toBe('Weak class control');
  });
  it.each(['Offer', 'Joined', 'Hired'])('a Fail on an old round never rejects someone already at %s', (s) => {
    expect(run({ outcome: 'Fail', candidate: cand(s) }).action).toBe('none');
  });
  it.each(['Rejected', 'No Response', 'Previous Applicant'])('closed candidates (%s) are left alone', (s) => {
    expect(run({ candidate: cand(s) }).action).toBe('none');
    expect(run({ candidate: cand(s), outcome: 'Fail' }).action).toBe('none');
  });
  it('with auto-advance switched off nothing moves, but the star rating is still returned', () => {
    const r = run({ advanceStage: false });
    expect(r.action).toBe('none');
    expect(r.stars).toBe(4);
  });
  it('unknown candidate (deleted meanwhile): no move, no rating', () => {
    const r = run({ candidate: undefined });
    expect(r.action).toBe('none');
    expect(r.stars).toBeNull();
  });
});
