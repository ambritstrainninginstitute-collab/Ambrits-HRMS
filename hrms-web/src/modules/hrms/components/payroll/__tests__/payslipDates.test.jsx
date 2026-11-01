import React from 'react';
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import PayslipPrint from '../PayslipPrint';

describe('payslip dates read dd/mm/yyyy', () => {
  it('paid date and appraisal date', () => {
    render(<PayslipPrint payslipData={{ name: 'A', paidDate: '2026-11-01', appraisalPercentage: 5, appraisalDate: '2026-04-01', baseSalary: 100, netPay: 100 }} onClose={() => {}} />);
    expect(screen.getByText('01/11/2026')).toBeTruthy();
    expect(screen.getByText(/on 01\/04\/2026/)).toBeTruthy();
  });
});
