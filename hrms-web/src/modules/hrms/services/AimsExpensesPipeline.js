// Paid HRMS salary -> one AIMS 'expenses' doc (client request 2026-10-22: the only AIMS write).
// Never reads AIMS: salaries live in HRMS payroll (client decision 2026-10-20).
// Deterministic doc id: a double click or a second admin overwrites the same doc, never duplicates.
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ensureAimsAuth, getAimsDb } from './AimsAdapter';

const AIMS_PAY_MODE = { Cash: 'Cash', UPI: 'UPI', Card: 'Card' }; // Bank Transfer, Cheque, anything else -> 'Bank'

function aimsSalaryId(payrollId, monthKey) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(monthKey || ''))) throw new Error('AIMS salary needs a pay month (YYYY-MM).');
  if (!/^[^/]+$/.test(String(payrollId || ''))) throw new Error('AIMS salary needs the payroll id.');
  const id = `hrms_salary_${payrollId}_${monthKey}`;
  if (new TextEncoder().encode(id).length > 1500) throw new Error('AIMS salary payroll id is too long.'); // Firestore doc id limit
  return id;
}

// A real calendar day (rejects 2026-02-30, 2027-02-29, 2026-13-45), not just the YYYY-MM-DD shape.
const realDate = (d) => /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')) && new Date(`${d}T00:00:00Z`).toJSON()?.slice(0, 10) === d; // toJSON: null for Invalid Date (toISOString throws)
const clip = (s, n) => [...String(s || '')].slice(0, n).join('');
const MAX_NET = 1e9; // far above any salary: 1e21 or 2^53 is a typo, not a payment

// One at a time per AIMS doc id: a fast Undo after Mark Paid must delete AFTER the write lands, never before it.
const chains = new Map();
function serial(id, fn) {
  const p = (chains.get(id) || Promise.resolve()).then(fn, fn);
  const done = () => { if (chains.get(id) === p) chains.delete(id); };
  chains.set(id, p); p.then(done, done);
  return p;
}

// Validates everything and returns the doc id + body builder. Throws before any network call.
function prepare(row, { net, paidDate, payMethod, monthKey, payrollId }) {
  const id = aimsSalaryId(payrollId, monthKey);
  const employeeId = String(row?.employeeId || '').trim();
  if (!employeeId) throw new Error('AIMS salary needs an employee ID.');
  if (net === '' || net == null || !Number.isFinite(Number(net)) || Number(net) < 0 || Number(net) > MAX_NET) throw new Error('AIMS salary amount must be a number, 0 or more.');
  if (!realDate(paidDate)) throw new Error('AIMS salary needs a real paid date (YYYY-MM-DD).'); // AIMS Expenses reads expenseDate.startsWith
  const name = row.name || '';
  const body = (uid) => ({
    title: `Salary - ${clip(name, 100)} (${clip(employeeId, 50)})`, category: 'Salaries', amount: Math.round(Number(net) * 100) / 100 + 0, // +0: -0 -> 0
    paymentMode: AIMS_PAY_MODE[payMethod] || 'Bank', expenseDate: paidDate,
    description: `HRMS salary ${row.cycleLabel || row.cycleWindowLabel || monthKey}`,
    createdBy: uid, createdAt: serverTimestamp(),
    source: 'HRMS', employeeId, employeeName: clip(name, 120), monthKey, hrmsPayrollId: payrollId, paidAt: serverTimestamp(),
  });
  return { id, body };
}

// Resolves { aims: 'skipped' } when this browser is not connected to AIMS (only the HRMS admin is).
export function writeSalaryToAims(row, o) {
  let job;
  try { job = prepare(row, o); } catch (e) { return Promise.reject(e); }
  return serial(job.id, () => put(job));
}
async function put(job) { // not queued: callers hold the id's turn already
  const aimsUser = await ensureAimsAuth();
  if (!aimsUser) return { aims: 'skipped' };
  await setDoc(doc(getAimsDb(), 'expenses', job.id), job.body(aimsUser.uid));
  return { aims: 'written', id: job.id };
}

// Undo payment: delete the same doc id writeSalaryToAims wrote.
export async function removeSalaryFromAims(payrollId, monthKey) {
  const id = aimsSalaryId(payrollId, monthKey);
  return serial(id, async () => {
    if (!(await ensureAimsAuth())) return { aims: 'skipped' };
    await deleteDoc(doc(getAimsDb(), 'expenses', id));
    return { aims: 'removed', id };
  });
}

// Payments made before AIMS was connected: copy each archived payslip into AIMS with its real paid date.
// Skips any AIMS doc that already exists, so it is safe to run again and never rewrites an entry (no created/paid stamp reset).
// payslips = {employeeId, name, monthKey, netPay, paidDate, payMethod, cycleLabel, payrollId?} rows (db.getPayslips() and paid payroll rows);
// payroll id defaults to pay-<employeeId>. Two rows for the same month count once.
export async function backfillSalariesToAims(payslips) {
  const out = { written: 0, existing: 0, skipped: 0, failed: 0 };
  if (!(await ensureAimsAuth())) return { ...out, aims: 'skipped' };
  const seen = new Set(), jobs = [];
  for (const p of payslips || []) {
    try {
      const payrollId = p.payrollId || `pay-${p.employeeId}`;
      const id = aimsSalaryId(payrollId, p.monthKey);
      const who = `${String(p.employeeId).trim()}|${p.monthKey}`; // one salary per person per month, whatever payroll id a payslip carries
      if (seen.has(id) || seen.has(who)) continue; // a payslip copy of a payment already handled (payroll rows come first): not a problem, say nothing
      if (!realDate(p.paidDate)) { out.skipped++; continue; }
      const job = prepare({ employeeId: p.employeeId, name: p.name, cycleLabel: p.cycleLabel }, { net: p.netPay, paidDate: p.paidDate, payMethod: p.payMethod, monthKey: p.monthKey, payrollId }); // bad net -> failed, before it can block a good duplicate
      seen.add(id); seen.add(who);
      jobs.push({ id, job });
    } catch { out.failed++; }
  }
  const run = ({ id, job }) => serial(id, async () => {
    if ((await getDoc(doc(getAimsDb(), 'expenses', id))).exists()) { out.existing++; return; }
    await put(job);
    out.written++;
  }).catch(() => { out.failed++; });
  let next = 0; // 10 at a time: 500 sequential read+write round trips took minutes
  await Promise.all(Array.from({ length: Math.min(10, jobs.length) }, async () => { while (next < jobs.length) await run(jobs[next++]); }));
  return out;
}
