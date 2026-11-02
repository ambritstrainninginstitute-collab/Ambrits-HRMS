// [money] Wrong rupees found by the pay arithmetic audit.
import { describe, it, expect } from 'vitest';
import { cycleAttendance, lopFor } from '../payrollAttendance';
import { payrollBreakdown } from '../payrollRules';

const notSunday = (dk) => new Date(`${dk}T00:00:00`).getDay() !== 0;
const wage = { perDay: 1000, days: 26 };
const worked = { status: 'present', checkIn: '09:00', checkOut: '18:00' };
const facts = (over, absent = []) => cycleAttendance({
  todayKey: '2027-01-01', isWorkingDay: notSunday, leaveOn: () => null,
  recordOn: (dk) => (absent.includes(dk) ? { status: 'absent' } : dk >= (over.joiningKey || '') ? worked : null), ...over,
});
const cut = (f) => lopFor({ facts: f, wage, fixedTotal: 26000 }).lopDeduction;

describe('a date outside the cycle that is not a working day misses nothing', () => {
  const leaver = { startKey: '2026-10-03', endKey: '2026-11-01', exitKey: '2026-10-31' }; // 25 working days, the cycle ends on a Sunday
  const joiner = { startKey: '2026-10-04', endKey: '2026-10-31' }; // 24 working days, the cycle starts on a Sunday

  it('leaver on the last working day before a Sunday cycle end: no cut for a day that was never work', () => {
    const f = facts(leaver);
    expect(f.partial).toBe(false);
    expect(cut(f)).toBe(0);
  });
  it('joiner on the first working day after a Sunday cycle start: no cut', () => {
    const f = facts({ ...joiner, joiningKey: '2026-10-05' });
    expect(f.partial).toBe(false);
    expect(cut(f)).toBe(0);
  });
  it('such a person is on whole-cycle rules, so an absence is still one day', () => {
    expect(cut(facts(leaver, ['2026-10-10']))).toBe(1000);
  });
  it('a real working day missed is still per-day pay', () => {
    const f = facts({ ...joiner, joiningKey: '2026-10-06' });
    expect(f.partial).toBe(true);
    expect(cut(f)).toBe(3000); // 23 payable days of 26
  });
});

describe('a tracked loan comes down only by what the pay could hold back', () => {
  const row = { baseSalary: 26000, lopDeduction: 25000, customLoanEmi: 5000, loan: { principal: 50000, emi: 5000, recovered: 0 } };
  it('Rs 1,000 left after the cut: EMI is Rs 1,000, net 0, Rs 4,000 stays owed', () => {
    expect(payrollBreakdown(row)).toMatchObject({ loanEmi: 1000, net: 0, deductions: 26000 });
  });
  it('nothing left: no EMI', () => {
    expect(payrollBreakdown({ ...row, lopDeduction: 26000 }).loanEmi).toBe(0);
  });
  it('a paid row keeps the EMI frozen when paid', () => {
    expect(payrollBreakdown({ ...row, status: 'Paid', paidLoanEmi: 5000, netSalary: 0 }).loanEmi).toBe(5000);
  });
});
