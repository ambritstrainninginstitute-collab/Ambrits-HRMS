import React, { useState, useEffect, useMemo } from 'react';
import { format, subDays, addDays, parseISO, eachDayOfInterval, startOfWeek, endOfWeek, startOfMonth, endOfMonth, isSameDay, startOfDay, endOfDay } from 'date-fns';
import { collection, getDocs } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { computeWorkBreak, buildTimeline, fmtMins, getTodayKey } from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import { COLLECTIONS } from '../../config/constants';
import { exportAttendanceWorkbook } from '../../utils/attendanceExcelExport';
import { pushMonthlyAttendanceToAms } from '../../modules/hrms/services/AmsAttendancePushService';
import EditAttendanceTimeModal from '../../components/admin/EditAttendanceTimeModal';
import './ReportsScreen.css';

/**
 * Compute salary cycle date range for an employee.
 * Cycle runs from salaryDay of previous month to (salaryDay - 1) of current month.
 * @param {number} salaryDay - Day of month (1-28)
 * @param {Date} [refDate] - Reference date (defaults to now)
 * @returns {{ start: Date, end: Date }}
 */
function getSalaryCycle(salaryDay, refDate = new Date()) {
  const cutoff = Number(salaryDay) || 10; // Default to 10th
  // 11th of previous month to 10th of current month
  const start = new Date(refDate.getFullYear(), refDate.getMonth() - 1, cutoff + 1, 0, 0, 0, 0);
  const end = new Date(refDate.getFullYear(), refDate.getMonth(), cutoff, 23, 59, 59, 999);
  return { start, end };
}

