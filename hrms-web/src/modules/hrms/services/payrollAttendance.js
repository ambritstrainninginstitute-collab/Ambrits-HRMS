// From attendance and leave to pay. Pure rules, no database: the adapter hands in the facts.
// Client's rules (2026-10-31): an absence uses paid leave first. When paid leave is finished the day is cut at salary / 26.
// Someone who joins or leaves inside a cycle is paid per day. Being late never cuts pay.
import { computeAttendanceState } from './hrmsAccountUtils';
import { savedBelongsToCycle } from './payrollRules';
import { dateKeysBetween } from './unusedLeavePay';

const UNPAID_LEAVE_TYPES = ['LOP', 'UNPAID'];
// Which paid leave an unexplained absence uses first. Stored balance fields in hrms_employees.leaveBalance.
const COVER_ORDER = ['monthly', 'casual', 'earned', 'sick']; // 'monthly' = the per-month quota; the others only on rows paid before it
export const COVER_LEAVE_TYPE = { monthly: 'CL', casual: 'CL', earned: 'EL', sick: 'SL' };

// Paid leave days per salary month, set per employee by the owner. Unused days do not carry over.
export const DEFAULT_MONTHLY_PAID_LEAVE = 1;
export function monthlyQuotaOf(emp) {
  const n = Number(emp?.monthlyPaidLeave);
  return emp?.monthlyPaidLeave != null && emp.monthlyPaidLeave !== '' && Number.isFinite(n) && n >= 0 ? n : DEFAULT_MONTHLY_PAID_LEAVE;
}

/** 'present' | 'leave' | 'absent' | null (no record). Late, left and half-day-late are all attendance. */
export function dayStatusOf(record) {
  if (!record) return null;
  const status = String(record.status || '').toLowerCase();
  if (status === 'leave' || status === 'on_leave' || String(record.workStatus || '').toLowerCase() === 'on_leave') return 'leave';
  if (status === 'absent') return 'absent';
  return computeAttendanceState(record, false) === 'absent' ? 'absent' : 'present';
}

/** { 'YYYY-MM-DD': { paid, half } } for one person's leave requests. Only approved leave counts. */
export function approvedLeaveByDate(leaves = []) {
  const out = {};
  leaves.forEach((l) => {
    if (String(l?.status || '').toLowerCase() !== 'approved') return;
    const from = String(l.fromDate || l.startDate || '').slice(0, 10);
    const to = String(l.toDate || l.endDate || from).slice(0, 10);
    const paid = !UNPAID_LEAVE_TYPES.includes(String(l.type || l.leaveType || '').toUpperCase());
    const half = Boolean(l.halfDaySession);
    dateKeysBetween(from, to).forEach((dk) => {
      const prev = out[dk];
      if (!prev) out[dk] = { paid, half };
      else if (prev.half && half) out[dk] = { paid: prev.paid || paid, half: false, mixed: prev.paid !== paid }; // both halves of one day were taken
    });
  });
  return out;
}

/**
 * What happened on each working day of one person's cycle.
 * joiningKey / exitKey inside the cycle make it partial: days outside them are nobody's absence.
 * A punch before the joining date on file means that date is wrong, so the punch wins.
 */
export function cycleAttendance({ startKey, endKey, todayKey, joiningKey, exitKey, isWorkingDay, recordOn, leaveOn }) {
  const allDays = dateKeysBetween(startKey, endKey);
  const firstPunch = allDays.find((dk) => dayStatusOf(recordOn(dk)) === 'present');
  let fromKey = joiningKey && joiningKey > startKey ? joiningKey : startKey;
  if (firstPunch && firstPunch < fromKey) fromKey = firstPunch;
  const toKey = exitKey && exitKey < endKey ? exitKey : endKey;

  let presentDays = 0; let paidLeaveDays = 0; let unpaidLeaveDays = 0; let upcomingDays = 0; let anything = false;
  const absentDates = [];
  dateKeysBetween(fromKey, toKey).filter((dk) => isWorkingDay(dk)).forEach((dk) => {
    const st = dayStatusOf(recordOn(dk));
    const leave = leaveOn(dk);
    if (st || leave) anything = true;
    if (st === 'present') {
      // Worked the other half of an approved half-day: the leave half still counts, as paid leave or as a cut.
      if (!leave?.half) { presentDays += 1; return; }
      presentDays += 0.5;
      if (leave.paid) paidLeaveDays += 0.5; else unpaidLeaveDays += 0.5;
      return;
    }
    if (dk >= todayKey) { upcomingDays += 1; return; } // today is not over; a future day has not happened
    if (st === 'leave') { paidLeaveDays += 1; return; } // HR converted this day: no balance is used twice
    if (leave?.mixed) { paidLeaveDays += 0.5; unpaidLeaveDays += 0.5; return; }
    if (leave && !leave.half) { if (leave.paid) paidLeaveDays += 1; else unpaidLeaveDays += 1; return; }
    if (leave) { if (leave.paid) paidLeaveDays += 0.5; else unpaidLeaveDays += 0.5; }
    absentDates.push({ date: dk, portion: leave ? 0.5 : 1 });
  });
  const pastDays = absentDates.length + presentDays + paidLeaveDays + unpaidLeaveDays;
  const noRecords = !anything && pastDays > 0; // nothing at all to go on: may be a machine failure, so never a silent cut and no paid leave used
  if (noRecords) absentDates.length = 0;
  return {
    fromKey, toKey, partial: allDays.some((dk) => (dk < fromKey || dk > toKey) && isWorkingDay(dk)), // a Sunday or holiday outside their dates misses nothing
   
    presentDays, paidLeaveDays, unpaidLeaveDays, upcomingDays, absentDates,
    absentDays: absentDates.reduce((s, a) => s + a.portion, 0),
    noRecords,
  };
}

