import { describe, it, expect } from 'vitest';
import { historyRows, whenMs, actionOf } from '../appraisalRows';

const rec = (o) => ({ type: 'SALARY_APPRAISAL', employeeId: 'AMB-1', employeeName: 'Asha', department: 'Counseling', baseSalary: 20000, ...o });

describe('appraisal history', () => {
  it('newest first, reads Firestore timestamps, dates and strings', () => {
    const rows = historyRows([
      rec({ id: 'a', appraisalPercentage: 10, createdAt: { seconds: 1000 } }),
      rec({ id: 'b', appraisalPercentage: 0, createdAt: { toMillis: () => 3000000 } }),
      rec({ id: 'c', appraisalPercentage: 5, createdAt: '1970-01-01T00:33:20Z' }),
    ]);
    expect(rows.map((r) => r.id)).toEqual(['b', 'c', 'a']);
  });

  it('grant vs removal: explicit action wins, old records fall back to the percentage', () => {
    expect(actionOf({ appraisalPercentage: 10 })).toBe('GRANT');
    expect(actionOf({ appraisalPercentage: 0 })).toBe('REMOVE');
    expect(actionOf({ action: 'REMOVE', appraisalPercentage: 0 })).toBe('REMOVE');
    expect(actionOf({ action: 'GRANT', appraisalPercentage: 0 })).toBe('GRANT');
  });

  it('missing or odd data does not crash and never shows NaN', () => {
    expect(historyRows(null)).toEqual([]);
    expect(historyRows([null, undefined, { type: 'REVIEW' }])).toEqual([]);
    const [r] = historyRows([{ type: 'SALARY_APPRAISAL', appraisalPercentage: 'x', baseSalary: undefined }]);
    expect([r.pct, r.base, r.hike, r.newBase, r.at]).toEqual([0, 0, 0, 0, 0]);
    expect(r.name).toBe('Employee');
    expect(whenMs('not a date')).toBe(0);
  });

  it('performance reviews are not salary history', () => {
    expect(historyRows([{ id: 'p', period: 'Q1', rating: 4 }])).toEqual([]);
  });

  it('search matches name, id and department in any case', () => {
    const rows = [rec({ id: '1', appraisalPercentage: 10 }), rec({ id: '2', employeeId: 'AMB-2', employeeName: 'Bilal', department: 'Admin', appraisalPercentage: 8 })];
    expect(historyRows(rows, 'ASHA').map((r) => r.id)).toEqual(['1']);
    expect(historyRows(rows, 'amb-2').map((r) => r.id)).toEqual(['2']);
    expect(historyRows(rows, 'admin').map((r) => r.id)).toEqual(['2']);
    expect(historyRows(rows, 'zzz')).toEqual([]);
  });
});
