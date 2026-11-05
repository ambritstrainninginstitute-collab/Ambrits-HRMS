import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PayslipPrint from '../PayslipPrint';

const slip = (o) => ({ name: 'A', baseSalary: 26000, netPay: 17000, absentDays: 0, daysPresent: 17, lopDays: 9, lopDeduction: 9000, ...o });

describe('payslip days row for a joiner or leaver', () => {
  it('a part-period slip says the days were not payable, not that the person was on Loss of Pay', () => {
    render(<PayslipPrint payslipData={slip({ partialCycle: { fromKey: '2026-10-10', toKey: '2026-10-31' } })} onClose={() => {}} />);
    expect(screen.getByText('Days Not Payable (part period)')).toBeTruthy();
    expect(screen.queryByText('Loss of Pay (LOP) Days')).toBeNull();
  });
  it('a full-period slip keeps the LOP days row', () => {
    render(<PayslipPrint payslipData={slip({ absentDays: 9 })} onClose={() => {}} />);
    expect(screen.getByText('Loss of Pay (LOP) Days')).toBeTruthy();
  });
});
