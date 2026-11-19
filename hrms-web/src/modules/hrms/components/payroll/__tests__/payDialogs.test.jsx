import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const verify = vi.fn();
const getUrl = vi.fn();
const getPayslips = vi.fn();
vi.mock('../../../services/atsPasswordClient', () => ({ verifyPayrollPassword: (...a) => verify(...a) }));
vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { getPaymentProofUrl: (...a) => getUrl(...a), getPayslips: (...a) => getPayslips(...a) } }));

import MarkPaidDialog, { PayrollPasswordDialog } from '../MarkPaidDialog';
import SalaryPaidHistory from '../SalaryPaidHistory';

const row = { id: 'pay-A', name: 'Asha', cycleWindowLabel: '19 Sep – 18 Oct', cycleState: 'finished', coveredDays: 1, lopDays: 1, lopDeduction: 1000 };
const png = new File(['x'], 'gpay.png', { type: 'image/png' });
const open = (over = {}) => {
  const onConfirm = vi.fn().mockResolvedValue();
  render(<MarkPaidDialog row={{ ...row, ...over }} netPay={25000} today="2026-10-20" onCancel={() => {}} onConfirm={onConfirm} />);
  return onConfirm;
};
const password = () => fireEvent.change(screen.getByTestId('pay-password'), { target: { value: 'secret' } });
const confirm = () => fireEvent.click(screen.getByTestId('pay-confirm'));

beforeEach(() => { verify.mockReset(); verify.mockResolvedValue({ ok: true }); getUrl.mockReset(); getPayslips.mockReset(); });

