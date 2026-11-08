// Shared bits for the candidate list cards (Past Candidates and the live Pipeline list).
export const stars = (n) => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
export const when = (c) => {
  if (!c) return null;
  const d = c.rejectedAt || c.submittedAt || c.createdAt || (c.walkInDate ? `${c.walkInDate}T12:00:00` : null);
  const v = d?.toDate ? d.toDate() : d;
  return v ? (v instanceof Date ? v : new Date(v)) : null;
};
export const fmt = (d) => {
  if (!d) return '—';
  const v = d?.toDate ? d.toDate() : d;
  const parsed = v instanceof Date ? v : new Date(v);
  return isNaN(parsed.getTime()) ? '—' : parsed.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
};
export const dial = (phone) => { const d = String(phone || '').replace(/\D/g, ''); return d.length === 10 ? `91${d}` : d; };

// Hiring rounds without changing the forms: one form is reused for every round, so the applied date is what separates a
// current applicant from an old one. The list opens on the last 30 days; older people stay one choice away, never mixed in.
export const PERIODS = [['30', 'Last 30 days'], ['month', 'This month'], ['earlier', 'Earlier'], ['all', 'All time']];
export const inPeriod = (c, period, now = new Date()) => {
  if (period === 'all') return true;
  const d = when(c);
  const t = d ? d.getTime() : NaN;
  const known = Number.isFinite(t);
  const cut = now.getTime() - 30 * 86400000;
  if (period === 'month') return known && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  if (period === 'earlier') return !known || t < cut; // no date at all is "earlier", never silently current
  return known && t >= cut;
};
export const monthLabel = (d) => (d && !isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'No date'); // "November 2026"

