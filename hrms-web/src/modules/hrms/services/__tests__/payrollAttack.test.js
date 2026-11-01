// [negative][boundary][atomicity] Payroll attack map. Firestore is an in-memory fake; nothing real is touched.
import { describe, it, expect, vi, beforeEach } from 'vitest';

const store = new Map();   // "col/id" -> data
let failOn = null;         // key whose write throws (simulates a partial-write fault)
vi.mock('../../../../config/firebase', () => ({ firestore: 'FS', auth: {}, storage: {} }));
vi.mock('firebase/firestore', () => {
  const key = (r) => r.path;
  const snap = (r) => ({ exists: () => store.has(key(r)), data: () => store.get(key(r)), ref: r });
  const w = (r, d, merge) => { if (failOn === key(r)) throw new Error('boom'); store.set(key(r), merge ? { ...(store.get(key(r)) || {}), ...d } : d); };
  return {
    collection: (_f, c) => ({ path: c }),
    doc: (_f, c, id) => ({ path: `${c}/${id}` }),
    getDoc: async (r) => snap(r), getDocs: async () => ({ empty: true, docs: [] }),
    setDoc: async (r, d, o) => w(r, d, o?.merge), deleteDoc: async (r) => { store.delete(key(r)); },
    updateDoc: async (r, d) => w(r, d, true), addDoc: async () => ({ id: 'x' }),
    query: () => ({}), where: () => ({}), orderBy: () => ({}), limit: () => ({}), onSnapshot: () => () => {},
    serverTimestamp: () => 'TS', deleteField: () => 'DEL',
    runTransaction: async (_f, fn) => {
      const buf = []; // writes applied only if fn resolves = atomic
      const tx = { get: async (r) => snap(r), set: (r, d, o) => buf.push(() => w(r, d, o?.merge)), delete: (r) => buf.push(() => store.delete(key(r))), update: (r, d) => buf.push(() => w(r, d, true)) };
      const out = await fn(tx);
      buf.forEach((f) => f());
      return out;
    },
  };
});

import { payrollBreakdown, paymentPatch, loanAfterPayment, loanBalanceOf, savedBelongsToCycle } from '../payrollRules';
import { monthKeyOf } from '../../components/payroll/payslipArchiveRows';
import { db } from '../HrmsFirestoreAdapter';

const TODAY = '2026-10-21';
const slip = (o = {}) => ({ employeeId: 'AMB-001', name: 'A', cycleEndDate: '2026-10-09', paidDate: '2026-10-12', netPay: 1000, ...o });
beforeEach(() => { store.clear(); failOn = null; });

describe('A. pure rules', () => {
  it('A1 impossible calendar date is rejected', () => {
    expect(() => paymentPatch({ paidDate: '2026-02-31', payMethod: 'Cash', employeeId: 'AMB-001' }, TODAY)).toThrow();
  });
  it('A2 future date / bad mode rejected (regression)', () => {
    expect(() => paymentPatch({ paidDate: '2026-10-22', payMethod: 'Cash' }, TODAY)).toThrow(/future/);
    expect(() => paymentPatch({ paidDate: '2026-10-20', payMethod: 'Gold' }, TODAY)).toThrow(/mode/);
  });
  it('A3 text in an amount never makes net NaN', () => {
    const b = payrollBreakdown({ baseSalary: 10000, customHra: 'abc', customAdvance: 'x', customLoanEmi: 'y', customPf: 'z' });
    expect(Number.isFinite(b.net) && Number.isFinite(b.deductions) && Number.isFinite(b.gross)).toBe(true);
  });
  it('A4 negative deduction fields cannot raise net above gross', () => {
    const b = payrollBreakdown({ baseSalary: 10000, customLoanEmi: -500, customAdvance: -500, lopDeduction: -500, otherDeduction: -500 });
    expect(b.net).toBeLessThanOrEqual(b.gross);
  });
  it('A5 negative earnings cannot cut gross below base', () => {
    const b = payrollBreakdown({ baseSalary: 10000, customHra: -900, customAllowances: -900, customBonus: -900, customIncentive: -900 });
    expect(b.gross).toBe(10000);
  });
  it('A6 net never negative (regression)', () => {
    expect(payrollBreakdown({ baseSalary: 1000, otherDeduction: 5000 }).net).toBe(0);
  });
  it('A7 EMI above balance is capped; loan recovery clamps at principal; undo clamps at 0 (regression)', () => {
    const loan = { principal: 1500, recovered: 1000 };
    expect(payrollBreakdown({ baseSalary: 10000, loan, customLoanEmi: 1000 }).loanEmi).toBe(500);
    expect(loanAfterPayment(loan, 1000).recovered).toBe(1500);
    expect(loanAfterPayment(loan, -9999).recovered).toBe(0);
    expect(loanBalanceOf({ principal: 100, recovered: 500 })).toBe(0);
  });
  it('A8 overtime counted once, whole rupees, negative hours floored (regression)', () => {
    const row = { baseSalary: 26000, shiftHours: 8, overtimeHours: 1.5, overtimeMultiplier: 1.5 };
    const b = payrollBreakdown(row);
    expect(b.overtime).toBe(Math.round(1.5 * (26000 / (26 * 8)) * 1.5));
    expect(b.gross).toBe(26000 + b.overtime);
    expect(Number.isInteger(b.overtime)).toBe(true);
    expect(payrollBreakdown({ ...row, overtimeHours: -5 }).overtime).toBe(0);
  });
  it('A9 cycle boundary: paid on cycle-end day is not next cycle; month key follows cycle end (regression)', () => {
    expect(savedBelongsToCycle({ status: 'Paid', paidDate: '2026-10-09' }, '2026-09-10', '2026-10-09')).toBe(false);
    expect(monthKeyOf({ cycleEndDate: '2027-01-05', paidDate: '2026-12-31' })).toBe('2027-01');
  });
});

