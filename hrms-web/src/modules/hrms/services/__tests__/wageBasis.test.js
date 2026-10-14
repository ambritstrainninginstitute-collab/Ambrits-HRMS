import { describe, it, expect } from 'vitest';
import { perDayWage, safeWageDays, DEFAULT_WAGE_PARTS } from '../wageBasis';

const amounts = { base: 37000, appraisal: 0, hra: 1000, allowances: 1000 };

describe('perDayWage', () => {
  it('default parts are base + hike, same as payroll always used', () => {
    expect(DEFAULT_WAGE_PARTS).toEqual(['base', 'appraisal']);
    const r = perDayWage({ amounts: { base: 26000, appraisal: 2600 }, days: 26 });
    expect(r.total).toBe(28600);
    expect(r.perDay).toBe(1100);
  });

  it('client split 37k + 1k + 1k counts the whole 40,000 when every part is ticked', () => {
    const r = perDayWage({ parts: ['base', 'hra', 'allowances'], amounts, days: 26 });
    expect(r.total).toBe(39000);
    const all = perDayWage({ parts: ['base', 'appraisal', 'hra', 'allowances'], amounts: { ...amounts, appraisal: 1000 }, days: 26 });
    expect(all.total).toBe(40000);
    expect(all.perDay).toBe(1538.46);
  });

  it('base only is the wrong 37,000 / 26', () => {
    expect(perDayWage({ parts: ['base'], amounts, days: 26 }).perDay).toBe(1423.08);
  });

  it('days are editable: 25 gives a bigger day', () => {
    expect(perDayWage({ parts: ['base', 'hra', 'allowances'], amounts: { base: 40000 }, days: 25 }).perDay).toBe(1600);
  });

  it('bad days fall back to the Settings divisor, then 26', () => {
    expect(perDayWage({ amounts, days: 5, fallbackDays: 25 }).days).toBe(25);
    expect(perDayWage({ amounts, days: '', fallbackDays: 99 }).days).toBe(26);
    expect(perDayWage({ amounts, days: 'abc' }).days).toBe(26);
    expect(safeWageDays(31)).toBe(31);
    expect(safeWageDays(32, 28)).toBe(28);
  });

  it('ignores unknown keys, duplicates and non-numbers; empty ticks = zero', () => {
    const r = perDayWage({ parts: ['base', 'base', 'bonus', 'hra'], amounts: { base: 1000, hra: 'x', bonus: 9999 }, days: 26 });
    expect(r.parts).toEqual(['base', 'hra']);
    expect(r.total).toBe(1000);
    expect(perDayWage({ parts: [], amounts, days: 26 }).perDay).toBe(0);
  });

  it('missing amounts do not produce NaN', () => {
    expect(perDayWage({ amounts: undefined, days: 26 }).perDay).toBe(0);
  });
});
