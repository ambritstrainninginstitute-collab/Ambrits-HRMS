import { describe, it, expect } from 'vitest';
import { cycleDateKeys, runningCycleIncentives } from '../HrmsFirestoreAdapter';

const run = (day, endKey, items) => runningCycleIncentives(day, endKey, items);

describe('runningCycleIncentives (display only)', () => {
  it('salary day 19: on 18 Oct cycle is 19 Sep-18 Oct; on 23 Oct rolls over to 19 Oct-18 Nov', () => {
    const pPrev = cycleDateKeys(19, new Date(2026, 9, 18));
    expect([pPrev.startKey, pPrev.endKey]).toEqual(['2026-09-19', '2026-10-18']);
    const r = run(19, pPrev.endKey);
    expect([r.runningCycleStart, r.runningCycleEnd]).toEqual(['2026-10-19', '2026-11-18']);

    const pCurrent = cycleDateKeys(19, new Date(2026, 9, 23));
    expect([pCurrent.startKey, pCurrent.endKey]).toEqual(['2026-10-19', '2026-11-18']);
  });
  it('salary day 31 clamps; Feb', () => {
    expect(Object.values(run(31, '2026-10-30')).slice(0, 2)).toEqual(['2026-10-31', '2026-11-29']);
    expect(Object.values(run(31, '2026-02-27')).slice(0, 2)).toEqual(['2026-02-28', '2026-03-30']);
    expect(Object.values(run(1, '2026-01-31')).slice(0, 2)).toEqual(['2026-02-01', '2026-02-28']);
  });
  it('totals include 19-22 Oct, exclude <=18 Oct', () => {
    const items = ['2026-10-17', '2026-10-18', '2026-10-19', '2026-10-22'].map((date, i) => ({ date, amount: 100 * (i + 1) }));
    const r = run(19, '2026-10-18', items);
    expect(r.runningCycleIncentiveCount).toBe(2);
    expect(r.runningCycleIncentiveTotal).toBe(700);
  });
});
