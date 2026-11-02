import { leaverPayableDays } from '../../../services/payrollAttendance';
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

describe('computeFnF: encashment policy + PT', () => {
  const emp = { baseSalary: 26000, leaveBalance: { EL: 4 }, customPt: 150 };
  const lt = [{ code: 'EL', name: 'Earned Leave', carryForward: true }];
  const c = { lastWorkingDate: '2026-10-15', resignationDate: '2026-09-15' };
  it('encashes only under On Exit (default)', () => {
    expect(computeFnF(emp, c, {}, lt).unavailedLeaves).toBe(4);
    expect(computeFnF(emp, c, { leavePolicy: { encashmentPolicy: 'Year End' } }, lt).leaveEncashmentAmount).toBe(0);
    expect(computeFnF(emp, c, { leavePolicy: { encashmentPolicy: 'None' } }, lt).leaveEncashmentAmount).toBe(0);
  });
  it('PT is the employee setting, never a fixed 200', () => {
    expect(computeFnF(emp, c, {}, lt).professionalTax).toBe(150);
    expect(computeFnF({ baseSalary: 1 }, c, {}, lt).professionalTax).toBe(0);
  });
});

describe('F&F final month', () => {
  const leaver = { startKey: '2026-10-11', endKey: '2026-11-10', todayKey: '2026-11-20', exitKey: '2026-10-12', isWorkingDay: () => true, leaveOn: () => null };
  const worked = { status: 'present', checkInTimeMs: 1 };

  it('pays the days attendance gives: the 12th is 2 days when the cycle began on the 11th', () => {
    const c = { resignationDate: '2026-10-01', lastWorkingDate: '2026-10-12' };
    const days = leaverPayableDays({ ...leaver, recordOn: () => worked, monthlyQuota: 1 });
    expect(days).toBe(2);
    expect(computeFnF({ baseSalary: 20000 }, c, { workingDaysPerMonth: 26 }, undefined, days)).toMatchObject({ finalMonthPayableDays: 2, finalMonthSalary: 1538 });
  });

  it('counts an absence as the sheet does: paid leave first, otherwise not paid', () => {
    const recordOn = (dk) => (dk === '2026-10-11' ? worked : null);
    expect(leaverPayableDays({ ...leaver, recordOn, monthlyQuota: 1 })).toBe(2);
    expect(leaverPayableDays({ ...leaver, recordOn, monthlyQuota: 0 })).toBe(1);
  });

  it('never assumes days it was not given', () => {
    const c = { lastWorkingDate: '2026-10-12' };
    expect(computeFnF({ baseSalary: 20000 }, c, { workingDaysPerMonth: 26 })).toMatchObject({ finalMonthPayableDays: 0, finalMonthSalary: 0 });
    expect(leaverPayableDays({ ...leaver, recordOn: () => null, monthlyQuota: 1 })).toBeNull();
  });
});
