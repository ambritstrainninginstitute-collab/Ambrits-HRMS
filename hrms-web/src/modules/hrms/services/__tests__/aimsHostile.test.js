// Hostile / clumsy-user cases for the HRMS -> AIMS salary expense pipeline. Fakes only; nothing real is touched.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const store = new Map();
let setDelay = 0, getDelay = 0, inflight = 0, peak = 0;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
vi.mock('../AimsAdapter', () => ({ ensureAimsAuth: async () => ({ uid: 'aims-admin' }), getAimsDb: () => 'AIMS' }));
vi.mock('firebase/firestore', () => ({
  doc: (db, c, id) => ({ path: `${db}/${c}/${id}` }),
  setDoc: async (r, d) => { if (setDelay) await sleep(setDelay); store.set(r.path, d); },
  deleteDoc: async (r) => { store.delete(r.path); },
  getDoc: async (r) => { inflight++; peak = Math.max(peak, inflight); if (getDelay) await sleep(getDelay); inflight--; return { exists: () => store.has(r.path) }; },
  serverTimestamp: () => 'TS',
}));
import { writeSalaryToAims, removeSalaryFromAims, backfillSalariesToAims } from '../AimsExpensesPipeline';

const row = (o = {}) => ({ employeeId: 'AMB-001', name: 'Asha', ...o });
const opts = (o = {}) => ({ net: 25000, paidDate: '2026-10-12', payMethod: 'Cash', monthKey: '2026-10', payrollId: 'pay-AMB-001', ...o });
const only = () => [...store.values()][0];
beforeEach(() => { store.clear(); setDelay = 0; getDelay = 0; inflight = 0; peak = 0; });

describe('hostile text', () => {
  it('very long name: title and name are capped', async () => {
    await writeSalaryToAims(row({ name: 'A'.repeat(100000) }), opts());
    expect(only().title.length).toBeLessThanOrEqual(200);
    expect(only().employeeName.length).toBeLessThanOrEqual(120);
  });
  it('script / quotes / emoji / RTL pass through as inert text', async () => {
    const name = `<script>alert("x")</script> 'q' \u{1F600} ‮evil`;
    await writeSalaryToAims(row({ name }), opts());
    expect(only().employeeName).toBe(name);
  });
  it.each(['A B', 'AMB é001', 'AMB-中文', '..', 'a..b'])('employeeId %j is stored, doc id depends on payrollId only', async (eid) => {
    await writeSalaryToAims(row({ employeeId: eid }), opts());
    expect(only().employeeId).toBe(eid);
  });
  it('payroll id over the 1500-byte Firestore id limit is rejected up front', async () => {
    await expect(writeSalaryToAims(row(), opts({ payrollId: 'x'.repeat(1600) }))).rejects.toThrow(/too long/);
    expect(store.size).toBe(0);
  });
  it('multi-byte payroll id counts bytes, not characters', async () => {
    await expect(writeSalaryToAims(row(), opts({ payrollId: '中'.repeat(600) }))).rejects.toThrow(/too long/);
  });
});

describe('hostile numbers and dates', () => {
  it.each([1e21, 1e10, 9007199254740993])('absurd net %s is rejected', async (net) => {
    await expect(writeSalaryToAims(row(), opts({ net }))).rejects.toThrow();
    expect(store.size).toBe(0);
  });
  it('negative zero is stored as plain 0; float is rounded to paise', async () => {
    await writeSalaryToAims(row(), opts({ net: -0 }));
    expect(Object.is(only().amount, 0)).toBe(true);
    await writeSalaryToAims(row(), opts({ net: 25000.126 }));
    expect(only().amount).toBe(25000.13);
    await writeSalaryToAims(row(), opts({ net: 0.1 + 0.2 }));
    expect(only().amount).toBe(0.3);
  });
  it.each(['2026-02-30', '2027-02-29', '2026-13-45', '2026-00-10', '0000-00-00'])('impossible paid date %s is rejected', async (paidDate) => {
    await expect(writeSalaryToAims(row(), opts({ paidDate }))).rejects.toThrow(/date/i);
    expect(store.size).toBe(0);
  });
  it('leap day 2028-02-29 is fine', async () => {
    await writeSalaryToAims(row(), opts({ paidDate: '2028-02-29', monthKey: '2028-02' }));
    expect(only().expenseDate).toBe('2028-02-29');
  });
  it('paid on 1 Nov for the Oct cycle: month key follows the cycle, date stays the real paid date', async () => {
    await writeSalaryToAims(row(), opts({ paidDate: '2026-11-01', monthKey: '2026-10' }));
    expect([...store.keys()]).toEqual(['AIMS/expenses/hrms_salary_pay-AMB-001_2026-10']);
    expect(only().expenseDate).toBe('2026-11-01');
    await removeSalaryFromAims('pay-AMB-001', '2026-10');
    expect(store.size).toBe(0);
  });
});

