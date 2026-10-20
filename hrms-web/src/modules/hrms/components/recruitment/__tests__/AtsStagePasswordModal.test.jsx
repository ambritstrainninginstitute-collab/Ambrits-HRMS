import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('../../../services/atsPasswordClient', () => ({
  verifyAtsStagePassword: vi.fn(),
  setAtsStagePassword: vi.fn(),
}));

import AtsStagePasswordModal from '../AtsStagePasswordModal';
import { verifyAtsStagePassword } from '../../../services/atsPasswordClient';

const setup = () => {
  const onSuccess = vi.fn();
  render(
    <AtsStagePasswordModal
      isOpen
      candidate={{ name: 'Test Person', position: 'Trainer' }}
      currentStage="Screening"
      targetStage="Shortlisted"
      onClose={vi.fn()}
      onSuccess={onSuccess}
    />
  );
  fireEvent.change(screen.getByPlaceholderText(/authorization password/i), { target: { value: 'typed-value' } });
  fireEvent.click(screen.getByRole('button', { name: /confirm move/i }));
  return onSuccess;
};

describe('AtsStagePasswordModal (server-side check)', () => {
  beforeEach(() => vi.clearAllMocks());

  it('correct password calls onSuccess exactly once', async () => {
    verifyAtsStagePassword.mockResolvedValue({ ok: true });
    const onSuccess = setup();
    await waitFor(() => expect(onSuccess).toHaveBeenCalledTimes(1));
    expect(verifyAtsStagePassword).toHaveBeenCalledWith('typed-value');
  });

  it('wrong password stays open, shows error, no onSuccess', async () => {
    verifyAtsStagePassword.mockResolvedValue({ ok: false });
    const onSuccess = setup();
    expect(await screen.findByText(/incorrect authorization password/i)).toBeTruthy();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('server call failure fails CLOSED (no onSuccess, generic error)', async () => {
    verifyAtsStagePassword.mockRejectedValue(new Error('network down'));
    const onSuccess = setup();
    expect(await screen.findByText(/could not verify/i)).toBeTruthy();
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it('password not set yet -> tells admin to set one, no onSuccess', async () => {
    verifyAtsStagePassword.mockResolvedValue({ ok: false, notSet: true });
    const onSuccess = setup();
    expect(await screen.findByText(/set an authorization password in ats settings/i)).toBeTruthy();
    expect(onSuccess).not.toHaveBeenCalled();
  });
});
