import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const ensureAimsAuth = vi.fn();
const connectAims = vi.fn();
const disconnectAims = vi.fn();
vi.mock('../../../services/AimsAdapter', () => ({ ensureAimsAuth: (...a) => ensureAimsAuth(...a), connectAims: (...a) => connectAims(...a), disconnectAims: (...a) => disconnectAims(...a) }));
const { default: ConnectAimsBar } = await import('../ConnectAimsBar');

describe('ConnectAimsBar', () => {
  beforeEach(() => { ensureAimsAuth.mockReset(); connectAims.mockReset(); disconnectAims.mockReset(); disconnectAims.mockResolvedValue(); });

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

  it('shows WHICH AIMS account is connected, even a session kept from an older build (no password typed)', async () => {
    ensureAimsAuth.mockResolvedValue({ uid: 'a', email: 'institute@x.com' });
    render(<ConnectAimsBar defaultEmail="hr@x.com" />);
    expect(await screen.findByText(/AIMS connected as institute@x.com/)).toBeTruthy();
  });

  it('Disconnect signs out of AIMS and brings the password form back', async () => {
    ensureAimsAuth.mockResolvedValue({ uid: 'a', email: 'institute@x.com' });
    render(<ConnectAimsBar defaultEmail="hr@x.com" />);
    fireEvent.click(await screen.findByText('Disconnect'));
    expect(await screen.findByLabelText('AIMS password')).toBeTruthy();
    expect(disconnectAims).toHaveBeenCalledTimes(1);
  });

  it('password box does not autofill the HRMS password', async () => {
    ensureAimsAuth.mockResolvedValue(null);
    render(<ConnectAimsBar defaultEmail="hr@x.com" />);
    expect((await screen.findByLabelText('AIMS password')).getAttribute('autocomplete')).toBe('new-password');
  });
});
describe('ConnectAimsBar hostile use', () => {
  beforeEach(() => { ensureAimsAuth.mockReset(); connectAims.mockReset(); disconnectAims.mockReset(); disconnectAims.mockResolvedValue(); });

  it('double click Sync runs one sync', async () => {
    ensureAimsAuth.mockResolvedValue({ uid: 'a' });
    let done; const onSync = vi.fn(() => new Promise((r) => { done = r; }));
    render(<ConnectAimsBar onSync={onSync} />);
    const b = await screen.findByText('Sync past payments');
    fireEvent.click(b); fireEvent.click(b);
    expect(onSync).toHaveBeenCalledTimes(1);
    done({ written: 0, existing: 0, skipped: 0, failed: 0 });
    await screen.findByText(/0 added/);
  });

  it('wrong password three times: error stays, form stays usable', async () => {
    ensureAimsAuth.mockResolvedValue(null);
    connectAims.mockResolvedValue(null);
    render(<ConnectAimsBar defaultEmail="hr@x.com" />);
    for (let i = 0; i < 3; i++) {
      fireEvent.change(await screen.findByLabelText('AIMS password'), { target: { value: `bad${i}` } });
      fireEvent.click(screen.getByText('Connect AIMS'));
      await screen.findByRole('alert');
      await waitFor(() => expect(screen.getByText('Connect AIMS').disabled).toBe(false));
    }
    expect(connectAims).toHaveBeenCalledTimes(3);
  });

  it('connect that throws does not leave the button stuck on Connecting', async () => {
    ensureAimsAuth.mockResolvedValue(null);
    connectAims.mockRejectedValue(new Error('network'));
    render(<ConnectAimsBar defaultEmail="hr@x.com" />);
    fireEvent.change(await screen.findByLabelText('AIMS password'), { target: { value: 'p' } });
    fireEvent.click(screen.getByText('Connect AIMS'));
    await screen.findByRole('alert');
    expect(screen.getByText('Connect AIMS').disabled).toBe(false);
  });

  it('sync that reports not connected says so', async () => {
    ensureAimsAuth.mockResolvedValue({ uid: 'a' });
    render(<ConnectAimsBar onSync={vi.fn().mockResolvedValue({ aims: 'skipped' })} />);
    fireEvent.click(await screen.findByText('Sync past payments'));
    expect(await screen.findByText('AIMS is not connected.')).toBeTruthy();
  });
});
