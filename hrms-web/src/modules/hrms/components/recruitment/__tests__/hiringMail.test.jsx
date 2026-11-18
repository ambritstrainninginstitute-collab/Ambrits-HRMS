import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const callHrMail = vi.fn();
vi.mock('../../../services/hrMailClient', async (orig) => ({ ...(await orig()), callHrMail: (...a) => callHrMail(...a) }));
vi.mock('../../../services/atsPasswordClient', () => ({ verifyAtsStagePassword: vi.fn().mockResolvedValue({ ok: true }) }));

import { sendAtsCandidateEmail, _resetAtsMailGuard, DEFAULT_ATS_TEMPLATES } from '../../../services/AtsEmailService';
import { initialMailChoice, mailChoiceError, mailArgsFromChoice, isForwardMove, manualMailTemplate, savedStageTerms, MAIL_STAGES } from '../mailChoiceRules';
import AtsEmailTemplatesModal from '../AtsEmailTemplatesModal';
import AtsStagePasswordModal from '../AtsStagePasswordModal';
import RejectCandidateModal from '../RejectCandidateModal';

const cand = { id: 'c1', name: 'Asha Rao', position: 'IELTS Trainer', email: 'asha@example.com', rejectionReason: 'Salary far above budget, weak demo' };
const sentMail = () => callHrMail.mock.calls.map((c) => c[0]);

beforeEach(() => { callHrMail.mockReset(); callHrMail.mockResolvedValue({ messageId: 'm1' }); _resetAtsMailGuard(); localStorage.clear(); });

describe('plain stage mails', () => {
  it.each(['applied', 'screening', 'rejected'])('%s goes as a plain candidate mail with no PDF', async (stageKey) => {
    const res = await sendAtsCandidateEmail({ candidate: cand, stageKey });
    expect(res.sent).toBe(true);
    const m = sentMail()[0];
    expect(m.kind).toBe('candidate_email');
    expect(m.payload.pdfBase64).toBeUndefined();
    expect(m.payload.body).toContain('Dear Asha Rao');
    expect(m.payload.body).not.toMatch(/\{\{/);
  });

  it('the rejection mail can never carry the internal reason, whatever the template or extra data says', async () => {
    localStorage.setItem('ambrits_ats_settings', JSON.stringify({ templates: { rejected: { subject: 'Re {{position}} {{rejectionReason}}', body: 'We chose not to proceed. Because: {{rejectionReason}} / {{reason}} / {{notes}}' } } }));
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'rejected', extraData: { rejectionReason: cand.rejectionReason, reason: 'budget', notes: 'weak demo' } });
    const { subject, body } = sentMail()[0].payload;
    expect(subject + body).not.toMatch(/Salary|budget|weak demo|demo/i);
  });

  it('the standard rejection wording is polite and names no reason', () => {
    const t = DEFAULT_ATS_TEMPLATES.rejected;
    expect(t.body).toMatch(/Thank you/);
    expect(t.subject + t.body).not.toMatch(/reject|fail|unsuccessful|reason/i);
  });

  it('HR\'s own wording replaces the template for that candidate only', async () => {
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'screening', customSubject: 'Hello {{candidateName}}', customBody: 'Special note for {{candidateName}}.' });
    expect(sentMail()[0].payload.subject).toBe('Hello Asha Rao');
    expect(sentMail()[0].payload.body).toBe('Special note for Asha Rao.');
    await sendAtsCandidateEmail({ candidate: { ...cand, id: 'c2', email: 'b@example.com', name: 'Bilal' }, stageKey: 'screening' });
    expect(sentMail()[1].payload.body).toContain('moved to the screening stage'); // the next candidate still gets the standard one
  });

  it('a different custom message to the same candidate and stage is sent; the same one twice is not', async () => {
    const a = { candidate: cand, stageKey: 'screening', customSubject: 's', customBody: 'first' };
    await sendAtsCandidateEmail(a);
    await sendAtsCandidateEmail({ ...a, customBody: 'second' });
    const dup = await sendAtsCandidateEmail({ ...a, customBody: 'second' });
    expect(sentMail()).toHaveLength(2);
    expect(dup.duplicate).toBe(true);
  });

  it('no email on file: nothing sent, reported as skipped', async () => {
    const r = await sendAtsCandidateEmail({ candidate: { ...cand, email: '' }, stageKey: 'applied' });
    expect(r.skipped).toBe(true);
    expect(callHrMail).not.toHaveBeenCalled();
  });
});

