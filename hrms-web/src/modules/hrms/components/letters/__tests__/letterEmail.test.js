import { describe, it, expect } from 'vitest';
import { DEFAULT_LETTER_EMAILS, emailTemplate, fillEmail } from '../letterEmail';

const KINDS = ['offer', 'appointment', 'increment', 'experience', 'relieving', 'salary', 'coc', 'rnr', 'blank'];

describe('letter email templates', () => {
  it('every letter type has a default subject and message', () => {
    for (const k of KINDS) {
      expect(DEFAULT_LETTER_EMAILS[k].subject.trim(), k).not.toBe('');
      expect(DEFAULT_LETTER_EMAILS[k].body.trim(), k).not.toBe('');
    }
  });

  it("HR's saved subject/message win; anything not saved falls back to the default", () => {
    const saved = { experience: { subject: 'Custom subject', body: '' } };
    expect(emailTemplate('experience', saved)).toEqual({ subject: 'Custom subject', body: DEFAULT_LETTER_EMAILS.experience.body });
    expect(emailTemplate('offer', saved)).toEqual(DEFAULT_LETTER_EMAILS.offer);
    expect(emailTemplate('offer', undefined)).toEqual(DEFAULT_LETTER_EMAILS.offer);
  });

  it('an unknown letter type uses the blank-letter email', () => {
    expect(emailTemplate('something-new', {})).toEqual(DEFAULT_LETTER_EMAILS.blank);
  });

  it('fills {name} {letter} {company} everywhere they appear and leaves other braces alone', () => {
    const out = fillEmail('Hello {name}, your {letter}. {name}! — {company} {other}', { name: 'Safa', letter: 'Experience Letter', company: 'Ambrits' });
    expect(out).toBe('Hello Safa, your Experience Letter. Safa! — Ambrits {other}');
  });

  it('a missing value becomes empty text, never "undefined"', () => {
    expect(fillEmail('Hi {name}.', {})).toBe('Hi .');
    expect(fillEmail(undefined, { name: 'x' })).toBe('');
  });
});
