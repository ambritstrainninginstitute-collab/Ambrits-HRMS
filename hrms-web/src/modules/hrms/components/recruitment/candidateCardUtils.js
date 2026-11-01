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

