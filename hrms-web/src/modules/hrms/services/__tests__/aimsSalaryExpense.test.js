// HRMS -> AIMS salary expense. firebase/firestore and AimsAdapter are fakes; nothing real is touched.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const store = new Map(); // "db/col/id" -> data
let aimsUser = { uid: 'aims-admin' };
vi.mock('../AimsAdapter', () => ({ ensureAimsAuth: async () => aimsUser, getAimsDb: () => 'AIMS' }));
vi.mock('firebase/firestore', () => ({
  doc: (db, c, id) => ({ path: `${db}/${c}/${id}` }),
  setDoc: async (r, d) => { store.set(r.path, d); },
  deleteDoc: async (r) => { store.delete(r.path); },
  getDoc: async (r) => ({ exists: () => store.has(r.path) }),
  serverTimestamp: () => 'TS',
}));

import { writeSalaryToAims, removeSalaryFromAims, backfillSalariesToAims } from '../AimsExpensesPipeline';

const row = { employeeId: 'AMB-001', name: 'Asha', cycleWindowLabel: 'Sep 10 – Oct 9' };
const opts = (o = {}) => ({ net: 25000, paidDate: '2026-10-12', payMethod: 'Bank Transfer', monthKey: '2026-10', payrollId: 'pay-AMB-001', ...o });
const KEY = 'AIMS/expenses/hrms_salary_pay-AMB-001_2026-10';
beforeEach(() => { store.clear(); aimsUser = { uid: 'aims-admin' }; });

describe('writeSalaryToAims', () => {
  it('writes one AIMS expense at the deterministic id with exact fields', async () => {
    expect(await writeSalaryToAims(row, opts())).toEqual({ aims: 'written', id: 'hrms_salary_pay-AMB-001_2026-10' });
    expect([...store.keys()]).toEqual([KEY]);
    expect(store.get(KEY)).toEqual({
      title: 'Salary - Asha (AMB-001)', category: 'Salaries', amount: 25000, paymentMode: 'Bank', expenseDate: '2026-10-12',
      description: 'HRMS salary Sep 10 – Oct 9', createdBy: 'aims-admin', createdAt: 'TS', source: 'HRMS',
      employeeId: 'AMB-001', employeeName: 'Asha', monthKey: '2026-10', hrmsPayrollId: 'pay-AMB-001', paidAt: 'TS',
    });
  });
  it('idempotent: double click / second admin hits the same id, one doc', async () => {
    await writeSalaryToAims(row, opts());
    await writeSalaryToAims(row, opts({ net: '26000' }));
    expect([...store.keys()]).toEqual([KEY]);
    expect(store.get(KEY).amount).toBe(26000);
  });
  it('browser not connected to AIMS: skipped, nothing written', async () => {
    aimsUser = null;
    expect(await writeSalaryToAims(row, opts())).toEqual({ aims: 'skipped' });
    expect(store.size).toBe(0);
  });
  it.each([
    ['NaN amount', { net: NaN }], ['text amount', { net: 'abc' }], ['negative amount', { net: -1 }], ['empty amount', { net: '' }],
    ['missing amount', { net: undefined }], ['Infinity', { net: Infinity }], ['month 13', { monthKey: '2026-13' }], ['month 00', { monthKey: '2026-00' }],
    ['full date as month', { monthKey: '2026-10-01' }], ['no month', { monthKey: '' }], ['slash in payroll id', { payrollId: 'a/b' }],
    ['no paid date', { paidDate: undefined }], ['paid date not YYYY-MM-DD', { paidDate: '12/10/2026' }],
  ])('rejects %s', async (_n, o) => {
    await expect(writeSalaryToAims(row, opts(o))).rejects.toThrow();
    expect(store.size).toBe(0);
  });
  it.each([[{ name: 'X' }], [{ name: 'X', employeeId: '  ' }], [null]])('rejects a missing employee %#', async (r) => {
    await expect(writeSalaryToAims(r, opts())).rejects.toThrow(/employee/);
    expect(store.size).toBe(0);
  });
  it.each([['Cash', 'Cash'], ['UPI', 'UPI'], ['Card', 'Card'], ['Bank Transfer', 'Bank'], ['Cheque', 'Bank'], [undefined, 'Bank']])('pay mode %s -> %s', async (m, want) => {
    await writeSalaryToAims(row, opts({ payMethod: m }));
    expect(store.get(KEY).paymentMode).toBe(want);
  });
  it('net 0 allowed; description falls back to the month', async () => {
    await writeSalaryToAims({ employeeId: 'AMB-001', name: 'Asha' }, opts({ net: 0 }));
    expect(store.get(KEY).amount).toBe(0);
    expect(store.get(KEY).description).toBe('HRMS salary 2026-10');
  });
});

