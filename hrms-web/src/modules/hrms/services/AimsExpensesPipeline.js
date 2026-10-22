// Paid HRMS salary -> one AIMS 'expenses' doc (client request 2026-10-22: the only AIMS write).
// Never reads AIMS: salaries live in HRMS payroll (client decision 2026-10-20).
// Deterministic doc id: a double click or a second admin overwrites the same doc, never duplicates.
import { doc, setDoc, deleteDoc, serverTimestamp } from 'firebase/firestore';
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
