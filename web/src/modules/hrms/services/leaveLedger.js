// LOP is absent on purpose: `unpaid` counts unpaid days TAKEN (it goes
// negative on approval), so reading it as "remaining" invented usage.
const STORED_REMAINING_FIELD = { CL: 'casual', SL: 'sick', EL: 'earned' };

/**
 * One row per leave type for the ESS ledger. Exported for its unit test.
 * - used: approved requests of that type starting this year.
 * - remaining: the stored balance for CL/SL/EL (approval already deducts it
 *   transactionally, so reading it avoids double-counting); quota − used for
 *   every other type. LOP deliberately never reads `unpaid` as a balance.
 */
export function buildLeaveBalanceRows(types, storedBalance = {}, leaves = [], year = String(new Date().getFullYear())) {
  const stored = storedBalance || {};
  const sumDays = (rows, id) => rows.filter((l) => l.type === id).reduce((s, l) => s + (Number(l.days) || 1), 0);
  const approved = leaves.filter((l) => String(l.status || '').toLowerCase() === 'approved'
    && String(l.startDate || l.fromDate || '').startsWith(year));
  const pending = leaves.filter((l) => String(l.status || '').toLowerCase().startsWith('pending'));
  return types.map((t) => {
    const quota = t.totalPerYear ?? t.quota ?? null;
    const used = sumDays(approved, t.id);
    const field = STORED_REMAINING_FIELD[t.id];
    const storedVal = field ? Number(stored[field]) : NaN;
    const remaining = field && stored[field] != null && Number.isFinite(storedVal)
      ? Math.max(0, storedVal)
      : quota != null ? Math.max(0, quota - used) : null;
    const pct = quota ? Math.min(100, Math.round((used / quota) * 100)) : 0;
    return { ...t, quota, used, pendingDays: sumDays(pending, t.id), remaining, pct };
  });
}