export default function ReportsScreen() {
  const { user, profile } = useAuth();
  const isAdmin = profile?.role === 'admin' || user?.email === 'ambritstraininghub@gmail.com' || user?.email === 'ambritstrainninginstitute@gmail.com';

  const [dateRangeType, setDateRangeType] = useState('this_week'); // 'today', 'this_week', 'this_month', 'salary_cycle', 'custom'
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(isAdmin ? 'all' : (profile?.employeeId || profile?.id || 'self'));

  const [startDate, setStartDate] = useState(startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [endDate, setEndDate] = useState(endOfWeek(new Date(), { weekStartsOn: 1 }));
  
  const [loading, setLoading]           = useState(false);
  const [employees, setEmployees]       = useState({});
  const [recordsMap, setRecordsMap]     = useState({}); // { 'yyyy-MM-dd': [records] }
  
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'perfect' | 'late'
  const [searchQuery, setSearchQuery]   = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [expandedId, setExpandedId]     = useState(null);

  const [exporting, setExporting]       = useState(false);
  const [editingRecordInfo, setEditingRecordInfo] = useState(null); // { record, dateKey }
  const [breakdownModal, setBreakdownModal] = useState(null); // { title, empName, type, items }

  const getRecordLateInfo = (rec, empSchedule) => {
    if (!rec || !rec.checkInTime) return { lateMins: 0, shiftLabel: '09:00 - 18:00' };

    let checkInDate = null;
    if (typeof rec.checkInTime === 'number') checkInDate = new Date(rec.checkInTime);
    else if (rec.checkInTime?.toDate) checkInDate = rec.checkInTime.toDate();
    else if (typeof rec.checkInTime === 'string') checkInDate = new Date(rec.checkInTime);

    if (!checkInDate || isNaN(checkInDate.getTime())) return { lateMins: 0, shiftLabel: '09:00 - 18:00' };

    const dayOfWeek = checkInDate.getDay();
    const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const dayName = DAY_NAMES[dayOfWeek];

    let startHour = 9, startMinute = 0, endHour = 18, endMinute = 0;
    const weekly = empSchedule?.weeklySchedule || {};
    const dayConfig = weekly[dayName];

    if (empSchedule?.useCustomSchedule && dayConfig && !dayConfig.isOff) {
      startHour = dayConfig.startHour ?? 9;
      startMinute = dayConfig.startMinute ?? 0;
      endHour = dayConfig.endHour ?? 18;
      endMinute = dayConfig.endMinute ?? 0;
    } else if (empSchedule?.useCustomSchedule && empSchedule.startHour !== undefined) {
      startHour = empSchedule.startHour;
      startMinute = empSchedule.startMinute ?? 0;
      endHour = empSchedule.endHour ?? 18;
      endMinute = empSchedule.endMinute ?? 0;
    }

    const shiftStartMins = startHour * 60 + startMinute;
    const checkInMins = checkInDate.getHours() * 60 + checkInDate.getMinutes();
    const lateMins = Math.max(0, checkInMins - shiftStartMins);

    const pad = (n) => String(n).padStart(2, '0');
    const shiftLabel = `${pad(startHour)}:${pad(startMinute)} - ${pad(endHour)}:${pad(endMinute)}`;

    return { lateMins, shiftLabel };
  };

  const toDateSafe = (t) => {
    if (!t) return null;
    if (t?.toDate && typeof t.toDate === 'function') return t.toDate();
    if (t?.seconds !== undefined) return new Date(t.seconds * 1000);
    if (typeof t === 'number') return new Date(t);
    if (typeof t === 'string') {
      const d = new Date(t);
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  };

  const openBreakdownModal = (st, type) => {
    let items = [];
    const empName = st?.emp?.name || 'All Filtered Employees';
    const daysArr = eachDayOfInterval({ start: startDate, end: endDate });

    const processEmployee = (s) => {
      const empS = s.emp?.workSchedule || {};
      const empN = s.emp?.name || 'Employee';

      if (type === 'absent') {
        daysArr.forEach(d => {
          const dk = format(d, 'yyyy-MM-dd');
          const rec = s.dateMap?.[dk];
          if (rec && (rec.status === 'absent' || rec.isSyntheticAbsent) && SettingsService.isEmployeeWorkingOnDate(s.emp, d)) {
            items.push({
              dateKey: dk,
              empName: empN,
              checkInTime: null,
              checkOutTime: null,
              lateMins: 0,
              shiftBounds: 'Scheduled Working Day'
            });
          }
        });
      } else if (type === 'present') {
        (s.records || []).filter(r => (r?.status || '').toLowerCase() === 'present' || (r?.status || '').toLowerCase() === 'late').forEach(r => {
          const { lateMins, shiftLabel } = getRecordLateInfo(r, empS);
          items.push({
            dateKey: r.dateKey || r.date,
            empName: empN,
            checkInTime: r.checkInTime,
            checkOutTime: r.checkOutTime,
            status: r.status,
            lateMins,
            shiftBounds: shiftLabel
          });
        });
      } else {
        (s.records || []).filter(r => (r?.status || '').toLowerCase() === type).forEach(r => {
          const { lateMins, shiftLabel } = getRecordLateInfo(r, empS);
          items.push({
            dateKey: r.dateKey || r.date,
            empName: empN,
            checkInTime: r.checkInTime,
            checkOutTime: r.checkOutTime,
            status: r.status,
            lateMins,
            shiftBounds: shiftLabel
          });
        });
      }
    };

    if (st) {
      processEmployee(st);
    } else {
      (filteredList || []).forEach(processEmployee);
    }

    const titleMap = {
      present: 'Present Days Breakdown',
      late: 'Late Arrivals Breakdown',
      absent: 'Absences Breakdown',
      leave: 'Leaves Breakdown'
    };

    setBreakdownModal({
      title: titleMap[type] || `${type.toUpperCase()} Breakdown`,
      empName,
      type,
      items
    });
  };


  // Load employee profiles
  useEffect(() => {
    getDocs(collection(firestore, COLLECTIONS.USERS)).then((snap) => {
      const map = {};
      snap.forEach((d) => { map[d.id] = { id: d.id, ...d.data() }; });
      setEmployees(map);
    }).catch(() => {});
  }, []);

  // Available employee list
  const employeeSourceList = useMemo(() => {
    if (!isAdmin && profile) return [profile];
    const list = Object.values(employees);
    if (list.length > 0) return list;
    return profile ? [profile] : [];
  }, [employees, profile, isAdmin]);

  // Unique active employees for selection
  const uniqueEmployeeList = useMemo(() => {
    const uniqueMap = new Map();
    employeeSourceList.forEach(emp => {
      if (!emp || emp.name === 'Seed Admin' || !emp.employeeId || emp.employeeId === 'Unknown') return;
      const key = emp.employeeId || emp.email || emp.id;
      if (!uniqueMap.has(key)) {
        uniqueMap.set(key, emp);
      } else {
        const existing = uniqueMap.get(key);
        if (existing?.id && !existing.id.startsWith('emp_') && emp.id?.startsWith('emp_')) return;
        uniqueMap.set(key, emp);
      }
    });
    return Array.from(uniqueMap.values()).sort((a, b) => (a.name || '').localeCompare(b.name || ''));
  }, [employeeSourceList]);

  // Handle employee selection in Salary Cycle
  const handleEmployeeCycleSelect = (empId) => {
    setSelectedEmployeeId(empId);
    if (empId === 'all') {
      const now = new Date();
      setStartDate(subDays(now, 35));
      setEndDate(addDays(now, 5));
    } else {
      const emp = uniqueEmployeeList.find(e => e.id === empId || e.uid === empId || e.employeeId === empId) || profile;
      if (emp) {
        const salaryDay = emp.workSchedule?.salaryDay || 10;
        const cycle = getSalaryCycle(salaryDay);
        setStartDate(cycle.start);
        setEndDate(cycle.end);
      }
    }
  };

  // Set dates based on quick select
  const handleRangeChange = (type) => {
    setDateRangeType(type);
    const now = new Date();
    if (type === 'today') {
      setStartDate(startOfDay(now));
      setEndDate(endOfDay(now));
    } else if (type === 'this_week') {
      setStartDate(startOfWeek(now, { weekStartsOn: 1 }));
      setEndDate(endOfDay(now));
    } else if (type === 'this_month') {
      setStartDate(startOfMonth(now));
      setEndDate(endOfDay(now));
    } else if (type === 'salary_cycle') {
      if (selectedEmployeeId !== 'all') {
        const targetEmp = uniqueEmployeeList.find(e => e.id === selectedEmployeeId || e.uid === selectedEmployeeId || e.employeeId === selectedEmployeeId);
        if (targetEmp) {
          const salaryDay = targetEmp.workSchedule?.salaryDay || 10;
          const cycle = getSalaryCycle(salaryDay);
          setStartDate(cycle.start);
          setEndDate(cycle.end);
          return;
        }
      }
      setStartDate(subDays(now, 35));
      setEndDate(addDays(now, 5));
    }
  };


  // Fetch real-time records for the date range (Cache-first 0ms instant display)
  useEffect(() => {
    let active = true;
    const fetchRange = async () => {
      const startKey = format(startDate, 'yyyy-MM-dd');
      const endKey   = format(endDate, 'yyyy-MM-dd');

      const cached = AttendanceService.getCachedRecordsInRange(startKey, endKey);
      if (cached && Object.keys(cached).length > 0) {
        setRecordsMap(cached);
        setLoading(false);
      } else {
        setLoading(true);
      }

      try {
        const map = await AttendanceService.getRecordsInRange(startKey, endKey);
        if (active) setRecordsMap(map || {});
      } catch (err) {
        console.error(err);
      } finally {
        if (active) setLoading(false);
      }
    };
    fetchRange();
    return () => { active = false; };
  }, [startDate, endDate]);

  // Departments list for dropdown
  const availableDepts = useMemo(() => {
    const depts = new Set(['All']);
    Object.values(employees).forEach(emp => {
      if (emp.department) depts.add(emp.department);
    });
    return Array.from(depts).sort();
  }, [employees]);

  // Aggregate records by Employee
  const employeeStats = useMemo(() => {
    const stats = {};
    const empLookup = {};
    
    // Initialize stats for unique active employees (deduplicated by employeeId or email)
    const uniqueEmps = new Map();
    employeeSourceList.forEach(emp => {
      if (!emp) return;
      const key = emp.employeeId || emp.email || emp.id;
      if (!uniqueEmps.has(key)) {
        uniqueEmps.set(key, emp);
      } else {
        // Prefer Auth UID document over legacy emp_X document
        const existing = uniqueEmps.get(key);
        if (existing?.id && !existing.id.startsWith('emp_') && emp.id?.startsWith('emp_')) return;
        uniqueEmps.set(key, emp);
      }
    });

    uniqueEmps.forEach(emp => {
      const st = { emp, records: [], totalPresent: 0, totalLate: 0, totalAbsent: 0, totalLeave: 0, totalWorkedMins: 0, dateMap: {} };
      stats[emp.id] = st;
      [emp.id, emp.uid, emp.employeeId, String(emp.hikvisionId || ''), emp.email, emp.email?.toLowerCase(), emp.name, emp.name?.toLowerCase()].forEach(k => {
        if (k) empLookup[k] = st;
      });
    });

    // Loop over each employee to aggregate their specific dates
    uniqueEmps.forEach(emp => {
      const st = stats[emp.id];
      let empStart = startDate;
      let empEnd = endDate;

      if (dateRangeType === 'salary_cycle') {
        const salaryDay = emp.workSchedule?.salaryDay || 10;
        const cycle = getSalaryCycle(salaryDay);
        empStart = cycle.start;
        empEnd = cycle.end;
      }

      const empDateKeys = eachDayOfInterval({ start: empStart, end: empEnd }).map(d => format(d, 'yyyy-MM-dd'));

      empDateKeys.forEach(dk => {
        const dailyRecords = recordsMap[dk] || [];
        
        // Find record for this employee on this day
        const rec = dailyRecords.find(r => {
          const matchedSt = empLookup[r.employeeId] || empLookup[r.userId] || empLookup[r.id] || empLookup[r.employeeName] || empLookup[r.userEmail?.toLowerCase()];
          return matchedSt && matchedSt.emp.id === emp.id;
        });

        if (rec) {
          const { workMins } = computeWorkBreak(rec);
          if (!st.dateMap[dk]) {
            st.records.push({ dateKey: dk, ...rec, workMins });
            st.dateMap[dk] = { ...rec, workMins };
            st.totalWorkedMins += workMins;
            
            const statusNorm = (rec.status || '').toLowerCase();
            if (statusNorm === 'late') st.totalLate++;
            else if (statusNorm === 'present') st.totalPresent++;
            else if (statusNorm === 'leave' || statusNorm === 'approved leave') st.totalLeave++;
          }
        } else {
          // Calculate absences for missing working days and OFF DAY for holidays starting from hardware go-live or employee enrollment
          const dayOfWeek = parseISO(dk).getDay();
          const isSunday = dayOfWeek === 0;
          const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(emp, parseISO(dk));
          const isHoliday = !isWorkingDay;

          // Determine employee createdAt enrollment boundary
          let empCreated = parseISO('2026-07-27');
          if (emp.createdAt) {
            try {
              const cd = typeof emp.createdAt === 'string' ? parseISO(emp.createdAt) : emp.createdAt.toDate ? emp.createdAt.toDate() : parseISO('2026-07-27');
              if (cd > empCreated) empCreated = cd;
            } catch {}
          }
          if (emp.joinDate) {
            try {
              const jd = parseISO(emp.joinDate);
              if (jd > empCreated) empCreated = jd;
            } catch {}
          }

          if (parseISO(dk) >= empCreated && parseISO(dk) <= new Date()) {
            if (isHoliday) {
              const holidayRecord = {
                id: `sunday_${dk}_${emp.id}`,
                dateKey: dk,
                date: dk,
                employeeId: emp.employeeId || emp.hikvisionId || emp.id,
                employeeName: emp.name,
                status: isSunday ? 'sunday' : 'holiday',
                workStatus: 'offline',
                checkInTime: null,
                checkOutTime: null,
                workMins: 0,
                breakMins: 0,
                totalMins: 0,
                isSundayHoliday: true
              };
              st.records.push(holidayRecord);
              st.dateMap[dk] = holidayRecord;
            } else {
              const absentRecord = {
                id: `absent_${dk}_${emp.id}`,
                dateKey: dk,
                date: dk,
                employeeId: emp.employeeId || emp.hikvisionId || emp.id,
                employeeName: emp.name,
                status: 'absent',
                workStatus: 'offline',
                checkInTime: null,
                checkOutTime: null,
                workMins: 0,
                breakMins: 0,
                totalMins: 0,
                isSyntheticAbsent: true
              };
              st.records.push(absentRecord);
              st.dateMap[dk] = absentRecord;
              st.totalAbsent++;
            }
          }
        }
      });
    });

    // Sort each employee's daily records descending by dateKey
    Object.values(stats).forEach(st => {
      st.records.sort((a, b) => (b.dateKey || '').localeCompare(a.dateKey || ''));
    });

    return Object.values(stats).filter(s => s.records.length > 0 || !searchQuery);
  }, [recordsMap, employees, startDate, endDate, searchQuery, dateRangeType]);

  // Filtered List
  const filteredList = useMemo(() => {
    let result = employeeStats;
    if (!isAdmin && profile) {
      const myId = (profile.id || profile.uid || '').toLowerCase();
      const myEmpId = (profile.employeeId || '').toLowerCase();
      const myHikId = String(profile.hikvisionId || '').toLowerCase();
      const myEmail = (profile.email || '').toLowerCase();

      result = result.filter(r => {
        const emp = r.emp || {};
        const empId = (emp.id || emp.uid || '').toLowerCase();
        const empCode = (emp.employeeId || '').toLowerCase();
        const empHik = String(emp.hikvisionId || '').toLowerCase();
        const empEmail = (emp.email || '').toLowerCase();

        return (
          (myId && (empId === myId || empCode === myId || empHik === myId)) ||
          (myEmpId && (empId === myEmpId || empCode === myEmpId || empHik === myEmpId)) ||
          (myHikId && (empId === myHikId || empCode === myHikId || empHik === myHikId)) ||
          (myEmail && empEmail === myEmail)
        );
      });
    }

    // Filter to selected employee when in Salary Cycle mode
    if (dateRangeType === 'salary_cycle' && selectedEmployeeId !== 'all') {
      result = result.filter(r => {
        const emp = r.emp || {};
        return emp.id === selectedEmployeeId || emp.uid === selectedEmployeeId || emp.employeeId === selectedEmployeeId;
      });
    }

    if (activeFilter === 'perfect') result = result.filter(r => r.totalLate === 0 && r.totalPresent > 0);
    else if (activeFilter === 'late') result = result.filter(r => r.totalLate > 0);

    if (selectedDept !== 'All') {
      result = result.filter(r => r.emp.department === selectedDept);
    }
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(r => (r.emp.name || '').toLowerCase().includes(q));
    }
    // Sort by name
    return result.sort((a, b) => (a.emp.name || '').localeCompare(b.emp.name || ''));
  }, [employeeStats, activeFilter, searchQuery, selectedDept, isAdmin, profile, user, dateRangeType, selectedEmployeeId]);


  // ── Sync to AMS (ambrits-training-hub) cross-project ──
  const [syncingAms, setSyncingAms] = useState(false);

  const handleSyncToAms = async () => {
    if (uniqueEmployeeList.length === 0) {
      alert('No employees available to sync.');
      return;
    }
    const targetDate = startDate || new Date();
    const year = targetDate.getFullYear();
    const month = targetDate.getMonth() + 1;
    const monthKey = `${year}-${String(month).padStart(2, '0')}`;

    if (!window.confirm(`Sync attendance records for ${uniqueEmployeeList.length} staff to AMS for month ${monthKey}?`)) return;

    setSyncingAms(true);
    try {
      const res = await pushMonthlyAttendanceToAms(uniqueEmployeeList, year, month);
      alert(`AMS Sync Complete for ${monthKey}!\nSynced: ${res.synced}\nSkipped: ${res.skipped}\nErrors: ${res.errors.length}`);
    } catch (err) {
      alert('AMS Sync failed: ' + (err?.message || err));
    } finally {
      setSyncingAms(false);
    }
  };

  // Execute Export to Styled Multi-Tab Executive Excel (.xlsx)
  const handleRunExport = async () => {
    setExporting(true);
    try {
      await exportAttendanceWorkbook({
        employeeStats: filteredList,
        startDate,
        endDate,
        dateRangeType,
        selectedEmployeeId,
      });
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to generate Excel report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="mobile-reports-screen reports-container" data-testid="reports-container" style={{ background: '#F8FAFC', minHeight: '100vh', paddingBottom: 80 }}>
      {/* ── Top Bar ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', background: '#fff', borderBottom: '1px solid #E2E8F0' }}>
        <h1 style={{ fontSize: 22, fontWeight: 800, color: '#0F172A', margin: 0 }}>Analytics Dashboard</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
          {isAdmin && (
            <button
              onClick={handleSyncToAms}
              disabled={syncingAms}
              title="Push monthly attendance summaries to AMS (ambrits-training-hub) cross-project"
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: syncingAms ? '#FEF3C7' : '#ECFDF5',
                color: syncingAms ? '#92400E' : '#065F46',
                border: '1px solid ' + (syncingAms ? '#FDE68A' : '#A7F3D0'),
                borderRadius: 20, padding: '8px 16px', fontSize: 13, fontWeight: 700,
                cursor: syncingAms ? 'wait' : 'pointer', opacity: syncingAms ? 0.7 : 1
              }}>
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/>
              </svg>
              {syncingAms ? 'Syncing to AMS...' : 'Sync to AMS'}
            </button>
          )}
          <button
            onClick={handleRunExport}
            disabled={exporting}
            data-testid="export-excel-btn"
            style={{
              display: 'flex', alignItems: 'center', gap: 6,
              background: '#EFF6FF', color: '#004AAD', border: 'none',
              borderRadius: 20, padding: '8px 16px', fontSize: 14, fontWeight: 700,
              cursor: 'pointer', opacity: exporting ? 0.7 : 1
            }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
              <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
            </svg>
            {exporting ? 'Exporting...' : 'Export .xlsx'}
          </button>
        </div>
      </div>

      <div style={{ padding: '16px' }}>
        {/* ── Date Range Navigator ── */}
        <div style={{ background: '#fff', borderRadius: 16, padding: '12px 16px', boxShadow: '0 2px 8px rgba(0,0,0,0.04)', border: '1px solid #E2E8F0', marginBottom: 16 }}>
          <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 8 }}>
            {[
              { id: 'today', label: 'Today' },
              { id: 'this_week', label: 'This Week' },
              { id: 'this_month', label: 'This Month' },
              { id: 'salary_cycle', label: 'Salary Cycle' },
              { id: 'custom', label: 'Custom' }
            ].map(tab => (
              <button
                key={tab.id}
                data-testid={`date-range-${tab.id}`}
                onClick={() => handleRangeChange(tab.id)}
                style={{
                  padding: '6px 14px', borderRadius: 20, fontSize: 13, fontWeight: 700,
                  border: 'none', background: dateRangeType === tab.id ? '#004AAD' : '#F1F5F9',
                  color: dateRangeType === tab.id ? '#fff' : '#475569', cursor: 'pointer',
                  whiteSpace: 'nowrap'
                }}>
                {tab.label}
              </button>
            ))}
          </div>

          {/* ── Salary Cycle: Employee Selector Bar ── */}
          {dateRangeType === 'salary_cycle' && (
            <div style={{ marginTop: 8, paddingTop: 10, borderTop: '1px dashed #CBD5E1', marginBottom: 8 }}>
              <div style={{ fontSize: 11, fontWeight: 800, color: '#475569', textTransform: 'uppercase', marginBottom: 8, letterSpacing: 0.5, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <span>Select Employee for Salary Cycle:</span>
                {isAdmin && selectedEmployeeId !== 'all' && (
                  <span 
                    style={{ color: '#004AAD', fontSize: 11, fontWeight: 700, cursor: 'pointer', textDecoration: 'underline' }} 
                    onClick={() => handleEmployeeCycleSelect('all')}
                  >
                    View All Employees
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 6 }}>
                {isAdmin && (
                  <button
                    onClick={() => handleEmployeeCycleSelect('all')}
                    style={{
                      padding: '6px 12px', borderRadius: 16, fontSize: 12, fontWeight: 700,
                      border: selectedEmployeeId === 'all' ? '2px solid #004AAD' : '1px solid #E2E8F0',
                      background: selectedEmployeeId === 'all' ? '#004AAD' : '#F8FAFC',
                      color: selectedEmployeeId === 'all' ? '#fff' : '#334155',
                      boxShadow: selectedEmployeeId === 'all' ? '0 2px 6px rgba(0,74,173,0.25)' : 'none',
                      cursor: 'pointer', whiteSpace: 'nowrap'
                    }}>
                    👥 All Employees
                  </button>
                )}
                {uniqueEmployeeList.map(emp => {
                  const isSel = selectedEmployeeId === emp.id || selectedEmployeeId === emp.uid || selectedEmployeeId === emp.employeeId;
                  const sDay = emp.workSchedule?.salaryDay || 10;
                  const cyc = getSalaryCycle(sDay);
                  const cycStr = `${format(cyc.start, 'dd MMM')} - ${format(cyc.end, 'dd MMM')}`;
                  
                  return (
                    <button
                      key={emp.id}
                      onClick={() => handleEmployeeCycleSelect(emp.id)}
                      style={{
                        padding: '6px 12px', borderRadius: 16, fontSize: 12, fontWeight: 700,
                        border: isSel ? '2px solid #004AAD' : '1px solid #E2E8F0',
                        background: isSel ? '#004AAD' : '#FFF',
                        color: isSel ? '#fff' : '#1E293B',
                        boxShadow: isSel ? '0 2px 8px rgba(0,74,173,0.25)' : 'none',
                        cursor: 'pointer', whiteSpace: 'nowrap',
                        display: 'flex', alignItems: 'center', gap: 6,
                        transition: 'all 0.15s ease'
                      }}>
                      <span>👤 {emp.name}</span>
                      <span style={{ 
                        fontSize: 10, fontWeight: 700, 
                        background: isSel ? 'rgba(255,255,255,0.25)' : '#F1F5F9', 
                        color: isSel ? '#fff' : '#64748B',
                        padding: '2px 6px', borderRadius: 10 
                      }}>
                        {cycStr}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginTop: 8 }}>
            <input 
              type="date" 
              name="startDate"
              data-testid="start-date-input"
              value={format(startDate, 'yyyy-MM-dd')} 
              onChange={e => { setStartDate(parseISO(e.target.value)); setDateRangeType('custom'); }}
              style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 14, fontWeight: 700, color: '#0F172A', outline: 'none' }}
            />
            <span style={{ color: '#94A3B8', fontWeight: 800 }}>→</span>
            <input 
              type="date" 
              name="endDate"
              data-testid="end-date-input"
              value={format(endDate, 'yyyy-MM-dd')} 
              onChange={e => { setEndDate(parseISO(e.target.value)); setDateRangeType('custom'); }}
              style={{ flex: 1, padding: 8, borderRadius: 8, border: '1px solid #E2E8F0', fontSize: 14, fontWeight: 700, color: '#0F172A', outline: 'none' }}
            />
          </div>
          <div style={{ textAlign: 'center', marginTop: 12, fontSize: 13, fontWeight: 700, color: '#0369A1' }}>
            Showing: {format(startDate, 'dd-MM-yyyy')} to {format(endDate, 'dd-MM-yyyy')}
            {dateRangeType === 'salary_cycle' && selectedEmployeeId !== 'all' && (
              <span style={{ color: '#004AAD', marginLeft: 6, fontWeight: 800 }}>
                • Salary Cycle ({uniqueEmployeeList.find(e => e.id === selectedEmployeeId || e.uid === selectedEmployeeId || e.employeeId === selectedEmployeeId)?.name || 'Employee'})
              </span>
            )}
          </div>
        </div>

        {/* ── Analytics Overview ── */}
        {!loading && (() => {
          const allRecords = filteredList.flatMap(st => st.records || []);
          const totalPresent = allRecords.filter(r => (r?.status || '').toLowerCase() === 'present').length;
          const totalLate = allRecords.filter(r => (r?.status || '').toLowerCase() === 'late').length;
          const totalAbsent = allRecords.filter(r => (r?.status || '').toLowerCase() === 'absent').length;
          const totalLeave = allRecords.filter(r => (r?.status || '').toLowerCase() === 'approved leave' || (r?.status || '').toLowerCase() === 'leave').length;
          const totalCheckins = totalPresent + totalLate;
          
          const dateKeys = eachDayOfInterval({ start: startDate, end: endDate }).map(d => format(d, 'yyyy-MM-dd'));
          const empCount = filteredList.length || 1;

          const totalWorkedMins = allRecords.reduce((sum, r) => {
            if (!r || !r.checkInTime) return sum;
            try { return sum + (computeWorkBreak(r).workMins || 0); } catch { return sum; }
          }, 0);

          const avgHours = totalCheckins > 0 ? (totalWorkedMins / totalCheckins / 60).toFixed(1) : '0.0';
          const workingDaysCount = totalPresent + totalLate + totalAbsent + totalLeave;
          const attendanceRate = workingDaysCount > 0 ? Math.round((totalCheckins / workingDaysCount) * 100) : 0;



          // Pie chart data
          const pieData = [
            { label: 'Present', value: totalPresent, color: '#22C55E' },
            { label: 'Late', value: totalLate, color: '#F59E0B' },
            { label: 'Absent', value: totalAbsent, color: '#EF4444' },
          ];
          const pieTotal = pieData.reduce((s, d) => s + d.value, 0) || 1;
          let cumAngle = 0;
          const pieSlices = pieData.map(d => {
            const startAngle = cumAngle;
            const sliceAngle = (d.value / pieTotal) * 360;
            cumAngle += sliceAngle;
            return { ...d, startAngle, sliceAngle };
          });

          const polarToCartesian = (cx, cy, r, angleDeg) => {
            const rad = (angleDeg - 90) * Math.PI / 180;
            return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
          };
          const describeArc = (cx, cy, r, start, end) => {
            if (end - start >= 359.99) {
              return `M ${cx} ${cy - r} A ${r} ${r} 0 1 1 ${cx - 0.01} ${cy - r} A ${r} ${r} 0 1 1 ${cx} ${cy - r}`;
            }
            const s = polarToCartesian(cx, cy, r, start);
            const e = polarToCartesian(cx, cy, r, end);
            const large = (end - start) > 180 ? 1 : 0;
            return `M ${s.x} ${s.y} A ${r} ${r} 0 ${large} 1 ${e.x} ${e.y}`;
          };

          // Daily bar chart data
          const dailyData = dateKeys.map(dk => ({
            label: format(new Date(dk + 'T00:00:00'), 'dd'),
            day: format(new Date(dk + 'T00:00:00'), 'EE'),
            count: (recordsMap[dk] || []).length,
            isWeekend: new Date(dk + 'T00:00:00').getDay() === 0 || new Date(dk + 'T00:00:00').getDay() === 6,
          }));
          const maxCount = Math.max(...dailyData.map(d => d.count), 1);

          return (
            <>
              {/* KPI Cards */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10, marginBottom: 16 }}>
                <div 
                  onClick={() => openBreakdownModal(null, 'present')}
                  style={{ background: '#fff', borderRadius: 14, padding: '14px 10px', textAlign: 'center', border: '1px solid #DCFCE7', boxShadow: '0 2px 8px rgba(22,163,74,0.08)', cursor: 'pointer', transition: 'all 0.2s' }}
                >
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#16A34A' }}>{totalPresent}</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.5 }}>PRESENT</div>
                </div>
                <div 
                  onClick={() => openBreakdownModal(null, 'late')}
                  style={{ background: '#fff', borderRadius: 14, padding: '14px 10px', textAlign: 'center', border: '1px solid #FEF3C7', boxShadow: '0 2px 8px rgba(217,119,6,0.08)', cursor: 'pointer', transition: 'all 0.2s' }}
                >
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#D97706' }}>{totalLate}</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.5 }}>LATE</div>
                </div>
                <div 
                  onClick={() => openBreakdownModal(null, 'absent')}
                  style={{ background: '#fff', borderRadius: 14, padding: '14px 10px', textAlign: 'center', border: '1px solid #FEE2E2', boxShadow: '0 2px 8px rgba(220,38,38,0.08)', cursor: 'pointer', transition: 'all 0.2s' }}
                >
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#DC2626' }}>{totalAbsent}</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.5 }}>ABSENT</div>
                </div>
                <div style={{ background: '#fff', borderRadius: 14, padding: '14px 10px', textAlign: 'center', border: '1px solid #E2E8F0', boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                  <div style={{ fontSize: 22, fontWeight: 800, color: '#0369A1' }}>{avgHours}h</div>
                  <div style={{ fontSize: 10, fontWeight: 800, color: '#94A3B8', letterSpacing: 0.5 }}>AVG HRS</div>
                </div>
              </div>

              {/* Pie Chart + Legend */}
              <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E2E8F0', padding: '20px 16px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                <div style={{ fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 16, letterSpacing: 0.5 }}>ATTENDANCE BREAKDOWN</div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 24 }}>
                  <div style={{ position: 'relative', width: 140, height: 140 }}>
                    <svg viewBox="0 0 100 100" width="140" height="140">
                      {pieSlices.map((slice, i) => (
                        slice.value > 0 && (
                          <path
                            key={i}
                            d={describeArc(50, 50, 38, slice.startAngle, slice.startAngle + slice.sliceAngle)}
                            fill="none"
                            stroke={slice.color}
                            strokeWidth="18"
                            strokeLinecap="round"
                          />
                        )
                      ))}
                      {totalCheckins === 0 && totalAbsent === 0 && (
                        <circle cx="50" cy="50" r="38" fill="none" stroke="#E2E8F0" strokeWidth="18" />
                      )}
                    </svg>
                    <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%, -50%)', textAlign: 'center' }}>
                      <div style={{ fontSize: 22, fontWeight: 800, color: '#0F172A' }}>{attendanceRate}%</div>
                      <div style={{ fontSize: 9, fontWeight: 700, color: '#94A3B8' }}>RATE</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                    {pieData.map((d, i) => (
                      <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <div style={{ width: 12, height: 12, borderRadius: 4, background: d.color, flexShrink: 0 }} />
                        <div>
                          <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{d.value}</div>
                          <div style={{ fontSize: 10, fontWeight: 600, color: '#94A3B8' }}>{d.label}</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Daily Attendance Bar Chart */}
              {dateKeys.length > 1 && (
                <div style={{ background: '#fff', borderRadius: 16, border: '1px solid #E2E8F0', padding: '20px 16px', marginBottom: 16, boxShadow: '0 2px 8px rgba(0,0,0,0.03)' }}>
                  <div style={{ fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 16, letterSpacing: 0.5 }}>DAILY CHECKINS</div>
                  <div style={{ display: 'flex', alignItems: 'flex-end', gap: 4, height: 130, overflowX: 'auto', paddingBottom: 4 }}>
                    {dailyData.map((d, i) => {
                      const barH = Math.max(6, (d.count / maxCount) * 100);
                      return (
                        <div key={i} style={{ flex: '1 0 28px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
                          <div style={{ fontSize: 10, fontWeight: 700, color: d.count > 0 ? '#0F172A' : '#CBD5E1' }}>{d.count > 0 ? d.count : ''}</div>
                          <div style={{ width: '100%', maxWidth: 24, height: 90, background: '#F1F5F9', borderRadius: 6, position: 'relative', overflow: 'hidden' }}>
                            <div style={{
                              position: 'absolute', bottom: 0, left: 0, right: 0,
                              height: `${barH}%`,
                              background: d.isWeekend ? '#CBD5E1' : d.count >= empCount * 0.8 ? '#22C55E' : d.count >= empCount * 0.5 ? '#F59E0B' : '#3B82F6',
                              borderRadius: 6, transition: 'height 0.5s ease-out',
                            }} />
                          </div>
                          <div style={{ fontSize: 9, fontWeight: 700, color: d.isWeekend ? '#CBD5E1' : '#64748B' }}>{d.day}</div>
                          <div style={{ fontSize: 8, fontWeight: 600, color: '#94A3B8' }}>{d.label}</div>
                        </div>
                      );
                    })}
                  </div>
                  <div style={{ display: 'flex', gap: 16, justifyContent: 'center', marginTop: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 600, color: '#64748B' }}>
                      <div style={{ width: 8, height: 8, borderRadius: 2, background: '#22C55E' }} /> ≥80%
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 600, color: '#64748B' }}>
                      <div style={{ width: 8, height: 8, borderRadius: 2, background: '#F59E0B' }} /> ≥50%
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 10, fontWeight: 600, color: '#64748B' }}>
                      <div style={{ width: 8, height: 8, borderRadius: 2, background: '#3B82F6' }} /> &lt;50%
                    </div>
                  </div>
                </div>
              )}
            </>
          );
        })()}



        {/* ── Search, Department, and Filter Chips (Admin Only) ── */}
        {isAdmin && (
          <>
            <div style={{ background: '#fff', borderRadius: 16, padding: '16px', border: '1px solid #E2E8F0', marginBottom: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <input
                  type="text"
                  name="search"
                  data-testid="search-input"
                  placeholder="Search employees..."
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  style={{ flex: 1, minWidth: 180, padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14, outline: 'none' }}
                />
                <select
                  name="department"
                  data-testid="department-select"
                  value={selectedDept}
                  onChange={e => setSelectedDept(e.target.value)}
                  style={{ padding: '8px 12px', borderRadius: 8, border: '1px solid #CBD5E1', fontSize: 14, outline: 'none', background: '#fff' }}
                >
                  {availableDepts.map(d => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {[
                  { id: 'all', label: 'All' },
                  { id: 'perfect', label: 'Perfect' },
                  { id: 'late', label: 'Late' }
                ].map(filter => (
                  <button
                    key={filter.id}
                    data-testid={`filter-chip-${filter.id}`}
                    onClick={() => setActiveFilter(filter.id)}
                    style={{
                      padding: '4px 12px', borderRadius: 16, fontSize: 12, fontWeight: 700,
                      border: 'none', background: activeFilter === filter.id ? '#0F172A' : '#F1F5F9',
                      color: activeFilter === filter.id ? '#fff' : '#64748B', cursor: 'pointer'
                    }}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </div>

            {/* ── Employee Analytics Count ── */}
            <div style={{ fontSize: 14, fontWeight: 700, color: '#475569', marginBottom: 12 }}>
              {filteredList.length} Employee{filteredList.length !== 1 ? 's' : ''} in view
            </div>
          </>
        )}

        {loading ? (
          <div style={{ textAlign: 'center', padding: 40, color: '#94A3B8' }}>Loading analytics...</div>
        ) : !isAdmin ? null : filteredList.length === 0 ? null : (



          filteredList.map((st, idx) => {
            const isExpanded = expandedId === st.emp.id;
            const avgMins = st.records.length ? Math.round(st.totalWorkedMins / st.records.length) : 0;
            const daysArr = eachDayOfInterval({ start: startDate, end: endDate });

            // Max minutes for bar chart scaling (e.g., 10 hours = 600 mins)
            const maxMins = 600; 

            return (
              <div key={st.emp.id} className="employee-row" data-testid="employee-row" style={{ background: '#fff', borderRadius: 16, border: '1px solid #E2E8F0', marginBottom: 16, overflow: 'hidden', boxShadow: isExpanded ? '0 8px 24px rgba(0,0,0,0.06)' : '0 2px 6px rgba(0,0,0,0.02)', transition: 'all 0.3s' }}>
                {/* ── Card Header (Click to expand) ── */}
                <div className="expand-btn" data-testid="expand-btn" onClick={() => setExpandedId(isExpanded ? null : st.emp.id)} style={{ padding: '16px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ width: 40, height: 40, borderRadius: '50%', background: '#F1F5F9', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 800, color: '#004AAD' }}>
                      {st.emp.name?.charAt(0)?.toUpperCase() || '?'}
                    </div>
                    <div>
                      <div style={{ fontSize: 16, fontWeight: 800, color: '#0F172A' }}>{st.emp.name || 'Employee'}</div>
                      <div style={{ fontSize: 12, fontWeight: 600, color: '#64748B' }}>{st.emp.department || 'General'} • ID: {st.emp.employeeId || st.emp.id.slice(0,6)}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{ textAlign: 'right' }}>
                      <div style={{ fontSize: 11, fontWeight: 800, color: '#16A34A' }}>{st.totalPresent} <span style={{ color: '#94A3B8' }}>P</span></div>
                      <div 
                        onClick={(e) => { e.stopPropagation(); openBreakdownModal(st, 'late'); }}
                        style={{ fontSize: 11, fontWeight: 800, color: '#D97706', cursor: 'pointer' }}
                        title="Click to view late details"
                      >
                        {st.totalLate} <span style={{ color: '#94A3B8' }}>L</span>
                      </div>
                    </div>
                    <div style={{ width: 28, height: 28, borderRadius: 14, background: isExpanded ? '#0F172A' : '#F1F5F9', color: isExpanded ? '#fff' : '#64748B', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, transition: 'all 0.2s' }}>
                      {isExpanded ? '−' : '+'}
                    </div>
                  </div>
                </div>

                {/* ── Expanded Dashboard Area ── */}
                {isExpanded && (
                  <div className="expanded-content" data-testid="expanded-content" style={{ padding: '0 16px 20px', borderTop: '1px dashed #E2E8F0', background: '#FAFAF9' }}>
                    {/* Metrics Bar */}
                    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8, margin: '16px 0' }}>
                      <div style={{ background: '#fff', borderRadius: 12, padding: '10px 6px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#15803D' }}>{st.totalPresent}</div>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#94A3B8' }}>PRESENT</div>
                      </div>
                      <div 
                        onClick={(e) => { e.stopPropagation(); openBreakdownModal(st, 'late'); }}
                        style={{ background: '#fff', borderRadius: 12, padding: '10px 6px', textAlign: 'center', border: '1px solid #FEF3C7', cursor: 'pointer', transition: 'all 0.2s' }}
                        title="Click to view late details"
                      >
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#B45309' }}>{st.totalLate}</div>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#94A3B8' }}>LATE</div>
                      </div>
                      <div 
                        onClick={(e) => { e.stopPropagation(); openBreakdownModal(st, 'absent'); }}
                        style={{ background: '#fff', borderRadius: 12, padding: '10px 6px', textAlign: 'center', border: '1px solid #FEE2E2', cursor: 'pointer', transition: 'all 0.2s' }}
                        title="Click to view absent details"
                      >
                        <div style={{ fontSize: 16, fontWeight: 800, color: '#B91C1C' }}>{st.totalAbsent}</div>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#94A3B8' }}>ABSENT</div>
                      </div>
                      <div style={{ background: '#fff', borderRadius: 12, padding: '10px 6px', textAlign: 'center', border: '1px solid #E2E8F0' }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#0369A1' }}>{fmtMins(avgMins)}</div>
                        <div style={{ fontSize: 9, fontWeight: 800, color: '#94A3B8' }}>AVG/DAY</div>
                      </div>
                    </div>

                    {/* Chart Area */}
                    <div style={{ background: '#fff', borderRadius: 12, padding: '16px', border: '1px solid #E2E8F0', marginBottom: 16 }}>
                      <div style={{ fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 16 }}>HOURS WORKED</div>
                      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 120, overflowX: 'auto', paddingBottom: 4 }}>
                        {daysArr.map(d => {
                          const dk = format(d, 'yyyy-MM-dd');
                          const rec = st.dateMap[dk];
                          const mins = rec ? rec.workMins : 0;
                          const heightPct = Math.min(100, Math.max(5, (mins / maxMins) * 100)); // min 5% for visibility
                          const isWeekend = d.getDay() === 0 || d.getDay() === 6;
                          return (
                            <div key={dk} style={{ flex: '1 0 32px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                              <div style={{ fontSize: 10, fontWeight: 700, color: '#94A3B8' }}>{mins > 0 ? (mins/60).toFixed(1) : ''}</div>
                              <div style={{ width: '100%', maxWidth: 28, height: 80, background: '#F1F5F9', borderRadius: 6, position: 'relative', overflow: 'hidden' }}>
                                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: `${heightPct}%`, background: rec?.status === 'late' ? '#FBBF24' : '#3B82F6', borderRadius: 6, transition: 'height 0.5s ease-out' }} />
                              </div>
                              <div style={{ fontSize: 10, fontWeight: 800, color: isWeekend ? '#CBD5E1' : '#64748B' }}>{format(d, 'EE')}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* Daily Logs Table */}
                    <div className="daily-breakdown" data-testid="daily-breakdown" style={{ background: '#fff', borderRadius: 12, border: '1px solid #E2E8F0', overflow: 'hidden' }}>
                      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', padding: '12px 16px', background: '#F8FAFC', borderBottom: '1px solid #E2E8F0', fontSize: 11, fontWeight: 800, color: '#64748B' }}>
                        <div>DATE</div>
                        <div style={{ textAlign: 'center' }}>IN</div>
                        <div style={{ textAlign: 'center' }}>OUT</div>
                        <div style={{ textAlign: 'center' }}>ACTION</div>
                      </div>
                      {daysArr.map(d => {
                        const dk = format(d, 'yyyy-MM-dd');
                        const rec = st.dateMap[dk];
                        const toDate = t => t?.toDate ? t.toDate() : (t ? new Date(t) : null);
                        const cIn = rec ? toDate(rec.checkInTime) : null;
                        const cOut = rec ? toDate(rec.checkOutTime) : null;
                        
                        return (
                          <div key={dk} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', padding: '12px 16px', borderBottom: '1px solid #F1F5F9', alignItems: 'center' }}>
                            <div>
                              <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A', display: 'flex', alignItems: 'center', gap: 6 }}>
                                {format(d, 'dd-MM-yyyy')}
                                {rec?.autoCheckedOut && (
                                  <span style={{ fontSize: 10, background: '#FEF3C7', color: '#B45309', padding: '2px 6px', borderRadius: 6, fontWeight: 800 }}>
                                    AUTO OUT
                                  </span>
                                )}
                              </div>
                              <div style={{ fontSize: 11, fontWeight: 600, color: rec?.status === 'late' ? '#D97706' : rec?.status === 'present' ? '#16A34A' : '#94A3B8' }}>
                                {rec ? (
                                  rec.status === 'late' ? (
                                    (() => {
                                      const lateInfo = getRecordLateInfo(rec, st.emp?.workSchedule);
                                      return `LATE ${lateInfo.lateMins > 0 ? `(+${fmtMins(lateInfo.lateMins)})` : ''}`;
                                    })()
                                  ) : (rec.status || 'present').toUpperCase()
                                ) : 'NO LOG'}
                              </div>
                            </div>
                            <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, color: '#16A34A' }}>
                              {cIn ? format(cIn, 'hh:mm a') : '—'}
                            </div>
                            <div style={{ textAlign: 'center', fontSize: 13, fontWeight: 700, color: '#0F172A' }}>
                              {cOut ? format(cOut, 'hh:mm a') : (cIn ? 'Still In' : '—')}
                            </div>
                            <div style={{ textAlign: 'center' }}>
                              {rec && isAdmin ? (
                                <button
                                  onClick={() => setEditingRecordInfo({ record: { ...rec, employeeName: st.emp.name }, dateKey: dk })}
                                  style={{
                                    padding: '4px 10px', borderRadius: 8, border: '1px solid #CBD5E1',
                                    background: '#F8FAFC', color: '#004AAD', fontSize: 11, fontWeight: 800,
                                    cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 4
                                  }}>
                                  ✏️ Edit
                                </button>
                              ) : (
                                <span style={{ fontSize: 11, color: '#CBD5E1' }}>—</span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>

      {/* Edit Attendance Time Modal (Admin Only) */}
      {isAdmin && editingRecordInfo && (

        <EditAttendanceTimeModal
          record={editingRecordInfo.record}
          dateKey={editingRecordInfo.dateKey}
          onClose={() => setEditingRecordInfo(null)}
          onSuccess={() => {
            // Trigger refresh
            setDateRangeType(t => t);
          }}
        />
      )}
      {/* ── Breakdown Modal (Late / Absent Detailed View) ── */}
      {breakdownModal && (
        <div 
          className="modal-overlay modal-center" 
          onClick={() => setBreakdownModal(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16
          }}
        >
          <div 
            className="modal-sheet" 
            onClick={e => e.stopPropagation()} 
            style={{
              background: '#FFF', borderRadius: 24, padding: 24, maxWidth: 540, width: '100%',
              maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, borderBottom: '1px solid #F1F5F9', paddingBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ 
                    padding: '4px 10px', borderRadius: 8, fontSize: 12, fontWeight: 800, 
                    background: breakdownModal.type === 'late' ? '#FEF3C7' : breakdownModal.type === 'present' ? '#ECFDF5' : breakdownModal.type === 'leave' ? '#EFF6FF' : '#FEE2E2',
                    color: breakdownModal.type === 'late' ? '#B45309' : breakdownModal.type === 'present' ? '#059669' : breakdownModal.type === 'leave' ? '#004AAD' : '#B91C1C'
                  }}>
                    {breakdownModal.type === 'late' ? '⏰ LATE ARRIVALS' : breakdownModal.type === 'present' ? '✅ PRESENT DAYS' : breakdownModal.type === 'leave' ? '🏖️ LEAVES' : '❌ ABSENCES'}
                  </span>
                  <span>{breakdownModal.empName}</span>
                </h3>
                <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0 0' }}>
                  Found {breakdownModal.items.length} {breakdownModal.type === 'late' ? 'late check-in' : breakdownModal.type === 'present' ? 'attended' : breakdownModal.type === 'leave' ? 'leave' : 'absent'} {breakdownModal.items.length === 1 ? 'day' : 'days'}
                </p>
              </div>
              <button 
                onClick={() => setBreakdownModal(null)}
                style={{ background: '#F1F5F9', border: 'none', width: 32, height: 32, borderRadius: 16, fontSize: 16, color: '#64748B', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>

            {/* List of Breakdown Items */}
            <div style={{ overflowY: 'auto', flex: 1, paddingRight: 4, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {breakdownModal.items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 0', color: '#94A3B8', fontSize: 14 }}>
                  No {breakdownModal.type} records found for this period.
                </div>
              ) : (
                breakdownModal.items.map((item, idx) => {
                  const inD = toDateSafe(item.checkInTime);
                  const outD = toDateSafe(item.checkOutTime);
                  const checkIn = inD ? format(inD, 'hh:mm a') : '—';
                  const checkOut = outD ? format(outD, 'hh:mm a') : (inD ? 'Active / Open' : '—');
                  const isItemLate = item.status === 'late' || (item.lateMins && item.lateMins > 0);
                  
                  return (
                    <div 
                      key={idx} 
                      style={{ 
                        background: '#FAFAF9', borderRadius: 14, padding: '14px 16px', 
                        border: '1px solid #E7E5E4', display: 'flex', flexDirection: 'column', gap: 8 
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#1C1917' }}>
                          📅 {item.dateKey || item.date} {item.empName ? `• ${item.empName}` : ''}
                        </div>
                        {breakdownModal.type === 'late' ? (
                          <div style={{ background: '#FFFBEB', color: '#D97706', border: '1px solid #FCD34D', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 }}>
                            {item.lateMins > 0 ? `${fmtMins(item.lateMins)} late` : 'Late'}
                          </div>
                        ) : breakdownModal.type === 'present' ? (
                          <div style={{ 
                            background: isItemLate ? '#FFFBEB' : '#ECFDF5', 
                            color: isItemLate ? '#D97706' : '#059669', 
                            border: `1px solid ${isItemLate ? '#FCD34D' : '#6EE7B7'}`, 
                            padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 
                          }}>
                            {isItemLate ? `Present (Late ${item.lateMins > 0 ? `+${fmtMins(item.lateMins)}` : ''})` : 'Present (On Time)'}
                          </div>
                        ) : breakdownModal.type === 'leave' ? (
                          <div style={{ background: '#EFF6FF', color: '#004AAD', border: '1px solid #93C5FD', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 }}>
                            Approved Leave
                          </div>
                        ) : (
                          <div style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FCA5A5', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 }}>
                            Full Day Absent
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, background: '#FFF', padding: 10, borderRadius: 10, border: '1px solid #F5F5F4', fontSize: 12 }}>
                        <div>
                          <span style={{ color: '#A8A29E', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Check In</span>
                          <strong style={{ color: inD ? '#059669' : '#A8A29E' }}>{checkIn}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#A8A29E', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Check Out</span>
                          <strong style={{ color: outD ? '#0284C7' : '#A8A29E' }}>{checkOut}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#A8A29E', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Shift Bounds</span>
                          <strong style={{ color: '#57534E' }}>{item.shiftBounds || '09:00 - 18:00'}</strong>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

