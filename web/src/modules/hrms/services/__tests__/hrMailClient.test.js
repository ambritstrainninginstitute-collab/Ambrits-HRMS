import { describe, it, expect } from 'vitest';
import { pdfToBase64, letterMailData, assetMailData, recipientEmail } from '../hrMailClient';

describe('hrMailClient pure builders', () => {
  it('pdfToBase64: strips the data-uri prefix, keeps only the base64', () => {
    const pdf = { output: () => 'data:application/pdf;filename=Offer.pdf;base64,QUJD' };
    expect(pdfToBase64(pdf)).toBe('QUJD');
  });

  it('letterMailData: wraps the letter payload for the callable', () => {
    const d = letterMailData({ to: 'a@b.com', subject: 'S', body: 'B', pdfBase64: 'QUJD', fileName: 'Offer.pdf', letterId: 'L1' });
    expect(d.kind).toBe('letter');
    expect(d.payload).toMatchObject({ to: 'a@b.com', subject: 'S', body: 'B', pdfBase64: 'QUJD', fileName: 'Offer.pdf', letterId: 'L1' });
  });

  it('assetMailData: normalises fields and defaults the assigned date to today', () => {
    const d = assetMailData({ to: 'a@b.com', asset: { name: 'Laptop', category: 'Hardware', serialNumber: 'SN-9', assetId: 'AST-1', custodianName: 'Safa' } });
    expect(d.kind).toBe('asset_assigned');
    expect(d.payload.to).toBe('a@b.com');
    expect(d.payload.asset).toMatchObject({ name: 'Laptop', category: 'Hardware', serialNumber: 'SN-9', assetId: 'AST-1', custodianName: 'Safa' });
    expect(d.payload.asset.assignedDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it('recipientEmail: personal wins over work, trims, empty when none', () => {
    expect(recipientEmail({ personalEmail: ' p@x.com ', email: 'w@x.com' })).toBe('p@x.com');
    expect(recipientEmail({ email: 'w@x.com' })).toBe('w@x.com');
    // the login address (name@ambrits.com) has no real mailbox: never mailed, HR types the real one
    expect(recipientEmail({ email: 'alhannan@ambrits.com' })).toBe('');
    expect(recipientEmail({ personalEmail: 'x@AMBRITS.com' })).toBe('');
    expect(recipientEmail({ personalEmail: 'al@gmail.com', email: 'alhannan@ambrits.com' })).toBe('al@gmail.com');
    expect(recipientEmail({})).toBe('');
    expect(recipientEmail(null)).toBe('');
  });
});
