// Shared bits for the candidate list cards (Past Candidates and the live Pipeline list).
export const stars = (n) => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
export const when = (c) => { const d = c.submittedAt || c.createdAt; const v = d?.toDate ? d.toDate() : d; return v ? new Date(v) : null; };
export const fmt = (d) => (d ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
export const dial = (phone) => { const d = String(phone || '').replace(/\D/g, ''); return d.length === 10 ? `91${d}` : d; };
