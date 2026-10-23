import { describe, it, expect } from 'vitest';
import { payslipReqId, essMonthState, monthKeysOfYear, buildManualPayslip, validMonthKey } from '../payslipArchiveRows';
import { payslipDoc } from '../../../services/HrmsFirestoreAdapter';

const emp = { employeeId: 'AMB-005', name: 'S', department: 'Ops' };
const ok = { employee: emp, monthKey: '2026-09', basic: '10000', gross: '20000', deductions: '1500', paidDate: '2026-10-05', payMethod: 'UPI' };
describe('payslip request', () => {
  it('dedupe: same employee+month always gives the same doc id', () => {
    expect(payslipReqId('AMB-005', '2026-09')).toBe('payslipreq_AMB-005_2026-09');
    expect(payslipReqId('AMB-005', '2026-09')).toBe(payslipReqId('AMB-005', '2026-09'));
    expect(payslipReqId('AMB-005', '2026-10')).not.toBe(payslipReqId('AMB-005', '2026-09'));
  });
  it('month state: ready / requested / missing', () => {
    expect(essMonthState('2026-09', [{ monthKey: '2026-09' }], ['2026-09'])).toBe('ready');
    expect(essMonthState('2026-08', [{ monthKey: '2026-09' }], ['2026-08'])).toBe('requested');
    expect(essMonthState('2026-07', [], [])).toBe('missing');
  });
  it('month list is newest first and never future; month key validation', () => {
    expect(monthKeysOfYear(2026, new Date(2026, 9, 15))[0]).toBe('2026-10');
    expect(monthKeysOfYear(2026, new Date(2026, 9, 15))).toHaveLength(10);
    expect(['2026-13', '26-9', '', null].some(validMonthKey)).toBe(false);
    expect(validMonthKey('2026-12')).toBe(true);
  });
  it('manual payslip: builds net, id month, paid fields', () => {
    const p = buildManualPayslip(ok, '2026-10-20');
    expect(p).toMatchObject({ employeeId: 'AMB-005', netPay: 18500, cycleEndDate: '2026-09-30', payMethod: 'UPI', paidDate: '2026-10-05', status: 'Paid' });
  });
  it('manual payslip is tagged source manual on the stored doc (aimsSalarySync skips it); payroll payslips are not', () => {
    expect(payslipDoc(buildManualPayslip(ok, '2026-10-20')).body.source).toBe('manual');
    expect('source' in payslipDoc({ employeeId: 'AMB-005', cycleEndDate: '2026-09-30', netPay: 1 }).body).toBe(false);
  });
  it('manual payslip refuses NaN, negative, text, bad month, bad mode, future date, deductions > gross', () => {
    const bad = (o) => expect(() => buildManualPayslip({ ...ok, ...o }, '2026-10-20')).toThrow();
    bad({ gross: '' }); bad({ gross: 'abc' }); bad({ gross: '-5' }); bad({ deductions: '-1' }); bad({ deductions: 'x' });
    bad({ deductions: '30000' }); bad({ basic: '99999' }); bad({ monthKey: '2026-13' }); bad({ payMethod: 'Crypto' });
    bad({ paidDate: '2026-11-01' }); bad({ employee: null });
  });
});