describe('concurrency', () => {
  it('Mark Paid immediately followed by Undo: the slow write cannot land after the delete', async () => {
    setDelay = 30;
    const w = writeSalaryToAims(row(), opts());
    const r = removeSalaryFromAims('pay-AMB-001', '2026-10');
    await Promise.all([w, r]);
    expect(store.size).toBe(0);
  });
  it('Undo twice is harmless', async () => {
    await writeSalaryToAims(row(), opts());
    await Promise.all([removeSalaryFromAims('pay-AMB-001', '2026-10'), removeSalaryFromAims('pay-AMB-001', '2026-10')]);
    expect(store.size).toBe(0);
  });
  it('double write races to one doc', async () => {
    setDelay = 10;
    await Promise.all([writeSalaryToAims(row(), opts()), writeSalaryToAims(row(), opts())]);
    expect(store.size).toBe(1);
  });
});

describe('backfill', () => {
  const slip = (i, o = {}) => ({ employeeId: `E${i}`, name: `N${i}`, monthKey: '2026-10', netPay: 1000 + i, paidDate: '2026-10-09', payMethod: 'Cash', ...o });
  it('500 rows finish quickly (batched reads) with correct counts', async () => {
    getDelay = 10; setDelay = 10;
    const t = Date.now();
    const r = await backfillSalariesToAims(Array.from({ length: 500 }, (_, i) => slip(i)));
    expect(r).toEqual({ written: 500, existing: 0, skipped: 0, failed: 0 });
    expect(Date.now() - t).toBeLessThan(3000); // sequential would be ~10s
    expect(peak).toBeGreaterThan(1);
    expect(store.size).toBe(500);
  });
  it('NaN / undefined / null / text net are failed, never written as 0', async () => {
    const r = await backfillSalariesToAims([slip(1, { netPay: NaN }), slip(2, { netPay: undefined }), slip(3, { netPay: null }), slip(4, { netPay: 'abc' }), slip(5, { netPay: '' })]);
    expect(r).toEqual({ written: 0, existing: 0, skipped: 0, failed: 5 });
    expect(store.size).toBe(0);
  });
  it('impossible paid date is skipped', async () => {
    expect(await backfillSalariesToAims([slip(1, { paidDate: '2026-02-30' })])).toMatchObject({ written: 0, skipped: 1 });
  });
  it('same employee + month under two payroll ids counts once (row first)', async () => {
    const r = await backfillSalariesToAims([slip(1, { payrollId: 'pay-E1' }), slip(1, { payrollId: 'pay-OTHER' })]);
    expect(r.written).toBe(1);
    expect(store.size).toBe(1);
  });
  it('after backfill, Undo of that payment removes the same doc', async () => {
    await backfillSalariesToAims([slip(1)]);
    expect(store.size).toBe(1);
    await removeSalaryFromAims('pay-E1', '2026-10');
    expect(store.size).toBe(0);
  });
  it('two concurrent syncs end with one doc per payment', async () => {
    getDelay = 5;
    await Promise.all([backfillSalariesToAims([slip(1), slip(2)]), backfillSalariesToAims([slip(1), slip(2)])]);
    expect(store.size).toBe(2);
  });
});
