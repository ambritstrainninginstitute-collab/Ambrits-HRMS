import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { PayrollPaymentView } from '../PayrollStageViews';

const rows = [
  { id: 'a', employeeId: 'E1', name: 'Safa', department: 'Trainer', status: 'Approved', cycleWindowLabel: '10 Oct 2026 – 9 Nov 2026' },
  { id: 'b', employeeId: 'E2', name: 'Habiba', department: 'Counseling', status: 'Draft' },
  { id: 'c', employeeId: 'E3', name: 'Sabita', department: 'Housekeeping', status: 'Approved' },
];
const employees = [
  { employeeId: 'E1', bank: { bankName: 'Bank of Baroda', accountNumber: '123456789', ifsc: 'BARB0XX' } },
  { employeeId: 'E2' },
  { employeeId: 'E3', bank: { bankName: 'SBI' } },
];

describe('pending payments: pay-to details', () => {
  it('shows bank, account with Copy and IFSC; says when nothing is on file; flags a missing account number', () => {
    const open = vi.fn();
    render(<PayrollPaymentView rows={rows} netOf={() => 1000} employees={employees} onMarkPaid={() => {}} onOpenHistory={open} />);
    const cells = screen.getAllByTestId('pay-to-cell');
    expect(cells[0].textContent).toContain('Bank of Baroda');
    expect(cells[0].textContent).toContain('123456789');
    expect(cells[0].textContent).toContain('IFSC BARB0XX');
    expect(within(cells[0]).getByText('Copy')).toBeTruthy();
    expect(cells[1].textContent).toMatch(/No bank details/);
    expect(cells[2].textContent).toMatch(/Account number missing/);
    expect(screen.getByText('10 Oct 2026 – 9 Nov 2026')).toBeTruthy();
    fireEvent.click(screen.getByTestId('open-full-history'));
    expect(open).toHaveBeenCalled();
  });
});
