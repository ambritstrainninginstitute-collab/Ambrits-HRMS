// Per-day wage of one employee: the parts HR ticks (base, hike, HRA, allowances) added up, divided by the days HR picks.
// Bonus and incentives are never parts: they change every month, and the 27th-day bonus would feed on itself.

export const WAGE_PARTS = [
  { key: 'base', label: 'Base salary' },
  { key: 'appraisal', label: 'Appraisal hike' },
  { key: 'hra', label: 'HRA' },
  { key: 'allowances', label: 'Allowances' },
];

// Nothing saved for an employee = what payroll always used: base salary plus any hike.
export const DEFAULT_WAGE_PARTS = ['base', 'appraisal'];

// Same 20..31 window as the LOP divisor in Settings; anything else falls back to it (or 26).
export const safeWageDays = (days, fallback = 26) => {
  const ok = (v) => { const n = Math.trunc(Number(v)); return n >= 20 && n <= 31 ? n : null; };
  return ok(days) ?? ok(fallback) ?? 26;
};

/**
 * @param parts        keys HR ticked; not an array = the default parts
 * @param amounts      { base, appraisal, hra, allowances } rupees this month
 * @param days         the days HR picked for this employee
 * @param fallbackDays used when `days` is empty or out of range (Settings LOP divisor)
 */
export function perDayWage({ parts, amounts = {}, days, fallbackDays }) {
  const known = new Set(WAGE_PARTS.map((p) => p.key));
  const keys = [...new Set(Array.isArray(parts) ? parts : DEFAULT_WAGE_PARTS)].filter((k) => known.has(k));
  const total = keys.reduce((sum, k) => sum + (Number(amounts[k]) || 0), 0);
  const d = safeWageDays(days, fallbackDays);
  return { parts: keys, total, days: d, perDay: Math.round((total / d) * 100) / 100 };
}