describe('B. adapter writes', () => {
  it('B1 payslip id is deterministic: retry overwrites, never duplicates (regression)', async () => {
    await db.savePayslip(slip()); await db.savePayslip(slip());
    expect([...store.keys()].filter((k) => k.startsWith('hrms_payslips/'))).toEqual(['hrms_payslips/AMB-001_2026-10']);
  });
  it.each([['NaN', NaN], ['text', 'abc'], ['negative', -5], ['missing', undefined]])('B2 savePayslip rejects netPay %s', async (_n, netPay) => {
    await expect(db.savePayslip(slip({ netPay }))).rejects.toThrow();
    expect(store.size).toBe(0);
  });
  it('B3 updatePayrollRecord rejects NaN/negative money', async () => {
    await expect(db.updatePayrollRecord('pay-AMB-001', { customBonus: -1 })).rejects.toThrow();
    await expect(db.updatePayrollRecord('pay-AMB-001', { customHra: 'abc' })).rejects.toThrow();
    expect(store.size).toBe(0);
  });
  it('B4 editing money on a Paid row is refused', async () => {
    store.set('hrms_payroll/pay-AMB-001', { status: 'Paid', cycleEndDate: '2026-10-09', customBonus: 100 });
    await expect(db.updatePayrollRecord('pay-AMB-001', { customBonus: 900, cycleEndDate: '2026-10-09' })).rejects.toThrow(/Paid/);
    expect(store.get('hrms_payroll/pay-AMB-001').customBonus).toBe(100);
  });
  it('B4b a Paid doc of an OLD cycle may be edited for the new cycle (regression)', async () => {
    store.set('hrms_payroll/pay-AMB-001', { status: 'Paid', cycleEndDate: '2026-09-09' });
    await db.updatePayrollRecord('pay-AMB-001', { customBonus: 900, cycleStartDate: '2026-09-10', cycleEndDate: '2026-10-09' });
    expect(store.get('hrms_payroll/pay-AMB-001').customBonus).toBe(900);
  });
});

describe('review fixes', () => {
  const PAY = { status: 'Paid', paidDate: '2026-10-12', payMethod: 'Cash', netSalary: 1000 };
  const paid = (doc) => { store.set('hrms_payroll/pay-AMB-001', { status: 'Approved', employeeId: 'AMB-001', cycleEndDate: '2026-10-09', ...doc }); return db.settlePayment({ id: 'pay-AMB-001', patch: { ...PAY, customIncentive: 5000 }, payslip: slip() }); };
  const undo = () => db.undoPayment({ id: 'pay-AMB-001', patch: { status: 'Pending' }, payslip: slip() });
  it('joined or left with no attendance cannot be paid', () => {
    expect(() => paymentPatch({ paidDate: '2026-10-20', payMethod: 'Cash', noPayBasis: true }, TODAY)).toThrow(/no attendance/);
  });
  it('Undo releases an AIMS incentive frozen by the payment', async () => {
    await paid({}); await undo();
    expect(store.get('hrms_payroll/pay-AMB-001').customIncentive).toBe('DEL');
  });
  it('Undo keeps an incentive HR typed', async () => {
    await paid({ customIncentive: 5000 }); await undo();
    expect(store.get('hrms_payroll/pay-AMB-001').customIncentive).toBe(5000);
  });
});

