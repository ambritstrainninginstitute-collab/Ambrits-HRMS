import React from 'react';
import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import PayslipPrint from '../PayslipPrint';

describe('payslip signature block', () => {
  it('has no employee signature; carries the company signature and stamp', () => {
    const { container } = render(<PayslipPrint payslipData={{ name: 'Asha', employeeId: 'E1', baseSalary: 10000, netPay: 10000 }} onClose={() => {}} />);
    expect(screen.queryByText(/Employee Signature/i)).toBeNull();
    expect(screen.getByText('Authorised Signatory')).toBeTruthy();
    expect(container.querySelector('img.payslip-stamp')?.getAttribute('src')).toBe('/ambrits_stamp_seal.png');
    expect(container.querySelector('img.payslip-signature')?.getAttribute('src')).toBe('/ambrits_signature.png');
  });
});
