import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

const db = vi.hoisted(() => ({
  getPayslips: vi.fn(), getPayslipRequests: vi.fn(), requestPayslip: vi.fn(),
  getEmployees: vi.fn(), savePayslip: vi.fn(), resolvePayslipRequest: vi.fn(),
}));
vi.mock('../../../services/HrmsDataAdapter', () => ({ db }));
vi.mock('../PayslipPrint', () => ({ default: () => <div data-testid="payslip-print" /> }));
import PayslipArchive from '../PayslipArchive';
import SalaryPaidHistory from '../SalaryPaidHistory';

const requester = { employeeId: 'AMB-005', name: 'Sana' };
const ready = { id: 'AMB-005_2026-09', monthKey: '2026-09', year: 2026, month: 9, netPay: 18500, paidDate: '2026-10-05', employeeId: 'AMB-005', name: 'Sana', data: { name: 'Sana' } };
const stateOf = (k) => screen.getAllByTestId('payslip-month').find((li) => li.textContent.includes(k));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 15)); // Oct 2026
  localStorage.clear();
  Object.values(db).forEach((f) => f.mockReset());
  db.getPayslips.mockResolvedValue([ready]);
  db.getPayslipRequests.mockResolvedValue([]);
  db.requestPayslip.mockResolvedValue({});
  db.getEmployees.mockResolvedValue([{ employeeId: 'AMB-005', name: 'Sana' }]);
});
afterEach(() => vi.useRealTimers());

describe('PayslipArchive employee branch', () => {
  it('lists months newest first with ready / missing states', async () => {
    render(<PayslipArchive employeeIds={['AMB-005']} requester={requester} />);
    await screen.findAllByTestId('payslip-month');
    const items = screen.getAllByTestId('payslip-month');
    expect(items).toHaveLength(10);
    expect(items[0].textContent).toContain('October 2026');
    expect(stateOf('September 2026').dataset.state).toBe('ready');
    expect(stateOf('September 2026').textContent).toContain('Net ₹18,500');
    expect(stateOf('August 2026').dataset.state).toBe('missing');
    expect(db.getPayslips).toHaveBeenCalledWith({ employeeIds: ['AMB-005'] });
    expect(db.getPayslipRequests).not.toHaveBeenCalled();
  });

  it('Request payslip calls db once, shows Requested, re-click does nothing', async () => {
    render(<PayslipArchive employeeIds={['AMB-005']} requester={requester} />);
    await screen.findAllByTestId('payslip-month');
    const btn = within(stateOf('August 2026')).getByTestId('payslip-request-btn');
    fireEvent.click(btn); fireEvent.click(btn); // double-click in the same tick
    await waitFor(() => expect(stateOf('August 2026').dataset.state).toBe('requested'));
    expect(db.requestPayslip).toHaveBeenCalledTimes(1);
    expect(db.requestPayslip).toHaveBeenCalledWith({ ...requester, monthKey: '2026-08' });
    const done = within(stateOf('August 2026')).getByRole('button', { name: 'Requested' });
    expect(done.disabled).toBe(true);
    fireEvent.click(done);
    expect(db.requestPayslip).toHaveBeenCalledTimes(1);
    expect(JSON.parse(localStorage.getItem('payslipReq:AMB-005'))).toEqual(['2026-08']);
  });

  it('a failed request shows an error and stays requestable', async () => {
    db.requestPayslip.mockRejectedValueOnce(new Error('denied'));
    render(<PayslipArchive employeeIds={['AMB-005']} requester={requester} />);
    await screen.findAllByTestId('payslip-month');
    fireEvent.click(within(stateOf('August 2026')).getByTestId('payslip-request-btn'));
    expect((await screen.findByRole('alert')).textContent).toBe('denied');
    expect(stateOf('August 2026').dataset.state).toBe('missing');
  });

  it('a request made earlier shows Requested after reload', async () => {
    localStorage.setItem('payslipReq:AMB-005', JSON.stringify(['2026-07']));
    render(<PayslipArchive employeeIds={['AMB-005']} requester={requester} />);
    await screen.findAllByTestId('payslip-month');
    expect(stateOf('July 2026').dataset.state).toBe('requested');
    expect(within(stateOf('July 2026')).queryByTestId('payslip-request-btn')).toBeNull();
  });

  it('Download on a ready month opens the payslip', async () => {
    render(<PayslipArchive employeeIds={['AMB-005']} requester={requester} />);
    await screen.findAllByTestId('payslip-month');
    fireEvent.click(within(stateOf('September 2026')).getByRole('button', { name: /Download/ }));
    expect(screen.getByTestId('payslip-print')).toBeTruthy();
  });
});

describe('Payments & payslips page (HR)', () => {
  it('shows pending requests and opens the generate form prefilled', async () => {
    db.getPayslipRequests.mockResolvedValue([{ id: 'payslipreq_AMB-005_2026-08', employeeId: 'AMB-005', employeeName: 'Sana', monthKey: '2026-08' }]);
    render(<SalaryPaidHistory />);
    const box = await screen.findByTestId('payslip-requests');
    expect(box.textContent).toContain('Payslip requests (1)');
    expect(box.textContent).toContain('August 2026');
    expect(screen.queryByTestId('payslip-generate-form')).toBeNull();
    fireEvent.click(within(box).getByRole('button', { name: 'Create payslip' }));
    const form = await screen.findByTestId('payslip-generate-form');
    await waitFor(() => expect(within(form).getByLabelText('Employee').value).toBe('AMB-005'));
    expect(within(form).getByLabelText('Month').value).toBe('2026-08');
  });

  it('saving from a request prefill saves the payslip and resolves the request', async () => {
    db.getPayslipRequests.mockResolvedValue([{ id: 'req1', employeeId: 'AMB-005', employeeName: 'Sana', monthKey: '2026-08' }]);
    render(<SalaryPaidHistory />);
    fireEvent.click(await screen.findByRole('button', { name: 'Create payslip' }));
    const form = await screen.findByTestId('payslip-generate-form');
    fireEvent.change(within(form).getByTestId('line-baseSalary'), { target: { value: '20000' } });
    expect(within(form).getByLabelText('Paid date').value).toBe(''); // no silent "today"
    fireEvent.click(within(form).getByRole('button', { name: 'Save payslip' }));
    expect((await within(form).findByRole('alert')).textContent).toMatch(/payment date/);
    expect(db.savePayslip).not.toHaveBeenCalled();
    fireEvent.change(within(form).getByLabelText('Paid date'), { target: { value: '2026-09-05' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Save payslip' }));
    await waitFor(() => expect(db.resolvePayslipRequest).toHaveBeenCalledWith('req1'));
    expect(db.savePayslip).toHaveBeenCalledTimes(1);
    expect(db.savePayslip.mock.calls[0][0]).toMatchObject({ employeeId: 'AMB-005', netPay: 20000, paidDate: '2026-09-05', source: 'manual' });
    await waitFor(() => expect(screen.queryByTestId('payslip-generate-form')).toBeNull());
  });

  it('Record a payment opens a blank form when nothing is due; no requests box when none', async () => {
    render(<SalaryPaidHistory />);
    await screen.findByTestId('record-past-payment');
    expect(screen.queryByTestId('payslip-requests')).toBeNull();
    fireEvent.click(screen.getByTestId('record-past-payment'));
    expect((await screen.findByTestId('payslip-generate-form'))).toBeTruthy();
    expect(db.getPayslips).toHaveBeenCalledWith({});
  });
});
