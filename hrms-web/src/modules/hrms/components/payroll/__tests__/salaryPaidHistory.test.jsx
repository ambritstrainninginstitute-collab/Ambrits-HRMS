import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import SalaryPaidHistory from '../SalaryPaidHistory';

vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { getPayslips: async () => [{ id: 'x', name: 'A', employeeId: 'E1', monthKey: '2026-10', netPay: 1, paidDate: '2026-11-01' }] } }));

describe('Salary Paid History', () => {
  it('shows the paid date as dd/mm/yyyy', async () => {
    render(<SalaryPaidHistory />);
    expect((await screen.findByTestId('paid-row')).textContent).toContain('01/11/2026');
  });
});
