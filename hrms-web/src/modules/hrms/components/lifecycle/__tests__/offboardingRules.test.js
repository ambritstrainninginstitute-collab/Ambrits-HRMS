import { describe, it, expect } from 'vitest';
import { advanceBlock, stageCase, exitPatch, computeFnF } from '../offboardingRules';

const base = { currentStage: 'Asset Return', assets: [{ status: 'Pending' }], fnfAmount: null, lastWorkingDate: '2026-11-30' };

describe('offboarding rules', () => {
  it('blocks leaving Asset Return while assets pending', () => {
    expect(advanceBlock(base)).toMatch(/1 asset/);
    expect(advanceBlock({ ...base, assets: [{ status: 'Returned' }] })).toBeNull();
  });
  it('blocks Relieving Letter until F&F amount set', () => {
    const c = { ...base, assets: [], currentStage: 'F&F Settlement' };
    expect(advanceBlock(c)).toMatch(/F&F amount/);
    expect(advanceBlock({ ...c, fnfAmount: 0 })).toBeNull();
  });
  it('flags follow the stage, and going back clears them', () => {
    const c = { ...base, assets: [], fnfAmount: 100 };
    const fin = stageCase(c, 'Relieving Letter');
    expect(fin).toMatchObject({ fnfStatus: 'Settled', relievingLetterIssued: true, financeClearance: true, assetReturnDone: true });
    const back = stageCase(fin, 'F&F Settlement');
    expect(back).toMatchObject({ fnfStatus: 'Pending', relievingLetterIssued: false, financeClearance: true });
    expect(stageCase(fin, 'Notice Period')).toMatchObject({ hrClearance: false, financeClearance: false });
    expect(stageCase({ ...base }, 'F&F Settlement').assetReturnDone).toBe(false);
  });
  it('exit patch uses the case LWD', () => {
    expect(exitPatch(base)).toEqual({ status: 'Relieved', separationDate: '2026-11-30', exitDate: '2026-11-30' });
  });
  it('FnF uses case dates and encashes only carry-forward leave', () => {
    const emp = { baseSalary: 26000, leaveBalance: { casual: 5, sick: 5, EL: 3 } };
    const f = computeFnF(emp, { resignationDate: '2026-10-01', lastWorkingDate: '2026-10-31' }, { noticePeriodDays: 30, workingDaysPerMonth: 26 });
    expect(f.daysServed).toBe(30);
    expect(f.noticeShortfall).toBe(0);
    expect(f.unavailedLeaves).toBe(3);
    const none = computeFnF(emp, {}, {});
    expect(none.daysServed).toBeNull();
    expect(none.noticeShortfallDeduction).toBe(0);
  });
});

describe('undoExitPatch', () => {
  it('restores the status saved before relieving and clears exit dates', async () => {
    const { undoExitPatch } = await import('../offboardingRules');
    expect(undoExitPatch({ employeeStatusBefore: 'Notice Period' })).toEqual({ status: 'Notice Period', separationDate: null, exitDate: null });
    expect(undoExitPatch({}).status).toBe('Active');
  });
});
