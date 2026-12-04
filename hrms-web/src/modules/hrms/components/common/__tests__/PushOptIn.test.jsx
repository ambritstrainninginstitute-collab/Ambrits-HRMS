import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { init } = vi.hoisted(() => ({ init: vi.fn() }));
vi.mock('../../../../../services/NotificationService', () => ({ default: { init } }));
import PushOptIn from '../PushOptIn';

const setPermission = (permission, answer = permission) => {
  window.Notification = { permission, requestPermission: vi.fn(async () => answer) };
};

describe('PushOptIn (phone alerts)', () => {
  beforeEach(() => {
    init.mockReset();
    localStorage.clear();
    window.PushManager = function PushManager() {};
    Object.defineProperty(navigator, 'serviceWorker', { value: {}, configurable: true });
    navigator.clearAppBadge = vi.fn(async () => {});
  });
  afterEach(() => { delete window.Notification; delete window.PushManager; delete navigator.clearAppBadge; });

  it('not asked yet: shows the card; Turn on asks the phone, then saves the token', async () => {
    setPermission('default', 'granted');
    render(<PushOptIn uid="U1" />);
    fireEvent.click(screen.getByText('Turn on'));
    expect(window.Notification.requestPermission).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(init).toHaveBeenCalledWith('U1'));
    expect(screen.queryByTestId('push-optin')).toBeNull();
  });

  it('person says Block at the phone prompt: no token, card gone', async () => {
    setPermission('default', 'denied');
    render(<PushOptIn uid="U1" />);
    fireEvent.click(screen.getByText('Turn on'));
    await waitFor(() => expect(screen.queryByTestId('push-optin')).toBeNull());
    expect(init).not.toHaveBeenCalled();
  });

  it('already allowed: no card, token refreshed quietly, red number cleared', () => {
    setPermission('granted');
    render(<PushOptIn uid="U1" />);
    expect(screen.queryByTestId('push-optin')).toBeNull();
    expect(init).toHaveBeenCalledWith('U1');
    expect(navigator.clearAppBadge).toHaveBeenCalled();
  });

  it('blocked earlier: never nags', () => {
    setPermission('denied');
    render(<PushOptIn uid="U1" />);
    expect(screen.queryByTestId('push-optin')).toBeNull();
    expect(init).not.toHaveBeenCalled();
  });

  it('Not now: hidden, and not shown again for a week', () => {
    setPermission('default');
    const { unmount } = render(<PushOptIn uid="U1" />);
    fireEvent.click(screen.getByText('Not now'));
    expect(screen.queryByTestId('push-optin')).toBeNull();
    unmount();
    render(<PushOptIn uid="U1" />);
    expect(screen.queryByTestId('push-optin')).toBeNull();
    localStorage.setItem('pushOptInDismissedAt', String(Date.now() - 8 * 24 * 3600 * 1000));
    render(<PushOptIn uid="U1" />);
    expect(screen.getByTestId('push-optin')).toBeTruthy();
  });

  it('browser without push (iPhone Safari tab, not added to Home Screen): nothing, no error', () => {
    delete window.PushManager;
    setPermission('default');
    render(<PushOptIn uid="U1" />);
    expect(screen.queryByTestId('push-optin')).toBeNull();
  });

  it('no login yet: nothing', () => {
    setPermission('default');
    render(<PushOptIn uid="" />);
    expect(screen.queryByTestId('push-optin')).toBeNull();
  });
});
