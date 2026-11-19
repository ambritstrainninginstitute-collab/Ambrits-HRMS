// "Left early" column and popup, on the real services with only Firestore faked. Clock pinned to 31 Oct 2026 IST.
import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor, cleanup } from '@testing-library/react';

const { store, listen, read } = vi.hoisted(() => {
  const s = { days: {}, leaves: [], fail: new Set(), gate: {} };
  const snapOf = (rows) => ({ empty: !rows.length, docs: rows.map((r) => ({ id: r.id, data: () => r })) });
  return {
    store: s,
    listen: vi.fn(() => () => {}),
    read: vi.fn(async (ref) => {
      if (s.gate[ref.path]) await s.gate[ref.path];
      if (s.fail.has(ref.path)) throw new Error('permission-denied');
      if (ref.path === 'leaveRequests') return snapOf(s.leaves);
      return snapOf(s.days[ref.path.split('/')[1]] || []);
    }),
  };
});
vi.mock('../../../../../config/firebase', () => ({ firestore: {}, auth: { currentUser: null }, storage: {}, functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: () => vi.fn() }));
vi.mock('firebase/firestore', async (orig) => ({
  ...(await orig()),
  collection: (_fs, ...p) => ({ path: p.join('/') }),
  doc: (_fs, ...p) => ({ path: p.join('/') }),
  onSnapshot: listen,
  getDocs: read,
  getDocsFromServer: read,
  getDocFromServer: async () => ({ exists: () => false }),
}));

import ShiftManagement from '../ShiftManagement';
import AttendanceService from '../../../../../services/AttendanceService';

const emp = {
  id: 'AMB-103', employeeId: 'AMB-103', name: 'Asha Test', designation: 'Trainer', department: 'Ops',
  workSchedule: { useCustomSchedule: true, startHour: 8, startMinute: 30, endHour: 18, endMinute: 30 },
};
const rec = (day, inT, outT) => ({
  id: 'AMB-103', employeeId: 'AMB-103',
  checkInTimeMs: new Date(`${day}T${inT}:00`).getTime(), checkOutTimeMs: new Date(`${day}T${outT}:00`).getTime(),
});
const count = (n) => screen.findByRole('button', { name: new RegExp(`Asha Test: left early ${n} times`) });
const readsOf = (test) => read.mock.calls.map((c) => c[0].path).filter(test);
const monthInput = (c) => c.querySelector('input[type="month"]');

beforeEach(() => {
  vi.clearAllMocks();
  Object.assign(store, { days: {}, leaves: [], fail: new Set(), gate: {} });
  AttendanceService._dateRecordsCache?.clear();
  AttendanceService._freshReads?.clear();
  AttendanceService._payReadsInFlight?.clear();
  AttendanceService._todayRecordsCache = {};
  localStorage.clear();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 9, 31, 20, 0, 0));
});
afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('Left early column', () => {
  it('shows the month count; the popup lists early and short days, with the short-day figure', async () => {
    store.days['2026-10-05'] = [rec('2026-10-05', '08:30', '18:00')];
    store.days['2026-10-06'] = [rec('2026-10-06', '09:00', '18:30')];
    render(<ShiftManagement employees={[emp]} />);
    expect(screen.getByRole('columnheader', { name: 'Left early' })).toBeTruthy();
    const btn = await count(1);
    expect(btn.textContent).toBe('1');
    fireEvent.click(btn);
    const dialog = within(screen.getByRole('dialog'));
    const early = dialog.getByText('05/10/2026').closest('tr');
    ['8:30 AM – 6:30 PM', '6:00 PM', 'left 30 min before shift end', 'worked 9:30 of 10:00', '30 min short'].forEach((t) => within(early).getByText(t));
    const short = dialog.getByText('06/10/2026').closest('tr');
    within(short).getByText('—');
    within(short).getByText('30 min short');
    expect(dialog.getByTestId('early-short-days').textContent).toContain('2');
    fireEvent.click(dialog.getByRole('button', { name: 'Close' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('empty month: 0, and the popup says so', async () => {
    render(<ShiftManagement employees={[emp]} />);
    fireEvent.click(await count(0));
    screen.getByText('No early departures this month.');
  });

  it('an approved half day read from leaveRequests is not counted', async () => {
    store.days['2026-10-05'] = [rec('2026-10-05', '08:30', '13:00')];
    store.leaves = [{ id: 'L1', employeeId: 'AMB-103', startDate: '2026-10-05', endDate: '2026-10-05', totalDays: 0.5, status: 'approved' }];
    render(<ShiftManagement employees={[emp]} />);
    await count(0);
  });

  it('shows loading, no number, until the reads finish', () => {
    read.mockImplementationOnce(() => new Promise(() => {}));
    render(<ShiftManagement employees={[emp]} />);
    screen.getByRole('status');
    expect(screen.queryByRole('button', { name: /left early/ })).toBeNull();
  });

  it.each([
    ['one attendance day', 'attendance/2026-10-05/records'],
    ['leave requests', 'leaveRequests'],
  ])('a failed read of %s shows an honest message, never a 0', async (_, path) => {
    store.fail.add(path);
    render(<ShiftManagement employees={[emp]} />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/could not read/i);
    expect(screen.queryByRole('button', { name: /left early/ })).toBeNull();
  });
});

describe('reads', () => {
  it('defaults to this month, re-reads only on a month change, adds no listener', async () => {
    store.days['2026-09-14'] = [rec('2026-09-14', '08:30', '18:00')];
    const { container, rerender } = render(<ShiftManagement employees={[emp]} />);
    await count(0);
    expect(monthInput(container).value).toBe('2026-10');
    expect(readsOf((p) => p === 'leaveRequests')).toHaveLength(1);
    expect(readsOf((p) => p.includes('2026-09'))).toHaveLength(0);
    const before = read.mock.calls.length;
    rerender(<ShiftManagement employees={[{ ...emp }]} />);
    expect(read.mock.calls.length).toBe(before);

    fireEvent.change(monthInput(container), { target: { value: '2026-09' } });
    await count(1);
    expect(readsOf((p) => p === 'leaveRequests')).toHaveLength(2);
    expect(readsOf((p) => p.includes('2026-09'))).toHaveLength(30);
    expect(listen.mock.calls.map((c) => c[0].path).filter((p) => /attendance|leaveRequests/.test(p))).toEqual([]);
  });

  it.each([['cleared', ''], ['before go-live', '2026-06'], ['future', '2026-11']])('a %s month is ignored', async (_, value) => {
    const { container } = render(<ShiftManagement employees={[emp]} />);
    await count(0);
    const before = read.mock.calls.length;
    fireEvent.change(monthInput(container), { target: { value } });
    expect(monthInput(container).value).toBe('2026-10');
    expect(read.mock.calls.length).toBe(before);
  });

  it('a slow answer for an old month does not overwrite the month now chosen', async () => {
    let release;
    store.gate['attendance/2026-09-14/records'] = new Promise((r) => { release = r; });
    store.days['2026-09-14'] = [rec('2026-09-14', '08:30', '18:00')];
    const { container } = render(<ShiftManagement employees={[emp]} />);
    await count(0);
    fireEvent.change(monthInput(container), { target: { value: '2026-09' } });
    fireEvent.change(monthInput(container), { target: { value: '2026-08' } });
    await count(0);
    release();
    await new Promise((r) => setTimeout(r, 20));
    await waitFor(() => expect(monthInput(container).value).toBe('2026-08'));
    await count(0);
  });
});
