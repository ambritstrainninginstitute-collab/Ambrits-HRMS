import React from 'react';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { updateEmployee, toast, live, hrmsConfig } = vi.hoisted(() => ({
  updateEmployee: vi.fn(),
  toast: { success: vi.fn(), error: vi.fn() },
  live: { employees: [], loading: false },
  hrmsConfig: { config: {}, save: () => {} }, // one stable object: Settings re-syncs its form whenever config changes
}));
vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { updateEmployee } }));
vi.mock('../../../context/EmployeeContext', () => ({ useEmployees: () => live }));
vi.mock('../../../config/HrmsConfig', () => ({ useHrmsConfig: () => hrmsConfig }));
vi.mock('../../../../../components/Toast', () => ({ toast }));

import ReportingHierarchyEditor from '../ReportingHierarchyEditor';
import HrmsSettings from '../../settings/HrmsSettings';

const DIRECTOR = { id: 'uid-director', employeeId: 'EMP001', name: 'RASSHAD AHMED', designation: 'Director & Founder', role: 'admin', status: 'Active' };
const person = (employeeId, name, extra = {}) => ({
  id: `uid-${employeeId}`, employeeId, name, designation: `${name} Trainer`, department: 'Academic Faculty', role: 'Trainer', status: 'Active', ...extra,
});
const asha = person('A', 'Asha');
const bina = person('B', 'Bina');
const cara = person('C', 'Cara');

const SESSION_COPIES = 'ambrits_hrms_ui_employee_overrides';
const open = (...staff) => {
  live.employees = [DIRECTOR, ...staff];
  return render(<ReportingHierarchyEditor />);
};
const select = (name) => screen.getByLabelText(`${name} reports to`);
const choose = (name, value) => fireEvent.change(select(name), { target: { value } });

