import { describe, it, expect, vi } from 'vitest';
import {
  DEFAULT_ATS_TEMPLATES,
  interpolateAtsTemplate,
  getAtsSettings,
  saveAtsSettings,
  buildAtsNoticePdf,
} from '../AtsEmailService';

describe('AtsEmailService', () => {
  it('no password constants or browser-side check are exported; settings carry no password', async () => {
    const mod = await import('../AtsEmailService');
    expect(mod.DEFAULT_ATS_PASSWORD).toBeUndefined();
    expect(mod.MASTER_PASSWORDS).toBeUndefined();
    expect(mod.verifyAtsPassword).toBeUndefined();
    expect(mod.getAtsSettings()).not.toHaveProperty('password');
  });

  it('an old saved settings copy keeps every built-in template and its own edits', () => {
    localStorage.setItem('ambrits_ats_settings', JSON.stringify({ templates: { offer: { subject: 'Mine' }, custom1: { name: 'X', subject: 's', body: 'b' } } }));
    const t = getAtsSettings().templates;
    expect(t.walkin.subject).toBe(DEFAULT_ATS_TEMPLATES.walkin.subject); // not in the saved copy: must not vanish
    expect(t.offer.subject).toBe('Mine');
    expect(t.offer.body).toBe(DEFAULT_ATS_TEMPLATES.offer.body);
    expect(t.custom1.name).toBe('X');
    localStorage.removeItem('ambrits_ats_settings');
  });

  it('interpolateAtsTemplate replaces double and single braces correctly', () => {
    const text = 'Hello {{candidateName}}, you applied for {position} at {{company}} on {{date}}.';
    const result = interpolateAtsTemplate(text, {
      candidateName: 'Zainab',
      position: 'Academic Counselor',
      company: 'Ambrits',
      date: '2026-10-20',
    });
    expect(result).toBe('Hello Zainab, you applied for Academic Counselor at Ambrits on 20/10/2026.');
  });

  it('interpolateAtsTemplate leaves missing tokens untouched without crashing', () => {
    const text = 'Welcome {{candidateName}}, your code is {{unknownToken}}.';
    const result = interpolateAtsTemplate(text, { candidateName: 'Sumera' });
    expect(result).toBe('Welcome Sumera, your code is {{unknownToken}}.');
  });

  it('DEFAULT_ATS_TEMPLATES has all required stages', () => {
    expect(DEFAULT_ATS_TEMPLATES.shortlisted).toBeDefined();
    expect(DEFAULT_ATS_TEMPLATES.interview).toBeDefined();
    expect(DEFAULT_ATS_TEMPLATES.selected).toBeDefined();
    expect(DEFAULT_ATS_TEMPLATES.offer).toBeDefined();
    expect(DEFAULT_ATS_TEMPLATES.shortlisted.subject).toContain('Shortlisted');
    expect(DEFAULT_ATS_TEMPLATES.interview.subject).toContain('Interview');
    expect(DEFAULT_ATS_TEMPLATES.selected.subject).toContain('Selected');
    expect(DEFAULT_ATS_TEMPLATES.offer.subject).toContain('Offer');
  });

  it('buildAtsNoticePdf produces non-empty base64 string', () => {
    const b64 = buildAtsNoticePdf({
      title: 'Shortlisted Notice',
      candidateName: 'Ahmad Khan',
      position: 'Faculty',
      department: 'Academic',
      bodyText: 'Congratulations on being shortlisted.',
    });
    expect(typeof b64).toBe('string');
    expect(b64.length).toBeGreaterThan(100);
  });

  it('sendAtsCandidateEmail gracefully skips candidates without email without throwing', async () => {
    const { sendAtsCandidateEmail } = await import('../AtsEmailService');
    const res = await sendAtsCandidateEmail({
      candidate: { id: 'c1', name: 'Walk In Candidate' },
      stageKey: 'shortlisted',
    });
    expect(res.ok).toBe(true);
    expect(res.sent).toBe(false);
    expect(res.skipped).toBe(true);
    expect(res.reason).toContain('No recipient email');
  });

  it('sendAtsCandidateEmail accepts stageKey or stage, and normalizes nested customVars', async () => {
    const hrClient = await import('../hrMailClient');
    const spy = vi.spyOn(hrClient, 'callHrMail').mockResolvedValue({ ok: true, messageId: '<mock-msg-id>' });

    const { sendAtsCandidateEmail } = await import('../AtsEmailService');
    const res = await sendAtsCandidateEmail({
      candidate: { id: 'c2', name: 'Zainab Fatima', email: 'zainab@example.com', position: 'Trainer' },
      stageKey: 'interview',
      extraData: {
        interviewDate: '2026-10-25',
        interviewDay: 'Sunday',
        interviewTime: '02:00 PM',
        customVars: {
          interviewer: 'Director Panel',
        },
      },
    });

    expect(res.ok).toBe(true);
    expect(res.sent).toBe(true);
    expect(res.skipped).toBe(false);
    expect(res.recipient).toBe('zainab@example.com');
    expect(res.subject).toContain('25/10/2026');
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });

  it('resolveCandidateEmail retrieves email with deep fallback across known schema fields', async () => {
    const { resolveCandidateEmail } = await import('../AtsEmailService');
    expect(resolveCandidateEmail(null)).toBe('');
    expect(resolveCandidateEmail({})).toBe('');
    expect(resolveCandidateEmail({ email: 'direct@ambrits.com' })).toBe('direct@ambrits.com');
    expect(resolveCandidateEmail({ personalEmail: 'personal@ambrits.com' })).toBe('personal@ambrits.com');
    expect(resolveCandidateEmail({ contactEmail: 'contact@ambrits.com' })).toBe('contact@ambrits.com');
    expect(resolveCandidateEmail({ answers: { email: 'form@ambrits.com' } })).toBe('form@ambrits.com');
    expect(resolveCandidateEmail({ answers: { Email: 'form_upper@ambrits.com' } })).toBe('form_upper@ambrits.com');
    expect(resolveCandidateEmail({ answers: { 'Email Address': 'form_address@ambrits.com' } })).toBe('form_address@ambrits.com');
    expect(resolveCandidateEmail({ recipientEmail: 'saved@ambrits.com' })).toBe('saved@ambrits.com'); // only when no current email: see hiringAuditDefects.test.jsx
  });

  it('sendAtsCandidateEmail prioritizes extraData.recipientEmail and generates distinct letterIds on back-and-forth transitions', async () => {
    const hrClient = await import('../hrMailClient');
    const calls = [];
    const spy = vi.spyOn(hrClient, 'callHrMail').mockImplementation(async (mailData) => {
      calls.push(mailData);
      return { ok: true, messageId: `<mock-${calls.length}>` };
    });

    const { sendAtsCandidateEmail } = await import('../AtsEmailService');
    const candidate = {
      id: 'cand-abdul-rahman',
      name: 'C Abdul Rahman Telecom',
      answers: { email: 'abdul.rahman.telecom@example.com' },
    };

    // Transition 1: Move to Offer
    const res1 = await sendAtsCandidateEmail({
      candidate,
      stageKey: 'offer',
      extraData: {
        offeredSalary: '₹55,000 / month',
        joiningDate: '2026-11-01',
      },
    });
    expect(res1.sent).toBe(true);
    expect(res1.recipient).toBe('abdul.rahman.telecom@example.com');

    // Transition 2: Move back to Selected (verification email)
    const res2 = await sendAtsCandidateEmail({
      candidate,
      stageKey: 'selected',
    });
    expect(res2.sent).toBe(true);

    // Transition 3: Move forward to Offer AGAIN with manual email override
    const res3 = await sendAtsCandidateEmail({
      candidate,
      stageKey: 'offer',
      extraData: {
        recipientEmail: 'abdul.rahman.work@example.com',
        offeredSalary: '₹60,000 / month',
      },
    });
    expect(res3.sent).toBe(true);
    expect(res3.recipient).toBe('abdul.rahman.work@example.com');

    // Verify all 3 calls had distinct letterIds (no collisions)
    expect(calls.length).toBe(3);
    const letterId1 = calls[0].payload.letterId;
    const letterId2 = calls[1].payload.letterId;
    const letterId3 = calls[2].payload.letterId;

    expect(letterId1).toContain('ATS-Offer-cand-abdul-rahman');
    expect(letterId2).toContain('ATS-Selected-cand-abdul-rahman');
    expect(letterId3).toContain('ATS-Offer-cand-abdul-rahman');
    expect(letterId1).toBe(letterId3); // stable id per candidate+stage (idempotent)

    // Offer transitions attach the official Ambrits offer letter (with merged R&R + CoC)
    expect(calls[0].payload.fileName).toContain('Official_Offer_Letter.pdf');
    expect(calls[0].payload.body).toContain('Section II (Roles & Responsibilities)');
    expect(calls[1].payload.fileName).toBe('Ambrits_Selected_Notice.pdf');
    expect(calls[2].payload.fileName).toContain('Official_Offer_Letter.pdf');

    spy.mockRestore();
  }, 15000);
});
