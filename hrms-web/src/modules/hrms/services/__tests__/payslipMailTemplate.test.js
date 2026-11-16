import { describe, it, expect, vi } from 'vitest';
vi.mock('../../../../config/firebase', () => ({ functions: {}, firestore: {} }));
import { fillTemplate, maskEmail, payslipMailData, recipientEmail } from '../hrMailClient';

const slip = { name: 'Asha', netPay: 27000, paidDate: '2026-11-10', payMethod: 'Bank Transfer', cycleEndDate: '2026-11-09' };
describe('R6 payslip mail', () => {
  it('fills known placeholders, leaves unknown ones', () => expect(fillTemplate('Hi {name} {x}', { name: 'A' })).toBe('Hi A {x}'));
  it('default template carries name, month, net, date, mode', () => {
    const { payload } = payslipMailData({ to: 'a@b.com', payslip: slip });
    expect(payload.to).toBe('a@b.com');
    expect(payload.subject).toContain('2026');
    expect(payload.body).toMatch(/Dear Asha[\s\S]*27,000[\s\S]*10-11-2026[\s\S]*Bank Transfer/);
  });
  it('HR template wins', () => {
    expect(payslipMailData({ to: 'a@b.com', payslip: slip, template: { subject: 'S {name}', body: 'B {net}' } }).payload)
      .toMatchObject({ subject: 'S Asha', body: 'B 27,000' });
  });
  it('personal email first, never the login address', () => {
    expect(recipientEmail({ personalEmail: 'me@gmail.com', email: 'x@ambrits.com' })).toBe('me@gmail.com');
    expect(recipientEmail({ email: 'x@ambrits.com' })).toBe('');
  });
  it('masks the address', () => expect(maskEmail('asha.k@gmail.com')).toBe('a***@gmail.com'));
});
