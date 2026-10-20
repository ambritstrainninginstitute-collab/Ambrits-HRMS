import { describe, it, expect } from 'vitest';
import { essPayslipState } from '../payslipArchiveRows';

const sept = { monthKey: '2026-09', netPay: 20000, data: { name: 'S' } };
const oct = { monthKey: '2026-10', netPay: 21000, data: { name: 'S' } };
describe('essPayslipState', () => {
  it('new cycle unpaid: shows previous paid payslip + pending notice', () => {
    const s = essPayslipState({ status: 'Pending', cycleEndDate: '2026-10-10', cycleWindowLabel: '11 Sep – 10 Oct' }, [sept]);
    expect(s.latest).toBe(sept);
    expect(s.pending).toBe('11 Sep – 10 Oct');
  });
  it('cycle paid: no notice, latest is newest archived', () => {
    const s = essPayslipState({ status: 'Paid', cycleEndDate: '2026-10-10' }, [sept, oct]);
    expect(s.latest).toBe(oct);
    expect(s.pending).toBeNull();
  });
  it('archived for this month counts as paid; nothing paid ever -> no latest', () => {
    expect(essPayslipState({ status: 'Pending', cycleEndDate: '2026-10-10' }, [oct]).pending).toBeNull();
    expect(essPayslipState({ status: 'Pending', cycleEndDate: '2026-10-10' }, []).latest).toBeNull();
  });
});