describe('mailChoice', () => {
  it('forward move with an email is ticked; stepping back or no email is not', () => {
    expect(initialMailChoice({ candidate: cand, forward: true }).send).toBe(true);
    expect(initialMailChoice({ candidate: cand, forward: false }).send).toBe(false);
    expect(initialMailChoice({ candidate: { ...cand, email: '' }, forward: true }).send).toBe(false);
    expect(isForwardMove('Applied', 'Screening')).toBe(true);
    expect(isForwardMove('Shortlisted', 'Screening')).toBe(false);
  });
  it('custom mail needs subject and message; standard carries no wording', () => {
    expect(mailChoiceError({ send: true, mode: 'custom', subject: '', body: 'x' }, cand)).toMatch(/subject and message/);
    expect(mailChoiceError({ send: true, mode: 'global', subject: '', body: '' }, cand)).toBe('');
    expect(mailChoiceError({ send: false, mode: 'custom', subject: '', body: '' }, cand)).toBe('');
    expect(mailArgsFromChoice({ send: true, mode: 'global' })).toEqual({});
    expect(mailArgsFromChoice({ send: true, mode: 'custom', subject: ' S ', body: ' B ' })).toEqual({ customSubject: 'S', customBody: 'B' });
  });
});

describe('audit findings', () => {
  it('a rescheduled interview or revised offer is a new mail, not a blocked duplicate', async () => {
    const base = { candidate: cand, stageKey: 'interview' };
    await sendAtsCandidateEmail({ ...base, extraData: { interviewDate: '2026-11-01' } });
    const again = await sendAtsCandidateEmail({ ...base, extraData: { interviewDate: '2026-11-05' } });
    expect(again.duplicate).toBeUndefined();
    expect(sentMail()).toHaveLength(2);
    expect(sentMail()[1].payload.body).toContain('05/11/2026');
  });
  it('the guard stops a double click only: the same mail can be sent again a minute later', async () => {
    const a = { candidate: cand, stageKey: 'screening' };
    const now = vi.spyOn(Date, 'now');
    now.mockReturnValue(1000000);
    await sendAtsCandidateEmail(a);
    expect((await sendAtsCandidateEmail(a)).duplicate).toBe(true);
    now.mockReturnValue(1000000 + 61000);
    expect((await sendAtsCandidateEmail(a)).duplicate).toBeUndefined();
    now.mockRestore();
    expect(sentMail()).toHaveLength(2);
  });
  it('a manual re-send states the saved terms, never internal notes', async () => {
    const c = { ...cand, offeredSalary: 41000, joiningDate: '2026-12-01', interviewDate: '2026-11-09', rejectionReason: 'x', notes: 'y', ratingNote: 'z' };
    const t = savedStageTerms(c);
    expect(t).toEqual({ offeredSalary: 41000, joiningDate: '2026-12-01', interviewDate: '2026-11-09' });
    await sendAtsCandidateEmail({ candidate: c, stageKey: 'interview', extraData: t });
    expect(sentMail()[0].payload.body).toContain('09/11/2026');
  });
  it('every board stage has a template, so the tick box always has something to send', () => {
    MAIL_STAGES.forEach((s) => expect(DEFAULT_ATS_TEMPLATES[s.toLowerCase()]).toBeTruthy());
  });
});

describe('review findings', () => {
  it('reopening a rejected or past candidate is not a forward move: no surprise "thank you for applying"', () => {
    ['Rejected', 'No Response', 'Previous Applicant'].forEach((from) => expect(isForwardMove(from, 'Applied')).toBe(false));
    expect(isForwardMove('Applied', 'Rejected')).toBe(false);
  });
  it('a form applicant gets the applied mail, only a walk-in gets "thank you for visiting"', () => {
    expect(manualMailTemplate('Applied', false)).toBe('applied');
    expect(manualMailTemplate('Applied', true)).toBe('walkin');
    expect(manualMailTemplate('Screening', false)).toBe('screening');
    expect(manualMailTemplate('Offer', true)).toBe('offer'); // a walk-in at Offer gets the offer, not "thank you for visiting"
    expect(manualMailTemplate('Rejected', true)).toBe('rejected');
  });
  it('the stage password tab is hidden for a login the server would refuse', () => {
    render(<AtsEmailTemplatesModal isOpen onClose={() => {}} canSetPassword={false} />);
    expect(screen.queryByText(/Password for moving candidates/)).toBeNull();
  });
  it('the stage password tab stays for a super admin', () => {
    render(<AtsEmailTemplatesModal isOpen onClose={() => {}} />);
    expect(screen.getByText(/Password for moving candidates/)).toBeInTheDocument();
  });
});

