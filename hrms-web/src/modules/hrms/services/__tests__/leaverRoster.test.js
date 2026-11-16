import { describe, it, expect } from 'vitest';
import { isInactiveEmployee, localDateKey } from '../hrmsAccountUtils';

const T = '2026-11-16';
describe('R12 leavers drop off every roster', () => {
  it.each([['Separated', '2026-11-16'], ['Separated', '2026-11-01'], ['Absconded', null], ['Relieved', '2026-12-31']])(
    '%s on %s is inactive', (status, separationDate) => expect(isInactiveEmployee({ status, separationDate }, T)).toBe(true));
  it('Separated with a future last day is still working; Active is active', () => {
    expect(isInactiveEmployee({ status: 'Separated', separationDate: '2026-11-30' }, T)).toBe(false);
    expect(isInactiveEmployee({ status: 'Active' }, T)).toBe(false);
  });
  it('local date key, not UTC (separation modal default)', () => {
    expect(localDateKey(new Date(2026, 10, 16, 23, 30))).toBe('2026-11-16');
  });
});
