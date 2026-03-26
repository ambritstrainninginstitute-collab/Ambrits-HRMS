/**
 * HistoryScreen — Employee screen
 * Shows the logged-in employee's full attendance history with stats summary
 * and color-coded timeline list.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format, subDays, parseISO, isAfter, startOfDay } from 'date-fns';

import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import { COLORS, ATTENDANCE_STATUS } from '../../utils/constants';
import { formatTime, formatDateShort, statusColor, statusBgColor } from '../../utils/helpers';

const HistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) {
      setLoading(false);
      return;
    }
    AttendanceService.getEmployeeHistory(profile.id, 60)
      .then(data => { setRecords(data ?? []); setLoading(false); })
      .catch(() => setLoading(false));
  }, [profile?.id]);

  // ── Attendance rate over last 30 days ───────────────────────────────
  const stats = useMemo(() => {
    const cutoff = startOfDay(subDays(new Date(), 30));
    const recent = records.filter(r => {
      try {
        return isAfter(parseISO(r.date ?? ''), cutoff);
      } catch {
        return false;
      }
    });
    const total   = recent.length;
    const present = recent.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length;
    const late    = recent.filter(r => r.status === ATTENDANCE_STATUS.LATE).length;
    const rate    = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    return { total, present, late, rate };
  }, [records]);

  const renderItem = ({ item }) => {
    const color   = statusColor(item.status);
    const bgColor = statusBgColor(item.status);
    const duration = AttendanceService.getDuration(item.checkInTime, item.checkOutTime);
    const dayStr  = formatDateShort(item.date);

    return (
      <View style={styles.card}>
        <View style={[styles.leftBar, { backgroundColor: color }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardDate}>{dayStr}</Text>
            <View style={[styles.badge, { backgroundColor: bgColor }]}>
              <Text style={[styles.badgeTxt, { color }]}>{item.status?.toUpperCase() ?? '—'}</Text>
            </View>
          </View>
          <View style={styles.timesRow}>
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Check-in</Text>
              <Text style={[styles.timeVal, { color: COLORS.success }]}>
                {formatTime(item.checkInTime)}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Check-out</Text>
              <Text style={styles.timeVal}>
                {item.checkOutTime ? formatTime(item.checkOutTime) : '—'}
              </Text>
            </View>
            {duration && (
              <>
                <View style={styles.timeDivider} />
                <View style={styles.timeItem}>
                  <Text style={styles.timeLbl}>Duration</Text>
                  <Text style={[styles.timeVal, { color: COLORS.primary }]}>{duration}</Text>
                </View>
              </>
            )}
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Attendance</Text>
        <Text style={styles.subtitle}>Last 30 days</Text>
      </View>

      {/* Summary stats */}
      <View style={styles.statsRow}>
        {[
          { label: 'Total Days', val: stats.total,   color: COLORS.primary,  bg: COLORS.primaryLight },
          { label: 'Present',    val: stats.present,  color: COLORS.success,  bg: COLORS.successLight },
          { label: 'Late',       val: stats.late,     color: COLORS.warning,  bg: COLORS.warningLight },
          { label: 'Rate',       val: `${stats.rate}%`, color: stats.rate >= 80 ? COLORS.success : COLORS.warning, bg: stats.rate >= 80 ? COLORS.successLight : COLORS.warningLight },
        ].map(s => (
          <View key={s.label} style={[styles.statCard, { backgroundColor: s.bg }]}>
            <Text style={[styles.statVal, { color: s.color }]}>{s.val}</Text>
            <Text style={[styles.statLbl, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.loaderTxt}>Loading history…</Text>
        </View>
      ) : (
        <FlatList
          data={records}
          keyExtractor={item => item.id ?? item.date ?? Math.random().toString()}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTxt}>No attendance records yet.</Text>
              <Text style={styles.emptyHint}>Records will appear here once you start checking in.</Text>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary },

  statsRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 14,
    gap: 8,
  },
  statCard: {
    flex: 1,
    borderRadius: 14,
    paddingVertical: 12,
    alignItems: 'center',
  },
  statVal: { fontSize: 18, fontWeight: '800' },
  statLbl: { fontSize: 10, fontWeight: '600', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.3 },

  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderTxt: { marginTop: 12, fontSize: 14, color: COLORS.textSecondary },

  listContent: { paddingHorizontal: 16, paddingBottom: 32 },

  card: {
    flexDirection: 'row',
    alignItems: 'stretch',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    marginBottom: 10,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  leftBar: { width: 4 },
  cardBody: { flex: 1, padding: 14 },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  cardDate: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  badge: {
    borderRadius: 20,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  badgeTxt: { fontSize: 10, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },

  timesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    gap: 0,
  },
  timeItem: { flex: 1, alignItems: 'center' },
  timeDivider: { width: 1, height: 28, backgroundColor: COLORS.border },
  timeLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  timeVal: { fontSize: 13, fontWeight: '700', color: COLORS.text },

  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTxt: { fontSize: 16, fontWeight: '700', color: COLORS.textSecondary },
  emptyHint: { fontSize: 13, color: COLORS.textMuted, marginTop: 6, textAlign: 'center', paddingHorizontal: 32 },
});

export default HistoryScreen;
