/**
 * HistoryScreen — Employee screen
 * Shows the logged-in employee's full attendance history.
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import { COLORS, ATTENDANCE_STATUS } from '../../utils/constants';
import { formatTime, formatDate, statusColor } from '../../utils/helpers';

const HistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) return;
    AttendanceService.getEmployeeHistory(profile.id, 60)
      .then(data => { setRecords(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [profile?.id]);

  const presentCount = records.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length;
  const lateCount    = records.filter(r => r.status === ATTENDANCE_STATUS.LATE).length;

  const renderItem = ({ item }) => {
    const color = statusColor(item.status);
    return (
      <View style={styles.card}>
        <View style={[styles.leftBar, { backgroundColor: color }]} />
        <View style={styles.cardBody}>
          <Text style={styles.cardDate}>{formatDate(item.date)}</Text>
          <View style={styles.timesRow}>
            <Text style={styles.timeLbl}>In: <Text style={[styles.timeVal, { color: COLORS.success }]}>{formatTime(item.checkInTime)}</Text></Text>
            <Text style={styles.timeLbl}>
              Out: <Text style={styles.timeVal}>{item.checkOutTime ? formatTime(item.checkOutTime) : '—'}</Text>
            </Text>
          </View>
        </View>
        <View style={[styles.badge, { backgroundColor: color + '20' }]}>
          <Text style={[styles.badgeTxt, { color }]}>{item.status?.toUpperCase()}</Text>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      <Text style={styles.title}>My Attendance</Text>

      {/* Summary */}
      <View style={styles.summaryRow}>
        {[
          { label: 'Total',   val: records.length, color: COLORS.primary },
          { label: 'Present', val: presentCount,   color: COLORS.success },
          { label: 'Late',    val: lateCount,       color: COLORS.warning },
        ].map(s => (
          <View key={s.label} style={styles.summaryCard}>
            <Text style={[styles.summaryVal, { color: s.color }]}>{s.val}</Text>
            <Text style={styles.summaryLbl}>{s.label}</Text>
          </View>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={records}
          keyExtractor={item => item.id}
          renderItem={renderItem}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyTxt}>No attendance records yet.</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text, paddingHorizontal: 20, paddingVertical: 16 },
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
  card: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.card, borderRadius: 14, marginBottom: 10,
    overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.04, shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  leftBar: { width: 4, alignSelf: 'stretch' },
  cardBody: { flex: 1, padding: 14 },
  cardDate: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  timesRow: { flexDirection: 'row', gap: 16 },
  timeLbl: { fontSize: 12, color: COLORS.textSecondary },
  timeVal: { fontWeight: '600', color: COLORS.text },
  badge: { borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, marginRight: 14 },
  badgeTxt: { fontSize: 10, fontWeight: '800', letterSpacing: 0.5 },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyTxt: { fontSize: 15, color: COLORS.textSecondary },
});

export default HistoryScreen;
