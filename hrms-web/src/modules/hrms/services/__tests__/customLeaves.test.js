import { describe, it, expect } from 'vitest';
import { buildLeaveBalanceRows } from '../leaveLedger';

describe('Dynamic Custom Leaves & Policy Ledger Engine', () => {
  const TYPES = [
    { id: 'CL', code: 'CL', name: 'Casual Leave', quota: 12, paid: true, color: '#0a4ca3' },
    { id: 'SL', code: 'SL', name: 'Sick Leave', quota: 8, paid: true, color: '#dc2626' },
    { id: 'EL', code: 'EL', name: 'Earned Leave', quota: 10, paid: true, color: '#16a34a' },
    { id: 'AL', code: 'AL', name: 'Annual Leave', quota: 15, paid: true, color: '#0d9488' },
    { id: 'LOP', code: 'LOP', name: 'Loss of Pay', quota: 30, paid: false, color: '#d97706' },
  ];
  const Y = '2026';

  it('uses default quota when no custom leaves exist', () => {
    const rows = buildLeaveBalanceRows(TYPES, { casual: 6, sick: 6 }, [], Y);
    const cl = rows.find((r) => r.id === 'CL');
    expect(cl.quota).toBe(12);
    expect(cl.isCustomQuota).toBe(false);
  });

  it('overrides quota when admin assigns custom leaves to an employee', () => {
    const customLeaves = {
      quotas: { CL: 18, SL: 12 },
    };
    const rows = buildLeaveBalanceRows(TYPES, { casual: 6, sick: 6 }, [], Y, customLeaves);
    const cl = rows.find((r) => r.id === 'CL');
    const sl = rows.find((r) => r.id === 'SL');
    const el = rows.find((r) => r.id === 'EL');

    expect(cl.quota).toBe(18);
    expect(cl.isCustomQuota).toBe(true);
    expect(cl.remaining).toBe(18); // 0 used

    expect(sl.quota).toBe(12);
    expect(sl.isCustomQuota).toBe(true);

    expect(el.quota).toBe(10);
    expect(el.isCustomQuota).toBe(false);
  });

  it('supports flat customLeaves dictionary', () => {
    const flatCustom = { CL: 20 };
    const rows = buildLeaveBalanceRows(TYPES, {}, [], Y, flatCustom);
    const cl = rows.find((r) => r.id === 'CL');
    expect(cl.quota).toBe(20);
    expect(cl.isCustomQuota).toBe(true);
  });

  it('dynamically appends extra custom leave types created by admin', () => {
    const customWithExtra = {
      quotas: { CL: 15 },
      customTypes: [
        { id: 'DIR_SPECIAL', name: 'Director Discretionary', quota: 5, paid: true, color: '#8b5cf6' },
      ],
    };
    const rows = buildLeaveBalanceRows(TYPES, {}, [], Y, customWithExtra);
    const extra = rows.find((r) => r.id === 'DIR_SPECIAL');

    expect(extra).toBeDefined();
    expect(extra.name).toBe('Director Discretionary');
    expect(extra.quota).toBe(5);
    expect(extra.remaining).toBe(5);
    expect(extra.isCustomQuota).toBe(true);
  });

  it('respects global policy overrides when custom leaves are not present', () => {
    const globalPolicy = {
      CL: { quota: 14 },
      SL: { quota: 9 },
    };
    const rows = buildLeaveBalanceRows(TYPES, {}, [], Y, null, globalPolicy);
    const cl = rows.find((r) => r.id === 'CL');
    const sl = rows.find((r) => r.id === 'SL');

    expect(cl.quota).toBe(14);
    expect(sl.quota).toBe(9);
  });

  it('employee custom quota takes precedence over global policy', () => {
    const globalPolicy = { CL: { quota: 14 } };
    const customLeaves = { CL: 22 };
    const rows = buildLeaveBalanceRows(TYPES, {}, [], Y, customLeaves, globalPolicy);
    const cl = rows.find((r) => r.id === 'CL');

    expect(cl.quota).toBe(22);
    expect(cl.isCustomQuota).toBe(true);
  });
});
