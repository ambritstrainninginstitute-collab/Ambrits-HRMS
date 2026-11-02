import { it, expect, vi } from 'vitest';
import { exportAttendanceWorkbook } from '../attendanceExcelExport';

vi.mock('../../services/AttendanceService', () => ({ computeWorkBreak: () => ({}) }));
vi.mock('exceljs', () => { throw new Error('Failed to fetch dynamically imported module: https://hrms.ambrits.com/assets/exceljs.min-old.js'); });

it('a tab left open across a deploy is told to refresh, not shown a chunk URL', async () => {
  await expect(exportAttendanceWorkbook({ employeeStats: [{ id: 'a' }] })).rejects.toThrow(/refresh this page/i);
});
