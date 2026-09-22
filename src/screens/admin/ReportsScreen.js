/**
 * ReportsScreen — Mobile Administrative Analytics & Attendance Reports Screen
 * Fully ported with 100% parity from Web ReportsScreen.jsx:
 *   - Quick Date Filter Pills: Today, This Week, This Month, Salary Cycle, Custom Range
 *   - Salary Cycle Employee Selector (Habiba 10th, Hannan 18th, Sabita 6th, etc.)
 *   - 4 Top KPI Cards (Present, Late, Absent, Avg Hours) with clickable breakdown modals
 *   - Attendance Rate % Overview Card
 *   - Search and Department Filter
 *   - Expandable Employee Cards with Mini KPIs, Hours Worked Bar Chart, and Daily Logs Table
 *   - Edit Attendance Time Modal on every daily log row (with CCTV note)
 *   - 1-Page Consolidated Excel .xlsx export with native share dialog
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  TextInput, Modal, ActivityIndicator, Alert, Dimensions,
  RefreshControl, Platform
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  format, subDays, addDays, startOfWeek, endOfWeek,
  startOfMonth, endOfMonth, eachDayOfInterval, isSameDay,
  startOfDay, endOfDay, parseISO
} from 'date-fns';

import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import { exportAttendanceWorkbook } from '../../utils/attendanceExcelExport';
import EditAttendanceTimeModal from '../../components/admin/EditAttendanceTimeModal';
import { COLORS, COLLECTIONS, HARDWARE_START_DATE } from '../../utils/constants';
import { formatTime, formatDate, getInitials } from '../../utils/helpers';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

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

function fmtMins(mins) {
  if (!mins || mins <= 0) return '0m';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  if (h > 0 && m > 0) return `${h}h ${m}m`;
  if (h > 0) return `${h}h`;
  return `${m}m`;
}

function getSalaryCycle(salaryDay, refDate = new Date()) {
  const day = salaryDay || 10;
  const ref = refDate;
  let start = new Date(ref.getFullYear(), ref.getMonth() - 1, day);
  const cutoff = new Date(HARDWARE_START_DATE + 'T00:00:00');
  if (start < cutoff) start = cutoff; // Attendance before 27/07 is invalid
  const end = new Date(ref.getFullYear(), ref.getMonth(), day - 1);
  end.setHours(23, 59, 59, 999);
  return { start, end };
}

function computeWorkBreak(record) {
  if (!record) return { workMins: 0, breakMins: 0, totalMins: 0 };
  const inD = toDate(record.checkInTime);
  const outD = toDate(record.checkOutTime);
  if (!inD) return { workMins: 0, breakMins: 0, totalMins: 0 };

  // A missing checkout only legitimately means "still running" for TODAY's
  // record. On an earlier date it's a forgotten punch — falling back to
  // "now" credited whole days of phantom worked time (and overtime on top)
  // until the punch got corrected.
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

export default function ReportsScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, profile, isAdmin } = useAuth();

  const [dateRangeType, setDateRangeType] = useState('this_week'); // 'today', 'this_week', 'this_month', 'salary_cycle', 'custom'
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('all');

  const [startDate, setStartDate] = useState(() => startOfWeek(new Date(), { weekStartsOn: 1 }));
  const [endDate, setEndDate]     = useState(() => endOfWeek(new Date(), { weekStartsOn: 1 }));
  
  const [loading, setLoading]         = useState(false);
  const [refreshing, setRefreshing]   = useState(false);
  const [employees, setEmployees]     = useState({});
  const [recordsMap, setRecordsMap]   = useState({}); // { 'yyyy-MM-dd': [records] }
  
  const [activeFilter, setActiveFilter] = useState('all'); // 'all' | 'perfect' | 'late' | 'absent'
  const [searchQuery, setSearchQuery]   = useState('');
  const [selectedDept, setSelectedDept] = useState('All');
  const [expandedId, setExpandedId]     = useState(null);

  const [exporting, setExporting]       = useState(false);
  const [editingRecordInfo, setEditingRecordInfo] = useState(null); // { record, dateKey }
  const [breakdownModal, setBreakdownModal] = useState(null); // { title, empName, type, items }
  const [cyclePickerVisible, setCyclePickerVisible] = useState(false);

  // Load employee profiles (Realtime subscription with 0ms cache)
  useEffect(() => {
    const unsub = firestore().collection(COLLECTIONS.USERS).onSnapshot((snap) => {
      if (snap) {
        const map = {};
        snap.forEach((d) => { map[d.id] = { id: d.id, ...d.data() }; });
        setEmployees(map);
      }
    }, () => {});
    return () => unsub && unsub();
  }, []);

  const employeeSourceList = useMemo(() => {
    const list = Object.values(employees);
    if (list.length > 0) return list;
    return profile ? [profile] : [];
  }, [employees, profile]);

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

  const availableDepts = useMemo(() => {
    const set = new Set(['All']);
    uniqueEmployeeList.forEach(e => {
      if (e.department) set.add(e.department);
    });
    return Array.from(set);
  }, [uniqueEmployeeList]);

  const handleRangeChange = (type) => {
    setDateRangeType(type);
    const now = new Date();
    const cutoff = new Date(HARDWARE_START_DATE + 'T00:00:00');
    if (type === 'today') {
      setStartDate(startOfDay(now));
      setEndDate(endOfDay(now));
    } else if (type === 'this_week') {
      let st = startOfWeek(now, { weekStartsOn: 1 });
      if (st < cutoff) st = cutoff;
      setStartDate(st);
      setEndDate(endOfDay(now));
    } else if (type === 'this_month') {
      let st = startOfMonth(now);
      if (st < cutoff) st = cutoff;
      setStartDate(st);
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
      let st = subDays(now, 35);
      if (st < cutoff) st = cutoff;
      setStartDate(st);
      setEndDate(endOfDay(now));
    }
  };

  const handleEmployeeCycleSelect = (empId) => {
    setSelectedEmployeeId(empId);
    setCyclePickerVisible(false);
    const cutoff = new Date(HARDWARE_START_DATE + 'T00:00:00');
    if (empId === 'all') {
      const now = new Date();
      let st = subDays(now, 35);
      if (st < cutoff) st = cutoff;
      setStartDate(st);
      setEndDate(endOfDay(now));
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

  // Fetch Attendance Records (Cache-first 0ms instant display)
  const fetchRecords = async (isManualRefresh = false) => {
    const startStr = format(startDate, 'yyyy-MM-dd');
    const endStr   = format(endDate, 'yyyy-MM-dd');

    const cached = AttendanceService.getCachedRecordsForDateRange(startStr, endStr);
    if (cached && Object.keys(cached).length > 0) {
      setRecordsMap(cached);
      if (!isManualRefresh) setLoading(false);
    } else {
      setLoading(true);
    }

    try {
      const rangeMap = await AttendanceService.getRecordsForDateRange(startStr, endStr);
      setRecordsMap(rangeMap || {});
    } catch (err) {
      console.warn('Failed to load attendance records:', err);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  useEffect(() => {
    fetchRecords(false);
  }, [startDate, endDate]);

  const onRefresh = () => {
    setRefreshing(true);
    fetchRecords(true);
  };

  // Late evaluation helper (strictly accounts for per-employee shift start and grace minutes)
  const getRecordLateInfo = (rec, empSchedule) => {
    if (!rec || !rec.checkInTime) return { lateMins: 0, shiftLabel: '09:00 - 18:00', isLate: false };

    const checkInDate = toDate(rec.checkInTime);
    if (!checkInDate) return { lateMins: 0, shiftLabel: '09:00 - 18:00', isLate: false };

    const dayName = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'][checkInDate.getDay()];
    let startHour = 9, startMinute = 0, endHour = 18, endMinute = 0;
    const weekly = empSchedule?.weeklySchedule || {};
    const dayConfig = weekly[dayName];
    const graceM = empSchedule?.lateGraceMinutes !== undefined ? Number(empSchedule.lateGraceMinutes) : 15;

    if (empSchedule?.useCustomSchedule && dayConfig && !dayConfig.isOff) {
      startHour = Number(dayConfig.startHour ?? 9);
      startMinute = Number(dayConfig.startMinute ?? 0);
      endHour = Number(dayConfig.endHour ?? 18);
      endMinute = Number(dayConfig.endMinute ?? 0);
    } else if (empSchedule?.useCustomSchedule && empSchedule.startHour !== undefined) {
      startHour = Number(empSchedule.startHour);
      startMinute = Number(empSchedule.startMinute ?? 0);
      endHour = Number(empSchedule.endHour ?? 18);
      endMinute = Number(empSchedule.endMinute ?? 0);
    }

    const shiftStartMins = startHour * 60 + startMinute;
    const checkInMins = checkInDate.getHours() * 60 + checkInDate.getMinutes();
    const diff = checkInMins - shiftStartMins;
    const isLate = (diff > graceM) || (rec.status || '').toLowerCase() === 'late';
    const lateMins = isLate ? Math.max(1, diff) : 0;

    const pad = (n) => String(n).padStart(2, '0');
    const shiftLabel = `${pad(startHour)}:${pad(startMinute)} - ${pad(endHour)}:${pad(endMinute)}`;

    return { lateMins, shiftLabel, isLate };
  };

  // Aggregated stats per employee (strictly clamped to HARDWARE_START_DATE 2026-07-27)
  const employeeStats = useMemo(() => {
    const cutoff = new Date(HARDWARE_START_DATE + 'T00:00:00');
    const todayKey = format(new Date(), 'yyyy-MM-dd');

    return uniqueEmployeeList.map(emp => {
      const empId = emp.id;
      const empEmployeeId = emp.employeeId;
      const empHikId = emp.hikvisionId;

      let empStart = startDate;
      let empEnd = endDate;

      if (dateRangeType === 'salary_cycle' && selectedEmployeeId === 'all') {
        const salaryDay = emp.workSchedule?.salaryDay || 10;
        const cycle = getSalaryCycle(salaryDay);
        empStart = cycle.start;
        empEnd = cycle.end;
      }

      if (empStart < cutoff) empStart = cutoff;

      let daysArr = [];
      try {
        daysArr = eachDayOfInterval({ start: empStart, end: empEnd });
      } catch {
        daysArr = [empStart];
      }

      const empRecords = [];
      const dateMap = {};

      daysArr.forEach(d => {
        const dk = format(d, 'yyyy-MM-dd');
        const dayList = recordsMap[dk] || [];
        
        let match = dayList.find(r => 
          r.userId === empId || 
          r.employeeId === empId || 
          (empEmployeeId && r.employeeId === empEmployeeId) ||
          (empHikId && r.hikvisionId === empHikId)
        );

        if (match) {
          const { workMins, breakMins } = computeWorkBreak(match);
          const fullRec = { ...match, workMins, breakMins, dateKey: dk };
          empRecords.push(fullRec);
          dateMap[dk] = fullRec;
        } else {
          const isWorkingDay = SettingsService.isEmployeeWorkingOnDate(emp, d);
          const isFuture = dk > todayKey;
          dateMap[dk] = {
            id: `absent_${dk}_${empId}`,
            dateKey: dk,
            date: dk,
            status: !isWorkingDay ? 'off_day' : (isFuture ? 'scheduled' : 'absent'),
            workMins: 0,
            breakMins: 0,
            checkInTime: null,
            checkOutTime: null,
          };
        }
      });

      const presentRecs = empRecords.filter(r => (r.status || '').toLowerCase() === 'present');
      const lateRecs = empRecords.filter(r => (r.status || '').toLowerCase() === 'late');
      const absentCount = daysArr.filter(d => {
        const dk = format(d, 'yyyy-MM-dd');
        const rec = dateMap[dk];
        return rec && rec.status === 'absent' && SettingsService.isEmployeeWorkingOnDate(emp, d) && dk <= todayKey;
      }).length;

      const totalWorkedMins = empRecords.reduce((sum, r) => sum + (r.workMins || 0), 0);

      return {
        emp,
        records: empRecords,
        dateMap,
        totalPresent: presentRecs.length,
        totalLate: lateRecs.length,
        totalAbsent: absentCount,
        totalWorkedMins,
      };
    });
  }, [uniqueEmployeeList, recordsMap, startDate, endDate, dateRangeType, selectedEmployeeId]);

  // Filtered List (filters by selectedEmployeeId if specified)
  const filteredList = useMemo(() => {
    return employeeStats.filter(st => {
      if (selectedEmployeeId !== 'all') {
        const isMatch = st.emp.id === selectedEmployeeId || 
                        st.emp.employeeId === selectedEmployeeId || 
                        st.emp.uid === selectedEmployeeId;
        if (!isMatch) return false;
      }
      if (selectedDept !== 'All' && st.emp.department !== selectedDept) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const n = (st.emp.name || '').toLowerCase();
        const id = (st.emp.employeeId || '').toLowerCase();
        if (!n.includes(q) && !id.includes(q)) return false;
      }
      if (activeFilter === 'perfect') return st.totalLate === 0 && st.totalPresent > 0;
      if (activeFilter === 'late') return st.totalLate > 0;
      if (activeFilter === 'absent') return st.totalAbsent > 0;
      return true;
    });
  }, [employeeStats, selectedEmployeeId, selectedDept, searchQuery, activeFilter]);

  // KPI Overview Metrics
  const overviewMetrics = useMemo(() => {
    const allRecords = filteredList.flatMap(st => st.records || []);
    const totalPresent = allRecords.filter(r => (r?.status || '').toLowerCase() === 'present').length;
    const totalLate = allRecords.filter(r => (r?.status || '').toLowerCase() === 'late').length;
    const totalAbsent = filteredList.reduce((sum, st) => sum + st.totalAbsent, 0);
    const totalCheckins = totalPresent + totalLate;

    const totalWorkedMins = allRecords.reduce((sum, r) => sum + (r.workMins || 0), 0);
    const avgHours = totalCheckins > 0 ? (totalWorkedMins / totalCheckins / 60).toFixed(1) : '0.0';
    const totalWorkingDays = totalCheckins + totalAbsent;
    const attendanceRate = totalWorkingDays > 0 ? Math.round((totalCheckins / totalWorkingDays) * 100) : 0;

    return { totalPresent, totalLate, totalAbsent, totalCheckins, avgHours, attendanceRate };
  }, [filteredList]);

  // Open Modal Breakdown
  const openBreakdownModal = (st, type) => {
    let items = [];
    const empName = st?.emp?.name || 'All Filtered Employees';
    const daysArr = eachDayOfInterval({ start: startDate, end: endDate });

    if (st && st.dateMap) {
      if (type === 'absent') {
        daysArr.forEach(d => {
          const dk = format(d, 'yyyy-MM-dd');
          const rec = st.dateMap[dk];
          if (rec && rec.status === 'absent' && SettingsService.isEmployeeWorkingOnDate(st.emp, d)) {
            items.push({
              dateKey: dk,
              empName: st.emp?.name,
              checkInTime: null,
              checkOutTime: null,
              lateMins: 0,
              shiftBounds: 'Scheduled Working Day'
            });
          }
        });
      } else {
        items = (st.records || []).filter(r => (r?.status || '').toLowerCase() === type).map(r => {
          const { lateMins, shiftLabel } = getRecordLateInfo(r, st.emp?.workSchedule);
          return {
            dateKey: r.dateKey || r.date,
            empName: st.emp?.name,
            checkInTime: r.checkInTime,
            checkOutTime: r.checkOutTime,
            lateMins,
            shiftBounds: shiftLabel
          };
        });
      }
    } else {
      filteredList.forEach(s => {
        const empS = s.emp?.workSchedule || {};
        const empN = s.emp?.name || 'Employee';
        if (type === 'absent') {
          daysArr.forEach(d => {
            const dk = format(d, 'yyyy-MM-dd');
            const rec = s.dateMap[dk];
            if (rec && rec.status === 'absent' && SettingsService.isEmployeeWorkingOnDate(s.emp, d)) {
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
        } else {
          (s.records || []).filter(r => (r?.status || '').toLowerCase() === type).forEach(r => {
            const { lateMins, shiftLabel } = getRecordLateInfo(r, empS);
            items.push({
              dateKey: r.dateKey || r.date,
              empName: empN,
              checkInTime: r.checkInTime,
              checkOutTime: r.checkOutTime,
              lateMins,
              shiftBounds: shiftLabel
            });
          });
        }
      });
    }

    setBreakdownModal({
      title: type === 'late' ? 'Late Arrivals Breakdown' : 'Absences Breakdown',
      empName,
      type,
      items
    });
  };

  const handleExportExcel = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      await exportAttendanceWorkbook({
        startDate,
        endDate,
        employeeStats: filteredList,
        filterLabel: selectedDept === 'All' ? 'All Departments' : selectedDept
      });
    } catch (err) {
      if (err?.message !== 'User did not share' && !err?.message?.includes('dismissed')) {
        Alert.alert('Export Failed', err?.message || 'Could not export Excel report.');
      }
    } finally {
      setExporting(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Attendance Analytics</Text>
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExportExcel}
          disabled={exporting}
          activeOpacity={0.8}
        >
          <Text style={styles.exportBtnTxt}>
            {exporting ? 'Exporting...' : '📊 Export .xlsx'}
          </Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        keyboardShouldPersistTaps="handled"
      >
        {/* ── Date Range Quick Selector (4-Column Grid matching Web App) ── */}
        <View style={styles.rangeContainer}>
          <View style={styles.rangeGrid}>
            {[
              { key: 'today', label: 'Today' },
              { key: 'this_week', label: 'This Week' },
              { key: 'this_month', label: 'This Month' },
              { key: 'salary_cycle', label: 'Salary Cycle' },
            ].map(pill => (
              <TouchableOpacity
                key={pill.key}
                onPress={() => handleRangeChange(pill.key)}
                style={[styles.rangePill, dateRangeType === pill.key && styles.rangePillActive]}
                activeOpacity={0.8}
              >
                <Text 
                  style={[styles.rangePillTxt, dateRangeType === pill.key && styles.rangePillTxtActive]}
                  numberOfLines={1}
                >
                  {pill.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* ── Salary Cycle: Inline Staff Selector Bar (Web App Parity) ── */}
          {dateRangeType === 'salary_cycle' && (
            <View style={styles.salaryCycleSection}>
              <View style={styles.salaryCycleHeaderRow}>
                <Text style={styles.salaryCycleHeaderTitle}>SELECT EMPLOYEE FOR SALARY CYCLE:</Text>
                {selectedEmployeeId !== 'all' && (
                  <TouchableOpacity onPress={() => handleEmployeeCycleSelect('all')}>
                    <Text style={styles.salaryCycleViewAllLink}>View All Employees</Text>
                  </TouchableOpacity>
                )}
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.salaryCyclePillRow}>
                <TouchableOpacity
                  onPress={() => handleEmployeeCycleSelect('all')}
                  style={[
                    styles.salaryCyclePill,
                    selectedEmployeeId === 'all' && styles.salaryCyclePillActive
                  ]}
                  activeOpacity={0.8}
                >
                  <Text style={[
                    styles.salaryCyclePillTxt,
                    selectedEmployeeId === 'all' && styles.salaryCyclePillTxtActive
                  ]}>
                    👥 All Staff (30 Days)
                  </Text>
                </TouchableOpacity>

                {uniqueEmployeeList.map(emp => {
                  const isSel = selectedEmployeeId === emp.id || selectedEmployeeId === emp.uid || selectedEmployeeId === emp.employeeId;
                  const sDay = emp.workSchedule?.salaryDay || 10;
                  const cyc = getSalaryCycle(sDay);
                  const cycStr = `${format(cyc.start, 'dd MMM')} - ${format(cyc.end, 'dd MMM')}`;

                  return (
                    <TouchableOpacity
                      key={emp.id}
                      onPress={() => handleEmployeeCycleSelect(emp.id)}
                      style={[
                        styles.salaryCyclePill,
                        isSel && styles.salaryCyclePillActive
                      ]}
                      activeOpacity={0.8}
                    >
                      <Text style={[
                        styles.salaryCyclePillTxt,
                        isSel && styles.salaryCyclePillTxtActive
                      ]}>
                        👤 {emp.name}
                      </Text>
                      <View style={[
                        styles.salaryCycleSubBadge,
                        isSel && styles.salaryCycleSubBadgeActive
                      ]}>
                        <Text style={[
                          styles.salaryCycleSubBadgeTxt,
                          isSel && styles.salaryCycleSubBadgeTxtActive
                        ]}>
                          {cycStr}
                        </Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </ScrollView>
            </View>
          )}

          <Text style={styles.rangeLabelTxt}>
            Showing: {format(startDate, 'dd-MM-yyyy')} to {format(endDate, 'dd-MM-yyyy')}
            {dateRangeType === 'salary_cycle' && selectedEmployeeId !== 'all' && (
              <Text style={{ color: '#004AAD', fontWeight: '800' }}>
                {' '}• Salary Cycle ({uniqueEmployeeList.find(e => e.id === selectedEmployeeId || e.uid === selectedEmployeeId || e.employeeId === selectedEmployeeId)?.name || 'Employee'})
              </Text>
            )}
          </Text>
        </View>

        {/* ── Top KPI Metrics Grid ── */}
        <View style={styles.kpiGrid}>
          <View style={[styles.kpiCard, { borderColor: '#E2E8F0' }]}>
            <Text style={[styles.kpiValue, { color: '#16A34A' }]}>{overviewMetrics.totalPresent}</Text>
            <Text style={styles.kpiLabel}>PRESENT</Text>
          </View>
          <TouchableOpacity
            onPress={() => openBreakdownModal(null, 'late')}
            style={[styles.kpiCard, { borderColor: '#FEF3C7', backgroundColor: '#FFFDF5' }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.kpiValue, { color: '#D97706' }]}>{overviewMetrics.totalLate}</Text>
            <Text style={styles.kpiLabel}>LATE ⏰</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => openBreakdownModal(null, 'absent')}
            style={[styles.kpiCard, { borderColor: '#FEE2E2', backgroundColor: '#FFFBFB' }]}
            activeOpacity={0.7}
          >
            <Text style={[styles.kpiValue, { color: '#DC2626' }]}>{overviewMetrics.totalAbsent}</Text>
            <Text style={styles.kpiLabel}>ABSENT ❌</Text>
          </TouchableOpacity>
          <View style={[styles.kpiCard, { borderColor: '#E2E8F0' }]}>
            <Text style={[styles.kpiValue, { color: '#0369A1' }]}>{overviewMetrics.avgHours}h</Text>
            <Text style={styles.kpiLabel}>AVG HRS</Text>
          </View>
        </View>

        {/* ── Attendance Rate Banner ── */}
        <View style={styles.rateCard}>
          <View style={styles.rateCircle}>
            <Text style={styles.ratePercent}>{overviewMetrics.attendanceRate}%</Text>
            <Text style={styles.rateCircleSub}>RATE</Text>
          </View>
          <View style={styles.rateInfo}>
            <Text style={styles.rateHeading}>Overall Attendance Health</Text>
            <Text style={styles.rateSub}>
              {overviewMetrics.totalCheckins} check-ins across {filteredList.length} employees
            </Text>
          </View>
        </View>

        {/* ── Search & Department Filters ── */}
        <View style={styles.searchBarWrap}>
          <TextInput
            style={styles.searchInput}
            placeholder="Search employees by name or ID..."
            placeholderTextColor="#94A3B8"
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.deptScroll}>
          {availableDepts.map(d => (
            <TouchableOpacity
              key={d}
              onPress={() => setSelectedDept(d)}
              style={[styles.deptPill, selectedDept === d && styles.deptPillActive]}
            >
              <Text style={[styles.deptPillTxt, selectedDept === d && styles.deptPillTxtActive]}>{d}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Filter Badges (All / Perfect / Late / Absent) */}
        <View style={styles.filterBadgesRow}>
          {[
            { key: 'all', label: 'All' },
            { key: 'perfect', label: '⭐ Perfect' },
            { key: 'late', label: '⏰ Late Arrivals' },
            { key: 'absent', label: '❌ Absences' },
          ].map(f => (
            <TouchableOpacity
              key={f.key}
              onPress={() => setActiveFilter(f.key)}
              style={[styles.filterBadge, activeFilter === f.key && styles.filterBadgeActive]}
            >
              <Text style={[styles.filterBadgeTxt, activeFilter === f.key && styles.filterBadgeTxtActive]}>
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Employee Accordion Cards ── */}
        {loading ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color="#004AAD" />
            <Text style={styles.loadingTxt}>Loading attendance analytics...</Text>
          </View>
        ) : filteredList.length === 0 ? (
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTxt}>No employee records found matching your filters.</Text>
          </View>
        ) : (
          filteredList.map((st) => {
            const isExpanded = expandedId === st.emp.id;
            const daysArr = eachDayOfInterval({ start: startDate, end: endDate });
            const avgMins = st.records.length ? Math.round(st.totalWorkedMins / st.records.length) : 0;
            const maxMins = 600;

            return (
              <View key={st.emp.id} style={[styles.empCard, isExpanded && styles.empCardExpanded]}>
                {/* Collapsed Header */}
                <TouchableOpacity
                  style={styles.empCardHeader}
                  onPress={() => setExpandedId(isExpanded ? null : st.emp.id)}
                  activeOpacity={0.7}
                >
                  <View style={styles.empAvatar}>
                    <Text style={styles.empAvatarTxt}>{getInitials(st.emp.name)}</Text>
                  </View>
                  <View style={styles.empMeta}>
                    <Text style={styles.empName}>{st.emp.name}</Text>
                    <Text style={styles.empSub}>
                      {st.emp.department || 'General'} • ID: {st.emp.employeeId || st.emp.id.slice(0,6)}
                    </Text>
                  </View>
                  <View style={styles.empCounts}>
                    <Text style={styles.pCount}>{st.totalPresent} <Text style={styles.countLbl}>P</Text></Text>
                    <TouchableOpacity
                      onPress={(e) => { e.stopPropagation(); openBreakdownModal(st, 'late'); }}
                      hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                    >
                      <Text style={styles.lCount}>{st.totalLate} <Text style={styles.countLbl}>L</Text></Text>
                    </TouchableOpacity>
                  </View>
                  <View style={styles.expandChevron}>
                    <Text style={styles.chevronTxt}>{isExpanded ? '−' : '+'}</Text>
                  </View>
                </TouchableOpacity>

                {/* Expanded Content */}
                {isExpanded && (
                  <View style={styles.expandedBody}>
                    {/* Mini Metrics Bar */}
                    <View style={styles.miniMetricsRow}>
                      <View style={styles.miniCard}>
                        <Text style={[styles.miniVal, { color: '#15803D' }]}>{st.totalPresent}</Text>
                        <Text style={styles.miniLbl}>PRESENT</Text>
                      </View>
                      <TouchableOpacity
                        onPress={() => openBreakdownModal(st, 'late')}
                        style={[styles.miniCard, { backgroundColor: '#FFFBEB' }]}
                      >
                        <Text style={[styles.miniVal, { color: '#B45309' }]}>{st.totalLate}</Text>
                        <Text style={styles.miniLbl}>LATE</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        onPress={() => openBreakdownModal(st, 'absent')}
                        style={[styles.miniCard, { backgroundColor: '#FEF2F2' }]}
                      >
                        <Text style={[styles.miniVal, { color: '#B91C1C' }]}>{st.totalAbsent}</Text>
                        <Text style={styles.miniLbl}>ABSENT</Text>
                      </TouchableOpacity>
                      <View style={styles.miniCard}>
                        <Text style={[styles.miniVal, { color: '#0369A1' }]}>{fmtMins(avgMins)}</Text>
                        <Text style={styles.miniLbl}>AVG/DAY</Text>
                      </View>
                    </View>

                    {/* Daily Hours Worked Bar Chart */}
                    <View style={styles.barChartCard}>
                      <Text style={styles.chartTitle}>HOURS WORKED PER DAY</Text>
                      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.chartScroll}>
                        {daysArr.map(d => {
                          const dk = format(d, 'yyyy-MM-dd');
                          const rec = st.dateMap[dk];
                          const mins = rec ? rec.workMins : 0;
                          const heightPct = Math.min(100, Math.max(8, (mins / maxMins) * 100));
                          const isWeekend = d.getDay() === 0 || d.getDay() === 6;

                          return (
                            <View key={dk} style={styles.barCol}>
                              <Text style={styles.barValTxt}>{mins > 0 ? (mins/60).toFixed(1) : ''}</Text>
                              <View style={styles.barTrack}>
                                <View style={[
                                  styles.barFill,
                                  { height: `${heightPct}%` },
                                  rec?.status === 'late' ? { backgroundColor: '#FBBF24' } : { backgroundColor: '#3B82F6' }
                                ]} />
                              </View>
                              <Text style={[styles.barDayTxt, isWeekend && { color: '#94A3B8' }]}>{format(d, 'EE')}</Text>
                              <Text style={styles.barDateTxt}>{format(d, 'dd')}</Text>
                            </View>
                          );
                        })}
                      </ScrollView>
                    </View>

                    {/* Daily Breakdown Logs Table */}
                    <View style={styles.logsTableCard}>
                      <View style={styles.tableHead}>
                        <Text style={[styles.th, { flex: 2 }]}>DATE & STATUS</Text>
                        <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>IN</Text>
                        <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>OUT</Text>
                        <Text style={[styles.th, { flex: 1, textAlign: 'center' }]}>EDIT</Text>
                      </View>

                      {daysArr.map(d => {
                        const dk = format(d, 'yyyy-MM-dd');
                        const rec = st.dateMap[dk];
                        const cIn = rec ? toDate(rec.checkInTime) : null;
                        const cOut = rec ? toDate(rec.checkOutTime) : null;
                        const isLate = rec?.status === 'late';
                        const lateInfo = isLate ? getRecordLateInfo(rec, st.emp?.workSchedule) : null;

                        return (
                          <View key={dk} style={styles.tableRow}>
                            <View style={{ flex: 2 }}>
                              <Text style={styles.rowDate}>{format(d, 'dd-MM-yyyy')}</Text>
                              <Text style={[
                                styles.rowStatus,
                                isLate ? { color: '#D97706' } : rec?.status === 'present' ? { color: '#16A34A' } : { color: '#94A3B8' }
                              ]}>
                                {rec ? (isLate ? `LATE (+${fmtMins(lateInfo.lateMins)})` : (rec.status || 'present').toUpperCase()) : 'NO LOG'}
                              </Text>
                            </View>
                            <Text style={[styles.rowTime, { flex: 1, color: '#16A34A' }]}>
                              {cIn ? format(cIn, 'hh:mm a') : '—'}
                            </Text>
                            <Text style={[styles.rowTime, { flex: 1, color: '#0F172A' }]}>
                              {cOut ? format(cOut, 'hh:mm a') : (cIn ? 'Still In' : '—')}
                            </Text>
                            <View style={{ flex: 1, alignItems: 'center' }}>
                              {rec && (cIn || cOut) ? (
                                <TouchableOpacity
                                  onPress={() => setEditingRecordInfo({ record: { ...rec, employeeName: st.emp.name }, dateKey: dk })}
                                  style={styles.editRowBtn}
                                >
                                  <Text style={styles.editRowBtnTxt}>✏️ Edit</Text>
                                </TouchableOpacity>
                              ) : (
                                <Text style={{ color: '#CBD5E1', fontSize: 11 }}>—</Text>
                              )}
                            </View>
                          </View>
                        );
                      })}
                    </View>
                  </View>
                )}
              </View>
            );
          })
        )}
      </ScrollView>

      {/* ── Salary Cycle Staff Picker Modal ── */}
      <Modal visible={cyclePickerVisible} transparent animationType="slide" onRequestClose={() => setCyclePickerVisible(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setCyclePickerVisible(false)}>
          <View style={styles.pickerSheet}>
            <View style={styles.pickerHeader}>
              <Text style={styles.pickerTitle}>Select Employee Salary Cycle</Text>
              <TouchableOpacity onPress={() => setCyclePickerVisible(false)}>
                <Text style={styles.pickerClose}>Done</Text>
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 350 }}>
              <TouchableOpacity
                style={[styles.pickerItem, selectedEmployeeId === 'all' && styles.pickerItemActive]}
                onPress={() => handleEmployeeCycleSelect('all')}
              >
                <Text style={[styles.pickerItemTxt, selectedEmployeeId === 'all' && styles.pickerItemTxtActive]}>
                  🌐 All Staff (Last 30 Days)
                </Text>
              </TouchableOpacity>
              {uniqueEmployeeList.map(emp => {
                const sDay = emp.workSchedule?.salaryDay || 10;
                const isSel = selectedEmployeeId === emp.id;
                return (
                  <TouchableOpacity
                    key={emp.id}
                    style={[styles.pickerItem, isSel && styles.pickerItemActive]}
                    onPress={() => handleEmployeeCycleSelect(emp.id)}
                  >
                    <Text style={[styles.pickerItemTxt, isSel && styles.pickerItemTxtActive]}>
                      {emp.name} ({sDay}th to {sDay - 1}th)
                    </Text>
                    {isSel && <Text style={{ color: '#004AAD', fontWeight: '800' }}>✓</Text>}
                  </TouchableOpacity>
                );
              })}
            </ScrollView>
          </View>
        </TouchableOpacity>
      </Modal>

      {/* ── Edit Attendance Time Modal ── */}
      {editingRecordInfo && (
        <EditAttendanceTimeModal
          record={editingRecordInfo.record}
          dateKey={editingRecordInfo.dateKey}
          onClose={() => setEditingRecordInfo(null)}
          onSuccess={() => {
            fetchRecords();
          }}
        />
      )}

      {/* ── Breakdown Modal (Late / Absent Detailed View) ── */}
      {breakdownModal && (
        <Modal visible transparent animationType="fade" onRequestClose={() => setBreakdownModal(null)}>
          <View style={styles.modalOverlay}>
            <View style={styles.breakdownCard}>
              <View style={styles.breakdownHeader}>
                <View>
                  <Text style={styles.breakdownTitle}>
                    {breakdownModal.type === 'late' ? '⏰ LATE ARRIVALS' : '❌ ABSENCES'}
                  </Text>
                  <Text style={styles.breakdownSub}>
                    {breakdownModal.empName} • {breakdownModal.items.length} {breakdownModal.type === 'late' ? 'late records' : 'absent days'}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setBreakdownModal(null)} style={styles.breakdownCloseBtn}>
                  <Text style={styles.breakdownCloseTxt}>✕</Text>
                </TouchableOpacity>
              </View>

              <ScrollView style={{ maxHeight: 420, padding: 16 }}>
                {breakdownModal.items.length === 0 ? (
                  <Text style={styles.noBreakdownTxt}>No {breakdownModal.type} records found for this period.</Text>
                ) : (
                  breakdownModal.items.map((item, idx) => {
                    const cIn = item.checkInTime ? formatTime(item.checkInTime) : '—';
                    const cOut = item.checkOutTime ? formatTime(item.checkOutTime) : 'Active / Open';

                    return (
                      <View key={idx} style={styles.breakdownItem}>
                        <View style={styles.bItemTop}>
                          <Text style={styles.bItemDate}>📅 {item.dateKey} • {item.empName}</Text>
                          <View style={[styles.bItemPill, breakdownModal.type === 'absent' && { backgroundColor: '#FEF2F2' }]}>
                            <Text style={[styles.bItemPillTxt, breakdownModal.type === 'absent' && { color: '#DC2626' }]}>
                              {breakdownModal.type === 'absent' ? 'ABSENT' : (item.lateMins > 0 ? `${fmtMins(item.lateMins)} late` : 'Late')}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.bItemGrid}>
                          <View>
                            <Text style={styles.bItemLbl}>CHECK IN</Text>
                            <Text style={[styles.bItemVal, { color: '#059669' }]}>{cIn}</Text>
                          </View>
                          <View>
                            <Text style={styles.bItemLbl}>CHECK OUT</Text>
                            <Text style={[styles.bItemVal, { color: '#0284C7' }]}>{cOut}</Text>
                          </View>
                          <View>
                            <Text style={styles.bItemLbl}>SHIFT BOUNDS</Text>
                            <Text style={styles.bItemVal}>{item.shiftBounds || '09:00 - 18:00'}</Text>
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  pageTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: '#0F172A',
  },
  exportBtn: {
    backgroundColor: '#004AAD',
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 10,
  },
  exportBtnTxt: {
    fontSize: 13,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  rangeContainer: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 14,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 14,
  },
  rangeGrid: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 10,
  },
  rangePill: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 2,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  rangePillActive: {
    backgroundColor: '#004AAD',
  },
  rangePillTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#64748B',
    textAlign: 'center',
  },
  rangePillTxtActive: {
    color: '#FFFFFF',
  },
  salaryCycleSection: {
    marginTop: 10,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
    borderStyle: 'dashed',
    marginBottom: 8,
  },
  salaryCycleHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
    paddingHorizontal: 2,
  },
  salaryCycleHeaderTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  salaryCycleViewAllLink: {
    fontSize: 11,
    fontWeight: '700',
    color: '#004AAD',
    textDecorationLine: 'underline',
  },
  salaryCyclePillRow: {
    flexDirection: 'row',
    gap: 8,
    paddingBottom: 4,
  },
  salaryCyclePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    gap: 6,
  },
  salaryCyclePillActive: {
    backgroundColor: '#004AAD',
    borderColor: '#004AAD',
    elevation: 3,
    shadowColor: '#004AAD',
    shadowOpacity: 0.25,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  salaryCyclePillTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: '#334155',
  },
  salaryCyclePillTxtActive: {
    color: '#FFFFFF',
  },
  salaryCycleSubBadge: {
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 10,
  },
  salaryCycleSubBadgeActive: {
    backgroundColor: 'rgba(255, 255, 255, 0.25)',
  },
  salaryCycleSubBadgeTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  salaryCycleSubBadgeTxtActive: {
    color: '#FFFFFF',
  },
  rangeLabelTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0369A1',
    textAlign: 'center',
  },
  kpiGrid: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  kpiCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
    borderWidth: 1,
  },
  kpiValue: {
    fontSize: 18,
    fontWeight: '800',
  },
  kpiLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: '#94A3B8',
    marginTop: 2,
  },
  rateCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    marginBottom: 14,
  },
  rateCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#ECFDF5',
    borderWidth: 3,
    borderColor: '#10B981',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ratePercent: {
    fontSize: 15,
    fontWeight: '800',
    color: '#0F172A',
  },
  rateCircleSub: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748B',
  },
  rateInfo: {
    flex: 1,
  },
  rateHeading: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  rateSub: {
    fontSize: 12,
    color: '#64748B',
    marginTop: 2,
    fontWeight: '600',
  },
  searchBarWrap: {
    marginBottom: 10,
  },
  searchInput: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    paddingHorizontal: 14,
    paddingVertical: 10,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
  },
  deptScroll: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  deptPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    marginRight: 6,
  },
  deptPillActive: {
    backgroundColor: '#0F172A',
    borderColor: '#0F172A',
  },
  deptPillTxt: {
    fontSize: 11,
    fontWeight: '700',
    color: '#475569',
  },
  deptPillTxtActive: {
    color: '#FFFFFF',
  },
  filterBadgesRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 14,
  },
  filterBadge: {
    flex: 1,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#E2E8F0',
    alignItems: 'center',
  },
  filterBadgeActive: {
    backgroundColor: '#EFF6FF',
    borderColor: '#3B82F6',
  },
  filterBadgeTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: '#64748B',
  },
  filterBadgeTxtActive: {
    color: '#1D4ED8',
  },
  empCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
    overflow: 'hidden',
  },
  empCardExpanded: {
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
  },
  empCardHeader: {
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
  },
  empAvatar: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: '#EFF6FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 10,
  },
  empAvatarTxt: {
    fontSize: 14,
    fontWeight: '800',
    color: '#004AAD',
  },
  empMeta: {
    flex: 1,
  },
  empName: {
    fontSize: 14,
    fontWeight: '800',
    color: '#0F172A',
  },
  empSub: {
    fontSize: 11,
    fontWeight: '600',
    color: '#64748B',
    marginTop: 1,
  },
  empCounts: {
    alignItems: 'flex-end',
    marginRight: 10,
  },
  pCount: {
    fontSize: 11,
    fontWeight: '800',
    color: '#16A34A',
  },
  lCount: {
    fontSize: 11,
    fontWeight: '800',
    color: '#D97706',
  },
  countLbl: {
    color: '#94A3B8',
    fontSize: 9,
  },
  expandChevron: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronTxt: {
    fontSize: 14,
    fontWeight: '800',
    color: '#64748B',
  },
  expandedBody: {
    padding: 14,
    backgroundColor: '#FAFAF9',
    borderTopWidth: 1,
    borderTopColor: '#E2E8F0',
  },
  miniMetricsRow: {
    flexDirection: 'row',
    gap: 6,
    marginBottom: 12,
  },
  miniCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderRadius: 10,
    paddingVertical: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  miniVal: {
    fontSize: 13,
    fontWeight: '800',
  },
  miniLbl: {
    fontSize: 8,
    fontWeight: '800',
    color: '#94A3B8',
    marginTop: 1,
  },
  barChartCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    marginBottom: 12,
  },
  chartTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: '#475569',
    marginBottom: 10,
  },
  chartScroll: {
    flexDirection: 'row',
  },
  barCol: {
    width: 32,
    alignItems: 'center',
    marginRight: 6,
  },
  barValTxt: {
    fontSize: 9,
    fontWeight: '700',
    color: '#94A3B8',
    height: 14,
  },
  barTrack: {
    width: 14,
    height: 60,
    backgroundColor: '#F1F5F9',
    borderRadius: 4,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    marginVertical: 4,
  },
  barFill: {
    width: '100%',
    borderRadius: 4,
  },
  barDayTxt: {
    fontSize: 8,
    fontWeight: '800',
    color: '#64748B',
  },
  barDateTxt: {
    fontSize: 7,
    color: '#94A3B8',
  },
  logsTableCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    overflow: 'hidden',
  },
  tableHead: {
    flexDirection: 'row',
    backgroundColor: '#F1F5F9',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  th: {
    fontSize: 9,
    fontWeight: '800',
    color: '#64748B',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#F1F5F9',
  },
  rowDate: {
    fontSize: 12,
    fontWeight: '700',
    color: '#0F172A',
  },
  rowStatus: {
    fontSize: 10,
    fontWeight: '700',
    marginTop: 1,
  },
  rowTime: {
    fontSize: 11,
    fontWeight: '700',
    textAlign: 'center',
  },
  editRowBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#EFF6FF',
    borderWidth: 1,
    borderColor: '#BFDBFE',
  },
  editRowBtnTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: '#004AAD',
  },
  loadingBox: {
    padding: 40,
    alignItems: 'center',
  },
  loadingTxt: {
    marginTop: 10,
    color: '#94A3B8',
    fontSize: 13,
    fontWeight: '600',
  },
  emptyBox: {
    padding: 30,
    alignItems: 'center',
  },
  emptyTxt: {
    color: '#94A3B8',
    fontSize: 13,
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'flex-end',
  },
  pickerSheet: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: 450,
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  pickerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  pickerClose: {
    fontSize: 14,
    fontWeight: '800',
    color: '#004AAD',
  },
  pickerItem: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: 10,
    marginBottom: 6,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerItemActive: {
    backgroundColor: '#EFF6FF',
  },
  pickerItemTxt: {
    fontSize: 13,
    fontWeight: '700',
    color: '#334155',
  },
  pickerItemTxtActive: {
    color: '#004AAD',
  },
  breakdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    margin: 16,
    overflow: 'hidden',
    maxHeight: '85%',
  },
  breakdownHeader: {
    backgroundColor: '#0F172A',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  breakdownSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '600',
  },
  breakdownCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownCloseTxt: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  noBreakdownTxt: {
    textAlign: 'center',
    paddingVertical: 20,
    color: '#94A3B8',
    fontSize: 13,
  },
  breakdownItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 10,
  },
  bItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bItemDate: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  bItemPill: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  bItemPillTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D97706',
  },
  bItemGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  bItemLbl: {
    fontSize: 8,
    fontWeight: '800',
    color: '#94A3B8',
  },
  bItemVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
});