describe('removeSalaryFromAims', () => {
  it('deletes the same id the write used', async () => {
    await writeSalaryToAims(row, opts());
    expect(await removeSalaryFromAims('pay-AMB-001', '2026-10')).toEqual({ aims: 'removed', id: 'hrms_salary_pay-AMB-001_2026-10' });
    expect(store.size).toBe(0);
  });
  it('skipped when not connected; bad month rejected before any delete', async () => {
    await writeSalaryToAims(row, opts());
    aimsUser = null;
    expect(await removeSalaryFromAims('pay-AMB-001', '2026-10')).toEqual({ aims: 'skipped' });
    aimsUser = { uid: 'aims-admin' };
    await expect(removeSalaryFromAims('pay-AMB-001', '2026-1')).rejects.toThrow();
    expect([...store.keys()]).toEqual([KEY]);
  });
});

describe('backfillSalariesToAims (payments made before AIMS was connected)', () => {
  const slip = (o = {}) => ({ employeeId: 'AMB-005', name: 'Sabita', monthKey: '2026-10', netPay: 2600, paidDate: '2026-10-09', payMethod: 'Bank Transfer', cycleLabel: 'Oct cycle', ...o });
  const SABITA = 'AIMS/expenses/hrms_salary_pay-AMB-005_2026-10';

  it('copies an archived payslip with its REAL paid date and ids', async () => {
    expect(await backfillSalariesToAims([slip()])).toEqual({ written: 1, existing: 0, skipped: 0, failed: 0 });
    expect(store.get(SABITA)).toMatchObject({ source: 'HRMS', category: 'Salaries', amount: 2600, expenseDate: '2026-10-09', employeeId: 'AMB-005', employeeName: 'Sabita', monthKey: '2026-10', hrmsPayrollId: 'pay-AMB-005' });
  });
  it('is safe to run again: existing entry is left untouched', async () => {
    await backfillSalariesToAims([slip()]);
    store.get(SABITA).createdBy = 'first-run';
    expect(await backfillSalariesToAims([slip()])).toEqual({ written: 0, existing: 1, skipped: 0, failed: 0 });
    expect(store.get(SABITA).createdBy).toBe('first-run');
  });
  it('an undated archived payslip that copies a payment already handled is ignored silently (no scary count)', async () => {
    const row = { payrollId: 'pay-AMB-005', employeeId: 'AMB-005', name: 'Sabita', monthKey: '2026-10', netPay: 2600, paidDate: '2026-10-09', payMethod: 'Bank Transfer' };
    const copy = { employeeId: 'AMB-005', name: 'Sabita', monthKey: '2026-10', netPay: 2600, paidDate: '', payMethod: 'Bank Transfer' };
    expect(await backfillSalariesToAims([row, copy])).toEqual({ written: 1, existing: 0, skipped: 0, failed: 0 });
    expect(await backfillSalariesToAims([row, copy])).toEqual({ written: 0, existing: 1, skipped: 0, failed: 0 });
  });
  it('skips a payslip with no paid date; one bad row does not stop the rest', async () => {
    const r = await backfillSalariesToAims([slip({ paidDate: '' }), slip({ monthKey: 'bad' }), slip({ employeeId: 'AMB-006', name: 'Z' })]);
    expect(r).toEqual({ written: 1, existing: 0, skipped: 1, failed: 1 });
    expect([...store.keys()]).toEqual(['AIMS/expenses/hrms_salary_pay-AMB-006_2026-10']);
  });
  it('not connected to AIMS: nothing written', async () => {
    aimsUser = null;
    expect(await backfillSalariesToAims([slip()])).toMatchObject({ aims: 'skipped', written: 0 });
    expect(store.size).toBe(0);
  });
  it('empty or missing list is a no-op', async () => {
    expect(await backfillSalariesToAims(undefined)).toEqual({ written: 0, existing: 0, skipped: 0, failed: 0 });
  });
});
