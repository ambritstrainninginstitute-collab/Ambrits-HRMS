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
    fireEvent.click(row); // who marked it is in the detail
    expect((await screen.findByTestId('paid-detail')).textContent).toContain('hr@x.co');
  });
  it('lists a payment recorded later in the archive, tagged, and totals by cycle with the previous one', async () => {
    render(<SalaryPaidHistory />);
    expect(await screen.findByTestId('recorded-later')).toBeTruthy();
    expect(screen.getByTestId('paid-total').textContent).toMatch(/2 payments, total ₹190/);
    fireEvent.click(screen.getByTestId('chip-2026-10'));
    expect(screen.getByTestId('paid-total').textContent).toMatch(/1 payment, total ₹100.*previous month \(September 2026\): ₹90/);
  });
  it('month chips show each month with its total; clicking one narrows the list', async () => {
    render(<SalaryPaidHistory />);
    await screen.findAllByTestId('paid-row');
    expect(screen.getByTestId('chip-2026-10').textContent).toMatch(/1 · ₹100/);
    expect(screen.getByTestId('chip-2026-09').textContent).toMatch(/1 · ₹90/);
    fireEvent.click(screen.getByTestId('chip-2026-09'));
    expect(screen.getByTestId('paid-total').textContent).toMatch(/1 payment, total ₹90/);
    fireEvent.click(screen.getByTestId('chip-all'));
    expect(screen.getByTestId('paid-total').textContent).toMatch(/2 payments, total ₹190/);
  });
  it('the payment-mode filter keeps only that mode; Show by month groups under month names', async () => {
    render(<SalaryPaidHistory />);
    await screen.findAllByTestId('paid-row');
    fireEvent.click(screen.getByTestId('more-filters'));
    fireEvent.change(screen.getByLabelText('Payment mode filter'), { target: { value: 'Bank Transfer' } });
    expect(screen.getByTestId('paid-total').textContent).toMatch(/1 payment, total ₹100/);
    fireEvent.click(screen.getByText('Clear all'));
    fireEvent.click(screen.getByTestId('group-month'));
    const heads = screen.getAllByTestId('paid-day').map((h) => h.textContent);
    expect(heads[0]).toContain('October 2026');
    expect(heads[1]).toContain('September 2026');
  });
  it('active filters show as removable chips', async () => {
    render(<SalaryPaidHistory />);
    await screen.findAllByTestId('paid-row');
    fireEvent.click(screen.getByTestId('chip-2026-10'));
    const chips = screen.getByTestId('active-filters');
    expect(chips.textContent).toContain('Month: October 2026');
    fireEvent.click(screen.getByLabelText('Remove Month filter'));
    expect(screen.queryByTestId('active-filters')).toBeNull();
  });
});
