import { describe, it, expect } from 'vitest';
import { buildPayslipPdf } from '../payslipPdf';
import { withProfileBank } from '../../../services/payrollRules';

const slip = { name: 'Safa Mahveen', employeeId: 'AMB-003', designation: 'Trainer', department: 'Academic Faculty', workingDays: 26, daysPresent: 25, absentDays: 1,
  paidDate: '2026-11-10', payMethod: 'UPI', cycleWindowLabel: '10 Oct 2026 – 9 Nov 2026', baseSalary: 35000, customIncentive: 2000, netPay: 37000 };

describe('payslip PDF and bank details', () => {
  it('the emailed PDF carries the same name, cycle, bank and net as the payslip', async () => {
    const withBank = withProfileBank(slip, { bank: { bankName: 'HDFC Bank', accountNumber: '50100123456789', ifsc: 'HDFC0001234' } });
    const text = (await buildPayslipPdf(withBank)).output();
    expect(text.startsWith('%PDF')).toBe(true);
    for (const w of ['Safa Mahveen', 'AMB-003', '10 Oct 2026', 'HDFC Bank', 'XXXXXXXXXX6789', 'Rs. 37,000']) expect(text).toContain(w);
  });
  it('bank details saved on the payslip win; blanks come from the profile', () => {
    const d = withProfileBank({ bankAccount: '1111222233' }, { bank: { bankName: 'SBI', accountNumber: '9999', ifsc: 'SBIN0001' } });
    expect(d).toMatchObject({ bankAccount: '1111222233', bankName: 'SBI', ifsc: 'SBIN0001' });
  });
});

describe('payslip person details follow the profile', () => {
  it("department and designation come from the profile's current values, amounts untouched", () => {
    const d = withProfileBank({ department: 'Counselling', designation: 'Counselor', netPay: 18000 }, { department: 'Management', designation: 'Manager' });
    expect(d).toMatchObject({ department: 'Management', designation: 'Manager', netPay: 18000 });
  });
  it('a profile with no department leaves the saved one', () => {
    expect(withProfileBank({ department: 'Counselling' }, {}).department).toBe('Counselling');
  });
});
