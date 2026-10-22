import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const ensureAimsAuth = vi.fn();
const connectAims = vi.fn();
vi.mock('../../../services/AimsAdapter', () => ({ ensureAimsAuth: (...a) => ensureAimsAuth(...a), connectAims: (...a) => connectAims(...a) }));
const { default: ConnectAimsBar } = await import('../ConnectAimsBar');

describe('ConnectAimsBar', () => {
  beforeEach(() => { ensureAimsAuth.mockReset(); connectAims.mockReset(); });

  it('already connected: shows the connected note, no form', async () => {
    ensureAimsAuth.mockResolvedValue({ uid: 'a' });
    render(<ConnectAimsBar defaultEmail="hr@x.com" />);
    expect(await screen.findByText(/AIMS connected/)).toBeTruthy();
    expect(screen.queryByLabelText('AIMS password')).toBeNull();
  });

  it('not connected: signs in with the typed AIMS login once, then shows connected', async () => {
    ensureAimsAuth.mockResolvedValue(null);
    connectAims.mockResolvedValue({ uid: 'a' });
    render(<ConnectAimsBar defaultEmail="HR@x.com" />);
    fireEvent.change(await screen.findByLabelText('AIMS password'), { target: { value: 'aims-pass' } });
    fireEvent.click(screen.getByText('Connect AIMS'));
    await screen.findByText(/AIMS connected/);
    expect(connectAims).toHaveBeenCalledTimes(1);
    expect(connectAims).toHaveBeenCalledWith({ email: 'hr@x.com', password: 'aims-pass' });
  });

  it('wrong AIMS password: error shown, password field cleared, still not connected', async () => {
    ensureAimsAuth.mockResolvedValue(null);
    connectAims.mockResolvedValue(null);
    render(<ConnectAimsBar defaultEmail="hr@x.com" />);
    const pw = await screen.findByLabelText('AIMS password');
    fireEvent.change(pw, { target: { value: 'bad' } });
    fireEvent.click(screen.getByText('Connect AIMS'));
    await screen.findByRole('alert');
    await waitFor(() => expect(pw.value).toBe(''));
    expect(screen.queryByText(/AIMS connected/)).toBeNull();
  });

  it('connected: Sync past payments button runs the sync and shows the counts', async () => {
    ensureAimsAuth.mockResolvedValue({ uid: 'a' });
    const onSync = vi.fn().mockResolvedValue({ written: 1, existing: 2, skipped: 0, failed: 0 });
    render(<ConnectAimsBar defaultEmail="hr@x.com" onSync={onSync} />);
    fireEvent.click(await screen.findByText('Sync past payments'));
    expect(await screen.findByText(/1 added, 2 already there/)).toBeTruthy();
    expect(onSync).toHaveBeenCalledTimes(1);
  });

  it('syncs past payments automatically right after a successful connect', async () => {
    ensureAimsAuth.mockResolvedValue(null);
    connectAims.mockResolvedValue({ uid: 'a' });
    const onSync = vi.fn().mockResolvedValue({ written: 3, existing: 0, skipped: 0, failed: 0 });
    render(<ConnectAimsBar defaultEmail="hr@x.com" onSync={onSync} />);
    fireEvent.change(await screen.findByLabelText('AIMS password'), { target: { value: 'p' } });
    fireEvent.click(screen.getByText('Connect AIMS'));
    expect(await screen.findByText(/3 added/)).toBeTruthy();
    expect(onSync).toHaveBeenCalledTimes(1);
  });
});