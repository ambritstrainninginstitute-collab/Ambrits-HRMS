import { paymentPatch } from '../../services/payrollRules';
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
export const filterPayslips = (rows, { year, month, q, employeeId }) => {
  const s = String(q || '').trim().toLowerCase();
  return rows.filter((r) => (!employeeId || r.employeeId === employeeId) && (!year || r.year === Number(year)) && (!month || r.month === Number(month))
    && (!s || `${r.name || ''} ${r.employeeId || ''}`.toLowerCase().includes(s)));
};
// 'YYYY-MM' a payslip belongs to: the month the pay cycle ends in (else the payment date).
// yyyy-mm-dd key to dd/mm/yyyy for the screen.
export const dmy = (k) => String(k || '').split('-').reverse().join('/') || '—';
export const monthKeyOf = (p) => String(p.cycleEndDate || p.paidDate || '').slice(0, 7);

// Employee portal payslip card: only a PAID (archived) payslip is ever shown or downloadable. If this cycle's salary
// is not marked Paid yet, `pending` names that cycle so the employee knows to ask HR.
export function essPayslipState(current, archived = []) {
  const latest = [...archived].sort((a, b) => String(b.monthKey).localeCompare(String(a.monthKey)))[0] || null;
  const curKey = current ? monthKeyOf(current) : '';
  const paidThisCycle = current?.status === 'Paid' || (curKey && archived.some((p) => p.monthKey === curKey));
  return { latest, pending: current && !paidThisCycle ? (current.cycleWindowLabel || current.cycle || 'this cycle') : null };
}

// ---- Payslip request flow ----
export const validMonthKey = (k) => /^\d{4}-(0[1-9]|1[0-2])$/.test(String(k || ''));
// One request per employee+month: same id every click/retry; rules refuse an overwrite, so no duplicates.
export const payslipReqId = (employeeId, monthKey) => `payslipreq_${employeeId}_${monthKey}`;
// Employee month row: 'ready' (HR generated it), 'requested' (asked, waiting), else 'missing'.
export const essMonthState = (monthKey, archived = [], requested = []) =>
  archived.some((p) => p.monthKey === monthKey) ? 'ready' : requested.includes(monthKey) ? 'requested' : 'missing';
// 'YYYY-MM' keys for a year, newest first, never in the future.
export const monthKeysOfYear = (year, now = new Date()) => {
  const cur = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
  return Array.from({ length: 12 }, (_, i) => `${year}-${String(12 - i).padStart(2, '0')}`).filter((k) => k <= cur);
};
// HR "Generate payslip": typed rupee amounts -> payload for savePayslip. Throws on bad input.
export function buildManualPayslip({ employee, monthKey, basic, gross, deductions, paidDate, payMethod, bankAccount, txnId }, todayKey) {
  if (!employee?.employeeId) throw new Error('Pick an employee.');
  if (!validMonthKey(monthKey)) throw new Error('Pick a valid month.');
  const num = (v, label, req) => {
    if (v === '' || v == null) { if (req) throw new Error(`${label} is required.`); return 0; }
    const n = Number(v);
    if (!Number.isFinite(n) || n < 0) throw new Error(`${label} must be a number, 0 or more.`);
    return n;
  };
  const g = num(gross, 'Gross pay', true); const b = num(basic, 'Basic', false); const d = num(deductions, 'Deductions', false);
  if (b > g) throw new Error('Basic cannot exceed gross.');
  if (d > g) throw new Error('Deductions cannot exceed gross.');
  const pay = paymentPatch({ paidDate, payMethod, employeeId: employee.employeeId, txnRef: txnId }, todayKey);
  const [y, m] = monthKey.split('-').map(Number);
  const last = new Date(Date.UTC(y, m, 0)).toISOString().slice(0, 10);
  return {
    employeeId: employee.employeeId, name: employee.name || '', department: employee.department || '',
    cycleEndDate: last, cycleWindowLabel: `${monthName(m)} ${y}`, baseSalary: b || g, grossSalary: g, totalDeductions: d,
    netSalary: g - d, netPay: g - d, ...pay, ...(String(bankAccount || '').trim() ? { bankAccount: String(bankAccount).trim() } : {}), source: 'manual', // not a payroll payment: the AIMS sync skips it
  };
}
// A saved payslip's amounts as the typed form needs them, so a month can be copied in one click. Deductions are gross − net,
// which makes the copy's net equal the original's even when the original had components the form has no box for.
export function amountsOf(s) {
  const d = s?.data || {};
  const net = Number(s?.netPay ?? d.netPay) || 0;
  const basic = Number(d.baseSalary) || 0;
  const gross = Number(d.grossSalary) || basic + ['hra', 'allowances', 'customBonus', 'customArrears', 'customIncentive', 'overtimePay'].reduce((t, k) => t + (Number(d[k]) || 0), 0);
  return { basic: Math.min(basic, gross), gross, deductions: Math.max(0, gross - net) };
}
// Salary register: one line per saved payslip with every frozen component, for the accountant to reconcile with AIMS
// "Salaries". A typed payslip only has gross/deductions, and is never booked in AIMS: its Source column says so.
const REG_EARN = [['Basic (incl. hike)', 'baseSalary'], ['HRA', 'hra'], ['Allowances', 'allowances'], ['Incentive', 'customIncentive'],
  ['Bonus', 'customBonus'], ['Arrears', 'customArrears'], ['Overtime', 'overtimePay']];
