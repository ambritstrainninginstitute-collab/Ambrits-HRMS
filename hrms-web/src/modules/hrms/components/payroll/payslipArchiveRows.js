// Pure helpers for the payslip archive (filters + labels).
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (m) => MONTHS[(Number(m) || 1) - 1];
// Years offered in the picker: the last 5 calendar years always, plus any year that has a saved payslip (so the picker is never empty).
export const years = (rows, now = new Date()) => {
  const y = now.getFullYear();
  return [...new Set([...rows.map((r) => r.year), ...Array.from({ length: 5 }, (_, i) => y - i)])].sort((a, b) => b - a);
};
// What to say when the filters match nothing.
export const emptyMessage = ({ year, month, hasAny, admin }) => {
  const when = month && year ? `${monthName(month)} ${year}` : month ? `${monthName(month)} (any year)` : year ? String(year) : '';
  if (when) return `Payslip data not available for ${when}.`;
  if (hasAny) return 'No payslip matches your search.';
  return admin ? 'No payslips saved yet. They are saved when a salary is marked Paid, or use the button above.' : 'Your payslips appear here after each salary is paid.';
};
export const filterPayslips = (rows, { year, month, q }) => {
  const s = String(q || '').trim().toLowerCase();
  return rows.filter((r) => (!year || r.year === Number(year)) && (!month || r.month === Number(month))
    && (!s || `${r.name || ''} ${r.employeeId || ''}`.toLowerCase().includes(s)));
};
// 'YYYY-MM' a payslip belongs to: the month the pay cycle ends in (else the payment date).
export const monthKeyOf = (p) => String(p.cycleEndDate || p.paidDate || '').slice(0, 7);
