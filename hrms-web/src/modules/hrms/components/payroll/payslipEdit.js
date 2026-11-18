// Every amount on a saved payslip as one editable breakdown: earnings, deductions, and the totals worked out from them.
// The same lines PayslipPrint shows, so what HR edits is exactly what the payslip prints.
export const EARNINGS = [
  ['baseSalary', 'Basic'], ['customIncentive', 'Incentive'], ['customBonus', 'Bonus'], ['customArrears', 'Arrears'],
  ['hra', 'HRA'], ['allowances', 'Allowances'], ['overtimePay', 'Overtime'],
];
export const DEDUCTIONS = [
  ['lopDeduction', 'Loss of pay'], ['pf', 'PF'], ['esi', 'ESI'], ['pt', 'Professional tax'], ['tax', 'TDS'],
  ['loanEmi', 'Loan EMI'], ['advanceRecovered', 'Advance'], ['otherDeduction', 'Other'],
];
// Payroll stores some lines twice (an HR override beside the computed value). Read order = what PayslipPrint prints:
// HRA/allowances/advance print the override; TDS/PF/PT print the computed value; a tracked loan prints the capped loanEmi.
const ALIASES = {
  hra: ['customHra', 'hra'], allowances: ['customAllowances', 'allowances'], tax: ['tax', 'tds', 'customTax'],
  pf: ['pf', 'customPf'], pt: ['pt', 'professionalTax', 'customPt'], loanEmi: ['customLoanEmi', 'loanEmi'],
  advanceRecovered: ['customAdvance', 'advanceRecovered'],
};
const n = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const read = (d, k) => {
  const keys = k === 'loanEmi' && d?.loanBalance != null ? ['loanEmi'] : ALIASES[k] || [k];
  const hit = keys.find((x) => d?.[x] != null && d[x] !== '');
  return hit ? n(d[hit]) : 0;
};

export const totalsOf = (v) => {
  const gross = EARNINGS.reduce((s, [k]) => s + n(v[k]), 0);
  const deductions = DEDUCTIONS.reduce((s, [k]) => s + n(v[k]), 0);
  return { gross, deductions, net: gross - deductions };
};

// Saved payslip data -> { field: amount }. A typed payslip only knows gross and total deductions: the part of gross above
// basic shows as Allowances and the deductions as Other, so the edit opens on the same net it was saved with.
export function componentsOf(d = {}) {
  const v = Object.fromEntries([...EARNINGS, ...DEDUCTIONS].map(([k]) => [k, read(d, k)]));
  if (!v.overtimePay && d.overtimeHours && d.overtimeRate) v.overtimePay = n(d.overtimeHours) * n(d.overtimeRate);
  const t = totalsOf(v);
  const savedGross = n(d.grossSalary);
  if (savedGross > t.gross) v.allowances += savedGross - t.gross;
  const savedNet = d.netPay ?? d.netSalary;
  if (savedNet != null && savedNet !== '') {
    // a component the form has no line for still reconciles to the saved net, in either direction: opening and saving
    // with no change must never move the net (the AIMS expense follows it)
    const gap = totalsOf(v).net - n(savedNet);
    if (gap > 0) v.otherDeduction += gap; else if (gap < 0) v.allowances -= gap;
  }
  return v;
}

// New payslip data from the edited breakdown: every alias set to the same value, totals recomputed. Throws on bad input.
export function applyComponents(d = {}, v) {
  const out = { ...d };
  for (const [k, label] of [...EARNINGS, ...DEDUCTIONS]) {
    const x = Number(v[k] === '' || v[k] == null ? 0 : v[k]);
    if (!Number.isFinite(x) || x < 0) throw new Error(`${label} must be a number, 0 or more.`);
    for (const a of ALIASES[k] || [k]) out[a] = x;
  }
  const t = totalsOf(out);
  if (t.net < 0) throw new Error('Deductions are more than the gross pay.');
  delete out.overtimeRate; // overtime is now a typed amount
  return { ...out, grossSalary: t.gross, totalDeductions: t.deductions, netSalary: t.net, netPay: t.net };
}

// Did HR change any money line?
export const amountsDiffer = (a, b) => [...EARNINGS, ...DEDUCTIONS].some(([k]) => Number(a?.[k] || 0) !== Number(b?.[k] || 0));
export const AMOUNT_FIELDS = [...EARNINGS, ...DEDUCTIONS].map(([k]) => k).concat(['netPay']);

// "From now on": the employee's salary plan with the new basic from the next salary cycle (the existing scheduled-change
// mechanism, payrollRules.salaryOn), replacing any change already planned for that same day. Past and paid cycles stay as paid.
export const dayAfter = (k) => { const [y, m, d] = k.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d + 1)); return x.toISOString().slice(0, 10); };
export function planFromNextCycle(plan = [], currentCycleEndKey, base, note = 'Payslip edit: from now on') {
  const from = dayAfter(currentCycleEndKey);
  return [...plan.filter((p) => p.from !== from), { from, base: Number(base), note }].sort((a, b) => a.from.localeCompare(b.from));
}
