/**
 * ReportsScreen — Admin screen
 * Pick any date and see the full attendance report for that day.
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format, subDays, addDays } from 'date-fns';

import AttendanceService from '../../services/AttendanceService';
import { COLORS, ATTENDANCE_STATUS } from '../../utils/constants';
import { formatTime, formatDate, statusColor } from '../../utils/helpers';

const ReportsScreen = () => {
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [records, setRecords]           = useState([]);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);

  const dateKey = format(selectedDate, 'yyyy-MM-dd');

  useEffect(() => {
    setLoading(true);
    setError(null);
    let unsub;
    try {
      unsub = AttendanceService.subscribeToDate(dateKey, (data) => {
        setRecords(data);
        setLoading(false);
      });
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
    return () => unsub?.();
  }, [dateKey]);

  const changeDate = (direction) => {
    setSelectedDate(prev =>
      direction === 'prev' ? subDays(prev, 1) : addDays(prev, 1)
    );
  };

  const summary = {
    present: records.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length,
    late:    records.filter(r => r.status === ATTENDANCE_STATUS.LATE).length,
    total:   records.length,
  };

  const renderRecord = ({ item, index }) => (
    <View style={styles.row}>
      <Text style={styles.rowIndex}>{index + 1}</Text>
      <View style={styles.rowInfo}>
        <Text style={styles.rowName}>{item.employeeName}</Text>
        <Text style={styles.rowMeta}>ID: {item.employeeId}</Text>
      </View>
      <View style={styles.rowTimes}>
        <Text style={styles.timeIn}>In: {formatTime(item.checkInTime)}</Text>
        <Text style={styles.timeOut}>
          Out: {item.checkOutTime ? formatTime(item.checkOutTime) : '—'}
        </Text>
      </View>
      <View style={[styles.badge, { backgroundColor: statusColor(item.status) + '22' }]}>
        <Text style={[styles.badgeTxt, { color: statusColor(item.status) }]}>
          {item.status?.toUpperCase()}
        </Text>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <Text style={styles.pageTitle}>Attendance Report</Text>

      {/* Date picker */}
      <View style={styles.datePicker}>
        <TouchableOpacity style={styles.arrow} onPress={() => changeDate('prev')}>
          <Text style={styles.arrowTxt}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.dateLabel}>{formatDate(dateKey)}</Text>
        <TouchableOpacity
          style={styles.arrow}
          onPress={() => changeDate('next')}
          disabled={dateKey >= format(new Date(), 'yyyy-MM-dd')}
        >
          <Text style={[
            styles.arrowTxt,
            dateKey >= format(new Date(), 'yyyy-MM-dd') && { color: COLORS.border },
          ]}>›</Text>
        </TouchableOpacity>
      </View>

      {/* Summary */}
      <View style={styles.summaryRow}>
        {[
          { label: 'Present', val: summary.present, color: COLORS.success },
          { label: 'Late',    val: summary.late,    color: COLORS.warning },
          { label: 'Total',   val: summary.total,   color: COLORS.primary },
        ].map(s => (
          <View key={s.label} style={styles.summaryCard}>
            <Text style={[styles.summaryVal, { color: s.color }]}>{s.val}</Text>
            <Text style={styles.summaryLbl}>{s.label}</Text>
          </View>
        ))}
      </View>

      {/* Records */}
      {error ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTxt}>Failed to load records: {error}</Text>
        </View>
      ) : loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={records}
          keyExtractor={item => item.id}
          renderItem={renderRecord}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTxt}>No attendance records for this date.</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  pageTitle: { fontSize: 22, fontWeight: '800', color: COLORS.text, paddingHorizontal: 20, paddingVertical: 16 },
  datePicker: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginBottom: 16, gap: 16,
  },
  arrow: {
    width: 36, height: 36, borderRadius: 10,
    backgroundColor: COLORS.card, justifyContent: 'center', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.05, shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  arrowTxt: { fontSize: 22, color: COLORS.primary, fontWeight: '600' },
  dateLabel: { fontSize: 16, fontWeight: '700', color: COLORS.text, minWidth: 140, textAlign: 'center' },
  summaryRow: { flexDirection: 'row', paddingHorizontal: 20, marginBottom: 16, gap: 10 },
  summaryCard: {
    flex: 1, backgroundColor: COLORS.card, borderRadius: 14,
    padding: 14, alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 2,
  },
  summaryVal: { fontSize: 24, fontWeight: '800' },
  summaryLbl: { fontSize: 11, color: COLORS.textSecondary, marginTop: 3, fontWeight: '600' },
  listContent: { paddingHorizontal: 20, paddingBottom: 32 },
  row: {
    backgroundColor: COLORS.card, borderRadius: 12, padding: 14,
    flexDirection: 'row', alignItems: 'center', marginBottom: 8,
    shadowColor: '#000', shadowOpacity: 0.03, shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  rowIndex: { fontSize: 13, color: COLORS.textSecondary, width: 22, fontWeight: '600' },
  rowInfo: { flex: 1 },
  rowName: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  rowMeta: { fontSize: 11, color: COLORS.textSecondary, marginTop: 1 },
  rowTimes: { alignItems: 'flex-end', marginRight: 10 },
  timeIn:  { fontSize: 12, color: COLORS.success, fontWeight: '600' },
  timeOut: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  badge: { borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3 },
  badgeTxt: { fontSize: 9, fontWeight: '800', letterSpacing: 0.5 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTxt: { fontSize: 15, color: COLORS.textSecondary },
});

export default ReportsScreen;
