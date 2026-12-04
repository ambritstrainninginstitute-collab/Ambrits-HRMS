// LOP is absent on purpose: `unpaid` counts unpaid days TAKEN (it goes
// negative on approval), so reading it as "remaining" invented usage.
const STORED_REMAINING_FIELD = { CL: 'casual', SL: 'sick', EL: 'earned' };

const isApproved = (l) => String(l.status || '').toLowerCase() === 'approved';
const daysOf = (rows, id) => rows.filter((l) => l.type === id || l.leaveType === id).reduce((s, l) => s + (Number(l.days) || 1), 0);

/** Opening balance for `year`: quota + min(previous year's unused, cap) when
 *  the type carries forward. Pure; no year-end job. Assumes last year's quota
 *  equals this year's. */
export function openingBalance(type, leaves = [], year, quota = type.totalPerYear ?? type.quota ?? 0, joiningDate = '') {
  // Nothing to carry from a year the person was not here (Safa joined 2026: no 2025 leave to bring forward).
  if (!type.carryForward || String(joiningDate) >= `${year}-01-01`) return quota;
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
  globalPolicy = null,
  joiningDate = ''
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
    // Settings → Leave policy saves { clQuota, slQuota, elQuota }; read those too, or the Settings numbers never reach the ledger.
    const globalVal = globalPolicy?.[t.id]?.quota ?? globalPolicy?.[t.id] ?? globalPolicy?.[t.code]?.quota ?? globalPolicy?.[`${String(t.id).toLowerCase()}Quota`];
    const hasGlobalQuota = globalVal != null && Number.isFinite(Number(globalVal));

    const baseQuota = hasCustomQuota
      ? Number(customVal)
      : hasGlobalQuota
      ? Number(globalVal)
      : (t.totalPerYear ?? t.quota ?? null);
    const quota = baseQuota == null ? null : openingBalance(t, leaves, year, baseQuota, joiningDate);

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


const DAY_MS = 86400000;
const dayNum = (s) => { const m = /^\d{4}-\d{2}-\d{2}/.exec(String(s || '')); return m ? Date.parse(`${m[0]}T00:00:00Z`) / DAY_MS : NaN; };
const LIVE = (l) => !['rejected', 'cancelled', 'withdrawn'].includes(String(l.status || '').toLowerCase());

/** Throws if a new leave request is malformed or overlaps the same person's live leave. Pure. */
export function validateLeaveRequest(req, existing = []) {
  const from = dayNum(req.fromDate || req.startDate);
  const to = dayNum(req.toDate || req.endDate || req.fromDate || req.startDate);
  if (!Number.isFinite(from) || !Number.isFinite(to)) throw new Error('Pick valid leave dates.');
  if (to < from) throw new Error('End date must be on or after start date.');
  const span = to - from + 1;
  const days = Number(req.days ?? req.totalDays ?? 1);
  if (!Number.isFinite(days) || days <= 0) throw new Error('Leave days must be more than 0.');
  if (days > span + 2 * Math.ceil(span / 7)) throw new Error('Leave days exceed the dates picked.');
  const half = req.halfDaySession || null;
  if (half && span !== 1) throw new Error('Half day applies to a single date only.');
  for (const l of existing) {
    if (!LIVE(l)) continue;
    const f = dayNum(l.fromDate || l.startDate);
    const t = dayNum(l.toDate || l.endDate || l.fromDate || l.startDate);
    if (!(from <= t && f <= to)) continue;
    if (half && l.halfDaySession && l.halfDaySession !== half && f === t) continue; // other half of the same day
    throw new Error(`Overlaps your existing leave (${l.fromDate || l.startDate} to ${l.toDate || l.endDate}).`);
  }
}
