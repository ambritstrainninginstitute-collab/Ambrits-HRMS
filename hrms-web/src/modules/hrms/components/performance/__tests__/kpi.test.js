// Minimal guard for the two KPI calculations (punctuality + asset uptime).
// Pure arithmetic, extracted so it fails loudly if the rules drift.
import { describe, it, expect } from 'vitest';

const ym = (d) => d.toISOString().slice(0, 7);

export function punctualityOf(rows, month) {
  const scoped = rows.filter((r) => String(r.date || '').startsWith(month) && (r.checkInTime || r.checkInTimeMs || r.status));
  if (!scoped.length) return null;
  const late = scoped.filter((r) => String(r.status || '').toLowerCase() === 'late').length;
  return Math.round(((scoped.length - late) / scoped.length) * 100);
}

export function assetUptimeOf(assets) {
  if (!assets.length) return null;
  return Math.round((assets.filter((a) => a.condition === 'Good').length / assets.length) * 100);
}

describe('KPI calculations', () => {
  const M = ym(new Date());

  it('returns null (not 0) when there is no attendance this month', () => {
    expect(punctualityOf([], M)).toBe(null);
    expect(punctualityOf([{ date: '1999-01-01', status: 'late' }], M)).toBe(null);
  });

  it('counts only late records against punctuality', () => {
    expect(punctualityOf([
      { date: `${M}-01`, status: 'present' },
      { date: `${M}-02`, status: 'late' },
      { date: `${M}-03`, status: 'present' },
      { date: `${M}-04`, status: 'present' },
    ], M)).toBe(75);
  });

  it('treats a checked-out late arrival as still late', () => {
    expect(punctualityOf([{ date: `${M}-01`, status: 'late', checkOutTime: '18:00' }], M)).toBe(0);
  });

  it('returns null asset uptime when nothing is registered', () => {
    expect(assetUptimeOf([])).toBe(null);
  });

  it('counts only Good assets as working', () => {
    expect(assetUptimeOf([
      { condition: 'Good' }, { condition: 'Good' },
      { condition: 'Under Maintenance' }, { condition: 'Damaged' },
    ])).toBe(50);
  });
});
