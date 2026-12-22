// [regression] Hiring audit 2026-11-02: what a candidate really receives, and what a delete leaves on screen.
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const callHrMail = vi.fn();
vi.mock('../../../services/hrMailClient', async (orig) => ({ ...(await orig()), callHrMail: (...a) => callHrMail(...a) }));
vi.mock('../../../services/atsPasswordClient', () => ({ verifyAtsStagePassword: vi.fn(), setAtsStagePassword: vi.fn() }));
vi.mock('../../../services/HrmsDataAdapter', () => {
  const db = {
    getInterviews: () => Promise.resolve([{ id: 'i1', candidateId: 'c1', candidateName: 'Asha Rao', position: 'Trainer', round: 'Round Z', date: '2026-11-05', time: '11:00', mode: 'On-site', interviewer: 'Panel', status: 'Scheduled' }]),
    getApplicationDetails: () => Promise.resolve(null),
    getScreeningSet: () => Promise.resolve(null),
    getCareersFileUrl: () => Promise.resolve(''),
  };
  return { db, default: db };
});
vi.mock('../../../config/HrmsConfig', () => ({ useHrmsConfig: () => ({ config: {}, save: vi.fn() }) }));

import RecruitmentModule from '../RecruitmentModule';
import { _resetAtsMailGuard, sendAtsCandidateEmail, interpolateAtsTemplate } from '../../../services/AtsEmailService';

const cand = { id: 'c1', name: 'Asha Rao', position: 'Trainer', email: 'asha@gmail.com', status: 'Screening', stage: 'Screening' };

beforeEach(() => { callHrMail.mockReset(); callHrMail.mockResolvedValue({ messageId: 'm' }); _resetAtsMailGuard(); });
afterEach(() => { localStorage.removeItem('ambrits_ats_settings'); vi.restoreAllMocks(); });

describe('what the candidate receives', () => {
  it('HR corrected the email after an interview popup saved the old one: the mail goes to the corrected address', async () => {
    const res = await sendAtsCandidateEmail({ candidate: { ...cand, recipientEmail: 'typo@gmial.com' }, stageKey: 'screening' });
    expect(res.recipient).toBe('asha@gmail.com');
    expect(callHrMail.mock.calls[0][0].payload.to).toBe('asha@gmail.com');
  });

  it('the interview mail states its date as dd/mm/yyyy', async () => {
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'interview', extraData: { interviewDate: '2026-11-05', interviewDay: 'Thursday' } });
    const { subject, body } = callHrMail.mock.calls[0][0].payload;
    expect(subject).toContain('05/11/2026');
    expect(body).toContain('05/11/2026 (Thursday)');
    expect(subject + body).not.toContain('2026-11-05');
  });

  it('the offer wording states the joining date as dd/mm/yyyy', () => {
    expect(interpolateAtsTemplate('Join on {{joiningDate}}', { joiningDate: '2026-12-01' })).toBe('Join on 01/12/2026');
  });

  it('a template HR typed with spaces in the braces still fills; an unknown token never shows', async () => {
    localStorage.setItem('ambrits_ats_settings', JSON.stringify({ templates: { screening: { subject: 'For {{ position }}', body: 'Dear {{ candidateName }}, {unknownThing}{{ nope }}done' } } }));
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'screening' });
    const { subject, body } = callHrMail.mock.calls[0][0].payload;
    expect(subject).toBe('For Trainer');
    expect(body).toBe('Dear Asha Rao, done');
  });
});

describe('after a permanent delete', () => {
  it('the deleted candidate leaves the interview table at once', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    const onDeleteCandidate = vi.fn().mockResolvedValue(true);
    const ui = (section) => <RecruitmentModule section={section} candidates={[cand]} onStageChange={vi.fn()} onDeleteCandidate={onDeleteCandidate} />;
    const { rerender } = render(ui('interviews'));
    await screen.findByText('Round Z');
    rerender(ui('candidates')); // the application opens from the Candidates section
    for (const el of screen.getAllByText('Asha Rao')) {
      fireEvent.click(el);
      if (screen.queryByTestId('application-modal')) break;
    }
    fireEvent.click(screen.getByTestId('delete-candidate'));
    await waitFor(() => expect(onDeleteCandidate).toHaveBeenCalledWith('c1'));
    rerender(ui('interviews'));
    await waitFor(() => expect(screen.queryByText('Round Z')).toBeNull());
  });
});