describe('ReportingHierarchyEditor', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    updateEmployee.mockResolvedValue({ success: true });
    sessionStorage.clear();
  });

  it('has one row per active employee with name and designation; not the Director, leavers or hiring-manager logins', () => {
    open(asha, bina, person('X', 'Xena', { status: 'Relieved' }), person('H', 'Hina', { role: 'restricted_admin' }));
    expect(screen.getAllByRole('combobox').map((s) => s.getAttribute('aria-label'))).toEqual(['Asha reports to', 'Bina reports to']);
    expect(screen.getByText('Asha Trainer')).toBeInTheDocument();
  });

  it('lists the Director first, then the others, never the person themselves', () => {
    open(asha, bina, cara);
    expect(within(select('Bina')).getAllByRole('option').map((o) => o.textContent)).toEqual(['RASSHAD AHMED (Director)', 'Asha', 'Cara']);
  });

  it('choosing a manager saves straight away: both the id and the name, under the id updateEmployee resolves', async () => {
    open(asha, bina);
    choose('Asha', 'B');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(updateEmployee).toHaveBeenCalledTimes(1);
    expect(updateEmployee).toHaveBeenCalledWith('uid-A', { reportsTo: 'B', manager: 'Bina' });
    expect(select('Asha').value).toBe('B');
  });

  it('falls back to the employeeId for a record with no doc id', async () => {
    open(person('A', 'Asha', { id: undefined }), bina);
    choose('Asha', 'B');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(updateEmployee).toHaveBeenCalledWith('A', { reportsTo: 'B', manager: 'Bina' });
  });

  it('back to the Director writes an empty id and his name', async () => {
    open({ ...asha, reportsTo: 'B', manager: 'Bina' }, bina);
    choose('Asha', '');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(updateEmployee).toHaveBeenCalledWith('uid-A', { reportsTo: '', manager: 'RASSHAD AHMED' });
    expect(select('Asha').value).toBe('');
  });

  it('refuses a loop before writing, with a clear message, and the select keeps its old value', () => {
    open({ ...asha, reportsTo: 'B' }, bina);
    choose('Bina', 'A');
    expect(updateEmployee).not.toHaveBeenCalled();
    expect(toast.error.mock.calls[0].join(' ')).toMatch(/loop/i);
    expect(select('Bina').value).toBe('');
  });

  it('a change just saved counts for the next loop check, before the live list has refreshed', async () => {
    open(asha, bina);
    choose('Asha', 'B');
    await waitFor(() => expect(select('Bina')).toBeEnabled());
    choose('Bina', 'A');
    expect(updateEmployee).toHaveBeenCalledTimes(1);
    expect(toast.error.mock.calls[0].join(' ')).toMatch(/loop/i);
  });

  it('a failed save says why and the select goes back to its old value', async () => {
    updateEmployee.mockRejectedValueOnce(new Error('Missing or insufficient permissions.'));
    open({ ...asha, reportsTo: 'C' }, bina, cara);
    choose('Asha', 'B');
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(toast.error.mock.calls[0].join(' ')).toMatch(/permissions/);
    expect(toast.success).not.toHaveBeenCalled();
    expect(select('Asha').value).toBe('C');
    expect(select('Asha')).toBeEnabled();
  });

  it('one write at a time: everything is locked while a save is running', async () => {
    let finish;
    updateEmployee.mockReturnValueOnce(new Promise((resolve) => { finish = resolve; }));
    open(asha, bina);
    choose('Asha', 'B');
    expect(select('Asha').value).toBe('B');
    expect(select('Asha')).toBeDisabled();
    expect(select('Bina')).toBeDisabled();
    finish({ success: true });
    await waitFor(() => expect(select('Bina')).toBeEnabled());
  });

  it('shows the people HR must fix at the top with the reason, and nothing when there are none', () => {
    const { unmount } = open({ ...asha, manager: 'Habiba (Senior Counselor)' }, { ...bina, reportsTo: 'GONE' });
    const notice = screen.getByRole('status');
    expect(notice).toHaveTextContent('under the Director');
    expect(notice).toHaveTextContent('Asha');
    expect(notice).toHaveTextContent('Habiba (Senior Counselor)');
    expect(notice).toHaveTextContent('Bina');
    expect(notice).toHaveTextContent('GONE');
    unmount();
    open(asha, bina);
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('someone unmatched can be confirmed under the Director, and leaves the list', async () => {
    open({ ...asha, manager: 'Nobody we know' }, bina);
    expect(select('Asha').value).not.toBe('');
    choose('Asha', '');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(updateEmployee).toHaveBeenCalledWith('uid-A', { reportsTo: '', manager: 'RASSHAD AHMED' });
    expect(screen.queryByRole('status')).toBeNull();
    expect(select('Asha').value).toBe('');
  });

  it("updates this tab's saved-profile copy, which the portal lays over the live list and would otherwise hide the change", async () => {
    sessionStorage.setItem(SESSION_COPIES, JSON.stringify({ 'uid-A': { name: 'Asha', phone: '123', manager: 'Old', reportsTo: 'OLD' } }));
    open(asha, bina);
    choose('Asha', 'B');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(JSON.parse(sessionStorage.getItem(SESSION_COPIES))['uid-A']).toEqual({ name: 'Asha', phone: '123', manager: 'Bina', reportsTo: 'B' });
  });

  it('does not make a saved-profile copy for someone who had none: it would shadow later changes from other tabs', async () => {
    sessionStorage.setItem(SESSION_COPIES, JSON.stringify({ 'uid-B': { phone: '123' } }));
    open(asha, bina);
    choose('Asha', 'B');
    await waitFor(() => expect(toast.success).toHaveBeenCalled());
    expect(JSON.parse(sessionStorage.getItem(SESSION_COPIES))).toEqual({ 'uid-B': { phone: '123' } });
  });

  it('leaves the saved-profile copy alone when the save fails', async () => {
    updateEmployee.mockRejectedValueOnce(new Error('offline'));
    const before = JSON.stringify({ 'uid-A': { manager: 'Old' } });
    sessionStorage.setItem(SESSION_COPIES, before);
    open(asha, bina);
    choose('Asha', 'B');
    await waitFor(() => expect(toast.error).toHaveBeenCalled());
    expect(sessionStorage.getItem(SESSION_COPIES)).toBe(before);
  });

  it('follows the live list when it refreshes', () => {
    const { rerender } = open(asha, bina);
    expect(select('Asha').value).toBe('');
    live.employees = [DIRECTOR, { ...asha, reportsTo: 'B', manager: 'Bina' }, bina];
    rerender(<ReportingHierarchyEditor />);
    expect(select('Asha').value).toBe('B');
  });
});

describe('Settings', () => {
  beforeEach(() => vi.clearAllMocks());

  it('has its own "Reporting hierarchy" section holding the editor', () => {
    live.employees = [DIRECTOR, asha, bina];
    render(<HrmsSettings />);
    expect(screen.queryByLabelText('Asha reports to')).toBeNull();
    fireEvent.click(screen.getByText('Reporting hierarchy'));
    expect(screen.getByLabelText('Asha reports to')).toBeInTheDocument();
  });
});
