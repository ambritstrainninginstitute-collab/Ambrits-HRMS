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
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { format, subDays, addDays } from 'date-fns';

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
    const sorted = [...statusHistory].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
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
      const sorted = [...item.statusHistory].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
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
  const [employeeMap, setEmployeeMap]   = useState({});
  const [activeFilter, setActiveFilter] = useState('all');
  const [expandedId, setExpandedId]     = useState(null);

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
    if (activeFilter === 'all') return records;
    if (activeFilter === 'on_time') return records.filter(r => r.status === ATTENDANCE_STATUS.PRESENT);
    if (activeFilter === 'late')    return records.filter(r => r.status === ATTENDANCE_STATUS.LATE);
    return records;
  }, [records, activeFilter]);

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
                {fmtMins(totalMins)}
              </Text>
            </View>
          </View>

          {/* Hours row */}
          <View style={styles.hoursRow}>
            <View style={styles.hourItem}>
              <View style={[styles.hourDot, { backgroundColor: COLORS.success }]} />
              <Text style={styles.hourLbl}>Working</Text>
              <Text style={[styles.hourVal, { color: COLORS.success }]}>{fmtMins(workMins)}</Text>
            </View>
            <View style={styles.hourItem}>
              <View style={[styles.hourDot, { backgroundColor: COLORS.warning }]} />
              <Text style={styles.hourLbl}>Break</Text>
              <Text style={[styles.hourVal, { color: COLORS.warning }]}>{fmtMins(breakMins)}</Text>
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
          {dateKey === todayKey ? (
            <View style={styles.todayBadge}>
              <Text style={styles.todayBadgeTxt}>Today</Text>
            </View>
          ) : isSunday ? (
            <View style={[styles.todayBadge, { backgroundColor: COLORS.border }]}>
              <Text style={[styles.todayBadgeTxt, { color: COLORS.textSecondary }]}>Sunday · Holiday</Text>
            </View>
          ) : null}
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

      {/* Filter bar */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterContent}
        style={styles.filterBar}
      >
        {FILTER_OPTIONS.map(opt => {
          const isActive = activeFilter === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterPill, isActive && styles.filterPillActive]}
              onPress={() => setActiveFilter(opt.key)}
              activeOpacity={0.75}
            >
              <Text
                style={[styles.filterPillTxt, isActive && styles.filterPillTxtActive]}
                numberOfLines={1}
              >
                {opt.label}
                {opt.key === 'on_time' && ` (${summary.onTime})`}
                {opt.key === 'late'    && ` (${summary.late})`}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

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

  summaryRow: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 4, gap: 8 },
  summaryCard: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  summaryVal: { fontSize: 16, fontWeight: '800' },
  summaryLbl: { fontSize: 9, fontWeight: '700', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.3, textAlign: 'center' },

  filterBar: { marginBottom: 4 },
  filterContent: { paddingHorizontal: 16, paddingVertical: 8, gap: 8, flexDirection: 'row', alignItems: 'center' },
  filterPill: {
    paddingHorizontal: 14, paddingVertical: 7, borderRadius: 20,
    backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterPillTxt: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  filterPillTxtActive: { color: COLORS.white },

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
});

export default ReportsScreen;
