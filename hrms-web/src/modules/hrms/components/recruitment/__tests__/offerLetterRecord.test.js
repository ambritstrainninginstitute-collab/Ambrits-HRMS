import { describe, it, expect } from 'vitest';
import { buildOfferLetterRecord } from '../offerLetterRecord';
import { sentLetters } from '../../letters/letterStatus';

const NOW = '2026-10-20T10:00:00.000Z';
const candidate = { id: 'c1', name: 'Safa Mahveen', position: 'Faculty Trainer', department: 'Academic', email: 'safa@gmail.com' };
const offer = { offeredSalary: 45000, joiningDate: '2026-11-01', workLocation: 'Mehdipatnam', recipientEmail: 'safa.new@gmail.com', sendEmail: true, offerNotes: 'Probation 3 months' };
const rec = (over = {}) => buildOfferLetterRecord({ candidate, offerData: offer, mailRes: { sent: true }, by: 'hr@ambrits.com', now: NOW, ...over });

describe('offer letter record saved from the ATS (must use HR Letters\' own status model)', () => {
  it('email delivered -> "Sent by email" with who/when/how, like HR Letters records it', () => {
    expect(rec()).toMatchObject({ status: 'Sent by email', sentVia: 'email', sentAt: NOW, sentBy: 'hr@ambrits.com' });
  });
  it('email failed or skipped -> stays Draft and is NOT counted as sent', () => {
    for (const mailRes of [{ sent: false, error: 'smtp down' }, { sent: false, skipped: true, reason: 'no email' }, null, undefined]) {
      const r = rec({ mailRes });
      expect(r.status).toBe('Draft');
      expect(r.sentAt).toBeNull();
      expect(sentLetters([r])).toHaveLength(0);
    }
  });
  it('email switched off -> Draft', () => {
    expect(rec({ offerData: { ...offer, sendEmail: false }, mailRes: null }).status).toBe('Draft');
  });
  it('never invents the legacy "Issued" status', () => {
    expect(['Sent by email', 'Draft']).toContain(rec().status);
  });
  it('keeps the offer terms, the recipient and the letter body on the record', () => {
    const r = rec();
    expect(r).toMatchObject({ templateId: 'LT-OFF', templateName: 'Offer Letter', candidateId: 'c1', employeeName: 'Safa Mahveen', generatedBy: 'hr@ambrits.com' });
    expect(r.contentData).toMatchObject({ salary: 45000, joiningDate: '2026-11-01', location: 'Mehdipatnam', recipientEmail: 'safa.new@gmail.com', offerNotes: 'Probation 3 months', designation: 'Faculty Trainer' });
    expect(typeof r.contentData.letterBody).toBe('string');
    expect(r.contentData.letterBody.length).toBeGreaterThan(50);
  });
  it('HR\'s edited letter text wins over the generated one', () => {
    expect(rec({ offerData: { ...offer, letterBody: 'Custom wording' } }).contentData.letterBody).toBe('Custom wording');
  });
});
