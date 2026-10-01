// [boundary][regression][durability] A tab left open overnight must roll "today" over, and must not leak its timer.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTodayKey } from '../useTodayKey';

const key = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

describe('useTodayKey', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('starts on the current date', () => {
    vi.setSystemTime(new Date(2026, 9, 1, 10, 0, 0));
    const { result } = renderHook(() => useTodayKey(key));
    expect(result.current).toBe('2026-10-01');
  });

  it('rolls over at midnight without a reload', () => {
    vi.setSystemTime(new Date(2026, 9, 1, 23, 59, 30));
    const { result } = renderHook(() => useTodayKey(key));
    expect(result.current).toBe('2026-10-01');
    act(() => { vi.advanceTimersByTime(60 * 1000); }); // the clock is now 00:00:30 on the 2nd
    expect(result.current).toBe('2026-10-02');
  });

  it.each([
    ['month end', new Date(2026, 8, 30, 23, 59, 30), '2026-10-01'],
    ['year end', new Date(2026, 11, 31, 23, 59, 30), '2027-01-01'],
    ['leap day', new Date(2028, 1, 28, 23, 59, 30), '2028-02-29'],
    ['non-leap Feb end', new Date(2027, 1, 28, 23, 59, 30), '2027-03-01'],
  ])('rolls over correctly at %s', (_, start, expected) => {
    vi.setSystemTime(start);
    const { result } = renderHook(() => useTodayKey(key));
    act(() => { vi.advanceTimersByTime(60 * 1000); });
    expect(result.current).toBe(expected);
  });

  it('does not re-render when the date has not changed', () => {
    vi.setSystemTime(new Date(2026, 9, 1, 10, 0, 0));
    let renders = 0;
    renderHook(() => { renders++; return useTodayKey(key); });
    const before = renders;
    act(() => { vi.advanceTimersByTime(10 * 60 * 1000); });
    expect(renders).toBe(before);
  });

  it('[leak] stops its timer on unmount', () => {
    const { unmount } = renderHook(() => useTodayKey(key));
    expect(vi.getTimerCount()).toBe(1);
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
