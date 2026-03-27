/**
 * EmployeeDetailScreen — Admin view of a specific employee's attendance history.
 *
 * Route params: { employeeId, employeeName, employeeData }
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';

import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import { COLORS } from '../../utils/constants';
import {
  formatTime,
  formatDate,
  formatDateShort,
  lateByMinutes,
  workStatusColor,
  workStatusLabel,
} from '../../utils/helpers';

// Avatar color palette
const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const getInitials = (name = '') => {
  const parts = name.trim().split(' ').filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].charAt(0).toUpperCase();
  return (parts[0].charAt(0) + parts[parts.length - 1].charAt(0)).toUpperCase();
};

const EmployeeDetailScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const { employeeId, employeeName, employeeData } = route.params ?? {};

  const [records, setRecords]   = useState([]);
  const [loading, setLoading]   = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const data = await AttendanceService.getEmployeeHistory(employeeId, 30);
        if (!cancelled) setRecords(data);
      } catch (err) {
        console.error('[EmployeeDetail] load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, [employeeId]);

  // Monthly stats
  const monthlyStats = useMemo(() => {
    const total = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const late = records.filter(r => r.status === 'late').length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    const durations = records
      .filter(r => r.checkInTime && r.checkOutTime)
      .map(r => {
        const s = r.checkInTime.toDate ? r.checkInTime.toDate() : new Date(r.checkInTime);
        const e = r.checkOutTime.toDate ? r.checkOutTime.toDate() : new Date(r.checkOutTime);
        return (e - s) / 60000;
      });
    const avgMins = durations.length > 0
      ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length)
      : 0;
    const avgHours = avgMins > 0 ? `${Math.floor(avgMins / 60)}h ${avgMins % 60}m` : '—';
    return { total, present, late, rate, avgHours };
  }, [records]);

  const bgColor  = avatarColor(employeeName ?? '');
  const initials = getInitials(employeeName ?? '');

  const joinDate = employeeData?.createdAt
    ? formatDate(employeeData.createdAt.toDate?.().toISOString().slice(0, 10) ?? '')
    : null;

  const currentStatus = employeeData?.currentStatus ?? null;
  const statusColor   = workStatusColor(currentStatus);
  const statusLabel   = currentStatus ? workStatusLabel(currentStatus) : 'Offline';

  const renderRecord = ({ item }) => {
    const { startHour, startMinute, lateGraceMinutes } = SettingsService.getSettings();
    const lateMins = lateByMinutes(item.checkInTime, startHour, startMinute, lateGraceMinutes);
    const isLate   = item.status === 'late';
    const hasOut   = !!item.checkOutTime;

    // ── Total duration across all sessions ─────────────────────────────
    let duration = null;
    if (item.sessions && item.sessions.length > 0) {
      let totalMins = 0;
      item.sessions.forEach(s => {
        if (s.checkInTime && s.checkOutTime) {
          totalMins += Math.floor((new Date(s.checkOutTime) - new Date(s.checkInTime)) / 60000);
        }
      });
      if (totalMins > 0) {
        const h = Math.floor(totalMins / 60);
        const m = totalMins % 60;
        duration = h > 0 ? `${h}h ${m}m` : `${m}m`;
      }
    } else if (item.checkInTime && item.checkOutTime) {
      const s = item.checkInTime.toDate ? item.checkInTime.toDate() : new Date(item.checkInTime);
      const e = item.checkOutTime.toDate ? item.checkOutTime.toDate() : new Date(item.checkOutTime);
      const mins = Math.floor((e - s) / 60000);
      if (mins >= 0) {
        const h = Math.floor(mins / 60);
        const m = mins % 60;
        duration = h > 0 ? `${h}h ${m}m` : `${m}m`;
      }
    }

    // ── Build timeline events ────────────────────────────────────────────
    const timelineEvents = [];

    if (item.sessions && item.sessions.length > 1) {
      // ── Multi-session: show each session as its own check-in/out pair ──
      item.sessions.forEach((s, idx) => {
        timelineEvents.push({
          key: `si_${idx}`,
          time: s.checkInTime ? formatTime(new Date(s.checkInTime)) : null,
          label: idx === 0
            ? (isLate ? 'Checked In · Late' : 'Checked In')
            : `Re-checked In (Session ${idx + 1})`,
          color: idx === 0
            ? (isLate ? COLORS.warning : COLORS.success)
            : COLORS.primary,
          filled: true,
        });
        if (s.checkOutTime) {
          timelineEvents.push({
            key: `so_${idx}`,
            time: formatTime(new Date(s.checkOutTime)),
            label: idx < item.sessions.length - 1
              ? `Checked Out (Session ${idx + 1})`
              : (duration ? `Checked Out · ${duration}` : 'Checked Out'),
            color: COLORS.primary,
            filled: true,
          });
        } else {
          timelineEvents.push({
            key: `sa_${idx}`,
            time: null,
            label: 'Still Working',
            color: COLORS.textMuted,
            filled: false,
          });
        }
      });
    } else {
      // ── Single-session: always anchor check-in from authoritative checkInTime ──
      if (item.checkInTime) {
        timelineEvents.push({
          key: 'checkin',
          time: formatTime(item.checkInTime),
          label: isLate ? 'Checked In · Late' : 'Checked In',
          color: isLate ? COLORS.warning : COLORS.success,
          filled: true,
        });
      }

      // Show status changes from statusHistory, skipping the initial 'working'
      // (already shown above) and 'offline' (shown below as checkout)
      if (item.statusHistory && Array.isArray(item.statusHistory) && item.statusHistory.length > 0) {
        const sorted = [...item.statusHistory].sort(
          (a, b) => new Date(a.timestamp) - new Date(b.timestamp)
        );
        let firstWorkingSkipped = false;
        sorted.forEach((h) => {
          if (h.status === 'offline') return;
          if (h.status === 'working' && !firstWorkingSkipped) {
            firstWorkingSkipped = true;
            return; // skip — already shown as check-in above
          }
          timelineEvents.push({
            key: `sh_${h.timestamp}`,
            time: formatTime(new Date(h.timestamp)),
            label: h.status === 'working' ? 'Resumed Working' : workStatusLabel(h.status),
            color: workStatusColor(h.status),
            filled: h.status === 'working',
          });
        });
      } else if (!hasOut && item.workStatus && item.workStatus !== 'working' && item.workStatus !== 'offline') {
        // Fallback for records created before statusHistory was introduced —
        // show the current workStatus as an untimed node
        timelineEvents.push({
          key: 'wstatus',
          time: null,
          label: workStatusLabel(item.workStatus),
          color: workStatusColor(item.workStatus),
          filled: false,
        });
      }

      // Checkout or current status
      if (hasOut) {
        const outEntry = item.statusHistory?.find(h => h.status === 'offline');
        timelineEvents.push({
          key: 'checkout',
          time: outEntry
            ? formatTime(new Date(outEntry.timestamp))
            : formatTime(item.checkOutTime),
          label: duration ? `Checked Out · ${duration}` : 'Checked Out',
          color: COLORS.primary,
          filled: true,
        });
      } else if (item.checkInTime) {
        // Show current work status as the open-ended node
        const wStatus = item.workStatus ?? 'working';
        const alreadyShown = timelineEvents.some(e => e.key === 'wstatus');
        if (!alreadyShown) {
          timelineEvents.push({
            key: 'stillin',
            time: null,
            label: wStatus === 'overtime' ? 'Overtime (Still In)' : 'Still Working',
            color: wStatus === 'overtime' ? COLORS.secondary : COLORS.textMuted,
            filled: false,
          });
        } else {
          // The workStatus fallback node IS already showing — just add a connector
          timelineEvents.push({
            key: 'stillin',
            time: null,
            label: 'Still In',
            color: COLORS.textMuted,
            filled: false,
          });
        }
      }
    }

    return (
      <View style={styles.recordCard}>
        {/* Date + status badge */}
        <View style={styles.recordHeader}>
          <Text style={styles.recordDate}>{item.date ? formatDateShort(item.date) : '—'}</Text>
          <View style={[
            styles.statusBadge,
            { backgroundColor: isLate ? COLORS.warningLight : COLORS.successLight },
          ]}>
            <Text style={[
              styles.statusBadgeTxt,
              { color: isLate ? COLORS.warning : COLORS.success },
            ]}>
              {item.status?.toUpperCase() ?? '—'}
            </Text>
          </View>
          {lateMins > 0 && (
            <View style={styles.lateBadge}>
              <Text style={styles.lateBadgeTxt}>Late {lateMins}m</Text>
            </View>
          )}
        </View>

        {/* Timeline */}
        <View style={styles.timeline}>
          {timelineEvents.map((evt, idx) => {
            const isLast = idx === timelineEvents.length - 1;
            return (
              <View key={evt.key} style={styles.timelineRow}>
                {/* Left: dot + vertical line */}
                <View style={styles.timelineLeft}>
                  <View style={[
                    styles.timelineDot,
                    evt.filled
                      ? { backgroundColor: evt.color, borderColor: evt.color }
                      : { backgroundColor: COLORS.card, borderColor: evt.color, borderWidth: 2 },
                  ]} />
                  {!isLast && <View style={[styles.timelineLine, { backgroundColor: COLORS.border }]} />}
                </View>
                {/* Right: time + label */}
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
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
          <Text style={styles.backArrow}>←</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{employeeName ?? 'Employee Detail'}</Text>
        <View style={{ width: 40 }} />
      </View>

      <FlatList
        data={records}
        keyExtractor={item => item.id ?? Math.random().toString()}
        renderItem={renderRecord}
        contentContainerStyle={styles.listContent}
        ListHeaderComponent={
          <>
            {/* Employee Info Card */}
            <View style={styles.infoCard}>
              <View style={styles.infoCardTop}>
                <View style={[styles.avatar, { backgroundColor: bgColor + '22' }]}>
                  <Text style={[styles.avatarText, { color: bgColor }]}>{initials}</Text>
                </View>
                <View style={{ flex: 1, marginLeft: 14 }}>
                  <Text style={styles.empName}>{employeeName ?? '—'}</Text>
                  <Text style={styles.empMeta}>ID: {employeeData?.employeeId ?? '—'}</Text>
                  <Text style={styles.empMeta} numberOfLines={1}>{employeeData?.email ?? '—'}</Text>
                  {joinDate && <Text style={styles.empJoined}>Joined {joinDate}</Text>}
                </View>
                <View style={[styles.currentStatusBadge, { backgroundColor: statusColor + '20', borderColor: statusColor }]}>
                  <Text style={[styles.currentStatusTxt, { color: statusColor }]}>{statusLabel}</Text>
                </View>
              </View>
            </View>

            {/* Monthly Summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Last 30 Days Summary</Text>
              <View style={styles.summaryRow}>
                {[
                  { label: 'Total Days',    value: monthlyStats.total,    color: COLORS.primary },
                  { label: 'Present',       value: monthlyStats.present,  color: COLORS.success },
                  { label: 'Late',          value: monthlyStats.late,     color: COLORS.warning },
                  { label: 'Avg Hours',     value: monthlyStats.avgHours, color: COLORS.info },
                  { label: 'Attendance %',  value: `${monthlyStats.rate}%`, color: monthlyStats.rate >= 80 ? COLORS.success : COLORS.warning },
                ].map(s => (
                  <View key={s.label} style={styles.summaryItem}>
                    <Text style={[styles.summaryValue, { color: s.color }]}>{s.value}</Text>
                    <Text style={styles.summaryLabel}>{s.label}</Text>
                  </View>
                ))}
              </View>
            </View>

            {/* History header */}
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Attendance History</Text>
              <Text style={styles.sectionSub}>Last 30 days</Text>
            </View>
          </>
        }
        ListEmptyComponent={
          loading
            ? (
              <View style={styles.center}>
                <ActivityIndicator color={COLORS.primary} size="large" />
                <Text style={styles.loadingTxt}>Loading history…</Text>
              </View>
            )
            : (
              <View style={styles.empty}>
                <Text style={styles.emptyIcon}>📋</Text>
                <Text style={styles.emptyText}>No attendance records in the last 30 days.</Text>
              </View>
            )
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },

  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  backArrow: { fontSize: 20, color: COLORS.primary, fontWeight: '700' },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginHorizontal: 8 },

  listContent: { paddingBottom: 40 },

  // Employee Info
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    margin: 16,
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  infoCardTop: { flexDirection: 'row', alignItems: 'center' },
  avatar: {
    width: 56,
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 20, fontWeight: '800' },
  empName: { fontSize: 16, fontWeight: '800', color: COLORS.text, marginBottom: 2 },
  empMeta: { fontSize: 12, color: COLORS.textSecondary },
  empJoined: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  currentStatusBadge: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 9,
    paddingVertical: 5,
    marginLeft: 8,
    alignSelf: 'flex-start',
  },
  currentStatusTxt: { fontSize: 10, fontWeight: '700', textTransform: 'uppercase', letterSpacing: 0.3 },

  // Summary
  summaryCard: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  summaryTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 12, textTransform: 'uppercase', letterSpacing: 0.4 },
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  summaryItem: { alignItems: 'center', minWidth: 56 },
  summaryValue: { fontSize: 18, fontWeight: '800' },
  summaryLabel: { fontSize: 10, color: COLORS.textMuted, marginTop: 2, textAlign: 'center' },

  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sectionSub: { fontSize: 12, color: COLORS.textSecondary },

  // Record card with timeline
  recordCard: {
    backgroundColor: COLORS.card,
    borderRadius: 14,
    marginHorizontal: 16,
    marginBottom: 10,
    padding: 14,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 1 },
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  recordDate: { fontSize: 13, fontWeight: '800', color: COLORS.text },
  statusBadge: {
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeTxt: { fontSize: 9, fontWeight: '700', letterSpacing: 0.4, textTransform: 'uppercase' },
  lateBadge: {
    alignSelf: 'flex-start',
    backgroundColor: COLORS.warningLight,
    borderRadius: 10,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  lateBadgeTxt: { fontSize: 9, fontWeight: '700', color: COLORS.warning },

  // Timeline
  timeline: { paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', minHeight: 36 },
  timelineLeft: { width: 20, alignItems: 'center' },
  timelineDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginTop: 3,
  },
  timelineLine: {
    flex: 1,
    width: 2,
    borderRadius: 1,
    marginTop: 2,
    marginBottom: 0,
  },
  timelineContent: {
    flex: 1,
    paddingLeft: 10,
    paddingBottom: 12,
  },
  timelineTime: { fontSize: 14, fontWeight: '800', marginBottom: 1 },
  timelineLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },

  center: { alignItems: 'center', paddingTop: 60 },
  loadingTxt: { marginTop: 12, fontSize: 14, color: COLORS.textSecondary },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },
});

export default EmployeeDetailScreen;
