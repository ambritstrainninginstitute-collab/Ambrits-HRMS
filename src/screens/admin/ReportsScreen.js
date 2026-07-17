/**
 * ReportsScreen — Admin screen
 * Date-wise attendance report with:
 *   - Date navigation
 *   - Summary cards (Total, Present, Late, Avg Duration)
 *   - Filter bar (All / Present / Late)
 *   - Per-record: name, phone, department, job title, check-in/out, working hours, break time, total time
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  TouchableOpacity, ActivityIndicator, ScrollView,
  TextInput, Modal, Dimensions, Alert, RefreshControl,
} from 'react-native';
import RNFS from 'react-native-fs';
import RNShare from 'react-native-share';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { format, subDays, addDays, startOfMonth, endOfMonth, getDay, getDaysInMonth, setMonth, setYear, isSameDay } from 'date-fns';

import { firestore } from '../../config/firebase';
import AttendanceService from '../../services/AttendanceService';
import { COLORS, ATTENDANCE_STATUS } from '../../utils/constants';
import { formatTime, formatDate, statusColor, statusBgColor, workStatusColor, workStatusLabel } from '../../utils/helpers';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmtMins(mins) {
  if (!mins || mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

/**
 * Compute working hours and break time from a single attendance record.
 * Uses `sessions[]` for total office time and `statusHistory[]` for break slices.
 */
function computeWorkBreak(record) {
  const sessions       = record.sessions ?? [];
  const statusHistory  = record.statusHistory ?? [];
  const now            = new Date();

  // Total time in office = sum of all session durations
  let totalMins = 0;
  if (sessions.length > 0) {
    for (const s of sessions) {
      if (!s.checkInTime) continue;
      const inT  = new Date(s.checkInTime);
      const outT = s.checkOutTime
        ? new Date(s.checkOutTime)
        : (record.checkOutTime ? null : now);  // open session uses now
      if (!outT) continue;
      const diff = Math.floor((outT - inT) / 60000);
      if (diff > 0) totalMins += diff;
    }
  } else {
    // Fallback: no sessions array (legacy record)
    if (record.checkInTime) {
      const inT  = record.checkInTime?.toDate ? record.checkInTime.toDate() : new Date(record.checkInTime);
      const outT = record.checkOutTime
        ? (record.checkOutTime?.toDate ? record.checkOutTime.toDate() : new Date(record.checkOutTime))
        : now;
      totalMins = Math.max(0, Math.floor((outT - inT) / 60000));
    }
  }

  // Break time from statusHistory on_break → next entry transitions
  let breakMins = 0;
  if (statusHistory.length > 1) {
    const sorted = [...statusHistory].sort((a, b) => {
      const tA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
      const tB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
      return (Number.isNaN(tA) ? 0 : tA) - (Number.isNaN(tB) ? 0 : tB);
    });
    for (let i = 0; i < sorted.length; i++) {
      if (sorted[i].status === 'on_break') {
        const breakStart = new Date(sorted[i].timestamp);
        const breakEnd   = sorted[i + 1] ? new Date(sorted[i + 1].timestamp) : now;
        const diff = Math.floor((breakEnd - breakStart) / 60000);
        if (diff > 0) breakMins += diff;
      }
    }
  }

  breakMins = Math.max(0, Math.min(breakMins, totalMins));
  const workMins = Math.max(0, totalMins - breakMins);
  return { totalMins, breakMins, workMins };
}

// ── Build timeline events from an attendance record ───────────────────────────
function buildTimeline(item) {
  const events = [];
  const isLate = item.status === 'late';
  const hasOut = !!item.checkOutTime;

  let duration = null;
  const { totalMins } = computeWorkBreak(item);
  if (totalMins > 0) duration = fmtMins(totalMins);

  if (item.sessions && item.sessions.length > 1) {
    item.sessions.forEach((s, idx) => {
      events.push({
        key: `si_${idx}`,
        time: s.checkInTime ? formatTime(new Date(s.checkInTime)) : null,
        label: idx === 0
          ? (isLate ? 'Checked In · Late' : 'Checked In')
          : `Re-checked In (Session ${idx + 1})`,
        color: idx === 0 ? (isLate ? COLORS.warning : COLORS.success) : COLORS.primary,
        filled: true,
      });
      if (s.checkOutTime) {
        events.push({
          key: `so_${idx}`,
          time: formatTime(new Date(s.checkOutTime)),
          label: idx < item.sessions.length - 1
            ? `Checked Out (Session ${idx + 1})`
            : (duration ? `Checked Out · ${duration}` : 'Checked Out'),
          color: COLORS.primary,
          filled: true,
        });
      } else {
        events.push({ key: `sa_${idx}`, time: null, label: 'Still Working', color: COLORS.textMuted, filled: false });
      }
    });
  } else {
    if (item.checkInTime) {
      events.push({
        key: 'checkin',
        time: formatTime(item.checkInTime),
        label: isLate ? 'Checked In · Late' : 'Checked In',
        color: isLate ? COLORS.warning : COLORS.success,
        filled: true,
      });
    }

    if (item.statusHistory && Array.isArray(item.statusHistory) && item.statusHistory.length > 0) {
      const sorted = [...item.statusHistory].sort((a, b) => {
        const tA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
        const tB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
        return (Number.isNaN(tA) ? 0 : tA) - (Number.isNaN(tB) ? 0 : tB);
      });
      let firstWorkingSkipped = false;
      sorted.forEach(h => {
        if (h.status === 'offline') return;
        if (h.status === 'working' && !firstWorkingSkipped) { firstWorkingSkipped = true; return; }
        events.push({
          key: `sh_${h.timestamp}`,
          time: formatTime(new Date(h.timestamp)),
          label: h.status === 'working' ? 'Resumed Working' : workStatusLabel(h.status),
          color: workStatusColor(h.status),
          filled: h.status === 'working',
        });
      });
    } else if (!hasOut && item.workStatus && item.workStatus !== 'working' && item.workStatus !== 'offline') {
      events.push({
        key: 'wstatus',
        time: null,
        label: workStatusLabel(item.workStatus),
        color: workStatusColor(item.workStatus),
        filled: false,
      });
    }

    if (hasOut) {
      const outEntry = item.statusHistory?.find(h => h.status === 'offline');
      events.push({
        key: 'checkout',
        time: outEntry ? formatTime(new Date(outEntry.timestamp)) : formatTime(item.checkOutTime),
        label: duration ? `Checked Out · ${duration}` : 'Checked Out',
        color: COLORS.primary,
        filled: true,
      });
    } else if (item.checkInTime) {
      const wStatus = item.workStatus ?? 'working';
      const alreadyShown = events.some(e => e.key === 'wstatus');
      events.push({
        key: 'stillin',
        time: null,
        label: wStatus === 'overtime' ? 'Overtime (Still In)' : (alreadyShown ? 'Still In' : 'Still Working'),
        color: wStatus === 'overtime' ? COLORS.secondary : COLORS.textMuted,
        filled: false,
      });
    }
  }

  return events;
}

