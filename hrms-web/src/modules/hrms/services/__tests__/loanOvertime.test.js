import { describe, it, expect } from 'vitest';
import { payrollBreakdown, overtimeHoursInCycle, loanAfterPayment } from '../payrollRules';
import { correctionPatch } from '../attendanceCorrection';

describe('loan balance', () => {
  const loan = { principal: 10000, emi: 3000, recovered: 9000 };
  it('caps EMI at remaining balance, override too', () => {
    expect(payrollBreakdown({ baseSalary: 20000, customLoanEmi: 3000, loan }).loanEmi).toBe(1000);
    expect(payrollBreakdown({ baseSalary: 20000, customLoanEmi: 500, loan }).loanEmi).toBe(500);
    expect(payrollBreakdown({ customLoanEmi: 3000, loan: { ...loan, recovered: 10000 } }).loanEmi).toBe(0);
    expect(payrollBreakdown({ baseSalary: 20000, customLoanEmi: 3000, loan }).loanBalance).toBe(1000);
    expect(payrollBreakdown({ customLoanEmi: 700 }).loanEmi).toBe(700); // no loan record: plain EMI
  });
  it('paid adds, undo subtracts, never below 0 or above principal', () => {
    expect(loanAfterPayment(loan, 1000)).toEqual({ ...loan, recovered: 10000 });
    expect(loanAfterPayment(loan, -1000)).toEqual({ ...loan, recovered: 8000 });
    expect(loanAfterPayment(loan, 5000).recovered).toBe(10000);
    expect(loanAfterPayment(null, 100)).toBe(null);
  });
});

describe('overtime', () => {
  it('sums hours beyond shift', () => {
    expect(overtimeHoursInCycle([{ worked: 10, shift: 9 }, { worked: 8, shift: 9 }, { worked: 11.5, shift: 9 }])).toBe(3.5);
  });
  it('pays only HR-entered hours (attendance hours are a suggestion), with multiplier', () => {
    const row = { baseSalary: 26000, shiftHours: 10, wageDays: 26, overtimeMultiplier: 1.5, autoOvertimeHours: 2 };
    expect(payrollBreakdown(row).overtime).toBe(0); // never paid silently
    expect(payrollBreakdown({ ...row, overtimeHours: 2 }).overtime).toBe(300); // 100/h * 2h * 1.5
    expect(payrollBreakdown({ ...row, overtimeHours: 4 }).overtime).toBe(600);
    expect(payrollBreakdown({ ...row, overtimeHours: 0 }).overtime).toBe(0);
  });
});

describe('attendance correction', () => {
  it('builds check in/out from date + times, validates', () => {
    const p = correctionPatch({ date: '2026-10-05', inTime: '09:05', outTime: '18:10' });
    expect(new Date(p.checkInTime).getHours()).toBe(9);
    expect(new Date(p.checkOutTime).getMinutes()).toBe(10);
    expect(() => correctionPatch({ date: '2026-10-05', inTime: '18:00', outTime: '09:00' })).toThrow();
    expect(() => correctionPatch({ date: '', inTime: '09:00', outTime: '10:00' })).toThrow();
  });
});