describe('C. atomic pay / undo', () => {
  const seed = () => {
    store.set('hrms_payroll/pay-AMB-001', { status: 'Approved', employeeId: 'AMB-001', cycleEndDate: '2026-10-09' });
    store.set('hrms_employees/AMB-001', { employeeId: 'AMB-001', loan: { principal: 5000, recovered: 1000, emi: 1000 } });
  };
  const pay = () => db.settlePayment({ id: 'pay-AMB-001', patch: { status: 'Paid', paidDate: '2026-10-12', payMethod: 'Cash', netSalary: 1000, loanRecovered: 1000 }, payslip: slip(), loanDelta: 1000, employeeDocId: 'AMB-001' });
  it('C1 pay writes status + payslip + loan together', async () => {
    seed(); await pay();
    expect(store.get('hrms_payroll/pay-AMB-001').status).toBe('Paid');
    expect(store.has('hrms_payslips/AMB-001_2026-10')).toBe(true);
    expect(store.get('hrms_employees/AMB-001').loan.recovered).toBe(2000);
  });
  it('C2 double click / second admin: second pay is refused, loan recovered once', async () => {
    seed(); await pay();
    await expect(pay()).rejects.toThrow(/Already/);
    expect(store.get('hrms_employees/AMB-001').loan.recovered).toBe(2000);
  });
  it('C3 failed payslip write leaves payroll and loan untouched (no partial write)', async () => {
    seed(); failOn = 'hrms_payslips/AMB-001_2026-10';
    await expect(pay()).rejects.toThrow();
    expect(store.get('hrms_payroll/pay-AMB-001').status).toBe('Approved');
    expect(store.get('hrms_employees/AMB-001').loan.recovered).toBe(1000);
  });
  it('C4 pay then undo then pay: loan back to start after undo, once after re-pay; undo twice refused', async () => {
    seed(); await pay();
    const undo = () => db.undoPayment({ id: 'pay-AMB-001', patch: { status: 'Pending', paidDate: null, loanRecovered: 0 }, payslip: slip(), employeeDocId: 'AMB-001' });
    await undo();
    expect(store.get('hrms_employees/AMB-001').loan.recovered).toBe(1000);
    expect(store.has('hrms_payslips/AMB-001_2026-10')).toBe(false);
    await expect(undo()).rejects.toThrow(/Not/);
    expect(store.get('hrms_employees/AMB-001').loan.recovered).toBe(1000);
    store.set('hrms_payroll/pay-AMB-001', { ...store.get('hrms_payroll/pay-AMB-001'), status: 'Approved' });
    await pay();
    expect(store.get('hrms_employees/AMB-001').loan.recovered).toBe(2000);
  });
  it('C5 pay refuses invalid patch (validation in adapter)', async () => {
    seed();
    await expect(db.settlePayment({ id: 'pay-AMB-001', patch: { status: 'Paid', netSalary: NaN }, payslip: slip(), employeeDocId: 'AMB-001' })).rejects.toThrow();
    expect(store.get('hrms_payroll/pay-AMB-001').status).toBe('Approved');
  });
  it('C6 pay stamps paidAt (click time) on payroll + payslip, keeps HR paidDate; undo clears paidAt', async () => {
    seed(); await pay();
    expect(store.get('hrms_payroll/pay-AMB-001')).toMatchObject({ paidAt: 'TS', paidDate: '2026-10-12' });
    expect(store.get('hrms_payslips/AMB-001_2026-10')).toMatchObject({ paidAt: 'TS', paidDate: '2026-10-12' });
    await db.undoPayment({ id: 'pay-AMB-001', patch: { status: 'Pending', paidDate: null, loanRecovered: 0 }, payslip: slip(), employeeDocId: 'AMB-001' });
    expect(store.get('hrms_payroll/pay-AMB-001').paidAt).toBeNull();
  });
  it('C7 paidAt is per cycle: new cycle moves the old one to previousCycle; paying stamps a fresh one, never cleared by rollover', async () => {
    store.set('hrms_payroll/pay-AMB-001', { status: 'Paid', paidDate: '2026-09-12', paidAt: 'OLD', cycleEndDate: '2026-09-09' });
    await db.updatePayrollRecord('pay-AMB-001', { customBonus: 900, cycleStartDate: '2026-09-10', cycleEndDate: '2026-10-09' });
    expect(store.get('hrms_payroll/pay-AMB-001')).toMatchObject({ paidAt: 'DEL', previousCycle: { paidAt: 'OLD' } });
    store.set('hrms_payroll/pay-AMB-001', { status: 'Approved', paidAt: 'OLD', cycleEndDate: '2026-09-09' });
    await db.settlePayment({ id: 'pay-AMB-001', patch: { status: 'Paid', paidDate: '2026-10-12', payMethod: 'Cash', cycleStartDate: '2026-09-10', cycleEndDate: '2026-10-09' }, payslip: slip(), employeeDocId: 'AMB-001' });
    expect(store.get('hrms_payroll/pay-AMB-001')).toMatchObject({ paidAt: 'TS', previousCycle: { paidAt: 'OLD' } });
  });
});

describe('D. print XSS', () => {
  it('D1 payslip print renders user text through React (escaped), no raw-HTML sinks', async () => {
    const { renderToStaticMarkup } = await import('react-dom/server');
    const React = (await import('react')).default;
    const { default: PayslipPrint } = await import('../../components/payroll/PayslipPrint');
    const html = renderToStaticMarkup(React.createElement(PayslipPrint, { payslipData: { name: '<img src=x onerror=alert(1)>', department: '<script>x</script>', netPay: 1 }, onClose() {} }));
    expect(html).not.toContain('<img src=x');
    expect(html).not.toContain('<script>');
    expect(html).toContain('&lt;img');
  });
});