// ── CSV generator ─────────────────────────────────────────────────────────────
function generateCSV(rangeMap, empMap) {
  const headers = [
    'Date', 'Employee Name', 'Employee ID', 'Department', 'Job Title', 'Phone',
    'Status', 'Check-In Time', 'Check-Out Time',
    'Working Hours (mins)', 'Break Time (mins)', 'Total Time (mins)', 'Sessions', 'Work Status',
  ];
  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

  const lines = [headers.map(esc).join(',')];
  Object.keys(rangeMap).sort().forEach(dateKey => {
    (rangeMap[dateKey] ?? []).forEach(rec => {
      const emp = empMap[rec.employeeId] ?? {};
      const { workMins, breakMins, totalMins } = computeWorkBreak(rec);
      const toDate = t => t?.toDate ? t.toDate() : (t ? new Date(t) : null);
      const fmtHHMM = t => { if (!t) return ''; const d = toDate(t); return d ? `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}` : ''; };
      lines.push([
        esc(dateKey),
        esc(rec.employeeName ?? ''),
        esc(emp.employeeId ?? rec.employeeId?.slice(0, 8) ?? ''),
        esc(emp.department ?? ''),
        esc(emp.jobTitle ?? ''),
        esc(emp.phone ?? ''),
        esc((rec.status ?? '').toUpperCase()),
        esc(fmtHHMM(rec.checkInTime)),
        esc(rec.checkOutTime ? fmtHHMM(rec.checkOutTime) : 'Still In'),
        esc(workMins),
        esc(breakMins),
        esc(totalMins),
        esc(rec.sessions?.length ?? 1),
        esc(rec.workStatus ?? ''),
      ].join(','));
    });
  });
  return lines.join('\n');
}

// ── Matrix CSV generator (multi-day: employees as rows, days as columns) ──────
function generateMatrixCSV(dateKeys, rangeMap, empMap) {
  // Quick lookup: dateKey → { employeeId → record }
  const byDateEmp = {};
  dateKeys.forEach(dk => {
    byDateEmp[dk] = {};
    (rangeMap[dk] ?? []).forEach(rec => {
      byDateEmp[dk][rec.employeeId] = rec;
    });
  });

  // Non-admin employees sorted by name
  const employees = Object.entries(empMap)
    .filter(([, e]) => e.role !== 'admin')
    .sort((a, b) => (a[1].name ?? '').localeCompare(b[1].name ?? ''));

  const esc = v => `"${String(v ?? '').replace(/"/g, '""')}"`;

  // Day column headers — DD-MMM format (e.g. 28-Mar)
  const dayLabels = dateKeys.map(dk => {
    const d = new Date(dk + 'T00:00:00');
    return `${String(d.getDate()).padStart(2, '0')}-${d.toLocaleString('en', { month: 'short' })}`;
  });

  const headers = [
    'Employee Name', 'Emp ID', 'Department', 'Job Title',
    ...dayLabels,
    'Present', 'Late', 'Absent', 'Sundays', 'Total Work (mins)', 'Avg/Day (mins)', 'Attendance %',
  ];

  const lines = [headers.map(esc).join(',')];

  employees.forEach(([uid, emp]) => {
    let presentCount = 0, lateCount = 0, absentCount = 0, sundayCount = 0, totalWork = 0;
    const cells = dateKeys.map(dk => {
      const d = new Date(dk + 'T00:00:00');
      if (d.getDay() === 0) { sundayCount++; return 'S'; }
      const rec = byDateEmp[dk][uid];
      if (!rec) { absentCount++; return 'A'; }
      const { workMins } = computeWorkBreak(rec);
      totalWork += workMins;
      if ((rec.status ?? '').toLowerCase() === 'late') { lateCount++; return 'L'; }
      presentCount++;
      return 'P';
    });

    const workedDays   = presentCount + lateCount;
    const workingDays  = dateKeys.length - sundayCount;
    const avgPerDay    = workedDays > 0 ? Math.round(totalWork / workedDays) : 0;
    const attendancePct = workingDays > 0 ? Math.round((workedDays / workingDays) * 100) : 0;

    lines.push([
      esc(emp.name ?? ''),
      esc(emp.employeeId ?? uid.slice(0, 8)),
      esc(emp.department ?? ''),
      esc(emp.jobTitle ?? ''),
      ...cells.map(esc),
      esc(presentCount),
      esc(lateCount),
      esc(absentCount),
      esc(sundayCount),
      esc(totalWork),
      esc(avgPerDay),
      esc(`${attendancePct}%`),
    ].join(','));
  });

  return lines.join('\n');
}

// ── Filter options ─────────────────────────────────────────────────────────────
// 'on_time' = arrived before the late threshold (status === 'present')
// 'late'    = arrived after the late threshold   (status === 'late')
const FILTER_OPTIONS = [
  { key: 'all',     label: 'All' },
  { key: 'on_time', label: 'On Time' },
  { key: 'late',    label: 'Late' },
];