/** Earliest absences take paid leave first: casual, then earned, then sick. A day can draw from two buckets. */
export function allocateCover(absentDates = [], balance = {}) {
  const left = Object.fromEntries(COVER_ORDER.map((f) => { const n = Number(balance?.[f]); return [f, Number.isFinite(n) && n > 0 ? n : 0]; }));
  const cover = [];
  let coveredDays = 0; let uncoveredDays = 0;
  absentDates.forEach(({ date, portion }) => {
    let need = portion;
    COVER_ORDER.forEach((field) => {
      const take = Math.min(need, left[field]);
      if (take <= 0) return;
      cover.push({ date, portion: take, field });
      left[field] -= take; need -= take; coveredDays += take;
    });
    uncoveredDays += need;
  });
  return { cover, coveredDays, uncoveredDays };
}

/**
 * The pay cut for a cycle.
 * Whole cycle: uncovered absences + approved unpaid leave, at the per-day wage (salary / 26).
 * Joined or left inside it: paid per day for the days payable, on every fixed part of the salary (HRA does not stay whole).
 * Days payable never push pay above the month: 26 or more days means no cut. The cut never passes the fixed salary either.
 */
export function lopFor({ facts, coveredDays = 0, wage, fixedTotal = 0 }) {
  const payableDays = facts.presentDays + facts.paidLeaveDays + coveredDays + facts.upcomingDays;
  if (facts.noRecords) return { lopDays: 0, lopDeduction: 0, payableDays: null };
  if (facts.partial) {
    const days = Number(wage?.days) || 26;
    const lopDays = Math.max(0, days - payableDays);
    return { lopDays, lopDeduction: Math.round((lopDays * (Number(fixedTotal) || 0)) / days), payableDays };
  }
  const lopDays = Math.max(0, facts.absentDays - coveredDays) + facts.unpaidLeaveDays;
  const cut = Math.round(lopDays * (Number(wage?.perDay) || 0));
  const fixed = Number(fixedTotal) || 0;
  return { lopDays, lopDeduction: fixed > 0 ? Math.min(cut, fixed) : cut, payableDays }; // more absences than paid days must not eat incentive
}

/** The days a leaver's last cycle pays, by the same rules as their sheet row. null = no attendance to go on. */
export function leaverPayableDays({ monthlyQuota, ...cycle }) {
  const facts = cycleAttendance(cycle);
  const { coveredDays } = allocateCover(facts.absentDates, { monthly: Math.max(0, monthlyQuota - facts.paidLeaveDays) });
  return lopFor({ facts, coveredDays }).payableDays;
}

const isPaidFor = (saved, cycle) => saved?.status === 'Paid' && savedBelongsToCycle(saved, cycle.startKey, cycle.endKey);

/**
 * Which cycle a person's payroll row is for today. Salary is paid after a cycle ends, so a finished cycle stays on the sheet until it
 * is paid; then the row moves on to the running cycle (incentives and attendance start from zero there). One doc per employee, so a
 * row never goes back to a cycle older than the one its doc is already stamped with.
 * windowOf(date) => { start, end, startKey, endKey } of the cycle containing that date.
 * { drop: true } = nothing left to pay this person.
 */
export function payableCycle({ today, windowOf, joiningKey, exitKey, saved, previousSettled = false }) {
  const running = windowOf(today);
  const lastDay = new Date(running.start);
  lastDay.setDate(lastDay.getDate() - 1);
  const finished = windowOf(lastDay);
  const savedEnd = saved?.cycleEndDate || '';

  if (exitKey && exitKey < finished.startKey) {
    const exitCycle = windowOf(new Date(`${exitKey}T00:00:00`));
    if (isPaidFor(saved, exitCycle) || savedEnd > exitCycle.endKey) return { drop: true };
    return { ...exitCycle, state: 'exit' };
  }
  // Two cycles behind: the cycle before `finished` is still owed (last paid earlier, or stamped with it and unpaid). One cycle back at most:
  // ponytail: older unpaid months are typed payslips (Generate payslip for month), so a stale doc never drags a row back months.
  const prevDay = new Date(finished.start);
  prevDay.setDate(prevDay.getDate() - 1);
  const previous = windowOf(prevDay);
  // previousSettled: that month already has a payslip (typed by HR) — the caller checks hrms_payslips and asks again.
  if (!previousSettled && savedEnd && savedEnd < finished.startKey && !isPaidFor(saved, previous) && !(joiningKey && joiningKey > previous.endKey)) {
    return { ...previous, state: 'finished', behind: true };
  }
  const onRunning = savedEnd >= running.endKey || isPaidFor(saved, finished) || (joiningKey && joiningKey > finished.endKey);
  const chosen = onRunning ? { ...running, state: 'running' } : { ...finished, state: 'finished' };
  if (exitKey && chosen.startKey > exitKey) return { drop: true };
  return chosen;
}
