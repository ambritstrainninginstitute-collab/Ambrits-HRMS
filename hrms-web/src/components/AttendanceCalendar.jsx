import React, { useState, useMemo } from 'react';
import { 
  format, parseISO, startOfMonth, endOfMonth, 
  startOfWeek, endOfWeek, eachDayOfInterval, 
  isSameMonth, isSameDay, addMonths, subMonths, startOfDay, endOfDay
} from 'date-fns';
import DayCard from './DayCard';
import SettingsService from '../services/SettingsService';
import { isDynamicHoliday, getDynamicHolidayDetails } from '../modules/hrms/services/HrmsHolidayService';
import './AttendanceCalendar.css';

export default function AttendanceCalendar({
  records = [], employee, showAdminActions = true,
  onCorrect, onConvertToLeave, onVerify, onForce,
  initialMonth, allowedActions, rangeStart, rangeEnd, statusFilter
}) {
  const hasRange = Boolean(rangeStart && rangeEnd);
  const [currentMonth, setCurrentMonth] = useState(initialMonth || new Date());

  React.useEffect(() => {
    if (initialMonth) setCurrentMonth(initialMonth);
  }, [initialMonth]);

  const [selectedRecord, setSelectedRecord] = useState(null);

  // Build a date lookup map from existing records
  const recordDateMap = useMemo(() => {
    const map = {};
    records.forEach(r => {
      const dk = r.dateKey || (typeof r.date === 'string' ? r.date.slice(0, 10) : r.date ? format(r.date?.toDate ? r.date.toDate() : new Date(r.date), 'yyyy-MM-dd') : '');
      if (dk) map[dk] = r;
    });
    return map;
  }, [records]);

  // Compute full calendar days grid for the selected month
  const rangeStartMs = hasRange ? rangeStart.getTime() : 0;
  const rangeEndMs = hasRange ? rangeEnd.getTime() : 0;
  const calendarDays = useMemo(() => {
    if (hasRange) {
      return eachDayOfInterval({ start: startOfWeek(new Date(rangeStartMs), { weekStartsOn: 0 }), end: endOfWeek(new Date(rangeEndMs), { weekStartsOn: 0 }) });
    }
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sunday start
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });

    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth, hasRange, rangeStartMs, rangeEndMs]);

  const handlePrevMonth = () => setCurrentMonth(subMonths(currentMonth, 1));
  const handleNextMonth = () => setCurrentMonth(addMonths(currentMonth, 1));

  // Check if a day is an off-day using employee's custom schedule or holiday calendar
  const isOffDay = (day) => {
    if (isDynamicHoliday(day)) return true;
    // Use SettingsService which respects custom weekly schedules
    if (employee) {
      return !SettingsService.isEmployeeWorkingOnDate(employee, day);
    }
    // Fallback: only Sunday
    return day.getDay() === 0;
  };

  // Determine status & styling for a given date
  const getDayDetails = (day) => {
    const dk = format(day, 'yyyy-MM-dd');
    const isPastOrToday = day <= new Date();
    const holidayInfo = getDynamicHolidayDetails(day);
    const isHolidayDay = Boolean(holidayInfo || isDynamicHoliday(day));

    const existingRecord = recordDateMap[dk];

    if (existingRecord) {
      const st = (existingRecord.status || '').toLowerCase();
      if (st === 'leave' || st === 'on_leave' || existingRecord.workStatus === 'on_leave') {
        return { status: 'leave', label: 'Leave', colorClass: 'cell-leave', record: existingRecord };
      }
      if (st === 'late') {
        return { status: 'late', label: 'Late', colorClass: 'cell-late', record: existingRecord };
      }
      if (st === 'present') {
        return { status: 'present', label: 'Present', colorClass: 'cell-present', record: existingRecord };
      }
      if (isHolidayDay || st === 'sunday' || st === 'holiday') {
        return { 
          status: 'holiday', 
          label: holidayInfo?.name || existingRecord.holidayName || (day.getDay() === 0 ? 'Sunday' : 'Holiday'), 
          colorClass: 'cell-sunday', 
          record: { ...existingRecord, status: 'holiday', holidayName: holidayInfo?.name || existingRecord.holidayName } 
        };
      }
      if (st === 'absent') {
        // If this day is actually an off-day or declared holiday, show as holiday not absent
        if (isHolidayDay || isOffDay(day)) {
          return {
            status: 'holiday', 
            label: holidayInfo?.name || (day.getDay() === 0 ? 'Sunday' : 'Holiday'), 
            colorClass: 'cell-sunday',
            record: { ...existingRecord, status: 'holiday', holidayName: holidayInfo?.name }
          };
        }
        return { status: 'absent', label: 'Absent', colorClass: 'cell-absent', record: existingRecord };
      }
    }

    // Default status logic for missing records starting from July 27, 2026 (or employee enrollment)
    const baseCutoff = new Date('2026-07-27T00:00:00');
    const empCreated = employee?.createdAt?.toDate ? employee.createdAt.toDate()
      : employee?.createdAt ? new Date(employee.createdAt)
      : employee?.joinDate ? new Date(employee.joinDate)
      : baseCutoff;
    const effectiveCutoff = (!isNaN(empCreated.getTime()) && empCreated > baseCutoff) ? empCreated : baseCutoff;

    // Declared Holiday
    if (isHolidayDay) {
      if (isPastOrToday && day >= effectiveCutoff) {
        return {
          status: 'holiday',
          label: holidayInfo?.name || 'Holiday',
          colorClass: 'cell-sunday',
          record: { dateKey: dk, date: dk, status: 'holiday', workStatus: 'offline', holidayName: holidayInfo?.name, checkInTime: null, checkOutTime: null }
        };
      }
      return { status: 'none', label: '', colorClass: '', record: null };
    }

    // Off-day (Sunday, Saturday for custom schedules, etc.)
    if (isOffDay(day)) {
      if (isPastOrToday && day >= effectiveCutoff) {
        return { 
          status: 'holiday', 
          label: day.getDay() === 0 ? 'Sunday' : 'Holiday', 
          colorClass: 'cell-sunday',
          record: { dateKey: dk, date: dk, status: 'holiday', workStatus: 'offline', checkInTime: null, checkOutTime: null } 
        };
      }
      return { status: 'none', label: '', colorClass: '', record: null };
    }

    if (isPastOrToday && day >= effectiveCutoff) {
      return { 
        status: 'absent', 
        label: 'Absent', 
        colorClass: 'cell-absent',
        record: { dateKey: dk, date: dk, status: 'absent', workStatus: 'offline', checkInTime: null, checkOutTime: null } 
      };
    }

    return { status: 'none', label: '', colorClass: '', record: null };
  };

  return (
    <div className="attendance-calendar-container" data-testid="attendance-calendar">
      {/* Calendar Header & Month Switcher */}
      <div className="calendar-header" style={hasRange ? { justifyContent: 'center' } : undefined}>
        {!hasRange && (
          <button onClick={handlePrevMonth} className="calendar-nav-btn" data-testid="prev-month-btn">
            ◄ Prev
          </button>
        )}
        <h2 className="calendar-title" data-testid="calendar-month-title">
          {hasRange ? `${format(rangeStart, 'd MMM')} – ${format(rangeEnd, 'd MMM yyyy')}` : format(currentMonth, 'MMMM yyyy')}
        </h2>
        {!hasRange && (
          <button onClick={handleNextMonth} className="calendar-nav-btn" data-testid="next-month-btn">
            Next ►
          </button>
        )}
      </div>

      {/* Color Status Legend */}
      <div className="calendar-legend" data-testid="calendar-legend">
        <div className="legend-item">
          <div className="legend-badge legend-yellow"></div>
          <span>Sunday / Holiday</span>
        </div>
        <div className="legend-item">
          <div className="legend-badge legend-green"></div>
          <span>Present</span>
        </div>
        <div className="legend-item">
          <div className="legend-badge legend-red"></div>
          <span>Absent</span>
        </div>
        <div className="legend-item">
          <div className="legend-badge legend-blue"></div>
          <span>Leave</span>
        </div>
        <div className="legend-item">⚠️ <span>Forgot check-out</span></div>
      </div>

      {/* Weekday Labels (Sun to Sat) */}
      <div className="calendar-grid">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((wd, i) => (
          <div key={wd} className={`weekday-header ${i === 0 ? 'weekday-sunday' : ''}`}>
            {wd}
          </div>
        ))}

        {/* Days Cells */}
        {calendarDays.map((day) => {
          const isCurrentMonth = hasRange
            ? day >= startOfDay(rangeStart) && day <= endOfDay(rangeEnd)
            : isSameMonth(day, currentMonth);
          const { label, colorClass, record, status } = getDayDetails(day);
          const dim = statusFilter && status !== statusFilter && isCurrentMonth; // filter on: other days fade, matching days stay lit
          const isSelected = selectedRecord && isSameDay(parseISO(record?.date || format(day, 'yyyy-MM-dd')), selectedRecord.date ? parseISO(selectedRecord.date) : new Date());

          return (
            <div
              key={day.toISOString()}
              onClick={() => record && setSelectedRecord(record)}
              className={`calendar-day-cell ${colorClass} ${!isCurrentMonth ? 'cell-other-month' : ''} ${isSelected ? 'cell-active-selected' : ''} ${dim ? 'cell-dim' : ''}`}
            >
              <span className="day-number">{format(day, 'd')}</span>
              {label && <span className="day-status-label">{label}</span>}
              {record?.checkInTime && !record.checkOutTime && day < startOfDay(new Date()) && <span className="day-missed-out" data-testid="missed-out" title="Checked in, forgot to check out">⚠️</span>}
            </div>
          );
        })}
      </div>

      {/* Detailed Day Inspection Card on Cell Click */}
      {selectedRecord && (
        <div style={{ marginTop: 20 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
            <h3 style={{ fontSize: 15, fontWeight: 700, margin: 0, color: '#0F172A' }}>
              Day Details: {selectedRecord.date || selectedRecord.dateKey}
            </h3>
            <button 
              onClick={() => setSelectedRecord(null)}
              style={{ background: '#F1F5F9', border: 'none', borderRadius: 6, padding: '4px 10px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              Close
            </button>
          </div>
          <DayCard 
            record={selectedRecord} 
            expanded={true} 
            showAdminActions={showAdminActions}
            {...(allowedActions ? { allowedActions } : {})}
            onCorrect={() => onCorrect?.(selectedRecord)}
            onConvertToLeave={() => onConvertToLeave?.(selectedRecord)}
            onVerify={() => onVerify?.(selectedRecord)}
            onForce={() => onForce?.(selectedRecord)}
          />
        </div>
      )}
    </div>
  );
}
