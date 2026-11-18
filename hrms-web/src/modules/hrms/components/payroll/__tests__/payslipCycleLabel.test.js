import { describe, it, expect, vi } from 'vitest';
vi.mock('../../../services/HrmsDataAdapter', () => ({ db: {} }));
vi.mock('../../../../../config/firebase', () => ({ auth: {} }));
const { cycleLabel } = await import('../PayslipGenerateForm');

describe('typed payslip cycle', () => {
  it('"October 2026" is the payroll cycle 10 Oct – 9 Nov', () => {
    expect(cycleLabel({ salaryDay: 10 }, '2026-10')).toBe('10 Oct 2026 – 9 Nov 2026');
  });
});
