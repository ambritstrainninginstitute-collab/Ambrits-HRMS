// The "new version" bar. A deploy that lands while the bar is open (or another tab holding the old build) used to leave the
// button on "Updating…" for good. After a few seconds with no reload it must fetch the new build itself.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { showUpdateBar } from '../updateBar';

const reload = vi.fn();
const deleted = [];
const unregister = vi.fn();

beforeEach(() => {
  vi.useFakeTimers();
  document.body.innerHTML = '';
  reload.mockClear(); unregister.mockClear(); deleted.length = 0;
  Object.defineProperty(window, 'location', { configurable: true, value: { ...window.location, reload } });
  globalThis.caches = { keys: async () => ['workbox-precache-v2-https://x/', 'unrelated-app-data'], delete: async (k) => { deleted.push(k); return true; } };
  Object.defineProperty(navigator, 'serviceWorker', { configurable: true, value: { getRegistrations: async () => [{ unregister }] } });
});
afterEach(() => { vi.useRealTimers(); });

const press = () => document.querySelector('#app-update-bar button').click();

describe('showUpdateBar', () => {
  it('shows one bar, and Update calls the updater and says Updating', () => {
    const onUpdate = vi.fn();
    showUpdateBar(onUpdate); showUpdateBar(onUpdate);
    expect(document.querySelectorAll('#app-update-bar')).toHaveLength(1);
    press();
    expect(onUpdate).toHaveBeenCalledTimes(1);
    expect(document.querySelector('#app-update-bar button').textContent).toBe('Updating…');
  });

  it('does not reload while the normal update is still working', async () => {
    showUpdateBar(vi.fn()); press();
    await vi.advanceTimersByTimeAsync(3000);
    expect(reload).not.toHaveBeenCalled();
  });

  it('after 4 s with no reload it drops the offline copy of the app and reloads, and leaves service workers (phone alerts) alone', async () => {
    showUpdateBar(vi.fn()); press();
    await vi.advanceTimersByTimeAsync(4500);
    expect(deleted).toEqual(['workbox-precache-v2-https://x/']); // only the app's own precache
    expect(reload).toHaveBeenCalledTimes(1);
    expect(unregister).not.toHaveBeenCalled();
  });

  it('still reloads when the browser has no cache API', async () => {
    delete globalThis.caches;
    showUpdateBar(vi.fn()); press();
    await vi.advanceTimersByTimeAsync(4500);
    expect(reload).toHaveBeenCalledTimes(1);
  });
});
