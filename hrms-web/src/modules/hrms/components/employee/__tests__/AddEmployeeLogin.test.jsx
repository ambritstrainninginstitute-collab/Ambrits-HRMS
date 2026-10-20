import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { adminCreateUser, addEmployee } = vi.hoisted(() => ({ adminCreateUser: vi.fn(), addEmployee: vi.fn() }));
vi.mock('../../../../../context/AuthContext', () => ({ useAuth: () => ({ adminCreateUser }) }));
vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { addEmployee } }));
vi.mock('../../../config/HrmsConfig', () => ({ useHrmsConfig: () => ({ config: {} }) }));
vi.mock('../../../services/loginAccountSync', () => ({ syncWfhToLogin: vi.fn() }));
vi.mock('../../../hooks/useSharedPasswordForNewHires', () => ({ SHARED_EMPLOYEE_PASSWORD: 'Employee@123' }));
vi.mock('../../../../../components/Toast', () => ({ toast: { success: vi.fn(), error: vi.fn(), warning: vi.fn() } }));

import EmployeeDatabase from '../EmployeeDatabase';

const fill = (placeholder, value) => fireEvent.change(screen.getByPlaceholderText(placeholder), { target: { value } });

describe('Add Employee: the admin creates the login every time', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    adminCreateUser.mockResolvedValue({ uid: 'uid-9', employeeId: 'AMB-009' });
    addEmployee.mockResolvedValue();
  });

  const openAndFill = () => {
    render(<EmployeeDatabase employees={[]} setEmployees={vi.fn()} />);
    fireEvent.click(screen.getByText(/\+ Add Employee/));
    fill('e.g. Farhan Siddiqui', 'Farhan Siddiqui');
    fill('e.g. farhan@ambrits.com', 'farhan@ambrits.com');
    fill('e.g. farhan@gmail.com', 'farhan.s@gmail.com');
  };

  it('office staff (not work-from-home): login created with the typed password + biometric number; personal email saved', async () => {
    openAndFill();
    fireEvent.change(screen.getByTestId('new-emp-password'), { target: { value: 'Farhan#26' } });
    fireEvent.change(screen.getByTestId('new-emp-biometric'), { target: { value: 'No. 12' } });
    fireEvent.submit(screen.getByTestId('new-emp-password').closest('form'));
    await waitFor(() => expect(adminCreateUser).toHaveBeenCalled());
    expect(adminCreateUser).toHaveBeenCalledWith(expect.objectContaining({
      email: 'farhan@ambrits.com', password: 'Farhan#26', hikvisionId: '12', allowWFH: false, role: 'employee',
    }));
    await waitFor(() => expect(addEmployee).toHaveBeenCalledWith(expect.objectContaining({
      email: 'farhan@ambrits.com', personalEmail: 'farhan.s@gmail.com', attendanceUid: 'uid-9', allowWFH: false,
    })));
  });

  it('password is pre-filled with a random 10-char one, never the shared Employee@123', () => {
    openAndFill();
    const pw = screen.getByTestId('new-emp-password').value;
    expect(pw).toHaveLength(10);
    expect(pw).not.toBe('Employee@123');
  });

  it('a password under 6 characters stops it: no login, nothing saved', async () => {
    openAndFill();
    fireEvent.change(screen.getByTestId('new-emp-password'), { target: { value: '123' } });
    fireEvent.submit(screen.getByTestId('new-emp-password').closest('form'));
    await new Promise((r) => setTimeout(r, 20));
    expect(adminCreateUser).not.toHaveBeenCalled();
    expect(addEmployee).not.toHaveBeenCalled();
  });

  it('login creation fails (e.g. biometric number taken): nothing is saved', async () => {
    adminCreateUser.mockRejectedValue(new Error('Biometric number 12 already belongs to Safa.'));
    openAndFill();
    fireEvent.submit(screen.getByTestId('new-emp-password').closest('form'));
    await waitFor(() => expect(adminCreateUser).toHaveBeenCalled());
    expect(addEmployee).not.toHaveBeenCalled();
  });
});
