import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

// Client decision 2026-10-20: salaries live in HRMS payroll. AIMS is read for counselor incentives only,
// never for salaries or expenses.
const dir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

describe('AIMS is not a salary source', () => {
  it('AimsAdapter exports no salary reader and never reads AIMS expenses', async () => {
    const mod = await import('../AimsAdapter');
    expect(mod.getAimsStaffSalaries).toBeUndefined();
    expect(read('AimsAdapter.js')).not.toMatch(/collection\([^)]*['"]expenses['"]/);
    expect(read('AimsExpensesPipeline.js')).not.toMatch(/getDocs|collection\(/);
  });

  it('incentives are still read from AIMS', async () => {
    const mod = await import('../AimsAdapter');
    expect(typeof mod.getAimsIncentivesSummary).toBe('function');
  });
});
