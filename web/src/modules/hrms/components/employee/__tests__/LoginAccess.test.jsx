import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { call, httpsCallable, findLoginUid, toast } = vi.hoisted(() => {
  const call = vi.fn();
  return { call, httpsCallable: vi.fn(() => call), findLoginUid: vi.fn(), toast: { success: vi.fn(), error: vi.fn() } };
});
vi.mock('firebase/functions', () => ({ httpsCallable: (...a) => httpsCallable(...a) }));
vi.mock('../../../../../config/firebase', () => ({ functions: {} }));
vi.mock('../../../services/loginAccountSync', () => ({ findLoginUid: (...a) => findLoginUid(...a) }));
vi.mock('../../../../../components/Toast', () => ({ toast }));

import LoginAccess, { passwordProblem } from '../LoginAccess';

const emp = { id: 'AMB-007', name: 'AL Hannan', email: 'alhannan@ambrits.com', personalEmail: 'al@gmail.com' };

describe('LoginAccess (admin: login email + password)', () => {
  beforeEach(() => { vi.clearAllMocks(); httpsCallable.mockImplementation(() => call); call.mockResolvedValue({ data: { success: true } }); findLoginUid.mockResolvedValue('uid-1'); });

  it('passwordProblem: 6+ chars and both boxes match', () => {
    expect(passwordProblem('abc', 'abc')).toMatch(/6/);
    expect(passwordProblem('abcdef', 'abcdeg')).toMatch(/match/);
    expect(passwordProblem('abcdef', 'abcdef')).toBe('');
  });

  it('shows the login email, not the real one', () => {
    render(<LoginAccess employee={emp} />);
    expect(screen.getByTestId('login-email').textContent).toBe('alhannan@ambrits.com');
  });

  it('set password: Save stays off until valid, then calls resetEmployeePassword for the login uid', async () => {
    render(<LoginAccess employee={emp} />);
    fireEvent.click(screen.getByTestId('login-set-password'));
    const save = screen.getByTestId('login-pw-save');
    fireEvent.change(screen.getByTestId('login-pw'), { target: { value: 'New@123' } });
    expect(save).toBeDisabled(); // confirm empty
    fireEvent.change(screen.getByTestId('login-pw2'), { target: { value: 'New@123' } });
    expect(save).not.toBeDisabled();
    fireEvent.click(save);
    await waitFor(() => expect(call).toHaveBeenCalledWith({ targetUserId: 'uid-1', newPassword: 'New@123' }));
    expect(httpsCallable).toHaveBeenCalledWith({}, 'resetEmployeePassword');
    expect(toast.success).toHaveBeenCalled();
  });

  it('change login email: calls updateEmployeeEmail and reports the new email back', async () => {
    const onChanged = vi.fn();
    render(<LoginAccess employee={emp} onLoginEmailChanged={onChanged} />);
    fireEvent.click(screen.getByTestId('login-edit-email'));
    fireEvent.change(screen.getByTestId('login-email-input'), { target: { value: ' Hannan@Ambrits.com ' } });
    fireEvent.click(screen.getByTestId('login-email-save'));
    await waitFor(() => expect(call).toHaveBeenCalledWith({ employeeUid: 'uid-1', newEmail: 'hannan@ambrits.com' }));
    expect(httpsCallable).toHaveBeenCalledWith({}, 'updateEmployeeEmail');
    expect(onChanged).toHaveBeenCalledWith('hannan@ambrits.com');
  });

  it('no login account yet: explains, calls nothing', async () => {
    findLoginUid.mockResolvedValue(null);
    render(<LoginAccess employee={emp} />);
    fireEvent.click(screen.getByTestId('login-set-password'));
    fireEvent.change(screen.getByTestId('login-pw'), { target: { value: 'abcdef' } });
    fireEvent.change(screen.getByTestId('login-pw2'), { target: { value: 'abcdef' } });
    fireEvent.click(screen.getByTestId('login-pw-save'));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('No Login Yet', expect.any(String)));
    expect(call).not.toHaveBeenCalled();
  });

  it('server refuses (not admin): shows the reason', async () => {
    call.mockRejectedValue(new Error('Admin access required.'));
    render(<LoginAccess employee={emp} />);
    fireEvent.click(screen.getByTestId('login-set-password'));
    fireEvent.change(screen.getByTestId('login-pw'), { target: { value: 'abcdef' } });
    fireEvent.change(screen.getByTestId('login-pw2'), { target: { value: 'abcdef' } });
    fireEvent.click(screen.getByTestId('login-pw-save'));
    await waitFor(() => expect(toast.error).toHaveBeenCalledWith('Not Saved', 'Admin access required.'));
  });
});
