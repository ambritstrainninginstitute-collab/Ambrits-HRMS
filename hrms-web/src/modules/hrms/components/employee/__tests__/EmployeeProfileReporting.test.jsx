import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { toast, live } = vi.hoisted(() => ({ toast: { success: vi.fn(), error: vi.fn() }, live: { employees: [] } }));
vi.mock('../../../context/EmployeeContext', () => ({ useEmployees: () => live }));
vi.mock('../LoginAccess', () => ({ default: () => null }));
vi.mock('../../../../../components/Toast', () => ({ toast }));

import EmployeeProfile from '../EmployeeProfile';

const DIRECTOR = { id: 'uid-d', employeeId: 'EMP001', name: 'RASSHAD AHMED', designation: 'Director', department: 'Administration', role: 'admin', status: 'Active', email: 'ambritstrainninginstitute@gmail.com' };
const person = (employeeId, name, extra = {}) => ({ id: `uid-${employeeId}`, employeeId, name, designation: 'Trainer', department: 'Academic Faculty', role: 'Trainer', status: 'Active', email: `${employeeId}@ambrits.com`.toLowerCase(), phone: '9000000000', ...extra });

const edit = (employee, staff) => {
  live.employees = [DIRECTOR, ...staff];
  const onUpdateEmployee = vi.fn();
  render(<EmployeeProfile employee={employee} onClose={() => {}} onUpdateEmployee={onUpdateEmployee} />);
  fireEvent.click(screen.getByText('Edit Details'));
  return onUpdateEmployee;
};
const managerSelect = () => screen.getByText('Reporting Manager').parentElement.querySelector('select');
const save = () => fireEvent.click(screen.getByText('Save Changes'));

describe('EmployeeProfile: Reporting Manager', () => {
  beforeEach(() => vi.clearAllMocks());

  it('is a select that saves both the id and the name', () => {
    const asha = person('A', 'Asha');
    const update = edit(asha, [asha, person('B', 'Bina')]);
    fireEvent.change(managerSelect(), { target: { value: 'B' } });
    save();
    expect(update.mock.calls[0][0]).toMatchObject({ reportsTo: 'B', manager: 'Bina' });
  });

  it('refuses a loop: nothing is saved', () => {
    const asha = person('A', 'Asha');
    const update = edit(asha, [asha, person('B', 'Bina', { reportsTo: 'A' })]);
    fireEvent.change(managerSelect(), { target: { value: 'B' } });
    save();
    expect(update).not.toHaveBeenCalled();
    expect(toast.error.mock.calls[0].join(' ')).toMatch(/loop/i);
  });

  it('saving another field leaves an unmatched manager text alone', () => {
    const asha = person('A', 'Asha', { manager: 'Old text' });
    const update = edit(asha, [asha]);
    save();
    expect(update.mock.calls[0][0].manager).toBe('Old text');
    expect(update.mock.calls[0][0].reportsTo).toBeUndefined();
  });

  it('the Director has no manager to choose', () => {
    edit(DIRECTOR, []);
    expect(screen.queryByText('Reporting Manager')).toBeNull();
  });
});
