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
});
