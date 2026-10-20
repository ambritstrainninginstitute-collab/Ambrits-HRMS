// LOP is absent on purpose: `unpaid` counts unpaid days TAKEN (it goes
// negative on approval), so reading it as "remaining" invented usage.
const STORED_REMAINING_FIELD = { CL: 'casual', SL: 'sick', EL: 'earned' };

const isApproved = (l) => String(l.status || '').toLowerCase() === 'approved';
const daysOf = (rows, id) => rows.filter((l) => l.type === id || l.leaveType === id).reduce((s, l) => s + (Number(l.days) || 1), 0);

/** Opening balance for `year`: quota + min(previous year's unused, cap) when
 *  the type carries forward. Pure; no year-end job. Assumes last year's quota
 *  equals this year's. */
export function openingBalance(type, leaves = [], year, quota = type.totalPerYear ?? type.quota ?? 0) {
  if (!type.carryForward) return quota;
  const prev = String(Number(year) - 1);
  const used = daysOf(leaves.filter((l) => isApproved(l) && String(l.startDate || l.fromDate || '').startsWith(prev)), type.id);
  return quota + Math.min(Math.max(0, quota - used), Number(type.carryForwardCap ?? Infinity));
}

/**
 * One row per leave type for the ESS and Employee Leave Portal ledger.
 * - used: approved requests of that type starting this year.
 * - remaining: the stored balance for CL/SL/EL (approval already deducts it
 *   transactionally, so reading it avoids double-counting); quota − used for
 *   every other type. LOP deliberately never reads `unpaid` as a balance.
 * - customLeaves: per-employee custom leave overrides set dynamically by Admin
 * - globalPolicy: institute-wide dynamic policy overrides
 */
export function buildLeaveBalanceRows(
  types,
  storedBalance = {},
  leaves = [],
  year = String(new Date().getFullYear()),
  customLeaves = null,
  globalPolicy = null
) {
  const stored = storedBalance || {};
  const sumDays = daysOf;
  const approved = leaves.filter((l) => isApproved(l)
    && String(l.startDate || l.fromDate || '').startsWith(year));
  const pending = leaves.filter((l) => String(l.status || '').toLowerCase().startsWith('pending'));

  // Normalize custom leaves (supports both flat { CL: 15 } and nested { quotas: { CL: 15 }, customTypes: [] })
  const customQuotas = customLeaves?.quotas || (typeof customLeaves === 'object' && !Array.isArray(customLeaves) ? customLeaves : {});
  const extraCustomTypes = Array.isArray(customLeaves?.customTypes)
    ? customLeaves.customTypes
    : Array.isArray(customLeaves?.extraLeaves)
    ? customLeaves.extraLeaves
    : [];

  // Merge extra custom types if defined
  let allTypes = [...types];
  if (extraCustomTypes.length > 0) {
    extraCustomTypes.forEach((c) => {
      if (c && c.id && !allTypes.some((t) => t.id === c.id)) {
        allTypes.push({
          id: c.id,
          code: c.id,
          name: c.name || c.id,
          totalPerYear: Number(c.quota || c.totalPerYear || 0),
          quota: Number(c.quota || c.totalPerYear || 0),
          paid: c.paid !== false,
          carryForward: !!c.carryForward,
          color: c.color || '#8b5cf6',
          isCustomType: true,
        });
      }
    });
  }

  return allTypes.map((t) => {
    const customVal = customQuotas?.[t.id] ?? customQuotas?.[t.code] ?? customQuotas?.[t.name];
    const hasCustomQuota = customVal != null && Number.isFinite(Number(customVal));
    const globalVal = globalPolicy?.[t.id]?.quota ?? globalPolicy?.[t.id] ?? globalPolicy?.[t.code]?.quota;
    const hasGlobalQuota = globalVal != null && Number.isFinite(Number(globalVal));

    const baseQuota = hasCustomQuota
      ? Number(customVal)
      : hasGlobalQuota
      ? Number(globalVal)
      : (t.totalPerYear ?? t.quota ?? null);
    const quota = baseQuota == null ? null : openingBalance(t, leaves, year, baseQuota);

    const used = sumDays(approved, t.id);
    const field = STORED_REMAINING_FIELD[t.id];
    const storedVal = field ? Number(stored[field]) : NaN;

    let remaining;
    if (hasCustomQuota) {
      remaining = Math.max(0, quota - used);
    } else if (field && stored[field] != null && Number.isFinite(storedVal)) {
      remaining = Math.max(0, storedVal);
    } else if (quota != null) {
      remaining = Math.max(0, quota - used);
    } else {
      remaining = null;
    }

    const pct = quota ? Math.min(100, Math.round((used / quota) * 100)) : 0;
    return {
      ...t,
      quota,
      used,
      pendingDays: sumDays(pending, t.id),
      remaining,
      pct,
      isCustomQuota: hasCustomQuota || !!t.isCustomType,
    };
  });
}

