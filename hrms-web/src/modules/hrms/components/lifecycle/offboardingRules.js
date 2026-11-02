import { OFFBOARDING_STAGES as S, initialLeaveTypes } from '../../mockData';

const pendingOf = (c) => (c.assets || []).filter((a) => a.status === 'Pending').length;

/** Why the case can't move to the next stage, or null. */
export function advanceBlock(c) {
  const n = pendingOf(c);
  if (c.currentStage === 'Asset Return' && n > 0) return `${n} asset${n > 1 ? 's' : ''} still pending — mark them returned first.`;
  if (c.currentStage === 'F&F Settlement' && !Number.isFinite(c.fnfAmount)) return 'Set the F&F amount before issuing the relieving letter.';
  return null;
}

/** Case moved to `stage`; flags derive from the stage, so going back clears what that stage set. */
export function stageCase(c, stage, empStatus) {
  const i = S.indexOf(stage);
  // Remember the pre-exit status only on ENTERING Relieving Letter, and never 'Relieved' (a repeat click would make undo a no-op).
  const before = stage === 'Relieving Letter' && c.currentStage !== stage && empStatus && empStatus !== 'Relieved' ? { employeeStatusBefore: empStatus } : {};
  return {
    ...c, ...before,
    currentStage: stage,
    exitInterviewDone: i > 0,
    hrClearance: i >= S.indexOf('Clearance'),
    financeClearance: i >= S.indexOf('F&F Settlement'),
    assetReturnDone: pendingOf(c) === 0,
    fnfStatus: stage === 'Relieving Letter' ? 'Settled' : 'Pending',
    relievingLetterIssued: stage === 'Relieving Letter',
  };
}

export const exitPatch = (c) => ({ status: 'Relieved', separationDate: c.lastWorkingDate, exitDate: c.lastWorkingDate });
/** Back out of 'Relieving Letter': the status the employee had before (saved on the case), dates cleared. */
export const undoExitPatch = (c) => ({ status: c.employeeStatusBefore || 'Active', separationDate: null, exitDate: null });

const DAY = 86400000;

/** F&F figures from the exit case's own dates and the attendance days handed in; null where a date is missing (never invented). */
export function computeFnF(employee = {}, exitCase = {}, config = {}, leaveTypes = initialLeaveTypes, finalDays = 0) {
  const baseSalary = Number(employee.baseSalary) || 0;
  const workingDays = config.calendarPolicy?.workingDaysPerMonth || config.workingDaysPerMonth || 26;
  const noticeRequired = Number(exitCase.noticeDays ?? config.exitPolicy?.noticePeriodDays ?? config.noticePeriodDays) || 0;
  const perDayRate = Math.round(baseSalary / workingDays);
  const dt = (v) => { const d = v ? new Date(v) : null; return d && !isNaN(d) ? d : null; }; // bad date = missing, never NaN
  const exit = dt(exitCase.lastWorkingDate);
  const start = dt(exitCase.resignationDate);
  const joining = employee.joiningDate || employee.dateOfJoining;
  const tenureYears = exit && dt(joining) ? Math.max(0, Math.round(((exit - new Date(joining)) / (DAY * 365.25)) * 10) / 10) : null;
  const daysServed = exit && start ? Math.max(0, Math.floor((exit - start) / DAY)) : null;
  const noticeShortfall = daysServed == null ? 0 : Math.max(0, noticeRequired - daysServed);
  const bal = employee.leaveBalance || {};
  // Settings > Encashment Policy: unused leave is paid out at exit only under 'On Exit' (the default).
  const encashOnExit = (config.leavePolicy?.encashmentPolicy ?? config.encashmentPolicy ?? 'On Exit') === 'On Exit';
  const unavailedLeaves = !encashOnExit ? 0 : leaveTypes
    .filter((t) => t.carryForward || t.encashable)
    .reduce((s, t) => s + (Number(bal[t.code] ?? bal[t.id] ?? bal[t.name.split(' ')[0].toLowerCase()]) || 0), 0);
  const isGratuityEligible = tenureYears >= 5;
  // The days of the leaver's last cycle attendance pays (payrollAttendance.leaverPayableDays), as on their sheet row. Never the calendar
  // date: the 12th is not 12 days when the cycle began on the 11th, the days before that were paid on the earlier sheet.
  const finalMonthPayableDays = Math.min(workingDays, Number(finalDays) || 0);
  return {
    baseSalary, workingDays, noticeRequired, perDayRate, tenureYears, daysServed, noticeShortfall,
    noticeShortfallDeduction: noticeShortfall * perDayRate,
    unavailedLeaves, leaveEncashmentAmount: unavailedLeaves * perDayRate,
    isGratuityEligible, gratuityAmount: isGratuityEligible ? Math.round((15 * baseSalary * tenureYears) / 26) : 0,
    finalMonthPayableDays, finalMonthSalary: Math.round((baseSalary / workingDays) * finalMonthPayableDays),
    // PT as payroll applies it: the employee's own PT setting, else 0 (payroll does not auto-deduct PT).
    professionalTax: Number(employee.customPt ?? employee.pt ?? 0) || 0,
  };
}