describe('Mark Paid dialog', () => {
  it('offers UPI, Cash and Bank transfer (no cheque)', () => {
    open();
    expect(screen.getByTestId('pay-mode-upi')).toBeInTheDocument();
    expect(screen.getByTestId('pay-mode-cash')).toBeInTheDocument();
    expect(screen.getByTestId('pay-mode-bank')).toBeInTheDocument();
    expect(screen.queryByText(/Cheque/)).toBeNull();
    fireEvent.click(screen.getByTestId('pay-mode-bank'));
    expect(screen.getByTestId('pay-ref')).toBeInTheDocument(); // bank transfer asks for its reference number
  });
  it('UPI without a screenshot is refused before the password is checked', async () => {
    const onConfirm = open();
    fireEvent.click(screen.getByTestId('pay-mode-upi'));
    password(); confirm();
    expect(await screen.findByRole('alert')).toHaveTextContent(/screenshot/i);
    expect(verify).not.toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
  it('a file that is not an image is refused', async () => {
    open();
    fireEvent.click(screen.getByTestId('pay-mode-upi'));
    fireEvent.change(screen.getByTestId('pay-proof'), { target: { files: [new File(['x'], 'a.exe', { type: 'application/x-msdownload' })] } });
    password(); confirm();
    expect(await screen.findByRole('alert')).toHaveTextContent(/JPG/);
  });
  it('UPI with a screenshot and the right password pays', async () => {
    const onConfirm = open();
    fireEvent.click(screen.getByTestId('pay-mode-upi'));
    fireEvent.change(screen.getByTestId('pay-proof'), { target: { files: [png] } });
    password(); confirm();
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
    expect(onConfirm.mock.calls[0][0]).toMatchObject({ payMethod: 'UPI', paidDate: '2026-10-20', proofFile: png });
  });
  it('Cash needs no screenshot', async () => {
    const onConfirm = open();
    fireEvent.click(screen.getByTestId('pay-mode-cash'));
    expect(screen.queryByTestId('pay-proof')).toBeNull();
    password(); confirm();
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
    expect(onConfirm.mock.calls[0][0]).toMatchObject({ payMethod: 'Cash', proofFile: null });
  });
  it('wrong password: not paid; server failure: not paid (fails closed)', async () => {
    verify.mockResolvedValueOnce({ ok: false });
    const onConfirm = open();
    fireEvent.click(screen.getByTestId('pay-mode-cash'));
    password(); confirm();
    expect(await screen.findByRole('alert')).toHaveTextContent(/Incorrect/);
    verify.mockRejectedValueOnce(new Error('down'));
    confirm();
    await screen.findByText(/Could not verify/);
    expect(onConfirm).not.toHaveBeenCalled();
  });
  it('password not set yet says so', async () => {
    verify.mockResolvedValueOnce({ ok: false, notSet: true });
    open();
    fireEvent.click(screen.getByTestId('pay-mode-cash'));
    password(); confirm();
    expect(await screen.findByRole('alert')).toHaveTextContent(/User access/);
  });
  it('a failed payment stays open and shows why', async () => {
    const onConfirm = open();
    onConfirm.mockRejectedValueOnce(new Error('Already paid.'));
    fireEvent.click(screen.getByTestId('pay-mode-cash'));
    password(); confirm();
    expect(await screen.findByRole('alert')).toHaveTextContent('Already paid.');
  });
  it('warns when the cycle is still running, and shows the day facts', () => {
    open({ cycleState: 'running' });
    expect(screen.getByTestId('pay-running-warning')).toBeInTheDocument();
    expect(screen.getByTestId('pay-facts')).toHaveTextContent(/1 absent day.*paid leave/);
  });
});

describe('payroll password dialog (Undo)', () => {
  it('runs only after the server accepts the password', async () => {
    const onConfirm = vi.fn().mockResolvedValue();
    render(<PayrollPasswordDialog title="Undo" onCancel={() => {}} onConfirm={onConfirm} />);
    password();
    verify.mockResolvedValueOnce({ ok: false });
    fireEvent.click(screen.getByTestId('pay-confirm'));
    await screen.findByRole('alert');
    expect(onConfirm).not.toHaveBeenCalled();
    fireEvent.click(screen.getByTestId('pay-confirm'));
    await waitFor(() => expect(onConfirm).toHaveBeenCalled());
  });
});

describe('Salary Paid History', () => {
  const slips = [
    { id: 'A_2026-10', employeeId: 'A', name: 'Asha', monthKey: '2026-10', cycleLabel: '19 Sep – 18 Oct', netPay: 25000, paidDate: '2026-10-20', payMethod: 'UPI', paidBy: 'hr@x.com', paymentProof: { path: 'hrms_payment_proofs/A/p.png' } },
    { id: 'B_2026-10', employeeId: 'B', name: 'Bilal', monthKey: '2026-10', cycleLabel: '10 Sep – 9 Oct', netPay: 20000, paidDate: '2026-10-11', payMethod: 'Cash' },
    { id: 'A_2026-09', employeeId: 'A', name: 'Asha', monthKey: '2026-09', cycleLabel: '19 Aug – 18 Sep', netPay: 24000, paidDate: '2026-09-20', payMethod: 'Bank Transfer' },
    { id: 'C_2026-08', employeeId: 'C', name: 'Old', monthKey: '2026-08', netPay: 1, source: 'manual' },
  ];
  it('lists payments (one typed in the archive tagged Recorded later), filters by cycle month and person', async () => {
    getPayslips.mockResolvedValue(slips);
    render(<SalaryPaidHistory />);
    expect(await screen.findAllByTestId('paid-row')).toHaveLength(4);
    expect(screen.getAllByTestId('recorded-later')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Cycle month'), { target: { value: '2026-09' } });
    expect(screen.getAllByTestId('paid-row')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Cycle month'), { target: { value: '' } });
    fireEvent.change(screen.getByLabelText('Search employee'), { target: { value: 'bilal' } });
    expect(screen.getAllByTestId('paid-row')).toHaveLength(1);
  });
  it('opening a UPI payment shows its stored screenshot; cash says cash', async () => {
    getPayslips.mockResolvedValue(slips);
    getUrl.mockResolvedValue('https://proof/p.png');
    render(<SalaryPaidHistory />);
    const rows = await screen.findAllByTestId('paid-row');
    fireEvent.click(rows[0]);
    expect(await screen.findByAltText(/proof/i)).toHaveAttribute('src', 'https://proof/p.png');
    expect(getUrl).toHaveBeenCalledWith('hrms_payment_proofs/A/p.png');
    fireEvent.click(screen.getByTestId('paid-close'));
    fireEvent.click(screen.getAllByTestId('paid-row')[1]);
    expect(await screen.findByTestId('paid-detail')).toHaveTextContent(/Cash/);
    expect(screen.queryByAltText(/proof/i)).toBeNull();
  });
  it('a read failure is said plainly, not shown as no payments', async () => {
    getPayslips.mockRejectedValue(new Error('denied'));
    render(<SalaryPaidHistory />);
    expect(await screen.findByRole('alert')).toHaveTextContent(/could not/i);
  });
});
