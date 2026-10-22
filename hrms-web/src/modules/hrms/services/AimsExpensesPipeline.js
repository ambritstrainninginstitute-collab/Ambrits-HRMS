// Paid HRMS salary -> one AIMS 'expenses' doc (client request 2026-10-22: the only AIMS write).
// Never reads AIMS: salaries live in HRMS payroll (client decision 2026-10-20).
// Deterministic doc id: a double click or a second admin overwrites the same doc, never duplicates.
import { doc, getDoc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
import { ensureAimsAuth, getAimsDb } from './AimsAdapter';

const AIMS_PAY_MODE = { Cash: 'Cash', UPI: 'UPI', Card: 'Card' }; // Bank Transfer, Cheque, anything else -> 'Bank'

function aimsSalaryId(payrollId, monthKey) {
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(monthKey || ''))) throw new Error('AIMS salary needs a pay month (YYYY-MM).');
  if (!/^[^/]+$/.test(String(payrollId || ''))) throw new Error('AIMS salary needs the payroll id.');
  return `hrms_salary_${payrollId}_${monthKey}`;
}

// Resolves { aims: 'skipped' } when this browser is not connected to AIMS (only the HRMS admin is).
export async function writeSalaryToAims(row, { net, paidDate, payMethod, monthKey, payrollId }) {
  const id = aimsSalaryId(payrollId, monthKey);
  const employeeId = String(row?.employeeId || '').trim();
  if (!employeeId) throw new Error('AIMS salary needs an employee ID.');
  if (net === '' || net == null || !Number.isFinite(Number(net)) || Number(net) < 0) throw new Error('AIMS salary amount must be a number, 0 or more.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(paidDate || ''))) throw new Error('AIMS salary needs the paid date (YYYY-MM-DD).'); // AIMS Expenses reads expenseDate.startsWith
  const aimsUser = await ensureAimsAuth();
  if (!aimsUser) return { aims: 'skipped' };
  const name = row.name || '';
  await setDoc(doc(getAimsDb(), 'expenses', id), {
    title: `Salary - ${name} (${employeeId})`, category: 'Salaries', amount: Number(net),
    paymentMode: AIMS_PAY_MODE[payMethod] || 'Bank', expenseDate: paidDate,
    description: `HRMS salary ${row.cycleLabel || row.cycleWindowLabel || monthKey}`,
    createdBy: aimsUser.uid, createdAt: serverTimestamp(),
    source: 'HRMS', employeeId, employeeName: name, monthKey, hrmsPayrollId: payrollId, paidAt: serverTimestamp(),
  });
  return { aims: 'written', id };
}

// Undo payment: delete the same doc id writeSalaryToAims wrote.
export async function removeSalaryFromAims(payrollId, monthKey) {
  const id = aimsSalaryId(payrollId, monthKey);
  if (!(await ensureAimsAuth())) return { aims: 'skipped' };
  await deleteDoc(doc(getAimsDb(), 'expenses', id));
  return { aims: 'removed', id };
}

// Payments made before AIMS was connected: copy each archived payslip into AIMS with its real paid date.
// Skips any AIMS doc that already exists, so it is safe to run again and never rewrites an entry (no created/paid stamp reset).
// payslips = {employeeId, name, monthKey, netPay, paidDate, payMethod, cycleLabel, payrollId?} rows (db.getPayslips() and paid payroll rows);
// payroll id defaults to pay-<employeeId>. Two rows for the same month count once.
export async function backfillSalariesToAims(payslips) {
  const out = { written: 0, existing: 0, skipped: 0, failed: 0 };
  if (!(await ensureAimsAuth())) return { ...out, aims: 'skipped' };
  const seen = new Set();
  for (const p of payslips || []) {
    try {
      const payrollId = p.payrollId || `pay-${p.employeeId}`;
      const id = aimsSalaryId(payrollId, p.monthKey);
      if (seen.has(id)) continue;
      seen.add(id);
      if (!/^\d{4}-\d{2}-\d{2}$/.test(String(p.paidDate || ''))) { out.skipped++; continue; }
      if ((await getDoc(doc(getAimsDb(), 'expenses', id))).exists()) { out.existing++; continue; }
      await writeSalaryToAims({ employeeId: p.employeeId, name: p.name, cycleLabel: p.cycleLabel }, { net: p.netPay, paidDate: p.paidDate, payMethod: p.payMethod, monthKey: p.monthKey, payrollId });
      out.written++;
    } catch { out.failed++; }
  }
  return out;
}
