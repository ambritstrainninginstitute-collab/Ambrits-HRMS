import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { updateEmployee, toast } = vi.hoisted(() => ({ updateEmployee: vi.fn(), toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { updateEmployee } }));
vi.mock('../../../services/ApprovalWorkflowEngine', () => ({ transitionApproval: vi.fn() }));
vi.mock('../../../../../services/AttendanceService', () => ({ default: {} }));
vi.mock('../../../../../components/Toast', () => ({ toast }));

import TeamManagement from '../TeamManagement';

const person = (employeeId, name, extra = {}) => ({ id: `uid-${employeeId}`, employeeId, name, designation: 'Trainer', department: 'Academic Faculty', status: 'Active', ...extra });

const NO_RECORDS = [];
const saveLine =(staff, member, managerName) => {
  // Stable array: the component's default [] is new each render, and its effect on it would re-render forever.
  render(<TeamManagement employees={staff} attendanceRegister={NO_RECORDS} attendanceToday={NO_RECORDS} userRole="admin" />);
  fireEvent.click(screen.getAllByTitle('Reassign team lead, reporting line, or department')[0]);
  fireEvent.change(screen.getByText('Team Member').querySelector('select'), { target: { value: member } });
  fireEvent.change(screen.getByText('Reporting Lead / Manager').querySelector('select'), { target: { value: managerName } });
  fireEvent.click(screen.getByText('Save Reporting Line'));
};

describe('Team: Save Reporting Line keeps the chart field in step', () => {
  beforeEach(() => { vi.clearAllMocks(); updateEmployee.mockResolvedValue({}); });

  it('writes reportsTo with the manager, so an older reportsTo cannot overrule it', async () => {
    saveLine([person('A', 'Asha', { reportsTo: 'C' }), person('B', 'Bina'), person('C', 'Cara')], 'A', 'Bina');
    await waitFor(() => expect(updateEmployee).toHaveBeenCalled());
    expect(updateEmployee.mock.calls[0][1]).toMatchObject({ manager: 'Bina', reportsTo: 'B' });
  });

  it('choosing the Director clears reportsTo', async () => {
    saveLine([person('A', 'Asha', { reportsTo: 'B' }), person('B', 'Bina')], 'A', 'Rashad Ahmed');
    await waitFor(() => expect(updateEmployee).toHaveBeenCalled());
    expect(updateEmployee.mock.calls[0][1]).toMatchObject({ manager: 'Rashad Ahmed', reportsTo: '' });
  });

  it('refuses a loop', () => {
    saveLine([person('A', 'Asha', { reportsTo: 'B' }), person('B', 'Bina')], 'B', 'Asha');
    expect(updateEmployee).not.toHaveBeenCalled();
    expect(toast.error.mock.calls[0].join(' ')).toMatch(/loop/i);
  });
});
