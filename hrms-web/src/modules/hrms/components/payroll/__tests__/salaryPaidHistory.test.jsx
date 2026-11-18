import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import SalaryPaidHistory from '../SalaryPaidHistory';

vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { getPayslips: async () => [
  { id: 'x', name: 'A', employeeId: 'E1', monthKey: '2026-10', netPay: 100, paidDate: '2026-11-01', payMethod: 'Bank Transfer', paidBy: 'hr@x.co', data: { txnId: 'UTR1' } },
  { id: 'y', name: 'A', employeeId: 'E1', monthKey: '2026-09', netPay: 90, paidDate: '2026-10-05', source: 'manual', data: {} },
] } }));

describe('Salary Paid History', () => {
  it('shows the paid date as dd/mm/yyyy, reference and who marked it', async () => {
    render(<SalaryPaidHistory />);
    const row = (await screen.findAllByTestId('paid-row'))[0];
    expect(row.textContent).toContain('01/11/2026');
    expect(row.textContent).toContain('UTR1');
    expect(row.textContent).toContain('hr@x.co');
  });
  it('lists a payment recorded later in the archive, tagged, and totals by cycle with the previous one', async () => {
    render(<SalaryPaidHistory />);
    expect(await screen.findByTestId('recorded-later')).toBeTruthy();
    expect(screen.getByTestId('paid-total').textContent).toMatch(/2 payments, total ₹190/);
    fireEvent.change(screen.getByLabelText('Cycle month'), { target: { value: '2026-10' } });
    expect(screen.getByTestId('paid-total').textContent).toMatch(/1 payment, total ₹100.*previous month \(September 2026\): ₹90/);
  });
});
