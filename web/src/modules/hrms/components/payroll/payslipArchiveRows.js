// Pure helpers for the payslip archive (filters + labels).
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
export const monthName = (m) => MONTHS[(Number(m) || 1) - 1];
export const years = (rows) => [...new Set(rows.map((r) => r.year))].sort((a, b) => b - a);
export const filterPayslips = (rows, { year, month, q }) => {
  const s = String(q || '').trim().toLowerCase();
  return rows.filter((r) => (!year || r.year === Number(year)) && (!month || r.month === Number(month))
    && (!s || `${r.name || ''} ${r.employeeId || ''}`.toLowerCase().includes(s)));
};
// 'YYYY-MM' a payslip belongs to: the month the pay cycle ends in (else the payment date).
export const monthKeyOf = (p) => String(p.cycleEndDate || p.paidDate || '').slice(0, 7);
