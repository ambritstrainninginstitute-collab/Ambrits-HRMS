import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import AtsOfferModal from '../AtsOfferModal';
import { readFileSync } from 'fs';
import { join } from 'path';
import CandidateCard, { interviewPassed } from '../CandidateCard';

const src = (p) => readFileSync(join(__dirname, '..', '..', '..', p), 'utf8');

describe('ATS phase 2 fixes', () => {
  it('pass/fail follows outcome; score only when outcome missing', () => {
    expect(interviewPassed('Fail', 8)).toBe(false);
    expect(interviewPassed('Pass', 2)).toBe(true);
    expect(interviewPassed(undefined, 6)).toBe(true);
    expect(interviewPassed(undefined, 4)).toBe(false);
    expect(interviewPassed(undefined, undefined, 3)).toBe(true);
  });

  it('candidate card colours a Fail red even with a high score', () => {
    const { getByTitle } = render(<CandidateCard candidate={{ name: 'A', interviewScore: 8, interviewResult: 'Fail', interviewFeedback: 'fb' }} />);
    expect(getByTitle('fb').style.background).toMatch(/254, 242, 242|FEF2F2/i);
  });

  it('pipeline and interview table use the shared outcome-first rule', () => {
    expect(src('components/recruitment/AtsPipeline.jsx')).not.toMatch(/interviewScore >= 5/);
    expect(src('components/recruitment/RecruitmentModule.jsx')).not.toMatch(/outcome === 'Pass' \|\| \(i\.score/);
  });

  it('feedback slider uses whole-number steps', () => {
    expect(src('components/recruitment/InterviewFeedbackModal.jsx')).not.toMatch(/step="0\.5"/);
  });

  it('offer modal: no invented salary; blocks submit without salary or joining date', () => {
    const onConfirm = vi.fn();
    render(<AtsOfferModal isOpen candidate={{ id: 'x', name: 'X', email: 'x@y.com' }} onClose={vi.fn()} onConfirm={onConfirm} />);
    expect(document.body.innerHTML).not.toContain('45,000');
    fireEvent.click(screen.getByRole('button', { name: /Confirm Offer/i }));
    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText(/salary and joining date are required/i)).toBeTruthy();
  });

  it('email: no candidate_email retry unless server said unknown-kind', async () => {
    const hr = await import('../../../services/hrMailClient');
    const spy = vi.spyOn(hr, 'callHrMail').mockRejectedValue(new Error('smtp down'));
    const { sendAtsCandidateEmail } = await import('../../../services/AtsEmailService');
    const res = await sendAtsCandidateEmail({ candidate: { id: 'c', name: 'C', email: 'c@x.com' }, stageKey: 'selected' });
    expect(res.ok).toBe(false);
    expect(res.error).toBe('smtp down');
    expect(spy).toHaveBeenCalledTimes(1);
    spy.mockRestore();
  });

  it('interview save failure stops the stage move', () => {
    expect(src('components/recruitment/RecruitmentModule.jsx')).toMatch(/Interview not saved[^\n]*\n\s*return;/);
  });

  it('getInterviews never returns mock interviews', () => {
    const s = src('services/HrmsFirestoreAdapter.js');
    const body = s.slice(s.indexOf('async function getInterviews'), s.indexOf('async function addInterview'));
    expect(body).not.toMatch(/initialInterviews/);
  });
});
