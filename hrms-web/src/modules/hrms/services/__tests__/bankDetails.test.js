import { describe, it, expect } from 'vitest';
import { bankOf, maskAccount, bankLine } from '../payrollRules';

describe('R11 bank details: one reader, profile wins', () => {
  it('reads the profile bank object', () => {
    expect(bankOf({ bank: { bankName: 'HDFC', accountNumber: '1234567890', ifsc: 'HDFC0001' } }))
      .toEqual({ bankName: 'HDFC', accountNumber: '1234567890', ifsc: 'HDFC0001' });
  });
  it('falls back to legacy flat fields (no dash for imported staff)', () => {
    expect(bankOf({ bankAccount: '555', bankName: 'SBI' })).toMatchObject({ accountNumber: '555', bankName: 'SBI' });
  });
  it('fresh profile edit beats a stale flat value', () => {
    expect(bankOf({ bankAccount: 'OLD', bank: { accountNumber: 'NEW' } }).accountNumber).toBe('NEW');
  });
  it('blank everywhere -> empty strings, never throws', () => {
    expect(bankOf(null)).toEqual({ bankName: '', accountNumber: '', ifsc: '' });
  });
  it('masks all but the last 4 digits', () => {
    expect(maskAccount('1234567890')).toBe('XXXXXX7890');
    expect(maskAccount('')).toBe('');
  });
  it('payslip line: name + masked A/C + IFSC, or Not on file', () => {
    expect(bankLine({ bankName: 'HDFC', bankAccount: '1234567890', ifsc: 'H1' })).toBe('HDFC · A/C XXXXXX7890 · IFSC H1');
    expect(bankLine({})).toBe('Not on file');
  });
});
