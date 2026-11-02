import { format, parseISO } from 'date-fns';
import { computeWorkBreak } from '../services/AttendanceService';

/**
 * Palette Tokens (Enterprise Minimal Modern Clean Design)
 */
const C = {
  navyDark: '0F172A',
  slateHeader: '1E293B',
  bluePrimary: '2563EB',
  blueSubheader: '1D4ED8',
  blueLightFill: 'EFF6FF',
  borderLight: 'E2E8F0',
  textDark: '0F172A',
  textMuted: '64748B',
  white: 'FFFFFF',
  cardBg: 'F8FAFC',
  
  // Status Pill Colors
  presentBg: 'DCFCE7',
  presentText: '15803D',
  lateBg: 'FEF3C7',
  lateText: 'B45309',
  absentBg: 'FEE2E2',
  absentText: 'B91C1C',
  leaveBg: 'E0F2FE',
  leaveText: '0369A1',
  offDayBg: 'F1F5F9',
  offDayText: '475569',
};

const BORDER_THIN = {
  top: { style: 'thin', color: { argb: 'E2E8F0' } },
  left: { style: 'thin', color: { argb: 'E2E8F0' } },
  bottom: { style: 'thin', color: { argb: 'E2E8F0' } },
  right: { style: 'thin', color: { argb: 'E2E8F0' } },
};

const BORDER_HEADER = {
  top: { style: 'medium', color: { argb: '0F172A' } },
  left: { style: 'thin', color: { argb: '334155' } },
  bottom: { style: 'medium', color: { argb: '0F172A' } },
  right: { style: 'thin', color: { argb: '334155' } },
};

/**
 * Helper to safely extract Date object from string/timestamp
 */
function toDate(t) {
  if (!t) return null;
  if (t?.toDate) return t.toDate();
  if (typeof t === 'number') return new Date(t);
  const d = new Date(t);
  return isNaN(d.getTime()) ? null : d;
}

function fmtHHMM(t) {
  const d = toDate(t);
  return d ? format(d, 'hh:mm a') : '—';
}

/**
 * Format any minute count into clean "Xh Ym" or "Xm" string
 */
