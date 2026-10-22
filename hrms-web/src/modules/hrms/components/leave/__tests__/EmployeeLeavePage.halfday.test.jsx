import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const db = vi.hoisted(() => ({ addLeaveRequest: vi.fn(), subscribeToLiveLeaves: vi.fn(), subscribeLeavePolicy: vi.fn(), subscribeEmployees: vi.fn() }));
const toast = vi.hoisted(() => ({ success: vi.fn(), error: vi.fn() }));
vi.mock('../../../services/HrmsDataAdapter', () => ({ db }));
vi.mock('../../../../../components/Toast', () => ({ toast }));
import EmployeeLeavePage from '../EmployeeLeavePage';

const emp = { employeeId: 'AMB-005', name: 'Sana', designation: 'Trainer', department: 'Ops' };
const TUE = '2026-10-20'; const WED = '2026-10-21';
const setup = () => {
  const { container } = render(<EmployeeLeavePage currentEmployee={emp} />);
  const [start, end] = container.querySelectorAll('input[type="date"]');
  const reason = screen.getByPlaceholderText(/State reason/);
  const duration = screen.getByTestId('ess-leave-duration');
  const submit = () => fireEvent.click(screen.getByRole('button', { name: /Submit Leave Application/ }));
  return { start, end, reason, duration, submit };
};

beforeEach(() => {
  Object.values(db).forEach((f) => f.mockReset());
  toast.success.mockReset(); toast.error.mockReset();
  db.addLeaveRequest.mockResolvedValue('id1');
  db.subscribeToLiveLeaves.mockImplementation((cb) => { cb([]); return () => {}; });
  db.subscribeLeavePolicy.mockImplementation(() => () => {});
  db.subscribeEmployees.mockImplementation(() => () => {});
});

describe('EmployeeLeavePage half-day request', () => {
  it('duration select is locked until exactly one date is picked', () => {
    const { start, end, duration } = setup();
    expect(duration.disabled).toBe(true);
    fireEvent.change(start, { target: { value: TUE } });
    expect(duration.disabled).toBe(false);
    fireEvent.change(end, { target: { value: WED } });
    expect(duration.disabled).toBe(true);
    expect(duration.value).toBe('');
  });

  it('first-half request sends 0.5 day with session, no sandwich, and resets the form', async () => {
    const { start, reason, duration, submit } = setup();
    fireEvent.change(start, { target: { value: TUE } });
    fireEvent.change(duration, { target: { value: 'First' } });
    expect(screen.getByText('0.5 Days Deduction')).toBeTruthy();
    fireEvent.change(reason, { target: { value: 'Doctor visit' } });
    submit();
    await waitFor(() => expect(db.addLeaveRequest).toHaveBeenCalledTimes(1));
    expect(db.addLeaveRequest.mock.calls[0][0]).toMatchObject({
      employeeId: 'AMB-005', fromDate: TUE, toDate: TUE, days: 0.5, totalDays: 0.5, requestedDays: 0.5,
      totalDeductionDays: 0.5, halfDaySession: 'First', isSandwich: false, status: 'Pending_Manager',
    });
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    await waitFor(() => expect(duration.value).toBe(''));
    expect(start.value).toBe('');
  });

  it('second-half session is sent as Second', async () => {
    const { start, reason, duration, submit } = setup();
    fireEvent.change(start, { target: { value: TUE } });
    fireEvent.change(duration, { target: { value: 'Second' } });
    fireEvent.change(reason, { target: { value: 'Errand' } });
    submit();
    await waitFor(() => expect(db.addLeaveRequest).toHaveBeenCalledTimes(1));
    expect(db.addLeaveRequest.mock.calls[0][0]).toMatchObject({ halfDaySession: 'Second', days: 0.5 });
  });

  it('full day on one date sends 1 day and no half-day session', async () => {
    const { start, reason, submit } = setup();
    fireEvent.change(start, { target: { value: TUE } });
    fireEvent.change(reason, { target: { value: 'Personal work' } });
    submit();
    await waitFor(() => expect(db.addLeaveRequest).toHaveBeenCalledTimes(1));
    expect(db.addLeaveRequest.mock.calls[0][0]).toMatchObject({ days: 1, requestedDays: 1, halfDaySession: null });
  });

  it('picking half then widening to a range sends a full-day range, not 0.5', async () => {
    const { start, end, reason, duration, submit } = setup();
    fireEvent.change(start, { target: { value: TUE } });
    fireEvent.change(duration, { target: { value: 'First' } });
    fireEvent.change(end, { target: { value: WED } });
    fireEvent.change(reason, { target: { value: 'Two days off' } });
    submit();
    await waitFor(() => expect(db.addLeaveRequest).toHaveBeenCalledTimes(1));
    const p = db.addLeaveRequest.mock.calls[0][0];
    expect(p.halfDaySession).toBeNull();
    expect(p.days).toBe(2);
  });

  it('missing reason blocks the request', async () => {
    const { start, duration, submit } = setup();
    fireEvent.change(start, { target: { value: TUE } });
    fireEvent.change(duration, { target: { value: 'First' } });
    submit();
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(db.addLeaveRequest).not.toHaveBeenCalled();
  });

  it('a failed save shows an error and keeps the form values', async () => {
    db.addLeaveRequest.mockRejectedValueOnce(new Error('boom'));
    const { start, reason, duration, submit } = setup();
    fireEvent.change(start, { target: { value: TUE } });
    fireEvent.change(duration, { target: { value: 'First' } });
    fireEvent.change(reason, { target: { value: 'Doctor visit' } });
    submit();
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Submission Failed', 'boom'));
    expect(duration.value).toBe('First');
    expect(start.value).toBe(TUE);
  });
});
