import ExcelJS from 'exceljs';
import { Buffer } from 'buffer';
import RNFS from 'react-native-fs';
import RNShare from 'react-native-share';
import { format, eachDayOfInterval } from 'date-fns';

function toDate(v) {
  if (!v) return null;
  if (typeof v === 'number') return new Date(v);
  if (v?.toDate) return v.toDate();
  if (typeof v === 'string') {
    const d = new Date(v);
    return isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function fmtDuration(mins) {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function fmtLateDuration(mins) {
  if (!mins || mins <= 0) return 'On-Time';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m late`;
  if (h > 0) return `${h}h late`;
  return `${m}m late`;
}

function computeWorkBreak(record) {
  if (!record) return { workMins: 0, breakMins: 0, totalMins: 0 };
  const inD = toDate(record.checkInTime);
  const outD = toDate(record.checkOutTime);
  if (!inD) return { workMins: 0, breakMins: 0, totalMins: 0 };

  // A missing checkout only legitimately means "still running" for TODAY's
  // record. On an earlier date it's a forgotten punch — falling back to
  // "now" credited whole days of phantom worked time in exported reports.
  const isOpenEndedToday = record.date ? record.date === format(new Date(), 'yyyy-MM-dd') : true;
  if (!outD && !isOpenEndedToday) return { workMins: 0, breakMins: 0, totalMins: 0 };
  const endD = outD || new Date();
  const totalMins = Math.max(0, Math.floor((endD - inD) / 60000));
  
  let breakMins = 0;
  if (record.statusHistory && record.statusHistory.length > 1) {
    for (let i = 0; i < record.statusHistory.length; i++) {
      if (record.statusHistory[i].status === 'on_break') {
        const bStart = toDate(record.statusHistory[i].timestamp);
        const bEnd = record.statusHistory[i + 1] ? toDate(record.statusHistory[i + 1].timestamp) : endD;
        if (bStart && bEnd) {
          breakMins += Math.max(0, Math.floor((bEnd - bStart) / 60000));
        }
      }
    }
  }

  const workMins = Math.max(0, totalMins - breakMins);
  return { workMins, breakMins, totalMins };
}

function calculateLateMinutes(rec, emp) {
  if (!rec || !rec.checkInTime) return 0;
  if (rec.lateMinutes && Number(rec.lateMinutes) > 0) {
    return Number(rec.lateMinutes);
  }

  const d = toDate(rec.checkInTime);
  if (!d) return 0;

  const dayOfWeek = d.getDay();
  const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = DAY_NAMES[dayOfWeek];
  const sched = emp?.workSchedule || {};
  const weekly = sched.weeklySchedule || {};
  const dayConfig = weekly[dayName];

  let startH = 9, startM = 0;
  let graceM = sched.lateGraceMinutes ? Number(sched.lateGraceMinutes) : 15;

  if (sched.useCustomSchedule && dayConfig && !dayConfig.isOff) {
    startH = Number(dayConfig.startHour ?? 9);
    startM = Number(dayConfig.startMinute ?? 0);
  } else if (sched.useCustomSchedule && sched.startHour !== undefined) {
    startH = Number(sched.startHour);
    startM = Number(sched.startMinute ?? 0);
  } else if (sched.startHour !== undefined) {
    startH = Number(sched.startHour);
    startM = Number(sched.startMinute ?? 0);
  }

  const shiftStartMins = startH * 60 + startM;
  const checkInMins = d.getHours() * 60 + d.getMinutes();
  const diff = checkInMins - shiftStartMins;
  
  if (diff > graceM || (rec.status || '').toLowerCase() === 'late') {
    return Math.max(1, diff);
  }
  return 0;
}

export async function exportAttendanceWorkbook({
  startDate,
  endDate,
  employeeStats = [],
  filterLabel = 'All Departments',
  selectedEmployeeName = null
}) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Ambrits Attendance System';
  workbook.created = new Date();

  const sheet = workbook.addWorksheet('Executive Attendance Report', {
    views: [{ showGridLines: true }],
    properties: { defaultRowHeight: 20 }
  });

  sheet.columns = [
    { key: 'colA', width: 14 },
    { key: 'colB', width: 26 },
    { key: 'colC', width: 22 },
    { key: 'colD', width: 18 },
    { key: 'colE', width: 18 },
    { key: 'colF', width: 16 },
    { key: 'colG', width: 18 },
    { key: 'colH', width: 16 },
    { key: 'colI', width: 16 },
    { key: 'colJ', width: 16 },
    { key: 'colK', width: 20 },
  ];

  let rIdx = 1;

  // Title Banner
  sheet.mergeCells(`A${rIdx}:K${rIdx}`);
  const titleCell = sheet.getCell(`A${rIdx}`);
  titleCell.value = 'AMBRITS ATTENDANCE MANAGEMENT SYSTEM';
  titleCell.font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FFFFFFFF' } };
  titleCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF004AAD' } };
  titleCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(rIdx).height = 36;
  rIdx++;

  sheet.mergeCells(`A${rIdx}:K${rIdx}`);
  const subCell = sheet.getCell(`A${rIdx}`);
  const rangeStr = `${format(startDate, 'dd MMM yyyy')} to ${format(endDate, 'dd MMM yyyy')}`;
  subCell.value = `Consolidated Attendance Ledger • Period: ${rangeStr} • Department: ${filterLabel} ${selectedEmployeeName ? `• Staff: ${selectedEmployeeName}` : ''}`;
  subCell.font = { name: 'Calibri', size: 11, bold: true, color: { argb: 'FF003366' } };
  subCell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6F0FA' } };
  subCell.alignment = { vertical: 'middle', horizontal: 'center' };
  sheet.getRow(rIdx).height = 24;
  rIdx += 2;

  // Compute Aggregates
  let aggTotalAttended = 0;
  let aggOnTime = 0;
  let aggLate = 0;
  let aggAbsent = 0;
  let aggLeaves = 0;
  let aggLateMinsSum = 0;
  let aggWorkedMins = 0;

  const rosterData = [];

  employeeStats.forEach(st => {
    const emp = st.emp || {};
    const empRecs = st.records || [];
    let empOnTime = 0;
    let empLate = 0;
    let empAbsent = 0;
    let empLeaves = 0;
    let empLateMins = 0;
    let empWorkedMins = 0;

    empRecs.forEach(r => {
      const s = (r.status || '').toLowerCase();
      const { workMins } = computeWorkBreak(r);
      empWorkedMins += workMins;
      
      const lateM = calculateLateMinutes(r, emp);
      if (s === 'late' || (s === 'present' && lateM > 0)) {
        empLate++;
        empLateMins += lateM;
      } else if (s === 'present') {
        empOnTime++;
      } else if (s === 'absent') {
        empAbsent++;
      } else if (s === 'approved leave' || s === 'leave') {
        empLeaves++;
      }
    });

    const empAttended = empOnTime + empLate;
    const workingDays = empAttended + empAbsent + empLeaves;
    const attPct = workingDays > 0 ? Math.round((empAttended / workingDays) * 100) : 0;
    const avgLateM = empLate > 0 ? Math.round(empLateMins / empLate) : 0;

    aggTotalAttended += empAttended;
    aggOnTime += empOnTime;
    aggLate += empLate;
    aggAbsent += empAbsent;
    aggLeaves += empLeaves;
    aggLateMinsSum += empLateMins;
    aggWorkedMins += empWorkedMins;

    rosterData.push({
      empId: emp.employeeId || emp.id?.slice(0, 8) || '—',
      name: emp.name || 'Unknown',
      dept: emp.department || 'General',
      totalAttended: empAttended,
      onTime: empOnTime,
      timesLate: empLate,
      avgLate: avgLateM,
      absent: empAbsent,
      leaves: empLeaves,
      attPct: attPct,
      totalWorked: empWorkedMins
    });
  });

  const totalWorkingDaysAll = aggTotalAttended + aggAbsent + aggLeaves;
  const overallAttRate = totalWorkingDaysAll > 0 ? Math.round((aggTotalAttended / totalWorkingDaysAll) * 100) : 0;
  const overallAvgLate = aggLate > 0 ? Math.round(aggLateMinsSum / aggLate) : 0;

  // KPI Metric Cards
  sheet.mergeCells(`A${rIdx}:B${rIdx}`);
  sheet.getCell(`A${rIdx}`).value = 'TOTAL STAFF';
  sheet.mergeCells(`C${rIdx}:D${rIdx}`);
  sheet.getCell(`C${rIdx}`).value = 'ATTENDANCE RATE';
  sheet.mergeCells(`E${rIdx}:G${rIdx}`);
  sheet.getCell(`E${rIdx}`).value = 'TOTAL ATTENDED (PRESENT)';
  sheet.mergeCells(`H${rIdx}:I${rIdx}`);
  sheet.getCell(`H${rIdx}`).value = 'TIMES LATE / AVG LATE';
  sheet.mergeCells(`J${rIdx}:K${rIdx}`);
  sheet.getCell(`J${rIdx}`).value = 'TOTAL WORKED';

  const kpiHRow = sheet.getRow(rIdx);
  kpiHRow.height = 20;
  ['A', 'C', 'E', 'H', 'J'].forEach(col => {
    const c = sheet.getCell(`${col}${rIdx}`);
    c.font = { name: 'Calibri', size: 9, bold: true, color: { argb: 'FF64748B' } };
    c.alignment = { vertical: 'middle', horizontal: 'center' };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFF1F5F9' } };
  });
  rIdx++;

  sheet.mergeCells(`A${rIdx}:B${rIdx}`);
  sheet.getCell(`A${rIdx}`).value = employeeStats.length;
  sheet.getCell(`A${rIdx}`).font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FF0F172A' } };

  sheet.mergeCells(`C${rIdx}:D${rIdx}`);
  sheet.getCell(`C${rIdx}`).value = `${overallAttRate}%`;
  sheet.getCell(`C${rIdx}`).font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FF16A34A' } };

  sheet.mergeCells(`E${rIdx}:G${rIdx}`);
  sheet.getCell(`E${rIdx}`).value = `${aggTotalAttended} days (${aggOnTime} on-time, ${aggLate} late)`;
  sheet.getCell(`E${rIdx}`).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FF004AAD' } };

  sheet.mergeCells(`H${rIdx}:I${rIdx}`);
  sheet.getCell(`H${rIdx}`).value = `${aggLate} times (avg ${fmtDuration(overallAvgLate)})`;
  sheet.getCell(`H${rIdx}`).font = { name: 'Calibri', size: 13, bold: true, color: { argb: 'FFD97706' } };

  sheet.mergeCells(`J${rIdx}:K${rIdx}`);
  sheet.getCell(`J${rIdx}`).value = fmtDuration(aggWorkedMins);
  sheet.getCell(`J${rIdx}`).font = { name: 'Calibri', size: 16, bold: true, color: { argb: 'FF0284C7' } };

  ['A', 'C', 'E', 'H', 'J'].forEach(col => {
    const c = sheet.getCell(`${col}${rIdx}`);
    c.alignment = { vertical: 'middle', horizontal: 'center' };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFFFFFFF' } };
  });
  sheet.getRow(rIdx).height = 28;
  rIdx += 2;

  // Section 1 Header: Employee Summary Roster
  sheet.mergeCells(`A${rIdx}:K${rIdx}`);
  const s1 = sheet.getCell(`A${rIdx}`);
  s1.value = '1. EMPLOYEE ATTENDANCE & LATE ARRIVALS SUMMARY ROSTER';
  s1.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  s1.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF003366' } };
  s1.alignment = { vertical: 'middle', indent: 1 };
  sheet.getRow(rIdx).height = 26;
  rIdx++;

  // Roster Columns Header
  const rosterHeaders = [
    'Emp ID', 'Employee Name', 'Department', 'Total Present (Attended)',
    'On-Time Days', 'Times Late', 'Avg Late Duration', 'Absent Days',
    'Approved Leaves', 'Attendance %', 'Total Worked Duration'
  ];
  const rHRow = sheet.getRow(rIdx);
  rHRow.height = 24;
  rosterHeaders.forEach((h, i) => {
    const c = rHRow.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: i >= 3 ? 'center' : 'left' };
    c.border = { bottom: { style: 'medium', color: { argb: 'FF000000' } } };
  });
  rIdx++;

  // Roster Rows
  rosterData.forEach((row, i) => {
    const r = sheet.getRow(rIdx);
    r.height = 22;
    const bg = i % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';

    r.getCell(1).value = row.empId;
    r.getCell(2).value = row.name;
    r.getCell(3).value = row.dept;
    r.getCell(4).value = row.totalAttended;
    r.getCell(5).value = row.onTime;
    r.getCell(6).value = row.timesLate;
    r.getCell(7).value = row.avgLate > 0 ? fmtDuration(row.avgLate) : '—';
    r.getCell(8).value = row.absent;
    r.getCell(9).value = row.leaves;
    r.getCell(10).value = `${row.attPct}%`;
    r.getCell(11).value = fmtDuration(row.totalWorked);

    for (let c = 1; c <= 11; c++) {
      const cell = r.getCell(c);
      cell.font = { name: 'Calibri', size: 10, color: { argb: 'FF0F172A' } };
      cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
      cell.alignment = { vertical: 'middle', horizontal: c >= 4 ? 'center' : 'left' };
      cell.border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };

      if (c === 4) cell.font = { bold: true, color: { argb: 'FF16A34A' } };
      if (c === 6 && row.timesLate > 0) cell.font = { bold: true, color: { argb: 'FFD97706' } };
      if (c === 8 && row.absent > 0) cell.font = { bold: true, color: { argb: 'FFDC2626' } };
      if (c === 10) cell.font = { bold: true, color: { argb: 'FF004AAD' } };
      if (c === 11) cell.font = { bold: true, color: { argb: 'FF0284C7' } };
    }
    rIdx++;
  });

  // Totals Row
  const totalRow = sheet.getRow(rIdx);
  totalRow.height = 24;
  totalRow.getCell(1).value = 'TOTALS';
  totalRow.getCell(2).value = `${employeeStats.length} Employees`;
  totalRow.getCell(3).value = '—';
  totalRow.getCell(4).value = aggTotalAttended;
  totalRow.getCell(5).value = aggOnTime;
  totalRow.getCell(6).value = aggLate;
  totalRow.getCell(7).value = overallAvgLate > 0 ? fmtDuration(overallAvgLate) : '—';
  totalRow.getCell(8).value = aggAbsent;
  totalRow.getCell(9).value = aggLeaves;
  totalRow.getCell(10).value = `${overallAttRate}%`;
  totalRow.getCell(11).value = fmtDuration(aggWorkedMins);

  for (let c = 1; c <= 11; c++) {
    const cell = totalRow.getCell(c);
    cell.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF334155' } };
    cell.alignment = { vertical: 'middle', horizontal: c >= 4 ? 'center' : 'left' };
    cell.border = { top: { style: 'medium', color: { argb: 'FF000000' } }, bottom: { style: 'medium', color: { argb: 'FF000000' } } };
  }
  rIdx += 3;

  // Section 2 Header: Detailed Daily Attendance & Punch Logs
  sheet.mergeCells(`A${rIdx}:K${rIdx}`);
  const s2 = sheet.getCell(`A${rIdx}`);
  s2.value = '2. DETAILED DAILY ATTENDANCE & PUNCH LOGS';
  s2.font = { name: 'Calibri', size: 12, bold: true, color: { argb: 'FFFFFFFF' } };
  s2.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF003366' } };
  s2.alignment = { vertical: 'middle', indent: 1 };
  sheet.getRow(rIdx).height = 26;
  rIdx++;

  // Daily Logs Column Headers
  const logHeaders = [
    'Date', 'Day', 'Employee Name', 'Employee ID', 'Department',
    'Attendance Status', 'Late Duration', 'Check-In Time', 'Check-Out Time',
    'Worked Duration', 'Break Duration'
  ];
  const lHRow = sheet.getRow(rIdx);
  lHRow.height = 24;
  logHeaders.forEach((h, i) => {
    const c = lHRow.getCell(i + 1);
    c.value = h;
    c.font = { name: 'Calibri', size: 10, bold: true, color: { argb: 'FFFFFFFF' } };
    c.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF1E293B' } };
    c.alignment = { vertical: 'middle', horizontal: [1, 2, 6, 7, 8, 9, 10, 11].includes(i + 1) ? 'center' : 'left' };
    c.border = { bottom: { style: 'medium', color: { argb: 'FF000000' } } };
  });
  rIdx++;

  // Populate Daily Logs
  const days = eachDayOfInterval({ start: startDate, end: endDate });
  let logRowIdx = 0;

  days.forEach(day => {
    const dk = format(day, 'yyyy-MM-dd');
    const dayName = format(day, 'EEEE');
    const isSunday = day.getDay() === 0;

    employeeStats.forEach(st => {
      const emp = st.emp || {};
      const rec = (st.records || []).find(r => (r.dateKey || r.date) === dk);
      const row = sheet.getRow(rIdx);
      row.height = 21;
      const bg = logRowIdx % 2 === 0 ? 'FFFFFFFF' : 'FFF8FAFC';

      row.getCell(1).value = format(day, 'dd-MM-yyyy');
      row.getCell(2).value = dayName;
      row.getCell(3).value = emp.name || 'Unknown';
      row.getCell(4).value = emp.employeeId || emp.id?.slice(0, 8) || '—';
      row.getCell(5).value = emp.department || 'General';

      let statusText = 'ABSENT';
      let lateDurText = '—';
      let inText = '—';
      let outText = '—';
      let workDurText = '0m';
      let breakDurText = '0m';
      let statusColorHex = 'FFDC2626';

      if (rec) {
        const inD = toDate(rec.checkInTime);
        const outD = toDate(rec.checkOutTime);
        inText = inD ? format(inD, 'hh:mm a') : '—';
        outText = outD ? format(outD, 'hh:mm a') : (inD ? 'Still Active' : '—');

        const { workMins, breakMins } = computeWorkBreak(rec);
        workDurText = fmtDuration(workMins);
        breakDurText = fmtDuration(breakMins);

        const lateM = calculateLateMinutes(rec, emp);
        const rawStatus = (rec.status || '').toLowerCase();

        if (rawStatus === 'late' || lateM > 0) {
          statusText = 'PRESENT (LATE)';
          lateDurText = fmtLateDuration(lateM);
          statusColorHex = 'FFD97706';
        } else if (rawStatus === 'present') {
          statusText = 'PRESENT (ON-TIME)';
          lateDurText = 'On-Time';
          statusColorHex = 'FF16A34A';
        } else if (rawStatus === 'approved leave' || rawStatus === 'leave') {
          statusText = 'APPROVED LEAVE';
          statusColorHex = 'FF2563EB';
        } else if (rawStatus === 'sunday' || isSunday) {
          statusText = 'OFF DAY (SUNDAY)';
          statusColorHex = 'FF64748B';
        }
      } else if (isSunday) {
        statusText = 'OFF DAY (SUNDAY)';
        statusColorHex = 'FF64748B';
      }

      row.getCell(6).value = statusText;
      row.getCell(7).value = lateDurText;
      row.getCell(8).value = inText;
      row.getCell(9).value = outText;
      row.getCell(10).value = workDurText;
      row.getCell(11).value = breakDurText;

      for (let c = 1; c <= 11; c++) {
        const cell = row.getCell(c);
        cell.font = { name: 'Calibri', size: 9.5, color: { argb: 'FF0F172A' } };
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: bg } };
        cell.alignment = { vertical: 'middle', horizontal: [1, 2, 6, 7, 8, 9, 10, 11].includes(c) ? 'center' : 'left' };
        cell.border = { bottom: { style: 'thin', color: { argb: 'FFE2E8F0' } } };

        if (c === 6) cell.font = { bold: true, color: { argb: statusColorHex } };
        if (c === 7 && lateDurText.includes('late')) cell.font = { bold: true, color: { argb: 'FFD97706' } };
        if (c === 10 && workDurText !== '0m') cell.font = { bold: true, color: { argb: 'FF0284C7' } };
      }

      rIdx++;
      logRowIdx++;
    });
  });

  // Write workbook to buffer
  const buffer = await workbook.xlsx.writeBuffer();
  const base64 = Buffer.from(buffer).toString('base64');

  const cleanFilter = filterLabel.replace(/[^a-zA-Z0-9]/g, '_');
  const filename = `Ambrits_Attendance_${cleanFilter}_${format(startDate, 'ddMMM')}_to_${format(endDate, 'ddMMM_yyyy')}.xlsx`;
  const filePath = `${RNFS.CachesDirectoryPath}/${filename}`;

  await RNFS.writeFile(filePath, base64, 'base64');

  await RNShare.open({
    title: 'Share Attendance Excel Report',
    subject: filename,
    url: `file://${filePath}`,
    type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  });

  return filePath;
}