// ── Component ──────────────────────────────────────────────────────────────────
const ReportsScreen = () => {
  const insets     = useSafeAreaInsets();
  const navigation = useNavigation();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [records, setRecords]           = useState([]);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);
  const [refreshing, setRefreshing]     = useState(false);
  const [employeeMap, setEmployeeMap]   = useState({});
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedId, setExpandedId]     = useState(null);
  const [searchQuery, setSearchQuery]   = useState('');
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calViewDate, setCalViewDate]   = useState(new Date());
  const [calMode, setCalMode]           = useState('day'); // 'day' | 'month' | 'year'
  const [selectedDepts, setSelectedDepts] = useState(['All']);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      const snap = await firestore().collection('users').get();
      const map = {};
      snap.docs.forEach(d => { map[d.id] = d.data(); });
      setEmployeeMap(map);
      
      // Attendance data is real-time (onSnapshot), so it updates automatically,
      // but we can force a small delay for UX feedback.
      await new Promise(r => setTimeout(r, 800));
    } catch (err) {}
    setRefreshing(false);
  };

  const availableDepts = useMemo(() => {
    const depts = new Set(['All']);
    Object.values(employeeMap).forEach(emp => {
      if (emp.department) depts.add(emp.department);
    });
    return Array.from(depts).sort();
  }, [employeeMap]);

  const dateKey  = format(selectedDate, 'yyyy-MM-dd');
  const todayKey = format(new Date(), 'yyyy-MM-dd');
  const isFuture = dateKey >= todayKey;
  const isSunday = selectedDate.getDay() === 0;

  // Load all employee profiles once for phone/dept/role lookup
  useEffect(() => {
    firestore().collection('users').get()
      .then(snap => {
        const map = {};
        snap.docs.forEach(d => { map[d.id] = d.data(); });
        setEmployeeMap(map);
      })
      .catch(() => {});
  }, []);

  // Subscribe to attendance records for selected date
  useEffect(() => {
    setLoading(true);
    setError(null);
    let unsub;
    try {
      unsub = AttendanceService.subscribeToDate(dateKey, (data) => {
        setRecords(data ?? []);
        setLoading(false);
      });
    } catch (err) {
      setError(err?.message ?? 'Failed to load');
      setLoading(false);
    }
    return () => unsub?.();
  }, [dateKey]);

  const changeDate = (direction) => {
    setSelectedDate(prev =>
      direction === 'prev' ? subDays(prev, 1) : addDays(prev, 1)
    );
  };

  const summary = useMemo(() => {
    const late  = records.filter(r => r.status === ATTENDANCE_STATUS.LATE).length;
    const total = records.length;

    const durations = records
      .filter(r => r.checkInTime && r.checkOutTime)
      .map(r => {
        const start = r.checkInTime?.toDate ? r.checkInTime.toDate() : new Date(r.checkInTime);
        const end   = r.checkOutTime?.toDate ? r.checkOutTime.toDate() : new Date(r.checkOutTime);
        return Math.floor((end - start) / 60000);
      });

    let avgDuration = '—';
    if (durations.length > 0) {
      const avg = Math.round(durations.reduce((a, b) => a + b, 0) / durations.length);
      avgDuration = fmtMins(avg);
    }

    const onTime = total - late;
    return { present: total, onTime, late, total, avgDuration };
  }, [records]);

  const filteredRecords = useMemo(() => {
    let result = records;
    if (activeFilter === 'on_time') result = result.filter(r => r.status === ATTENDANCE_STATUS.PRESENT);
    else if (activeFilter === 'late') result = result.filter(r => r.status === ATTENDANCE_STATUS.LATE);

    if (selectedDepts.length > 0 && !selectedDepts.includes('All')) {
      result = result.filter(r => {
        const emp = employeeMap[r.employeeId];
        return emp?.department && selectedDepts.includes(emp.department);
      });
    }

    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      result = result.filter(r => (r.employeeName ?? '').toLowerCase().includes(q));
    }
    return result;
  }, [records, activeFilter, searchQuery, selectedDepts, employeeMap]);

  const renderRecord = ({ item, index }) => {
    const color      = statusColor(item.status);
    const bgColor    = statusBgColor(item.status);
    const emp        = employeeMap[item.employeeId] ?? {};
    const isExpanded = expandedId === (item.id ?? item.employeeId);
    const { totalMins, breakMins, workMins } = computeWorkBreak(item);
    const timelineEvents = isExpanded ? buildTimeline(item) : [];

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => setExpandedId(isExpanded ? null : (item.id ?? item.employeeId))}
        onLongPress={() => navigation.navigate('EmployeeDetail', {
          employeeId:   item.employeeId,
          employeeName: item.employeeName,
          employeeData: emp,
        })}
        activeOpacity={0.85}
        delayLongPress={350}
      >
        <View style={[styles.cardLeftBar, { backgroundColor: color }]} />
        <View style={styles.cardBody}>
          {/* Top row: name + badge + caret */}
          <View style={styles.topRow}>
            <View style={styles.nameBlock}>
              <Text style={styles.cardIndex}>{index + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardName}>{item.employeeName ?? '—'}</Text>
                {(emp.jobTitle || emp.department) ? (
                  <Text style={styles.cardRole}>
                    {[emp.jobTitle, emp.department].filter(Boolean).join(' · ')}
                  </Text>
                ) : null}
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.badge, { backgroundColor: bgColor }]}>
                <Text style={[styles.badgeTxt, { color }]}>
                  {item.status?.toUpperCase() ?? '—'}
                </Text>
              </View>
              <Text style={styles.caret}>{isExpanded ? '▲' : '▼'}</Text>
            </View>
          </View>

          {/* Meta: ID + phone */}
          <View style={styles.metaRow}>
            <Text style={styles.metaTxt}>ID: {emp.employeeId ?? item.employeeId?.slice(0, 8) ?? '—'}</Text>
            {emp.phone ? (
              <Text style={styles.metaTxt}>📞 {emp.phone}</Text>
            ) : null}
          </View>

          {/* Times row */}
          <View style={styles.timesRow}>
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Check In</Text>
              <Text style={[styles.timeVal, { color: COLORS.success }]}>
                {formatTime(item.checkInTime)}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Check Out</Text>
              <Text style={styles.timeVal}>
                {item.checkOutTime ? formatTime(item.checkOutTime) : '—'}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Total</Text>
              <Text style={[styles.timeVal, { color: COLORS.primary }]}>
                {item.checkOutTime ? fmtMins(totalMins) : '—'}
              </Text>
            </View>
          </View>

          {/* Hours row */}
          <View style={styles.hoursRow}>
            <View style={styles.hourItem}>
              <View style={[styles.hourDot, { backgroundColor: COLORS.success }]} />
              <Text style={styles.hourLbl}>Worked</Text>
              <Text style={[styles.hourVal, { color: COLORS.success }]}>
                {item.checkOutTime ? fmtMins(workMins) : '—'}
              </Text>
            </View>
            <View style={styles.hourItem}>
              <View style={[styles.hourDot, { backgroundColor: COLORS.warning }]} />
              <Text style={styles.hourLbl}>Break</Text>
              <Text style={[styles.hourVal, { color: COLORS.warning }]}>
                {item.checkOutTime ? fmtMins(breakMins) : '—'}
              </Text>
            </View>
            {(item.sessions?.length ?? 0) > 1 && (
              <View style={styles.hourItem}>
                <View style={[styles.hourDot, { backgroundColor: COLORS.info }]} />
                <Text style={styles.hourLbl}>Sessions</Text>
                <Text style={[styles.hourVal, { color: COLORS.info }]}>{item.sessions.length}</Text>
              </View>
            )}
          </View>

          {/* Expanded timeline */}
          {isExpanded && timelineEvents.length > 0 && (
            <View style={styles.timelineWrap}>
              {timelineEvents.map((evt, idx) => {
                const isLast = idx === timelineEvents.length - 1;
                return (
                  <View key={evt.key} style={styles.timelineRow}>
                    <View style={styles.timelineLeft}>
                      <View style={[
                        styles.timelineDot,
                        evt.filled
                          ? { backgroundColor: evt.color, borderColor: evt.color }
                          : { backgroundColor: COLORS.card, borderColor: evt.color, borderWidth: 2 },
                      ]} />
                      {!isLast && <View style={[styles.timelineLine, { backgroundColor: COLORS.border }]} />}
                    </View>
                    <View style={styles.timelineContent}>
                      {evt.time && (
                        <Text style={[styles.timelineTime, { color: evt.color }]}>{evt.time}</Text>
                      )}
                      <Text style={[
                        styles.timelineLabel,
                        !evt.time && { color: COLORS.textMuted, fontStyle: 'italic' },
                      ]}>
                        {evt.label}
                      </Text>
                    </View>
                  </View>
                );
              })}
              <Text style={styles.timelineHint}>Long-press card to view full employee history</Text>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  // ── Custom Picker Modal ─────────────────────────────────────────────────────
  const PickerModal = ({ visible, onClose, onSelect, options, title, selectedKeys, multi = false }) => (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.pickerSheet}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}><Text style={styles.closeTxt}>Done</Text></TouchableOpacity>
          </View>
          <FlatList
            data={options}
            keyExtractor={item => item.key}
            renderItem={({ item }) => {
              const isActive = multi
                ? selectedKeys.includes(item.key)
                : selectedKeys === item.key;

              return (
                <TouchableOpacity
                  style={[styles.pickerItem, isActive && styles.pickerItemActive]}
                  onPress={() => {
                    if (multi) {
                      if (item.key === 'All') {
                        onSelect(['All']);
                      } else {
                        let next = selectedKeys.filter(k => k !== 'All');
                        if (next.includes(item.key)) {
                          next = next.filter(k => k !== item.key);
                        } else {
                          next.push(item.key);
                        }
                        if (next.length === 0) next = ['All'];
                        onSelect(next);
                      }
                    } else {
                      onSelect(item.key);
                      onClose();
                    }
                  }}
                >
                  <Text style={[styles.pickerItemTxt, isActive && styles.pickerItemTxtActive]}>{item.label}</Text>
                  {isActive && <Text style={styles.checkIcon}>✓</Text>}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );

  const [statusPickerOpen, setStatusPickerOpen] = useState(false);
  const [deptPickerOpen, setDeptPickerOpen]     = useState(false);

  // ── Export state ────────────────────────────────────────────────────────────
  const [exportOpen, setExportOpen]               = useState(false);
  const [exportStart, setExportStart]             = useState(() => subDays(new Date(), 6));
  const [exportEnd, setExportEnd]                 = useState(() => new Date());
  const [exportPickTarget, setExportPickTarget]   = useState(null); // 'start' | 'end' | null
  const [expCalView, setExpCalView]               = useState(() => new Date());
  const [expCalMode, setExpCalMode]               = useState('day');
  const [exportLoading, setExportLoading]         = useState(false);

  const handleExport = async () => {
    setExportLoading(true);
    try {
      const startKey = format(exportStart, 'yyyy-MM-dd');
      const endKey   = format(exportEnd,   'yyyy-MM-dd');
      const rangeMap = await AttendanceService.getRecordsForDateRange(startKey, endKey);
      const totalRows = Object.values(rangeMap).reduce((s, r) => s + r.length, 0);
      if (totalRows === 0) {
        Alert.alert('No Data', 'No attendance records found for the selected date range.');
        return;
      }

      const isMultiDay = startKey !== endKey;
      const dateKeys   = Object.keys(rangeMap).sort();
      const csv        = isMultiDay
        ? generateMatrixCSV(dateKeys, rangeMap, employeeMap)
        : generateCSV(rangeMap, employeeMap);
      const filename = `Attendance_${startKey}_to_${endKey}.csv`;

      // Write CSV to app cache dir (writable on all Android versions without permissions).
      const path = `${RNFS.CachesDirectoryPath}/${filename}`;
      await RNFS.writeFile(path, csv, 'utf8');

      await RNShare.open({
        url:           `file://${path}`,
        type:          'text/csv',
        filename,
        title:         'Export Attendance Report',
        subject:       `Attendance Report ${startKey} to ${endKey}`,
        failOnCancel:  false,
      });
    } catch (err) {
      if (err?.message !== 'User did not share') {
        Alert.alert('Export Failed', err?.message ?? 'Could not export data. Please try again.');
      }
    } finally {
      setExportLoading(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Attendance Report</Text>
        <TouchableOpacity style={styles.exportBtn} onPress={() => setExportOpen(true)}>
          <Text style={styles.exportBtnTxt}>📊 Export</Text>
        </TouchableOpacity>
      </View>

      {/* Date navigator */}
      <View style={styles.datePicker}>
        <TouchableOpacity style={styles.arrow} onPress={() => changeDate('prev')}>
          <Text style={styles.arrowTxt}>‹</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.dateLabelWrap} onPress={() => { setCalViewDate(selectedDate); setCalendarOpen(true); }} activeOpacity={0.6}>
          <Text style={styles.dateLabel}>{formatDate(dateKey)}</Text>
          {dateKey === todayKey ? (
            <View style={styles.todayBadge}>
              <Text style={styles.todayBadgeTxt}>Today</Text>
            </View>
          ) : isSunday ? (
            <View style={[styles.todayBadge, { backgroundColor: COLORS.border }]}>
              <Text style={[styles.todayBadgeTxt, { color: COLORS.textSecondary }]}>Sunday · Holiday</Text>
            </View>
          ) : (
            <Text style={styles.tapToPickTxt}>▼ Tap to pick date</Text>
          )}
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.arrow, isFuture && styles.arrowDisabled]}
          onPress={() => !isFuture && changeDate('next')}
          disabled={isFuture}
        >
          <Text style={[styles.arrowTxt, isFuture && { color: COLORS.border }]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Summary cards */}
      <View style={styles.summaryRow}>
        {[
          { label: 'Present',      val: summary.present,     color: COLORS.success, bg: COLORS.successLight },
          { label: 'Late',         val: summary.late,        color: COLORS.warning, bg: COLORS.warningLight },
          { label: 'Total',        val: summary.total,       color: COLORS.primary, bg: COLORS.primaryLight },
          { label: 'Avg Duration', val: summary.avgDuration, color: COLORS.info,    bg: COLORS.infoLight },
        ].map(s => (
          <View key={s.label} style={[styles.summaryCard, { backgroundColor: s.bg }]}>
            <Text style={[styles.summaryVal, { color: s.color }]}>{s.val}</Text>
            <Text style={[styles.summaryLbl, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by employee name..."
          placeholderTextColor={COLORS.textMuted}
          value={searchQuery}
          onChangeText={setSearchQuery}
          returnKeyType="search"
          clearButtonMode="while-editing"
        />
        {searchQuery.length > 0 && (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
            <Text style={styles.clearBtnTxt}>✕</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Status Filter Bar */}
      <View style={styles.filterBarWrap}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterBarContent}
        >
          {FILTER_OPTIONS.map(opt => {
            const isActive = activeFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setActiveFilter(opt.key)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterPillTxt, isActive && styles.filterPillTxtActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* Department Dropdown */}
      <View style={styles.deptRow}>
        <TouchableOpacity
          style={styles.deptBtn}
          onPress={() => setDeptPickerOpen(true)}
        >
          <Text style={styles.deptLbl}>Filter by Department</Text>
          <View style={styles.deptValRow}>
            <Text style={styles.deptVal} numberOfLines={1}>
              {selectedDepts.join(', ')}
            </Text>
            <Text style={styles.deptIcon}>▼</Text>
          </View>
        </TouchableOpacity>
      </View>

      <PickerModal
        visible={deptPickerOpen}
        onClose={() => setDeptPickerOpen(false)}
        onSelect={(val) => setSelectedDepts([val])}
        options={availableDepts.map(d => ({ key: d, label: d }))}
        title="Filter by Department"
        selectedKeys={selectedDepts[0]}
        multi={false}
      />

      {/* Records */}
      {isSunday ? (
        <View style={styles.empty}>
          <Text style={styles.emptyIcon}>🗓️</Text>
          <Text style={styles.emptyTxt}>Sunday — Office Holiday</Text>
          <Text style={styles.emptyHint}>No attendance is recorded on Sundays.</Text>
        </View>
      ) : error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTxt}>Failed to load records.</Text>
          <Text style={styles.emptyHint}>{error}</Text>
        </View>
      ) : loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={COLORS.primary} size="large" />
        </View>
      ) : (
        <FlatList
          data={filteredRecords}
          keyExtractor={item => item.id ?? Math.random().toString()}
          renderItem={renderRecord}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={onRefresh} colors={[COLORS.primary]} />
          }
          ListHeaderComponent={
            <View style={styles.listHeader}>
              <Text style={styles.listHeaderTxt}>
                {filteredRecords.length} record{filteredRecords.length !== 1 ? 's' : ''}
                {activeFilter !== 'all' ? ` · ${FILTER_OPTIONS.find(o => o.key === activeFilter)?.label}` : ''}
              </Text>
            </View>
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📅</Text>
              <Text style={styles.emptyTxt}>No attendance records for this date.</Text>
            </View>
          }
        />
      )}

      {/* ── Export Modal ─────────────────────────────────────────────────── */}
      <Modal
        visible={exportOpen}
        transparent
        animationType="slide"
        onRequestClose={() => { setExportOpen(false); setExportPickTarget(null); }}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.exportSheet}>
            {/* Sheet header */}
            <View style={styles.exportSheetHeader}>
              <TouchableOpacity onPress={() => { setExportOpen(false); setExportPickTarget(null); }}>
                <Text style={styles.exportCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <Text style={styles.exportSheetTitle}>Export to Excel</Text>
              <View style={{ width: 60 }} />
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>

              {/* Date Range Buttons */}
              <Text style={styles.exportSectionLbl}>Date Range</Text>
              <View style={styles.exportDatesRow}>
                <TouchableOpacity
                  style={[styles.exportDateBtn, exportPickTarget === 'start' && styles.exportDateBtnActive]}
                  onPress={() => {
                    if (exportPickTarget === 'start') { setExportPickTarget(null); return; }
                    setExpCalView(exportStart);
                    setExpCalMode('day');
                    setExportPickTarget('start');
                  }}
                >
                  <Text style={styles.exportDateBtnLbl}>FROM</Text>
                  <Text style={styles.exportDateBtnVal}>{format(exportStart, 'MMM d, yyyy')}</Text>
                </TouchableOpacity>
                <Text style={styles.exportDateArrow}>→</Text>
                <TouchableOpacity
                  style={[styles.exportDateBtn, exportPickTarget === 'end' && styles.exportDateBtnActive]}
                  onPress={() => {
                    if (exportPickTarget === 'end') { setExportPickTarget(null); return; }
                    setExpCalView(exportEnd);
                    setExpCalMode('day');
                    setExportPickTarget('end');
                  }}
                >
                  <Text style={styles.exportDateBtnLbl}>TO</Text>
                  <Text style={styles.exportDateBtnVal}>{format(exportEnd, 'MMM d, yyyy')}</Text>
                </TouchableOpacity>
              </View>

              {/* Inline calendar — shown when a date is being picked */}
              {exportPickTarget !== null && (
                <View style={styles.exportCal}>
                  {/* Cal header */}
                  <View style={styles.calHeader}>
                    <TouchableOpacity onPress={() => {
                      if (expCalMode === 'day') setExpCalView(prev => setMonth(prev, prev.getMonth() - 1));
                      else if (expCalMode === 'year') setExpCalView(prev => setYear(prev, prev.getFullYear() - 10));
                    }}>
                      <Text style={styles.calNav}>‹</Text>
                    </TouchableOpacity>
                    <View style={styles.calTitleRow}>
                      <TouchableOpacity onPress={() => setExpCalMode(expCalMode === 'month' ? 'day' : 'month')}>
                        <Text style={[styles.calTitlePart, expCalMode === 'month' && styles.calTitleActive]}>
                          {format(expCalView, 'MMMM')}
                        </Text>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => setExpCalMode(expCalMode === 'year' ? 'day' : 'year')}>
                        <Text style={[styles.calTitlePart, expCalMode === 'year' && styles.calTitleActive]}>
                          {format(expCalView, 'yyyy')}
                        </Text>
                      </TouchableOpacity>
                    </View>
                    <TouchableOpacity onPress={() => {
                      if (expCalMode === 'day') setExpCalView(prev => setMonth(prev, prev.getMonth() + 1));
                      else if (expCalMode === 'year') setExpCalView(prev => setYear(prev, prev.getFullYear() + 10));
                    }}>
                      <Text style={styles.calNav}>›</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Year picker */}
                  {expCalMode === 'year' && (
                    <View style={{ maxHeight: 180 }}>
                      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.calYearRollContent}>
                        {Array.from({ length: 10 }, (_, i) => {
                          const y = new Date().getFullYear() - 4 + i;
                          const isActive = expCalView.getFullYear() === y;
                          return (
                            <TouchableOpacity
                              key={y}
                              style={[styles.calYearRollItem, isActive && styles.calYearRollItemActive]}
                              onPress={() => { setExpCalView(prev => setYear(prev, y)); setExpCalMode('month'); }}
                            >
                              <Text style={[styles.calYearRollTxt, isActive && styles.calYearRollTxtActive]}>{y}</Text>
                            </TouchableOpacity>
                          );
                        })}
                      </ScrollView>
                    </View>
                  )}

                  {/* Month picker */}
                  {expCalMode === 'month' && (
                    <View style={styles.calPickerGrid}>
                      {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => {
                        const isActive = expCalView.getMonth() === i;
                        return (
                          <TouchableOpacity
                            key={m}
                            style={[styles.calPickerCell, isActive && styles.calPickerCellActive]}
                            onPress={() => { setExpCalView(prev => setMonth(prev, i)); setExpCalMode('day'); }}
                          >
                            <Text style={[styles.calPickerTxt, isActive && styles.calPickerTxtActive]}>{m}</Text>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  {/* Day grid */}
                  {expCalMode === 'day' && (
                    <>
                      <View style={styles.calWeekRow}>
                        {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
                          <Text key={d} style={styles.calWeekDay}>{d}</Text>
                        ))}
                      </View>
                      <View style={styles.calGrid}>
                        {(() => {
                          const firstDay  = getDay(startOfMonth(expCalView));
                          const totalDays = getDaysInMonth(expCalView);
                          const today     = new Date();
                          const cells     = [];
                          for (let i = 0; i < firstDay; i++) cells.push(<View key={`e${i}`} style={styles.calCell} />);
                          for (let d = 1; d <= totalDays; d++) {
                            const cellDate  = new Date(expCalView.getFullYear(), expCalView.getMonth(), d);
                            const isFut     = cellDate > today;
                            const isStart   = isSameDay(cellDate, exportStart);
                            const isEnd     = isSameDay(cellDate, exportEnd);
                            const isSelected = exportPickTarget === 'start' ? isStart : isEnd;
                            const inRange   = cellDate >= exportStart && cellDate <= exportEnd;
                            cells.push(
                              <TouchableOpacity
                                key={d}
                                style={[
                                  styles.calCell,
                                  isSelected && styles.calCellSelected,
                                  !isSelected && inRange && styles.calCellInRange,
                                ]}
                                onPress={() => {
                                  if (isFut) return;
                                  if (exportPickTarget === 'start') {
                                    setExportStart(cellDate);
                                    if (cellDate > exportEnd) setExportEnd(cellDate);
                                    setExportPickTarget('end');
                                    setExpCalView(exportEnd > cellDate ? exportEnd : cellDate);
                                  } else {
                                    if (cellDate < exportStart) {
                                      setExportStart(cellDate);
                                      setExportEnd(exportStart);
                                    } else {
                                      setExportEnd(cellDate);
                                    }
                                    setExportPickTarget(null);
                                  }
                                }}
                                disabled={isFut}
                              >
                                <Text style={[
                                  styles.calDayTxt,
                                  isSelected && styles.calDayTxtSelected,
                                  !isSelected && inRange && { color: COLORS.primary },
                                  isFut && { color: COLORS.border },
                                ]}>{d}</Text>
                              </TouchableOpacity>
                            );
                          }
                          return cells;
                        })()}
                      </View>
                    </>
                  )}
                </View>
              )}

              {/* Quick presets */}
              <Text style={styles.exportSectionLbl}>Quick Select</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.exportPresetsRow}>
                {[
                  { label: 'Today',       fn: () => { setExportStart(new Date()); setExportEnd(new Date()); } },
                  { label: 'Last 7 Days', fn: () => { setExportStart(subDays(new Date(), 6)); setExportEnd(new Date()); } },
                  { label: 'This Month',  fn: () => { setExportStart(startOfMonth(new Date())); setExportEnd(new Date()); } },
                  { label: 'Last 30 Days',fn: () => { setExportStart(subDays(new Date(), 29)); setExportEnd(new Date()); } },
                  {
                    label: 'Last Month',
                    fn: () => {
                      const lastDay = subDays(startOfMonth(new Date()), 1);
                      setExportStart(startOfMonth(lastDay));
                      setExportEnd(lastDay);
                    },
                  },
                ].map(p => (
                  <TouchableOpacity
                    key={p.label}
                    style={styles.exportPreset}
                    onPress={() => { p.fn(); setExportPickTarget(null); }}
                  >
                    <Text style={styles.exportPresetTxt}>{p.label}</Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>

              {/* Range summary */}
              <View style={styles.exportInfoBox}>
                <Text style={styles.exportInfoTxt}>
                  {`${Math.max(1, Math.round((exportEnd - exportStart) / 86400000) + 1)} day(s)  ·  ${format(exportStart, 'MMM d')} – ${format(exportEnd, 'MMM d, yyyy')}`}
                </Text>
                <Text style={styles.exportInfoSub}>
                  All employee records in this range will be exported
                </Text>
              </View>

              {/* Columns preview */}
              <View style={styles.exportColumnsBox}>
                <Text style={styles.exportColumnsTxt}>
                  Columns: Date · Employee · ID · Department · Job Title · Phone · Status · Check-In · Check-Out · Working Hrs · Break · Total · Sessions · Work Status
                </Text>
              </View>

              {/* Export button */}
              <TouchableOpacity
                style={[styles.exportDoBtn, exportLoading && { opacity: 0.6 }]}
                onPress={handleExport}
                disabled={exportLoading}
              >
                {exportLoading
                  ? <ActivityIndicator color="#fff" size="small" />
                  : <Text style={styles.exportDoBtnTxt}>📤  Export CSV for Excel</Text>
                }
              </TouchableOpacity>

              <Text style={styles.exportHint}>
                The share sheet will offer options to open directly in Google Sheets, save to Drive, send via email, etc.
              </Text>
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Calendar Modal */}
      <Modal visible={calendarOpen} transparent animationType="fade" onRequestClose={() => setCalendarOpen(false)}>
        <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setCalendarOpen(false)}>
          <TouchableOpacity activeOpacity={1} style={styles.calendarCard}>

            {/* Header — tappable month and year */}
            <View style={styles.calHeader}>
              <TouchableOpacity onPress={() => {
                if (calMode === 'day') setCalViewDate(prev => setMonth(prev, prev.getMonth() - 1));
                else if (calMode === 'year') setCalViewDate(prev => setYear(prev, prev.getFullYear() - 12));
              }}>
                <Text style={styles.calNav}>‹</Text>
              </TouchableOpacity>
              <View style={styles.calTitleRow}>
                <TouchableOpacity onPress={() => setCalMode(calMode === 'month' ? 'day' : 'month')}>
                  <Text style={[styles.calTitlePart, calMode === 'month' && styles.calTitleActive]}>
                    {format(calViewDate, 'MMMM')}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setCalMode(calMode === 'year' ? 'day' : 'year')}>
                  <Text style={[styles.calTitlePart, calMode === 'year' && styles.calTitleActive]}>
                    {format(calViewDate, 'yyyy')}
                  </Text>
                </TouchableOpacity>
              </View>
              <TouchableOpacity onPress={() => {
                if (calMode === 'day') setCalViewDate(prev => setMonth(prev, prev.getMonth() + 1));
                else if (calMode === 'year') setCalViewDate(prev => setYear(prev, prev.getFullYear() + 12));
              }}>
                <Text style={styles.calNav}>›</Text>
              </TouchableOpacity>
            </View>

            {/* ── YEAR MODE (Roll) ── */}
            {calMode === 'year' && (
              <View style={styles.calYearRollWrap}>
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  contentContainerStyle={styles.calYearRollContent}
                >
                  {Array.from({ length: 41 }, (_, i) => {
                    const y = new Date().getFullYear() - 20 + i;
                    const isActive = calViewDate.getFullYear() === y;
                    return (
                      <TouchableOpacity
                        key={y}
                        style={[styles.calYearRollItem, isActive && styles.calYearRollItemActive]}
                        onPress={() => {
                          setCalViewDate(prev => setYear(prev, y));
                          setCalMode('month');
                        }}
                      >
                        <Text style={[styles.calYearRollTxt, isActive && styles.calYearRollTxtActive]}>
                          {y}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </ScrollView>
              </View>
            )}

            {/* ── MONTH MODE ── */}
            {calMode === 'month' && (
              <View style={styles.calPickerGrid}>
                {['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'].map((m, i) => {
                  const isActive = calViewDate.getMonth() === i;
                  const isCurrent = new Date().getMonth() === i && calViewDate.getFullYear() === new Date().getFullYear();
                  return (
                    <TouchableOpacity
                      key={m}
                      style={[styles.calPickerCell, isActive && styles.calPickerCellActive, isCurrent && !isActive && styles.calPickerCellCurrent]}
                      onPress={() => { setCalViewDate(prev => setMonth(prev, i)); setCalMode('day'); }}
                      activeOpacity={0.6}
                    >
                      <Text style={[styles.calPickerTxt, isActive && styles.calPickerTxtActive, isCurrent && !isActive && { color: COLORS.primary }]}>{m}</Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            )}

            {/* ── DAY MODE ── */}
            {calMode === 'day' && (
              <>
                {/* Weekday labels */}
                <View style={styles.calWeekRow}>
                  {['Su','Mo','Tu','We','Th','Fr','Sa'].map(d => (
                    <Text key={d} style={styles.calWeekDay}>{d}</Text>
                  ))}
                </View>
                {/* Day grid */}
                <View style={styles.calGrid}>
                  {(() => {
                    const firstDay = getDay(startOfMonth(calViewDate));
                    const totalDays = getDaysInMonth(calViewDate);
                    const today = new Date();
                    const cells = [];
                    for (let i = 0; i < firstDay; i++) cells.push(<View key={`e${i}`} style={styles.calCell} />);
                    for (let d = 1; d <= totalDays; d++) {
                      const cellDate = new Date(calViewDate.getFullYear(), calViewDate.getMonth(), d);
                      const isToday = isSameDay(cellDate, today);
                      const isSelected = isSameDay(cellDate, selectedDate);
                      const isFut = cellDate > today;
                      cells.push(
                        <TouchableOpacity
                          key={d}
                          style={[styles.calCell, isSelected && styles.calCellSelected, isToday && !isSelected && styles.calCellToday]}
                          onPress={() => { if (!isFut) { setSelectedDate(cellDate); setCalendarOpen(false); setCalMode('day'); }}}
                          disabled={isFut}
                          activeOpacity={0.6}
                        >
                          <Text style={[
                            styles.calDayTxt,
                            isSelected && styles.calDayTxtSelected,
                            isToday && !isSelected && { color: COLORS.primary, fontWeight: '800' },
                            isFut && { color: COLORS.border },
                          ]}>{d}</Text>
                        </TouchableOpacity>
                      );
                    }
                    return cells;
                  })()}
                </View>
              </>
            )}

            {/* Today shortcut */}
            <TouchableOpacity style={styles.calTodayBtn} onPress={() => { setSelectedDate(new Date()); setCalendarOpen(false); setCalMode('day'); }}>
              <Text style={styles.calTodayBtnTxt}>Go to Today</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        </TouchableOpacity>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },

  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pageTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },

  // Export button (header)
  exportBtn: {
    backgroundColor: COLORS.primaryLight,
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 7,
  },
  exportBtnTxt: { color: COLORS.primary, fontWeight: '700', fontSize: 13 },

  // Export modal sheet
  exportSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '93%',
    marginTop: 'auto',
  },
  exportSheetHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 18,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  exportSheetTitle: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  exportCancelTxt: { color: COLORS.textSecondary, fontWeight: '600', fontSize: 15, width: 60 },

  exportSectionLbl: {
    fontSize: 11, color: COLORS.textMuted, textTransform: 'uppercase',
    fontWeight: '700', letterSpacing: 0.5,
    marginTop: 20, marginBottom: 10, paddingHorizontal: 20,
  },
  exportDatesRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 20, gap: 10,
  },
  exportDateBtn: {
    flex: 1, backgroundColor: COLORS.background, borderRadius: 14,
    padding: 14, borderWidth: 1.5, borderColor: COLORS.border,
  },
  exportDateBtnActive: { borderColor: COLORS.primary, backgroundColor: '#EFF6FF' },
  exportDateBtnLbl: {
    fontSize: 9, color: COLORS.textMuted, fontWeight: '800',
    textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4,
  },
  exportDateBtnVal: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  exportDateArrow: { fontSize: 18, color: COLORS.textMuted, fontWeight: '600' },

  exportCal: {
    marginHorizontal: 20, marginTop: 12,
    backgroundColor: COLORS.background,
    borderRadius: 16, padding: 12,
    borderWidth: 1, borderColor: COLORS.border,
  },

  exportPresetsRow: { paddingHorizontal: 20, gap: 8 },
  exportPreset: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20,
  },
  exportPresetTxt: { color: COLORS.primary, fontSize: 13, fontWeight: '700' },

  exportInfoBox: {
    marginHorizontal: 20, marginTop: 16,
    backgroundColor: COLORS.infoLight,
    borderRadius: 12, padding: 14,
  },
  exportInfoTxt: { color: COLORS.info, fontSize: 14, fontWeight: '700', textAlign: 'center' },
  exportInfoSub: { color: COLORS.info, fontSize: 11, textAlign: 'center', marginTop: 4, opacity: 0.8 },

  exportColumnsBox: {
    marginHorizontal: 20, marginTop: 10,
    backgroundColor: COLORS.background,
    borderRadius: 10, padding: 12,
    borderWidth: 1, borderColor: COLORS.border,
  },
  exportColumnsTxt: { color: COLORS.textMuted, fontSize: 10, lineHeight: 16 },

  exportDoBtn: {
    marginHorizontal: 20, marginTop: 16,
    backgroundColor: COLORS.primary,
    borderRadius: 16, paddingVertical: 16,
    alignItems: 'center',
  },
  exportDoBtnTxt: { color: '#fff', fontSize: 16, fontWeight: '800', letterSpacing: 0.3 },
  exportHint: {
    fontSize: 12, color: COLORS.textMuted,
    textAlign: 'center', marginTop: 12, marginHorizontal: 32,
  },

  // In-range day highlight for export calendar
  calCellInRange: { backgroundColor: '#DBEAFE' },

  datePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 14,
  },
  arrow: {
    width: 40, height: 40, borderRadius: 12,
    backgroundColor: COLORS.card,
    justifyContent: 'center', alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border, elevation: 1,
  },
  arrowDisabled: { opacity: 0.4 },
  arrowTxt: { fontSize: 24, color: COLORS.primary, fontWeight: '600', lineHeight: 28 },
  dateLabelWrap: { alignItems: 'center', flex: 1 },
  dateLabel: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  todayBadge: {
    marginTop: 4, backgroundColor: COLORS.primaryLight,
    borderRadius: 10, paddingHorizontal: 8, paddingVertical: 2,
  },
  todayBadgeTxt: { fontSize: 10, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase' },
  tapToPickTxt: { fontSize: 10, color: COLORS.textMuted, marginTop: 3 },

  summaryRow: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 4, gap: 8 },
  summaryCard: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  summaryVal: { fontSize: 16, fontWeight: '800' },
  summaryLbl: { fontSize: 9, fontWeight: '700', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.3, textAlign: 'center' },

  // Status Pills
  filterBarWrap: { marginBottom: 8 },
  filterBarContent: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterPillTxt: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  filterPillTxtActive: { color: COLORS.white },

  // Dept Dropdown
  deptRow: { paddingHorizontal: 16, marginBottom: 12 },
  deptBtn: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  deptLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', fontWeight: '700', marginBottom: 2 },
  deptValRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deptVal: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  deptIcon: { fontSize: 10, color: COLORS.textMuted },

  pickerSheet: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: '70%',
    paddingBottom: 40,
    marginTop: 'auto',
  },
  pickerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  pickerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  closeTxt: { color: COLORS.primary, fontWeight: '700', fontSize: 15 },
  pickerItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 0.5,
    borderBottomColor: COLORS.border,
  },
  pickerItemActive: { backgroundColor: COLORS.primaryLight + '44' },
  pickerItemTxt: { fontSize: 15, color: COLORS.text },
  pickerItemTxtActive: { color: COLORS.primary, fontWeight: '700' },
  checkIcon: { color: COLORS.primary, fontSize: 18 },

  listHeader: { paddingHorizontal: 16, paddingBottom: 8 },
  listHeaderTxt: { fontSize: 13, color: COLORS.textSecondary, fontWeight: '600' },

  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingHorizontal: 16, paddingBottom: 32 },

  // Record card
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardLeftBar: { width: 4 },
  cardBody: { flex: 1, padding: 14 },

  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  nameBlock: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, marginRight: 8 },
  cardIndex: { fontSize: 12, color: COLORS.textMuted, width: 22, fontWeight: '600', paddingTop: 2 },
  cardName: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  cardRole: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },

  badge: { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },

  metaRow: { flexDirection: 'row', gap: 16, marginBottom: 10 },
  metaTxt: { fontSize: 11, color: COLORS.textSecondary },

  timesRow: {
    flexDirection: 'row', alignItems: 'center',
    borderTopWidth: 1, borderTopColor: COLORS.border,
    paddingTop: 10, marginBottom: 10,
  },
  timeItem: { flex: 1, alignItems: 'center' },
  timeDivider: { width: 1, height: 26, backgroundColor: COLORS.border },
  timeLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  timeVal: { fontSize: 12, fontWeight: '700', color: COLORS.text },

  hoursRow: {
    flexDirection: 'row', gap: 12,
    borderTopWidth: 1, borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  hourItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  hourDot: { width: 8, height: 8, borderRadius: 4 },
  hourLbl: { fontSize: 11, color: COLORS.textSecondary },
  hourVal: { fontSize: 12, fontWeight: '700' },
  caret:   { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },

  // Timeline (expanded)
  timelineWrap: { marginTop: 14, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 14, paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', minHeight: 36 },
  timelineLeft: { width: 20, alignItems: 'center' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 3 },
  timelineLine: { flex: 1, width: 2, borderRadius: 1, marginTop: 2 },
  timelineContent: { flex: 1, paddingLeft: 10, paddingBottom: 12 },
  timelineTime: { fontSize: 14, fontWeight: '800', marginBottom: 1 },
  timelineLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },
  timelineHint: { fontSize: 10, color: COLORS.textMuted, fontStyle: 'italic', marginTop: 6, textAlign: 'center' },

  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTxt: { fontSize: 15, fontWeight: '700', color: COLORS.textSecondary },
  emptyHint: { fontSize: 13, color: COLORS.textMuted, marginTop: 6, textAlign: 'center' },

  // Search bar
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 16,
    marginBottom: 8,
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 12,
    height: 44,
  },
  searchIcon: { fontSize: 16, marginRight: 8, opacity: 0.6 },
  searchInput: { flex: 1, fontSize: 14, color: COLORS.text, paddingVertical: 0 },
  clearBtn: { padding: 4 },
  clearBtnTxt: { fontSize: 16, color: COLORS.textMuted, fontWeight: '700' },

  // Calendar modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  calendarCard: {
    width: Dimensions.get('window').width - 48,
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    elevation: 10,
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 },
  },
  calHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  calNav: { fontSize: 28, color: COLORS.primary, fontWeight: '700', paddingHorizontal: 8 },
  calTitleRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  calTitlePart: { fontSize: 17, fontWeight: '800', color: COLORS.text },
  calTitleActive: { color: COLORS.primary, textDecorationLine: 'underline' },

  // Month & Year picker grids (3×4)
  calPickerGrid: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 8 },
  calPickerCell: {
    width: '25%',
    paddingVertical: 14,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 12,
  },
  calPickerCellActive: { backgroundColor: COLORS.primary },
  calPickerCellCurrent: { backgroundColor: COLORS.primaryLight },
  calPickerTxt: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  calPickerTxtActive: { color: COLORS.white, fontWeight: '800' },

  // Day mode
  calWeekRow: { flexDirection: 'row', marginBottom: 6 },
  calWeekDay: { width: `${100/7}%`, textAlign: 'center', fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  calGrid: { flexDirection: 'row', flexWrap: 'wrap' },
  calCell: {
    width: `${100/7}%`,
    aspectRatio: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  calCellSelected: { backgroundColor: COLORS.primary, borderRadius: 20 },
  calCellToday: { backgroundColor: COLORS.primaryLight, borderRadius: 20 },
  calDayTxt: { fontSize: 14, fontWeight: '600', color: COLORS.text },
  calDayTxtSelected: { color: COLORS.white, fontWeight: '800' },
  calTodayBtn: {
    marginTop: 14,
    alignSelf: 'center',
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 20,
    paddingVertical: 8,
    borderRadius: 16,
  },
  calTodayBtnTxt: { fontSize: 13, fontWeight: '700', color: COLORS.primary },

  // Department pills
  deptPill: {
    paddingHorizontal: 12, paddingVertical: 6, borderRadius: 10,
    backgroundColor: COLORS.background, borderWidth: 1, borderColor: COLORS.border,
  },
  deptPillActive: { backgroundColor: COLORS.info, borderColor: COLORS.info },
  deptPillTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  deptPillTxtActive: { color: COLORS.white },

  // Year mode (roll)
  calYearRollWrap: { height: 260, marginBottom: 10 },
  calYearRollContent: { paddingVertical: 10 },
  calYearRollItem: {
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 12,
    marginHorizontal: 40,
  },
  calYearRollItemActive: { backgroundColor: COLORS.primaryLight },
  calYearRollTxt: { fontSize: 18, fontWeight: '600', color: COLORS.textSecondary },
  calYearRollTxtActive: { color: COLORS.primary, fontWeight: '800', fontSize: 22 },
});

export default ReportsScreen;