const REG_DED = [['Loss of pay', 'lopDeduction'], ['PF', 'pf'], ['ESI', 'esi'], ['PT', 'pt'], ['TDS', 'tds'], ['Loan EMI', 'loanEmi'],
  ['Advance', 'advanceRecovered'], ['Other', 'otherDeduction']];
export const REGISTER_HEADER = ['Employee ID', 'Name', 'Pay month', 'Cycle', ...REG_EARN.map(([l]) => l), 'Gross', ...REG_DED.map(([l]) => l),
  'Total deductions', 'Net paid', 'Paid on', 'Mode', 'Reference', 'Marked by', 'Source', 'AIMS'];
export function registerRows(slips = []) {
  return slips.map((s) => {
    const d = s.data || {}; const manual = s.source === 'manual'; const n = (k) => Number(d[k]) || 0;
    const { gross, deductions } = amountsOf(s);
    const net = Number(s.netPay) || 0;
    return [s.employeeId, s.name, s.monthKey, s.cycleLabel || d.cycleWindowLabel || '',
      ...REG_EARN.map(([, k]) => (manual ? (k === 'baseSalary' ? n(k) : '') : n(k))), gross,
      ...REG_DED.map(([, k]) => (manual ? '' : n(k))), deductions, net,
      dmy(s.paidDate), s.payMethod || '', d.txnId || '', s.paidBy || '',
      manual ? 'Recorded later (typed)' : 'Mark Paid', manual ? 'Not booked' : s.aimsSyncFailed ? 'FAILED - retry' : 'Booked'];
  });
}
// 'YYYY-MM' keys from a to b inclusive (bulk "create past payslips"); just [a] when b is empty or earlier. Capped at 10 years.
export const monthRange = (a, b) => {
  const out = []; let [y, m] = String(a).split('-').map(Number);
  for (; out.length < 120; m === 12 ? (m = 1, y++) : m++) {
    const k = `${y}-${String(m).padStart(2, '0')}`;
    if (out.length && k > b) break;
    out.push(k);
    if (!b || b <= a) break;
  }
  return out;
};

// Audit trail for edits after payment: one {at, by, field, from, to} row per changed field, appended to payslip.editHistory.
export const editTrail = (before, after, by, at, fields = ['paidDate', 'payMethod', 'txnId', 'bankAccount']) =>
  fields.filter((k) => (typeof after?.[k] === 'number' ? Number(before?.[k] || 0) !== after[k] : String(before?.[k] ?? '') !== String(after?.[k] ?? ''))).map((k) => ({ at, by, field: k, from: before?.[k] ?? '', to: after?.[k] ?? '' }));

// Payment log by the day money went out: newest day first, each day with its total; payments with no date last (day '').
// from/to ('YYYY-MM-DD') narrow it (an undated payment is then left out, it has no day to compare).
export function paymentsByDay(rows = [], { from = '', to = '' } = {}) {
  const dayOf = (r) => String(r.paidDate || r.data?.paidDate || '').slice(0, 10);
  const days = new Map();
  rows.filter((r) => { const d = dayOf(r); return d ? (!from || d >= from) && (!to || d <= to) : !from && !to; })
    .sort((a, b) => dayOf(b).localeCompare(dayOf(a)) || String(a.name).localeCompare(String(b.name)))
    .forEach((r) => { const d = dayOf(r); if (!days.has(d)) days.set(d, []); days.get(d).push(r); });
  return [...days].sort(([a], [b]) => (!a) - (!b) || b.localeCompare(a)).map(([day, list]) => ({ day, list, total: list.reduce((t, r) => t + Number(r.netPay || 0), 0) }));
}
