// These screens are too large to mount for one line of text, so what they must not say is pinned on their source.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const src = (f) => readFileSync(resolve(process.cwd(), 'src/modules/hrms', f), 'utf8');

describe('no fabricated approvals', () => {
  it('starts the queue empty and keeps no demo list to start it from', () => {
    expect(src('HrmsAdminPortal.jsx')).not.toMatch(/initialApprovals/);
    expect(src('mockData.js')).not.toMatch(/initialApprovals/);
  });
});

describe('no unmeasured device status', () => {
  it('says what the machine sent, never that it is online', () => {
    const screen = src('components/attendance/AttendanceManagement.jsx');
    expect(screen).not.toMatch(/'Online'|Live Sync Active|stream live/);
    expect(screen).toMatch(/devicePunchesToday\(todayRecords\)/);
    expect(src('mockData.js')).not.toMatch(/punchesToday|lastSync/);
  });
});
