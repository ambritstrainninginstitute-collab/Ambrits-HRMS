import React, { useState, useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import {
  format,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
  isSameMonth,
  isToday,
  addMonths,
  subMonths,
} from 'date-fns';

import { HARDWARE_START_DATE } from '../utils/constants';

/**
 * AttendanceCalendar - Month grid visualization for attendance records
 * @param {Array|Object} records - Attendance records array or key-value map by yyyy-MM-dd
 * @param {Function} onSelectDate - Callback when a day cell is tapped (dateStr, record)
 */
export default function AttendanceCalendar({ records = [], onSelectDate }) {
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [selectedDateStr, setSelectedDateStr] = useState(format(new Date(), 'yyyy-MM-dd'));

  // Build lookup map: 'yyyy-MM-dd' -> record
  const recordMap = useMemo(() => {
    const map = {};
    const extractDateKey = (r) => {
      if (r.date) return r.date;
      if (r.dateKey) return r.dateKey;
      let d = null;
      if (typeof r.checkInTimeMs === 'number') d = new Date(r.checkInTimeMs);
      else if (r.checkInTime?.toDate) d = r.checkInTime.toDate();
      else if (typeof r.checkInTime === 'string') d = new Date(r.checkInTime);
      else if (typeof r.checkInTime === 'number') d = new Date(r.checkInTime);
      if (d && !isNaN(d.getTime())) return format(d, 'yyyy-MM-dd');
      return null;
    };

    if (Array.isArray(records)) {
      records.forEach(r => {
        const key = extractDateKey(r);
        if (key) map[key] = r;
      });
    } else if (records && typeof records === 'object') {
      Object.entries(records).forEach(([k, v]) => {
        if (v) {
          const key = extractDateKey(v) || k;
          map[key] = v;
        }
      });
    }
    return map;
  }, [records]);

  const daysGrid = useMemo(() => {
    const monthStart = startOfMonth(currentMonth);
    const monthEnd = endOfMonth(monthStart);
    const startDate = startOfWeek(monthStart, { weekStartsOn: 0 }); // Sun
    const endDate = endOfWeek(monthEnd, { weekStartsOn: 0 });
    return eachDayOfInterval({ start: startDate, end: endDate });
  }, [currentMonth]);

  const getStatusColor = (dayDate) => {
    const dateStr = format(dayDate, 'yyyy-MM-dd');
    const isSun = dayDate.getDay() === 0;
    const rec = recordMap[dateStr];

    if (rec) {
      const status = (rec.status || '').toLowerCase();
      if (status === 'present' || status === 'completed') return { bg: '#DCFCE7', text: '#15803D', label: 'Present' };
      if (status === 'late') return { bg: '#FEF9C3', text: '#A16207', label: 'Late' };
      if (status === 'leave' || status === 'on_leave') return { bg: '#DBEAFE', text: '#1D4ED8', label: 'Leave' };
      if (status === 'absent') return { bg: '#FEE2E2', text: '#B91C1C', label: 'Absent' };
    }

    if (isSun) return { bg: '#F3F4F6', text: '#9CA3AF', label: 'Sunday' };
    
    // Dates prior to hardware setup (27 July 2026) are not absences
    const setupCutoff = new Date(HARDWARE_START_DATE + 'T00:00:00');
    if (dayDate < setupCutoff) {
      return { bg: '#F8FAFC', text: '#94A3B8', label: 'Before Setup' };
    }

    // Past work days after setup with no record
    if (dayDate < new Date() && !isToday(dayDate) && isSameMonth(dayDate, currentMonth)) {
      return { bg: '#FEE2E2', text: '#B91C1C', label: 'Absent' };
    }

    return { bg: '#FFFFFF', text: '#374151', label: '' };
  };

  const handleDayPress = (dayDate) => {
    const dateStr = format(dayDate, 'yyyy-MM-dd');
    setSelectedDateStr(dateStr);
    if (onSelectDate) onSelectDate(dateStr, recordMap[dateStr] || null);
  };

  return (
    <View style={styles.container}>
      {/* Month Navigation */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.navBtn} onPress={() => setCurrentMonth(subMonths(currentMonth, 1))}>
          <Text style={styles.navText}>◄</Text>
        </TouchableOpacity>
        <Text style={styles.monthTitle}>{format(currentMonth, 'MMMM yyyy')}</Text>
        <TouchableOpacity style={styles.navBtn} onPress={() => setCurrentMonth(addMonths(currentMonth, 1))}>
          <Text style={styles.navText}>►</Text>
        </TouchableOpacity>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#22C55E' }]} /><Text style={styles.legendText}>Present</Text></View>
        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#EAB308' }]} /><Text style={styles.legendText}>Late</Text></View>
        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#EF4444' }]} /><Text style={styles.legendText}>Absent</Text></View>
        <View style={styles.legendItem}><View style={[styles.dot, { backgroundColor: '#3B82F6' }]} /><Text style={styles.legendText}>Leave</Text></View>
      </View>

      {/* Weekday Labels */}
      <View style={styles.weekRow}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(d => (
          <Text key={d} style={styles.weekLabel}>{d}</Text>
        ))}
      </View>

      {/* Days Grid */}
      <View style={styles.grid}>
        {daysGrid.map((dayDate, i) => {
          const dateStr = format(dayDate, 'yyyy-MM-dd');
          const isCurrMonth = isSameMonth(dayDate, currentMonth);
          const isSelected = dateStr === selectedDateStr;
          const statusStyle = isCurrMonth ? getStatusColor(dayDate) : { bg: '#F9FAFB', text: '#D1D5DB' };

          return (
            <TouchableOpacity
              key={i}
              style={[
                styles.dayCell,
                { backgroundColor: statusStyle.bg },
                !isCurrMonth && styles.otherMonthCell,
                isSelected && styles.selectedCell,
              ]}
              onPress={() => handleDayPress(dayDate)}
              activeOpacity={0.7}
            >
              <Text style={[
                styles.dayNum,
                { color: statusStyle.text },
                isToday(dayDate) && styles.todayNum,
              ]}>
                {format(dayDate, 'd')}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { backgroundColor: '#FFFFFF', borderRadius: 12, padding: 12, marginVertical: 8, elevation: 2, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.1, shadowRadius: 3 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  navBtn: { padding: 8 },
  navText: { fontSize: 16, color: '#2563EB', fontWeight: 'bold' },
  monthTitle: { fontSize: 16, fontWeight: '700', color: '#1F2937' },
  legend: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: 6, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: '#F3F4F6' },
  legendItem: { flexDirection: 'row', alignItems: 'center' },
  dot: { width: 8, height: 8, borderRadius: 4, marginRight: 4 },
  legendText: { fontSize: 11, color: '#6B7280' },
  weekRow: { flexDirection: 'row', justifyContent: 'space-around', marginVertical: 4 },
  weekLabel: { width: 36, textAlign: 'center', fontSize: 12, fontWeight: '600', color: '#9CA3AF' },
  grid: { flexDirection: 'row', flexWrap: 'wrap' },
  dayCell: { width: '14.28%', height: 38, justifyContent: 'center', alignItems: 'center', borderRadius: 8, marginVertical: 2 },
  otherMonthCell: { opacity: 0.3 },
  selectedCell: { borderWidth: 2, borderColor: '#2563EB' },
  dayNum: { fontSize: 13, fontWeight: '600' },
  todayNum: { fontWeight: '900', textDecorationLine: 'underline' },
});
