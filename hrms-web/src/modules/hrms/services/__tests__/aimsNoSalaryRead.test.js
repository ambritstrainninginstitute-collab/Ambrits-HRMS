import { describe, it, expect, vi } from 'vitest';
import fs from 'fs';
import path from 'path';

vi.mock('../../../../config/firebase', () => ({ functions: {} }));

// Client decision 2026-10-20: salaries live in HRMS payroll. AIMS is read for counselor incentives only,
// never for salaries or expenses. The browser never signs in to AIMS: reads go through the aimsData callable.
const dir = path.resolve(__dirname, '..');
const read = (f) => fs.readFileSync(path.join(dir, f), 'utf8');

describe('AIMS is not a salary source', () => {
  it('AimsAdapter exports no salary reader and has no AIMS Firebase client or login', async () => {
    const mod = await import('../AimsAdapter');
    expect(mod.getAimsStaffSalaries).toBeUndefined();
    expect(read('AimsAdapter.js')).not.toMatch(/firebase\/(app|auth|firestore)|aimsApp|connectAims|VITE_AIMS|signInWithEmailAndPassword/);
  });

  it('incentives are still read from AIMS', async () => {
    const mod = await import('../AimsAdapter');
    expect(typeof mod.getAimsIncentivesSummary).toBe('function');
  });
});