describe('stage password popup', () => {
  const open = (props = {}) => {
    const onSuccess = vi.fn();
    render(<AtsStagePasswordModal isOpen candidate={cand} currentStage="Applied" targetStage="Screening" onClose={() => {}} onSuccess={onSuccess} {...props} />);
    return onSuccess;
  };
  const confirm = (pw = 'secret') => {
    fireEvent.change(screen.getByPlaceholderText(/authorization password/i), { target: { value: pw } });
    fireEvent.click(screen.getByRole('button', { name: /confirm move/i }));
  };

  it('shows the email tick box ticked, and hands the choice back with the password', async () => {
    const onSuccess = open();
    expect(screen.getByTestId('mail-send')).toBeChecked();
    confirm();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSuccess.mock.calls[0][0]).toMatchObject({ send: true, mode: 'global' });
  });

  it('unticked: the move still goes through, with send false', async () => {
    const onSuccess = open();
    fireEvent.click(screen.getByTestId('mail-send'));
    confirm();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSuccess.mock.calls[0][0].send).toBe(false);
  });

  it('stepping back starts unticked', () => {
    open({ currentStage: 'Shortlisted', targetStage: 'Screening' });
    expect(screen.getByTestId('mail-send')).not.toBeChecked();
  });

  it('custom wording is pre-filled from the template and an empty one is refused before the password is checked', async () => {
    const { verifyAtsStagePassword } = await import('../../../services/atsPasswordClient');
    verifyAtsStagePassword.mockClear();
    const onSuccess = open();
    fireEvent.click(screen.getByTestId('mail-mode-custom'));
    expect(screen.getByTestId('mail-body').value).toContain('Dear Asha Rao');
    fireEvent.change(screen.getByTestId('mail-body'), { target: { value: '' } });
    confirm();
    expect(await screen.findByText(/Write the subject and message/i)).toBeInTheDocument();
    expect(verifyAtsStagePassword).not.toHaveBeenCalled();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it.each(['Interview', 'Offer', 'Joined'])('%s: the tick box is here too, and hands its choice on', async (targetStage) => {
    const onSuccess = open({ currentStage: 'Selected', targetStage });
    fireEvent.click(screen.getByTestId('mail-send'));
    confirm();
    await waitFor(() => expect(onSuccess).toHaveBeenCalled());
    expect(onSuccess.mock.calls[0][0].send).toBe(!isForwardMove('Selected', targetStage));
  });

  it('custom wording keeps tokens it cannot fill yet, so the interview date fills in at send time', () => {
    open({ currentStage: 'Shortlisted', targetStage: 'Interview' });
    fireEvent.click(screen.getByTestId('mail-mode-custom'));
    expect(screen.getByTestId('mail-body').value).toMatch(/\{\{interviewDate\}\}/);
    expect(screen.getByTestId('mail-body').value).toContain('Interview Details');
  });
});

describe('reject popup', () => {
  it('passes the mail choice with the reason; the choice itself holds no reason', async () => {
    const onConfirm = vi.fn().mockResolvedValue();
    render(<RejectCandidateModal isOpen candidate={cand} onClose={() => {}} onConfirm={onConfirm} />);
    expect(screen.getByTestId('mail-send')).not.toBeChecked(); // client: HR ticks to send
    fireEvent.click(screen.getByTestId('mail-send'));
    fireEvent.click(screen.getByRole('button', { name: /confirm rejection/i }));
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
    const [reason, mail] = onConfirm.mock.calls[0];
    expect(reason).toMatch(/Salary/);
    expect(JSON.stringify(mail)).not.toMatch(/Salary/);
  });

  it('editing only the reason of an already rejected candidate offers no mail', () => {
    render(<RejectCandidateModal isOpen candidate={{ ...cand, editOnly: true }} onClose={() => {}} onConfirm={() => {}} />);
    expect(screen.queryByTestId('mail-choice')).toBeNull();
  });
});
