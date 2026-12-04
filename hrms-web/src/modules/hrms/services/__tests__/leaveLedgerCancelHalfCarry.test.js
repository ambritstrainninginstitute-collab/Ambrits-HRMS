import { describe, it, expect } from 'vitest';
import { buildLeaveBalanceRows, openingBalance } from '../leaveLedger';

const EL = { id: 'EL', totalPerYear: 10, carryForward: true, carryForwardCap: 5 };
const CL = { id: 'CL', totalPerYear: 12 };

describe('leave ledger: cancel, half-day, carry-forward', () => {
  it('cancelled leave is not used; half-day counts 0.5', () => {
    const rows = buildLeaveBalanceRows([CL], {}, [
      { type: 'CL', status: 'Cancelled', startDate: '2026-03-01', days: 2 },
      { type: 'CL', status: 'approved', startDate: '2026-03-05', days: 0.5 },
    ], '2026');
    expect(rows[0].used).toBe(0.5);
    expect(rows[0].remaining).toBe(11.5);
  });

  it('opening = quota + min(prev unused, cap) for carryForward types only', () => {
    const leaves = [{ type: 'EL', status: 'approved', startDate: '2025-06-01', days: 2 }];
    expect(openingBalance(EL, leaves, '2026')).toBe(15); // 10 + min(8,5)
    expect(openingBalance({ ...EL, carryForwardCap: 99 }, leaves, '2026')).toBe(18);
    expect(openingBalance(CL, [], '2026')).toBe(12);
    const rows = buildLeaveBalanceRows([EL], {}, leaves, '2026');
    expect(rows[0].quota).toBe(15);
  });
});

describe('leave ledger: Settings quotas and joiners', () => {
  it('Settings → Leave policy { clQuota } sets the CL quota', () => {
    expect(buildLeaveBalanceRows([CL], {}, [], '2026', null, { clQuota: 10 })[0].quota).toBe(10);
  });

  it('nothing carries forward from before the person joined', () => {
    expect(openingBalance(EL, [], '2026', 10, '2026-07-24')).toBe(10);
    expect(openingBalance(EL, [], '2026', 10, '2024-01-01')).toBe(15);
    expect(buildLeaveBalanceRows([EL], {}, [], '2026', null, null, '2026-07-24')[0].quota).toBe(10);
  });
});
