// Shared bits for the candidate list cards (Past Candidates and the live Pipeline list).
export const stars = (n) => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
const CLOSED_NOW = ['Rejected', 'No Response', 'Previous Applicant'];
export const when = (c) => {
  if (!c) return null;
  // The rejection date only speaks for someone who is rejected now: a reopened applicant counts from the day they applied.
  const d = (CLOSED_NOW.includes(c.status) && c.rejectedAt) || c.submittedAt || c.createdAt || (c.walkInDate ? `${c.walkInDate}T12:00:00` : null);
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
// current applicant from an old one. The screen opens on All time, newest first, and HR narrows it.
export const PERIODS = [['today', 'Today'], ['1', '1 day ago'], ['3', 'Last 3 days'], ['7', 'Last 7 days'], ['15', 'Last 15 days'], ['30', 'Last 30 days'], ['month', 'This month'], ['earlier', 'Earlier'], ['all', 'All time']];
// Whole calendar days between a date and today (0 = today). Future dates count as today.
export const daysAgo = (d, now = new Date()) => {
  if (!d || isNaN(d.getTime())) return null;
  const day = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  return Math.max(0, Math.round((day(now) - day(d)) / 86400000));
};
export const agoLabel = (d, now = new Date()) => {
  const n = daysAgo(d, now);
  return n === null ? '' : n === 0 ? 'Today' : n === 1 ? '1 day ago' : `${n} days ago`;
};
// "Applied today" / "Applied 6 days ago": the same words at every stage, because the date someone entered a stage is not stored.
export const appliedLabel = (c, now = new Date()) => { const a = agoLabel(when(c), now); return a ? `Applied ${a.toLowerCase()}` : 'No date'; };
export const inPeriod = (c, period, now = new Date()) => {
  if (period === 'all') return true;
  const d = when(c);
  const n = daysAgo(d, now); // null = no usable date
  if (period === 'today') return n === 0;
  if (period === '1') return n === 1;
  if (period === 'month') return n !== null && d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  if (period === 'earlier') return n === null || n > 30; // no date at all is "earlier", never silently current
  return n !== null && n <= Number(period); // 3 / 7 / 15 / 30 = that many calendar days back, today included
};
// "Latest" = applied today or 1 day ago; shown in bold on the board and the list.
export const isLatest = (c, now = new Date()) => { const n = daysAgo(when(c), now); return n !== null && n <= 1; };
export const monthLabel = (d) => (d && !isNaN(d.getTime()) ? d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : 'No date'); // "November 2026"

// The hiring screen's sub-sections: left menu, tabs and address (/hrms/recruitment/<path>) all come from here.
export const HIRING_SECTIONS = [['candidates', 'Candidates', ''], ['interviews', 'Interviews', '/interviews'], ['forms', 'Job forms', '/forms']];
export const hiringSection = (path) => HIRING_SECTIONS.find(([key]) => key === path)?.[0] || 'candidates';
