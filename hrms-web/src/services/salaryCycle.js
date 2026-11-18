// ONE salary cycle for every screen (payroll, attendance, leave, shifts, reports, profile). Payroll's numbers are the reference.

// The employee's salary day: payroll's order. hrms_employees.salaryDay is written by the payroll sheet, the profile and the
// shift rules editor, so it is the newest; the attendance login copy (workSchedule.salaryDay) is the fallback.
export const salaryDayOf = (e) => {
  const d = Number(e?.salaryDay || e?.workSchedule?.salaryDay || e?.salary?.cycleCutoffDay || e?.cycleCutoffDay || 10);
  return d >= 1 && d <= 31 ? Math.trunc(d) : 10;
};

// Standard 30-day salary cycle window for a given salary anchor day.
// Exported so the UI can compute past cycles for incentive history the same
// way payroll computes the current one — two copies of this math would drift.
// Active 30-day salary cycle window containing reference date rDate.
// If rDate has reached or passed the salary anchor day this month, the cycle started this month
// and runs into next month. Otherwise, it started last month and runs into this month.
export function calcPayrollCycleWindow(salaryDay = 10, rDate = new Date()) {
  let day = Math.trunc(Number(salaryDay));
  if (!(day >= 1 && day <= 31)) day = 10; // 0, negatives, NaN, 45... fallback to standard day 10
  const ref = rDate instanceof Date && !isNaN(rDate) ? rDate : new Date();
  const y = ref.getFullYear();
  const m = ref.getMonth();
  // Salary day 29/30/31 in a shorter month must clamp to that month's last day. new Date(y, m, 31)
  // rolls into the next month instead (30 Apr became 1 May; 30 Feb became 2 Mar).
  const anchor = (yy, mm) => new Date(yy, mm, Math.min(day, new Date(yy, mm + 1, 0).getDate()));
  const currentMonthAnchor = anchor(y, m);
  const isPastAnchor = ref.getDate() >= currentMonthAnchor.getDate();
  const start = isPastAnchor ? currentMonthAnchor : anchor(y, m - 1);
  const nextAnchor = isPastAnchor ? anchor(y, m + 1) : currentMonthAnchor;
  const end = new Date(nextAnchor);
  end.setDate(end.getDate() - 1);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

// Fixed payout cycle window for a specific month (e.g., monthIndex is the month the cycle ends in and is paid).
// Starts on anchor day of previous month (monthIndex - 1) and ends on day before anchor day of monthIndex.
export function calcPayoutCycleWindow(salaryDay = 10, year, monthIndex) {
  let day = Math.trunc(Number(salaryDay));
  if (!(day >= 1 && day <= 31)) day = 10;
  const y = Number(year);
  const m = Number(monthIndex);
  const anchor = (yy, mm) => new Date(yy, mm, Math.min(day, new Date(yy, mm + 1, 0).getDate()));
  const start = anchor(y, m - 1);
  const nextAnchor = anchor(y, m);
  const end = new Date(nextAnchor);
  end.setDate(end.getDate() - 1);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}


// The cycle that ENDS in refDate's month (the month payroll names it by), e.g. salary day 10, November -> 10 Oct to 9 Nov.
export const salaryCycleEndingIn = (salaryDay, refDate = new Date()) => calcPayoutCycleWindow(salaryDay, refDate.getFullYear(), refDate.getMonth());