function fmtDuration(mins) {
  if (!mins || mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

/**
 * Format late minutes into readable "Xh Ym late" or "Xm late"
 */
function fmtLateDuration(mins) {
  if (!mins || mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = Math.round(mins % 60);
  if (h > 0 && m > 0) return `${h}h ${m}m late`;
  if (h > 0) return `${h}h late`;
  return `${m}m late`;
}

/**
 * Calculate precise late minutes for a check-in record against employee shift start
 */
function calculateLateMinutes(rec, emp) {
  if (!rec || !rec.checkInTime) return 0;
  const d = toDate(rec.checkInTime);
  if (!d) return 0;

  const dayOfWeek = d.getDay();
  const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = DAY_NAMES[dayOfWeek];
  const sched = emp?.workSchedule || {};
  const weekly = sched.weeklySchedule || {};
  const dayConfig = weekly[dayName];

  let startH = 9, startM = 0;
  if (sched.useCustomSchedule && dayConfig && !dayConfig.isOff) {
    startH = dayConfig.startHour ?? 9;
    startM = dayConfig.startMinute ?? 0;
  } else if (sched.useCustomSchedule && sched.startHour !== undefined) {
    startH = sched.startHour;
    startM = sched.startMinute ?? 0;
  }

  const shiftStartMins = startH * 60 + startM;
  const checkInMins = d.getHours() * 60 + d.getMinutes();
  const diff = checkInMins - shiftStartMins;
  return diff > 0 ? diff : 0;
}

/**
 * Generate a single-page, crystal-clear, executive attendance spreadsheet (.xlsx).
 * Features:
 * 1. Top Executive Banner
 * 2. High-Level KPI Summary Cards (Late counted in Present with Late count & avg late formatted in hours and mins)
 * 3. Employee Summary Matrix Table (Present (Total Attended), On-Time, Late Count, Avg Late, Absent, Leaves, Rate %, Total Worked)
 * 4. Detailed Daily Attendance Ledger with exact Late Duration (hours + mins) and status badges.
 */
export async function exportAttendanceWorkbook({
  employeeStats,
  startDate,
  endDate,
  dateRangeType = 'custom',
  selectedEmployeeId = 'all',
  customTitle,
}) {
  if (!employeeStats || employeeStats.length === 0) {
    throw new Error('No employee records available to export.');
  }

  // A deploy removes the old chunk, so a tab left open across it cannot load this one.
  const { default: ExcelJS } = await import('exceljs').catch(() => { throw new Error('The app was updated. Please refresh this page and try again.'); });
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Ambrits Attendance System';
  workbook.lastModifiedBy = 'Ambrits Analytics Engine';
  workbook.created = new Date();
  workbook.modified = new Date();

  const isSingleEmployee = employeeStats.length === 1;
  const singleEmp = isSingleEmployee ? employeeStats[0]?.emp : null;

  const dateRangeStr = `${format(startDate, 'dd-MM-yyyy')} to ${format(endDate, 'dd-MM-yyyy')}`;
  const generatedTimeStr = format(new Date(), 'dd-MM-yyyy hh:mm a');

  // ══════════════════════════════════════════════════════════════════════════
  // ── SINGLE CONSOLIDATED WORKSHEET (ALL IN 1 CLEAN PAGE) ───────────────────
  // ══════════════════════════════════════════════════════════════════════════
  const sheetName = isSingleEmployee 
    ? (singleEmp?.name ? singleEmp.name.slice(0, 28) : 'Attendance Report')
    : 'Attendance Report';

  const sheet = workbook.addWorksheet(sheetName, {
    views: [{ showGridLines: true }],
  });

  // 1. Top Header Banner
  sheet.mergeCells('A1:K1');
  const titleCell = sheet.getCell('A1');
  titleCell.value = customTitle || (isSingleEmployee 
    ? `AMBRITS ATTENDANCE REPORT — ${singleEmp?.name?.toUpperCase() || 'EMPLOYEE'}`
    : 'AMBRITS ATTENDANCE & PAYROLL REPORT');
  titleCell.font = { name: 'Segoe UI', size: 15, bold: true, color: { argb: C.white } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.navyDark } };
  titleCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(1).height = 36;

  // 2. Subtitle Banner
  sheet.mergeCells('A2:K2');
  const subCell = sheet.getCell('A2');
  subCell.value = `Date Range: ${dateRangeStr}   │   Scope: ${isSingleEmployee ? (singleEmp?.name + ' (' + (singleEmp?.employeeId || 'ID') + ')') : (employeeStats.length + ' Employees')}   │   Generated: ${generatedTimeStr}`;
  subCell.font = { name: 'Segoe UI', size: 10, italic: true, color: { argb: 'DBEAFE' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.bluePrimary } };
  subCell.alignment = { horizontal: 'center', vertical: 'middle' };
  sheet.getRow(2).height = 22;

  // 3. Compute accurate aggregated numbers with Late counted as Present + Late details
  let grandPresent = 0;
  let grandLate = 0;
  let grandAbsent = 0;
  let grandLeave = 0;
  let grandWorkedMins = 0;
  let grandTotalLateMins = 0;

  // Pre-calculate per-employee stats
  const empSummaries = employeeStats.map(st => {
    const emp = st.emp || {};
    let onTime = 0, lateCount = 0, abs = 0, lve = 0, workedM = 0, empLateMins = 0;
    
    (st.records || []).forEach(r => {
      const { workMins } = computeWorkBreak(r);
      workedM += workMins;
      const s = (r.status || '').toLowerCase();
      
      const lateM = calculateLateMinutes(r, emp);
      if (s === 'late' || (s === 'present' && lateM > 10)) {
        lateCount++;
        empLateMins += lateM;
      } else if (s === 'present') {
        onTime++;
      } else if (s === 'absent') {
        abs++;
      } else if (s === 'leave' || s === 'on_leave' || s === 'approved leave') {
        lve++;
      }
    });

    const totalPresentAttended = onTime + lateCount;
    const workingDays = totalPresentAttended + abs + lve;
    const ratePct = workingDays > 0 ? Math.round((totalPresentAttended / workingDays) * 100) : 0;
    const avgLateMins = lateCount > 0 ? Math.round(empLateMins / lateCount) : 0;

    grandPresent += onTime;
    grandLate += lateCount;
    grandAbsent += abs;
    grandLeave += lve;
    grandWorkedMins += workedM;
    grandTotalLateMins += empLateMins;

    return {
      emp,
      records: st.records || [],
      onTime,
      lateCount,
      totalPresentAttended,
      absent: abs,
      leave: lve,
      workingDays,
      ratePct,
      avgLateMins,
      empLateMins,
      totalWorkedMins: workedM,
      totalHoursDec: parseFloat((workedM / 60).toFixed(2)),
      avgDailyHours: workingDays > 0 ? parseFloat((workedM / 60 / workingDays).toFixed(2)) : 0,
    };
  });

  const grandTotalAttended = grandPresent + grandLate;
  const grandWorking = grandTotalAttended + grandAbsent + grandLeave;
  const overallRate = grandWorking > 0 ? Math.round((grandTotalAttended / grandWorking) * 100) : 0;
  const grandAvgLateMins = grandLate > 0 ? Math.round(grandTotalLateMins / grandLate) : 0;
  const grandHoursDec = parseFloat((grandWorkedMins / 60).toFixed(2));

  // 4. Executive KPI Summary Cards (Row 4-5)
  const kpis = [
    { startCol: 1, endCol: 2, label: 'TOTAL STAFF', val: isSingleEmployee ? '1 Employee' : `${employeeStats.length} Staff` },
    { startCol: 3, endCol: 4, label: 'ATTENDANCE RATE', val: `${overallRate}%`, color: overallRate >= 80 ? C.presentText : C.lateText },
    { startCol: 5, endCol: 6, label: 'TOTAL ATTENDED (PRESENT)', val: `${grandTotalAttended} Days (P:${grandPresent} L:${grandLate})`, color: C.presentText },
    { startCol: 7, endCol: 8, label: 'TIMES LATE / AVG DELAY', val: `${grandLate} Times (${fmtDuration(grandAvgLateMins)} avg)`, color: C.lateText },
    { startCol: 9, endCol: 9, label: 'ABSENCES', val: `${grandAbsent} Days`, color: C.absentText },
    { startCol: 10, endCol: 11, label: 'TOTAL WORKED', val: `${fmtDuration(grandWorkedMins)} (${grandHoursDec}h)` },
  ];

  kpis.forEach(k => {
    sheet.mergeCells(4, k.startCol, 4, k.endCol);
    const lCell = sheet.getCell(4, k.startCol);
    lCell.value = k.label;
    lCell.font = { name: 'Segoe UI', size: 8, bold: true, color: { argb: C.textMuted } };
    lCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'F1F5F9' } };
    lCell.alignment = { horizontal: 'center', vertical: 'middle' };
    lCell.border = BORDER_THIN;

    sheet.mergeCells(5, k.startCol, 5, k.endCol);
    const vCell = sheet.getCell(5, k.startCol);
    vCell.value = k.val;
    vCell.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: k.color || C.navyDark } };
    vCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFF' } };
    vCell.alignment = { horizontal: 'center', vertical: 'middle' };
    vCell.border = BORDER_THIN;
  });

  sheet.getRow(4).height = 18;
  sheet.getRow(5).height = 24;

  // 5. Employee Summary Matrix Table (Section 1)
  sheet.mergeCells('A7:K7');
  const matrixTitle = sheet.getCell('A7');
  matrixTitle.value = '1. EMPLOYEE ATTENDANCE & LATE ARRIVALS ROSTER';
  matrixTitle.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: C.navyDark } };
  sheet.getRow(7).height = 24;

  const rosterHeaders = [
    'Emp ID', 'Employee Name', 'Department', 'Total Present (Attended)', 'On-Time Days',
    'Times Late', 'Avg Late Duration', 'Absent Days', 'Approved Leaves', 'Attendance %', 'Total Worked Duration'
  ];
  const rHeaderRow = sheet.addRow(rosterHeaders);
  rHeaderRow.height = 26;
  rHeaderRow.eachCell(cell => {
    cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: C.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.slateHeader } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = BORDER_HEADER;
  });

  empSummaries.forEach((es, idx) => {
    const emp = es.emp;
    const empCode = emp.employeeId || emp.hikvisionId || emp.id?.slice(0, 8)?.toUpperCase() || 'AMB-000';
    const row = sheet.addRow([
      empCode,
      emp.name || 'Employee',
      emp.department || 'General',
      es.totalPresentAttended,
      es.onTime,
      es.lateCount,
      es.lateCount > 0 ? fmtDuration(es.avgLateMins) : '—',
      es.absent,
      es.leave,
      `${es.ratePct}%`,
      fmtDuration(es.totalWorkedMins),
    ]);

    row.height = 22;
    const isEven = idx % 2 === 0;
    row.eachCell((cell, colNum) => {
      cell.font = { name: 'Segoe UI', size: 9, color: { argb: C.textDark } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isEven ? 'FFFFFF' : C.cardBg } };
      cell.border = BORDER_THIN;
      cell.alignment = { vertical: 'middle', horizontal: [1, 4, 5, 6, 7, 8, 9, 10, 11].includes(colNum) ? 'center' : 'left' };

      if (colNum === 4) {
        cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.presentText } };
      }
      if (colNum === 6 && es.lateCount > 0) {
        cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.lateText } };
      }
      if (colNum === 10) {
        cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: es.ratePct >= 80 ? C.presentText : C.lateText } };
      }
    });
  });

  // Roster Summary Footer Row
  const rosterTotals = sheet.addRow([
    'TOTALS',
    `Active Staff: ${employeeStats.length}`,
    '—',
    grandTotalAttended,
    grandPresent,
    grandLate,
    grandLate > 0 ? `${fmtDuration(grandAvgLateMins)} avg` : '—',
    grandAbsent,
    grandLeave,
    `${overallRate}%`,
    fmtDuration(grandWorkedMins),
  ]);
  rosterTotals.height = 24;
  rosterTotals.eachCell((cell, colNum) => {
    cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.navyDark } };
    cell.border = BORDER_HEADER;
    cell.alignment = { vertical: 'middle', horizontal: 'center' };
  });

  // Spacing Row
  sheet.addRow([]);

  // 6. Detailed Daily Attendance & Punch Logs Table (Section 2)
  const ledgerHeaderRowNum = sheet.rowCount + 1;
  sheet.mergeCells(`A${ledgerHeaderRowNum}:K${ledgerHeaderRowNum}`);
  const ledgerTitle = sheet.getCell(`A${ledgerHeaderRowNum}`);
  ledgerTitle.value = '2. DETAILED DAILY ATTENDANCE & PUNCH LOGS (WITH LATE DURATION)';
  ledgerTitle.font = { name: 'Segoe UI', size: 11, bold: true, color: { argb: C.navyDark } };
  sheet.getRow(ledgerHeaderRowNum).height = 24;

  const ledgerHeaders = [
    'Date', 'Day', 'Employee Name', 'Employee ID', 'Department',
    'Attendance Status', 'Late Duration', 'Check-In Time', 'Check-Out Time', 'Worked Duration', 'Break Duration',
  ];
  const lHeaderRow = sheet.addRow(ledgerHeaders);
  lHeaderRow.height = 26;
  lHeaderRow.eachCell(cell => {
    cell.font = { name: 'Segoe UI', size: 10, bold: true, color: { argb: C.white } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.slateHeader } };
    cell.alignment = { horizontal: 'center', vertical: 'middle' };
    cell.border = BORDER_HEADER;
  });

  // Populate chronological daily records
  let logRowCount = 0;
  empSummaries.forEach(es => {
    const emp = es.emp;
    const empCode = emp.employeeId || emp.hikvisionId || emp.id?.slice(0, 8)?.toUpperCase() || 'AMB-000';

    es.records.forEach(rec => {
      const { workMins, breakMins } = computeWorkBreak(rec);
      const statusRaw = (rec.status ?? 'absent').toLowerCase();
      const dateObj = rec.date ? parseISO(rec.date) : (rec.dateKey ? parseISO(rec.dateKey) : new Date());

      const lateM = calculateLateMinutes(rec, emp);
      const isLateStatus = statusRaw === 'late' || (statusRaw === 'present' && lateM > 10);
      const isPresentStatus = statusRaw === 'present' && !isLateStatus;

      let statusDisplay = 'ABSENT';
      let lateMinsDisplay = '—';

      if (statusRaw === 'sunday') {
        statusDisplay = 'OFF DAY (SUNDAY)';
      } else if (statusRaw === 'leave' || statusRaw === 'on_leave' || statusRaw === 'approved leave') {
        statusDisplay = 'APPROVED LEAVE';
      } else if (isLateStatus) {
        statusDisplay = 'PRESENT (LATE)';
        lateMinsDisplay = fmtLateDuration(lateM);
      } else if (isPresentStatus) {
        statusDisplay = 'PRESENT (ON-TIME)';
        lateMinsDisplay = 'On-Time';
      }

      const rowValues = [
        format(dateObj, 'dd-MM-yyyy'),
        format(dateObj, 'EEEE'),
        rec.employeeName ?? emp.name ?? '—',
        empCode,
        emp.department ?? 'General',
        statusDisplay,
        lateMinsDisplay,
        fmtHHMM(rec.checkInTime),
        rec.checkOutTime ? fmtHHMM(rec.checkOutTime) : (statusRaw === 'absent' || statusRaw === 'sunday' ? '—' : 'Still In'),
        fmtDuration(workMins),
        fmtDuration(breakMins),
      ];

      const row = sheet.addRow(rowValues);
      row.height = 21;
      logRowCount++;
      const isEven = logRowCount % 2 === 0;

      row.eachCell((cell, colNum) => {
        cell.font = { name: 'Segoe UI', size: 9, color: { argb: C.textDark } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: isEven ? 'FFFFFF' : C.cardBg } };
        cell.border = BORDER_THIN;
        cell.alignment = { vertical: 'middle', horizontal: [1, 2, 4, 6, 7, 8, 9, 10, 11].includes(colNum) ? 'center' : 'left' };

        // Status pill styling
        if (colNum === 6) {
          if (isPresentStatus) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.presentBg } };
            cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.presentText } };
          } else if (isLateStatus) {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.lateBg } };
            cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.lateText } };
          } else if (statusRaw === 'absent') {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.absentBg } };
            cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.absentText } };
          } else if (statusRaw === 'leave' || statusRaw === 'on_leave' || statusRaw === 'approved leave') {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.leaveBg } };
            cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.leaveText } };
          } else if (statusRaw === 'sunday') {
            cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: C.offDayBg } };
            cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.offDayText } };
          }
        }

        if (colNum === 7 && isLateStatus) {
          cell.font = { name: 'Segoe UI', size: 9, bold: true, color: { argb: C.lateText } };
        }
      });
    });
  });

  // Column Widths
  sheet.columns = [
    { width: 14 }, // Date
    { width: 15 }, // Day
    { width: 22 }, // Name
    { width: 14 }, // Emp ID
    { width: 16 }, // Dept
    { width: 20 }, // Status (PRESENT (LATE) / ON-TIME)
    { width: 18 }, // Late Duration (e.g. 9h 56m late)
    { width: 14 }, // Check-In
    { width: 14 }, // Check-Out
    { width: 16 }, // Worked
    { width: 14 }, // Break
  ];

  // ══════════════════════════════════════════════════════════════════════════
  // ── EXPORT AND TRIGGER DOWNLOAD ───────────────────────────────────────────
  // ══════════════════════════════════════════════════════════════════════════
  const buffer = await workbook.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;

  const filePrefix = isSingleEmployee
    ? `Attendance_${(singleEmp?.name || 'Employee').replace(/[^a-zA-Z0-9_-]/g, '_')}`
    : `Attendance_Report`;

  link.download = `${filePrefix}_${format(startDate, 'dd-MM-yyyy')}_to_${format(endDate, 'dd-MM-yyyy')}.xlsx`;
  link.click();
  URL.revokeObjectURL(url);
}
