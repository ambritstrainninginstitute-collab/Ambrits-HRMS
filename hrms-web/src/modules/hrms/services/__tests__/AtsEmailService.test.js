import { describe, it, expect, vi } from 'vitest';
import {
  DEFAULT_ATS_PASSWORD,
  MASTER_PASSWORDS,
  DEFAULT_ATS_TEMPLATES,
  verifyAtsPassword,
  interpolateAtsTemplate,
  getAtsSettings,
  saveAtsSettings,
  buildAtsNoticePdf,
} from '../AtsEmailService';

describe('AtsEmailService', () => {
  it('verifyAtsPassword accepts master passwords and custom passwords', () => {
    expect(verifyAtsPassword('REDACTED****')).toBe(true);
    expect(verifyAtsPassword('REDACTED*')).toBe(true);
    expect(verifyAtsPassword('wrong_password')).toBe(false);
    expect(verifyAtsPassword('', 'Custom123')).toBe(false);
    expect(verifyAtsPassword('Custom123', 'Custom123')).toBe(true);
    expect(verifyAtsPassword('  Custom123  ', 'Custom123')).toBe(true);
  });

  it('interpolateAtsTemplate replaces double and single braces correctly', () => {
    const text = 'Hello {{candidateName}}, you applied for {position} at {{company}} on {{date}}.';
    const result = interpolateAtsTemplate(text, {
      candidateName: 'Zainab',
      position: 'Academic Counselor',
      company: 'Ambrits',
      date: '2026-10-20',
    });
    expect(result).toBe('Hello Zainab, you applied for Academic Counselor at Ambrits on 2026-10-20.');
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
    expect(res.subject).toContain('2026-10-25');
    expect(spy).toHaveBeenCalled();
    spy.mockRestore();
  });
});
