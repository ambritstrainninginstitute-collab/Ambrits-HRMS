import { describe, it, expect } from 'vitest';
import { PAY_METHODS, paymentPatch, payGateMessage } from '../payrollRules';

describe('payGateMessage (why a payment was stopped at the last attendance check)', () => {
  it('a real change asks HR to check the new figures', () => {
    expect(payGateMessage(['2026-10-05'])).toMatch(/changed since this sheet/);
    expect(payGateMessage(['leave'])).toMatch(/leave for this person changed since this sheet/i);
  });
  it('a row with nothing to compare says how to get out, and does not claim attendance changed', () => {
    const msg = payGateMessage(['unknown']);
    expect(msg).not.toMatch(/changed/);
    expect(msg).toMatch(/Refresh cycle/);
    expect(msg).toMatch(/staff list/);
  });
});

describe('paymentPatch (Mark Paid: date + mode chosen by HR)', () => {
  const today = '2026-10-20';
  it('keeps the chosen date and mode', () => {
    expect(paymentPatch({ paidDate: '2026-10-10', payMethod: 'Cash', employeeId: 'AMB-005' }, today))
      .toEqual({ status: 'Paid', paidDate: '2026-10-10', payMethod: 'Cash', txnId: 'TXN-20261010-05' });
  });
  it('offers Cash first', () => expect(PAY_METHODS[0]).toBe('Cash'));
  it('rejects a missing, malformed or future date', () => {
    expect(() => paymentPatch({ paidDate: '', payMethod: 'Cash' }, today)).toThrow(/date/);
    expect(() => paymentPatch({ paidDate: '10-10-2026', payMethod: 'Cash' }, today)).toThrow(/date/);
    expect(() => paymentPatch({ paidDate: '2026-10-21', payMethod: 'Cash' }, today)).toThrow(/future/);
  });
  it('rejects an unknown mode', () => {
    expect(() => paymentPatch({ paidDate: today, payMethod: 'Bitcoin' }, today)).toThrow(/mode/);
  });
  it('AIMS-linked row read while AIMS was down: refused, never paid with incentive 0', () => {
    expect(() => paymentPatch({ paidDate: today, payMethod: 'Cash', aimsUnavailable: true }, today)).toThrow('AIMS not reachable — incentives unknown');
    expect(paymentPatch({ paidDate: today, payMethod: 'Cash', aimsUnavailable: false }, today).status).toBe('Paid');
  });
});
