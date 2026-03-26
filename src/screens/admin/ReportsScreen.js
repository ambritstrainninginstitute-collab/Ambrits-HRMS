/**
 * ReportsScreen — Admin screen
 * Pick any date and see the full attendance report for that day.
 * Features: date navigation, summary cards, avg duration, full record list.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format, subDays, addDays } from 'date-fns';

import AttendanceService from '../../services/AttendanceService';
import { COLORS, ATTENDANCE_STATUS } from '../../utils/constants';
import { formatTime, formatDate, statusColor, statusBgColor } from '../../utils/helpers';

const ReportsScreen = () => {
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [records, setRecords]           = useState([]);
  const [loading, setLoading]           = useState(false);
  const [error, setError]               = useState(null);

  const dateKey    = format(selectedDate, 'yyyy-MM-dd');
  const todayKey   = format(new Date(), 'yyyy-MM-dd');
  const isFuture   = dateKey >= todayKey;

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
    const present = records.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length;
    const late    = records.filter(r => r.status === ATTENDANCE_STATUS.LATE).length;
    const total   = records.length;

    // Avg duration for records that have both timestamps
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
      const h = Math.floor(avg / 60);
      const m = avg % 60;
      avgDuration = h > 0 ? `${h}h ${m}m` : `${m}m`;
    }

    return { present, late, total, avgDuration };
  }, [records]);

  const renderRecord = ({ item, index }) => {
    const color    = statusColor(item.status);
    const bgColor  = statusBgColor(item.status);
    const duration = AttendanceService.getDuration(item.checkInTime, item.checkOutTime);

    return (
      <View style={styles.row}>
        <View style={[styles.rowLeftBar, { backgroundColor: color }]} />
        <View style={styles.rowBody}>
          <View style={styles.rowTopLine}>
            <Text style={styles.rowIndex}>{index + 1}</Text>
            <Text style={styles.rowName}>{item.employeeName ?? '—'}</Text>
            <View style={[styles.badge, { backgroundColor: bgColor }]}>
              <Text style={[styles.badgeTxt, { color }]}>
                {item.status?.toUpperCase() ?? '—'}
              </Text>
            </View>
          </View>
          <Text style={styles.rowMeta}>ID: {item.employeeId ?? '—'}</Text>
          <View style={styles.rowTimesRow}>
            <View style={styles.rowTimeItem}>
              <Text style={styles.rowTimeLbl}>In</Text>
              <Text style={[styles.rowTimeVal, { color: COLORS.success }]}>
                {formatTime(item.checkInTime)}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.rowTimeItem}>
              <Text style={styles.rowTimeLbl}>Out</Text>
              <Text style={styles.rowTimeVal}>
                {item.checkOutTime ? formatTime(item.checkOutTime) : '—'}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.rowTimeItem}>
              <Text style={styles.rowTimeLbl}>Duration</Text>
              <Text style={[styles.rowTimeVal, { color: COLORS.primary }]}>
                {duration ?? '—'}
              </Text>
            </View>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.pageTitle}>Attendance Report</Text>
      </View>

      {/* Date navigator */}
      <View style={styles.datePicker}>
        <TouchableOpacity style={styles.arrow} onPress={() => changeDate('prev')}>
          <Text style={styles.arrowTxt}>‹</Text>
        </TouchableOpacity>
        <View style={styles.dateLabelWrap}>
          <Text style={styles.dateLabel}>{formatDate(dateKey)}</Text>
          {dateKey === todayKey && (
            <View style={styles.todayBadge}>
              <Text style={styles.todayBadgeTxt}>Today</Text>
            </View>
          )}
        </View>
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

      {/* Records */}
      {error ? (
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
          data={records}
          keyExtractor={item => item.id ?? Math.random().toString()}
          renderItem={renderRecord}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📅</Text>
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
  },
  pageTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text },

  datePicker: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    paddingHorizontal: 20,
    gap: 14,
  },
  arrow: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 1,
  },
  arrowDisabled: { opacity: 0.4 },
  arrowTxt: { fontSize: 24, color: COLORS.primary, fontWeight: '600', lineHeight: 28 },
  dateLabelWrap: { alignItems: 'center', flex: 1 },
  dateLabel: { fontSize: 16, fontWeight: '700', color: COLORS.text },
  todayBadge: {
    marginTop: 4,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  todayBadgeTxt: { fontSize: 10, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase' },

  summaryRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 12,
    gap: 8,
  },
  summaryCard: {
    flex: 1,
    borderRadius: 12,
    paddingVertical: 12,
    alignItems: 'center',
  },
  summaryVal: { fontSize: 16, fontWeight: '800' },
  summaryLbl: { fontSize: 9, fontWeight: '700', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.3, textAlign: 'center' },

  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },

  listContent: { paddingHorizontal: 16, paddingBottom: 32 },
  row: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    marginBottom: 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  rowLeftBar: { width: 4 },
  rowBody: { flex: 1, padding: 14 },
  rowTopLine: { flexDirection: 'row', alignItems: 'center', marginBottom: 3 },
  rowIndex: { fontSize: 12, color: COLORS.textMuted, width: 22, fontWeight: '600' },
  rowName: { flex: 1, fontSize: 14, fontWeight: '700', color: COLORS.text, marginRight: 8 },
  rowMeta: { fontSize: 11, color: COLORS.textSecondary, marginBottom: 10 },

  badge: {
    borderRadius: 20,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  badgeTxt: { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },

  rowTimesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
  },
  rowTimeItem: { flex: 1, alignItems: 'center' },
  timeDivider: { width: 1, height: 26, backgroundColor: COLORS.border },
  rowTimeLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  rowTimeVal: { fontSize: 12, fontWeight: '700', color: COLORS.text },

  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTxt: { fontSize: 15, fontWeight: '700', color: COLORS.textSecondary },
  emptyHint: { fontSize: 13, color: COLORS.textMuted, marginTop: 6, textAlign: 'center' },
});

export default ReportsScreen;
