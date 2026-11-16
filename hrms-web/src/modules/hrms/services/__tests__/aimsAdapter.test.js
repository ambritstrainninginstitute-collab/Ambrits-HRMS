// AimsAdapter reads AIMS only through the admin-only 'aimsData' callable. httpsCallable is a fake; nothing real is touched.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const { call, httpsCallable } = vi.hoisted(() => {
  const call = vi.fn();
  return { call, httpsCallable: vi.fn(() => call) };
});
vi.mock('../../../../config/firebase', () => ({ functions: 'FN' }));
vi.mock('firebase/functions', () => ({ httpsCallable: (...a) => httpsCallable(...a) }));
import * as aims from '../AimsAdapter';

const now = new Date();
const ym = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
// Shape the server returns: { id, ...fields }, Firestore timestamps already ISO strings, incentives already Active|Pending.
const DATA = {
  users: [
    { id: 'u1', name: 'Asha Rao', email: 'Asha@X.com', role: 'counselor', employeeId: 'AMB-077', hikvisionId: '7', createdAt: '2026-01-02T03:04:05.000Z' },
    { id: 'a1', name: 'Boss', email: 'boss@x.com', role: 'admin' },
  ],
  students: [
    { id: 's1', counselorId: 'u1', fullName: 'Stu One', track: 'Fast Track', googleReviewDone: true, createdAt: '2026-10-05T10:00:00.000Z' },
    { id: 's2', counselorEmail: 'Habiba@ambrits.com', name: 'Stu Two', startDate: `${ym}-01` },
  ],
  incentives: [{ id: 'i1', userId: 'u1', amount: '300', status: 'Active', createdAt: '2026-10-07T18:30:00.000Z' }],
};

// the portal only asks AIMS for a login the server would allow (accessControl.canReadAims), so the tests act as an admin
beforeEach(() => { sessionStorage.setItem('ambrits_profile_cache', JSON.stringify({ role: 'admin', email: 'hr@x.com' })); aims.invalidateAimsCache(); call.mockReset(); httpsCallable.mockClear(); vi.restoreAllMocks(); });

describe('AimsAdapter via aimsData callable', () => {
  it('admin: decodes staff, hikvision map, incentives (ISO createdAt) and enrollment count', async () => {
    call.mockResolvedValue({ data: DATA });
    expect(aims.isAimsConfigured).toBe(true);
    const staff = await aims.getAimsStaffUsers();
    expect(httpsCallable).toHaveBeenCalledWith('FN', 'aimsData');
    expect(staff).toHaveLength(1); // admin filtered out
    expect(staff[0]).toMatchObject({ id: 'u1', uid: 'u1', employeeId: 'AMB-077', name: 'Asha Rao', email: 'Asha@X.com' });
    expect((await aims.getAimsStaffByEmail())['asha@x.com'].uid).toBe('u1');
    expect(await aims.getAimsHikvisionMap()).toEqual({ 7: { uid: 'u1', name: 'Asha Rao', email: 'asha@x.com', role: 'counselor', hikvisionId: '7' } });

    const sum = await aims.getAimsIncentivesSummary();
    expect(sum.u1).toMatchObject({ total: 825, count: 2, fastTrackCount: 1, regularCount: 1, reviewCount: 1 });
    expect(sum.u1.items.map((i) => [i.id, i.date])).toEqual([['i1', '2026-10-07'], ['s1', '2026-10-05']]); // newest first
    expect(sum['asha@x.com'].total).toBe(525); // counselorId -> staff email
    expect(sum['amb-001'].total).toBe(200); // KNOWN_STAFF_ALIASES: Habiba's email -> her ids
    expect(await aims.getAimsMonthlyEnrollmentCount()).toBe(1);
    expect(call).toHaveBeenCalledTimes(1); // one round trip feeds every reader
  });

  it('caches for 10 min, shares the in-flight call, refetches after expiry or invalidate', async () => {
    call.mockResolvedValue({ data: DATA });
    const t0 = Date.now();
    const clock = vi.spyOn(Date, 'now').mockReturnValue(t0);
    await Promise.all([aims.getAimsStaffUsers(), aims.getAimsIncentivesSummary()]);
    clock.mockReturnValue(t0 + 599_000);
    await aims.getAimsHikvisionMap();
    expect(call).toHaveBeenCalledTimes(1);
    clock.mockReturnValue(t0 + 601_000);
    await aims.getAimsStaffUsers();
    expect(call).toHaveBeenCalledTimes(2);
    aims.invalidateAimsCache();
    await aims.getAimsStaffUsers();
    expect(call).toHaveBeenCalledTimes(3);
  });

  it.each(['functions/permission-denied', 'functions/unavailable'])('%s (non-admin / AIMS down): empty results, warns, not cached', async (code) => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    call.mockRejectedValue(Object.assign(new Error('server detail'), { code }));
    expect(await aims.getAimsStaffUsers()).toEqual([]);
    expect(await aims.getAimsStaffByEmail()).toEqual({});
    expect(await aims.getAimsHikvisionMap()).toEqual({});
    expect(await aims.getAimsIncentivesSummary()).toBeNull(); // unknown, not "no incentives" (payroll must not pay a silent 0)
    expect(await aims.getAimsMonthlyEnrollmentCount()).toBeNull();
    expect(call).toHaveBeenCalledTimes(5); // a failure is never cached
    expect(String(warn.mock.calls[0])).toContain(code);
  });

  it('isAimsLinked: AIMS match, known counselor alias or counselor title; other staff stay payable when AIMS is down', () => {
    expect(aims.isAimsLinked({ aimsUid: 'u1', name: 'Asha' })).toBe(true);
    expect(aims.isAimsLinked({ employeeId: 'AMB-001', name: 'H' })).toBe(true); // Habiba alias
    expect(aims.isAimsLinked({ email: 'Safa@ambrits.com' })).toBe(true);
    expect(aims.isAimsLinked({ name: 'New', designation: 'Admission Counsellor' })).toBe(true);
    expect(aims.isAimsLinked({ name: 'Tom', employeeId: 'AMB-090', designation: 'PTE Trainer', department: 'Academic Faculty & Counseling' })).toBe(false);
    expect(aims.isAimsLinked(null)).toBe(false);
  });
});
