import { describe, it, expect } from 'vitest';
import { LETTER_STATUSES, statusChoices, statusPatch, sentLetters } from '../letterStatus';

describe('statusChoices', () => {
  it('offers Draft, Sent by email and Sent manually', () => {
    expect(statusChoices('Draft')).toEqual(['Draft', 'Sent by email', 'Sent manually']);
  });

  it('keeps an older plain "Sent" value selectable', () => {
    expect(statusChoices('Sent')).toEqual([...LETTER_STATUSES, 'Sent']);
  });

  it('is just the list when there is no status yet', () => {
    expect(statusChoices(undefined)).toBe(LETTER_STATUSES);
  });
});

describe('statusPatch', () => {
  it('records the channel, who and when for a sent letter', () => {
    expect(statusPatch('Sent by email', 'hr@ambrits.in', 'T')).toEqual({ status: 'Sent by email', sentVia: 'email', sentAt: 'T', sentBy: 'hr@ambrits.in' });
    expect(statusPatch('Sent manually', 'hr@ambrits.in', 'T').sentVia).toBe('manual');
  });

  it('clears who and when when HR moves a letter back to Draft', () => {
    expect(statusPatch('Draft', 'hr@ambrits.in', 'T')).toEqual({ status: 'Draft', sentVia: null, sentAt: null, sentBy: null });
  });

  it('never saves an undefined who', () => {
    expect(statusPatch('Sent manually', undefined, 'T').sentBy).toBe('');
  });
});

describe('sentLetters', () => {
  it('hides drafts from the employee and keeps every sent kind, including the older "Sent"', () => {
    const rows = [{ id: 1, status: 'Draft' }, { id: 2, status: 'Sent by email' }, { id: 3, status: 'Sent manually' }, { id: 4, status: 'Sent' }, { id: 5 }];
    expect(sentLetters(rows).map((l) => l.id)).toEqual([2, 3, 4]);
  });

  it('copes with no list', () => {
    expect(sentLetters(undefined)).toEqual([]);
  });
});
