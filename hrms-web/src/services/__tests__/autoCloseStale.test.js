import { it, expect, vi } from 'vitest';

const { getDocs, updateDoc, setDoc } = vi.hoisted(() => ({
  getDocs: vi.fn(),
  updateDoc: vi.fn(async () => {}),
  setDoc: vi.fn(async () => {}),
}));
vi.mock('../../config/firebase', () => ({ firestore: {}, auth: { currentUser: null }, storage: {}, functions: {} }));
vi.mock('firebase/firestore', async (orig) => ({
  ...(await orig()),
  getDocs,
  updateDoc,
  setDoc,
  collectionGroup: () => ({}),
  query: () => ({}),
  where: () => ({}),
  doc: () => ({}),
  serverTimestamp: () => 'now',
}));

import AttendanceService from '../AttendanceService';

const snap = (id, data) => ({ id, ref: { id, parent: { parent: { id: data.date } } }, data: () => data });

it('closes a past day someone forgot, but never tells HR a person on approved leave forgot to check out', async () => {
  getDocs.mockResolvedValue({
    docs: [
      snap('LEAVE', { date: '2026-10-01', employeeId: 'LEAVE', status: 'leave', workStatus: 'on_leave' }),
      snap('OPEN', { date: '2026-10-01', userId: 'OPEN', status: 'present', workStatus: 'working', checkInTimeMs: 1 }),
    ],
  });
  await AttendanceService.autoCloseStaleRecords();
  expect(updateDoc.mock.calls.map(([ref]) => ref.id)).toEqual(['OPEN']);
  expect(setDoc).toHaveBeenCalledTimes(1);
});
