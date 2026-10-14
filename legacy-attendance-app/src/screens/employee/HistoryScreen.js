/**
 * HistoryScreen — Employee screen
 * Shows the logged-in employee's full attendance history with stats summary.
 * Each record is tappable to expand a detailed day timeline (same as admin view).
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet, ActivityIndicator, TouchableOpacity, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { format, subDays, parseISO, isAfter, startOfDay } from 'date-fns';

import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import LeaveService from '../../services/LeaveService';
import { COLORS, ATTENDANCE_STATUS, HARDWARE_START_DATE } from '../../utils/constants';
import { exportAttendanceWorkbook } from '../../utils/attendanceExcelExport';
import {
  formatTime, formatDateShort, formatDateWithDay, getTodayKey, statusColor, statusBgColor,
  workStatusColor, workStatusLabel, lateByMinutes,
} from '../../utils/helpers';
import AttendanceCalendar from '../../components/AttendanceCalendar';

// ── Work / break time calculation (mirrors ReportsScreen logic) ───────────────
function computeWorkBreak(record) {
  const sessions      = record.sessions ?? [];
  const statusHistory = record.statusHistory ?? [];
  const now           = new Date();
  // A missing checkout only legitimately means "still running" for TODAY's
  // record. On an earlier date it's a forgotten punch, and falling back to
  // "now" credited whole days of phantom worked time (and overtime on top
  // of that) until the punch got corrected.
  const isOpenEndedToday = record.date ? record.date === getTodayKey() : true;

  let totalMins = 0;
  if (sessions.length > 0) {
    for (let i = 0; i < sessions.length; i++) {
      const s = sessions[i];
      if (!s.checkInTime) continue;
      const inT = new Date(s.checkInTime);
      let outT;
      if (s.checkOutTime) {
        outT = new Date(s.checkOutTime);
      } else if (i === sessions.length - 1 && record.checkOutTime) {
        // Last session wasn't updated (e.g. auto-close set record.checkOutTime but not sessions)
        outT = record.checkOutTime?.toDate ? record.checkOutTime.toDate() : new Date(record.checkOutTime);
      } else if (!record.checkOutTime && isOpenEndedToday) {
        outT = now;
      } else {
        continue;
      }
      const diff = Math.floor((outT - inT) / 60000);
      if (diff > 0) totalMins += diff;
    }
  } else if (record.checkInTime) {
    const inT  = record.checkInTime?.toDate ? record.checkInTime.toDate() : new Date(record.checkInTime);
    const outT = record.checkOutTime
      ? (record.checkOutTime?.toDate ? record.checkOutTime.toDate() : new Date(record.checkOutTime))
      : (isOpenEndedToday ? now : null);
    totalMins = outT ? Math.max(0, Math.floor((outT - inT) / 60000)) : 0;
  }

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

function fmtMins(mins) {
  if (!mins || mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

// ── Build timeline events from an attendance record ───────────────────────────
// Mirrors the logic in EmployeeDetailScreen so both views stay consistent.
function buildTimelineEvents(item) {
  const events  = [];
  const isLate  = item.status === 'late';
  const hasOut  = !!item.checkOutTime;

  // Duration across all sessions
  let duration = null;
  if (item.sessions && item.sessions.length > 0) {
    let totalMins = 0;
    item.sessions.forEach((s, idx) => {
      if (!s.checkInTime) return;
      const inT = new Date(s.checkInTime);
      let outT;
      if (s.checkOutTime) {
        outT = new Date(s.checkOutTime);
      } else if (idx === item.sessions.length - 1 && item.checkOutTime) {
        outT = item.checkOutTime?.toDate ? item.checkOutTime.toDate() : new Date(item.checkOutTime);
      } else {
        return;
      }
      const diff = Math.floor((outT - inT) / 60000);
      if (diff > 0) totalMins += diff;
    });
    if (totalMins > 0) {
      const h = Math.floor(totalMins / 60);
      const m = totalMins % 60;
      duration = h > 0 ? `${h}h ${m}m` : `${m}m`;
    }
  } else if (item.checkInTime && item.checkOutTime) {
    const s = item.checkInTime?.toDate ? item.checkInTime.toDate() : new Date(item.checkInTime);
    const e = item.checkOutTime?.toDate ? item.checkOutTime.toDate() : new Date(item.checkOutTime);
    const mins = Math.floor((e - s) / 60000);
    if (mins >= 0) {
      const h = Math.floor(mins / 60);
      const m = mins % 60;
      duration = h > 0 ? `${h}h ${m}m` : `${m}m`;
    }
  }

  if (item.sessions && item.sessions.length > 1) {
    // Multi-session: show each session as a check-in/out pair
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
    // Single session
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
      // Always use record.checkOutTime — statusHistory offline timestamp is when the
      // auto-close operation *ran*, which may differ from the actual checkout time.
      events.push({
        key: 'checkout',
        time: formatTime(item.checkOutTime),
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

// ── Component ─────────────────────────────────────────────────────────────────
const HistoryScreen = () => {
  const insets = useSafeAreaInsets();
  const { profile } = useAuth();
  const [records, setRecords]     = useState([]);
  const [loading, setLoading]     = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [exporting, setExporting]   = useState(false);

  useEffect(() => {
    if (!profile?.id) { setLoading(false); return; }

    const todayKeyVal = getTodayKey();
    let pastRecords = [];
    let pastLeaves  = [];
    let liveToday   = null;

    const merge = () => {
      // Today's live record always goes to the top, replacing any version
      // returned by the historical fetch (which may be stale)
      const attendance = liveToday
        ? [liveToday, ...pastRecords.filter(r => r.date !== todayKeyVal)]
        : pastRecords;
      const attendanceDates = new Set(attendance.map(r => r.date));
      const filteredLeaves  = pastLeaves.filter(l => !attendanceDates.has(l.date));
      const merged = [
        ...attendance.map(r => ({ ...r, _type: 'attendance' })),
        ...filteredLeaves.map(l => ({ ...l, _type: 'leave' })),
      ].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
      setRecords(merged);
    };

    // Real-time subscription for today's record — updates instantly on any change
    const unsubToday = AttendanceService.subscribeTodayRecord(profile, (record) => {
      liveToday = record ? { ...record } : null;
      merge();
    });

    // Real-time subscription for past records — fires immediately and again
    // whenever any record changes (e.g. admin verifies a missed checkout).
    const unsubHistory = AttendanceService.subscribeEmployeeHistory(profile, 60, (attendance) => {
      pastRecords = (attendance ?? []).filter(r => r.date !== todayKeyVal);
      merge();
      setLoading(false);
    });

    // Leaves are still a one-time fetch (they don't change in real-time here)
    LeaveService.getEmployeeLeaveHistory(profile.id, 60).catch(() => []).then(leaves => {
      pastLeaves = leaves ?? [];
      merge();
    });

    return () => { unsubToday(); unsubHistory(); };
  }, [profile]);

  // ── Attendance rate over last 30 days (bounded by 27 July setup date & custom schedule) ──────
  const stats = useMemo(() => {
    const cutoff = startOfDay(subDays(new Date(), 30));
    const setupDate = startOfDay(parseISO(HARDWARE_START_DATE));
    const effectiveCutoff = isAfter(cutoff, setupDate) ? cutoff : setupDate;

    // Stats only count attendance records (not leave requests)
    const recent = records.filter(r => {
      if (r._type !== 'attendance') return false;
      try {
        const d = parseISO(r.date ?? '');
        return isAfter(d, effectiveCutoff) || format(d, 'yyyy-MM-dd') === format(effectiveCutoff, 'yyyy-MM-dd');
      } catch { return false; }
    });
    const leave   = records.filter(r => {
      if (r._type !== 'leave') return false;
      try { return isAfter(parseISO(r.date ?? ''), effectiveCutoff); } catch { return false; }
    });
    const total   = recent.length;
    const present = recent.filter(r => r.status === ATTENDANCE_STATUS.PRESENT).length;
    const late    = recent.filter(r => r.status === ATTENDANCE_STATUS.LATE).length;

    // Count scheduled working days according to employee's custom schedule since July 27
    let workingDays = 0;
    for (let i = 0; i < 30; i++) {
      const d = startOfDay(subDays(new Date(), i));
      if (d >= setupDate && SettingsService.isEmployeeWorkingOnDate(profile, d)) {
        workingDays++;
      }
    }
    const rate = workingDays > 0 ? Math.round(((present + late) / workingDays) * 100) : 0;
    return { total, present, late, rate, workingDays, leaveCount: leave.length };
  }, [records, profile]);

  // ── Export Excel Report ────────────────────────────────────────────────
  const handleExportExcel = async () => {
    if (exporting || !profile) return;
    setExporting(true);
    try {
      const singleEmpStat = [{
        emp: profile,
        stats: {
          present: stats.present,
          late: stats.late,
          absent: Math.max(0, (stats.workingDays || 0) - (stats.present + stats.late)),
          leave: stats.leaveCount,
          totalWorkingDays: stats.workingDays || stats.total,
          attendanceRate: stats.rate,
          avgWorkHours: '6.5',
          totalLateMinutes: 0,
        },
        records: records.filter(r => r._type === 'attendance'),
      }];

      const start = new Date(HARDWARE_START_DATE);
      const end = new Date();

      await exportAttendanceWorkbook({
        employeeStats: singleEmpStat,
        startDate: start,
        endDate: end,
        dateRangeType: 'custom',
        selectedEmployeeId: profile.id || profile.employeeId,
      });
    } catch (err) {
      console.error(err);
      Alert.alert('Export Failed', err?.message || 'Could not export attendance report.');
    } finally {
      setExporting(false);
    }
  };

  // ── Render timeline (shown when card is expanded) ─────────────────────
  const renderTimeline = (item) => {
    const events = buildTimelineEvents(item);
    if (events.length === 0) return null;
    return (
      <View style={styles.timeline}>
        {events.map((evt, idx) => {
          const isLast = idx === events.length - 1;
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
      </View>
    );
  };

  const renderLeaveCard = (item) => {
    const status = item.status ?? 'pending';
    const leaveColor = status === 'approved'
      ? COLORS.info
      : status === 'rejected'
        ? COLORS.error
        : COLORS.warning;
    const leaveBg = status === 'approved'
      ? COLORS.infoLight
      : status === 'rejected'
        ? COLORS.errorLight
        : COLORS.warningLight;
    const dayStr = formatDateWithDay(item.date);

    return (
      <View style={styles.card}>
        <View style={[styles.leftBar, { backgroundColor: leaveColor }]} />
        <View style={styles.cardBody}>
          <View style={styles.cardTopRow}>
            <Text style={styles.cardDate}>{dayStr}</Text>
            <View style={[styles.badge, { backgroundColor: leaveBg }]}>
              <Text style={[styles.badgeTxt, { color: leaveColor }]}>
                {status === 'approved' ? 'APPROVED' : status === 'rejected' ? 'REJECTED' : 'PENDING'} LEAVE
              </Text>
            </View>
          </View>
          {item.reason ? (
            <Text style={styles.leaveReason} numberOfLines={2}>{item.reason}</Text>
          ) : null}
          {item.adminRemark ? (
            <View style={[styles.leaveRemarkBox, { borderLeftColor: leaveColor }]}>
              <Text style={styles.leaveRemarkLbl}>Admin remark</Text>
              <Text style={styles.leaveRemarkTxt}>{item.adminRemark}</Text>
            </View>
          ) : null}
        </View>
      </View>
    );
  };

  const renderItem = ({ item }) => {
    if (item._type === 'leave') return renderLeaveCard(item);

    const color      = statusColor(item.status);
    const bgColor    = statusBgColor(item.status);
    const dayStr     = formatDateWithDay(item.date);
    const { startHour, startMinute, lateGraceMinutes } = SettingsService.getSettings();
    const lateMins   = lateByMinutes(item.checkInTime, startHour, startMinute, lateGraceMinutes);
    const isExpanded = expandedId === (item.id ?? item.date);
    const { totalMins, breakMins, workMins } = computeWorkBreak(item);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => setExpandedId(isExpanded ? null : (item.id ?? item.date))}
        activeOpacity={0.85}
      >
        <View style={[styles.leftBar, { backgroundColor: color }]} />
        <View style={styles.cardBody}>
          {/* Top row */}
          <View style={styles.cardTopRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardDate}>{dayStr}</Text>
              {lateMins > 0 && (
                <Text style={styles.lateHint}>Late by {lateMins}m</Text>
              )}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.badge, { backgroundColor: bgColor }]}>
                <Text style={[styles.badgeTxt, { color }]}>{item.status?.toUpperCase() ?? '—'}</Text>
              </View>
              <Text style={[styles.expandCaret, { color: COLORS.textMuted }]}>
                {isExpanded ? '▲' : '▼'}
              </Text>
            </View>
          </View>

          {/* Missed checkout verification status (takes priority over auto-close banner) */}
          {item.missedCheckout?.status === 'approved' && (
            <View style={[styles.autoCloseBadge, { backgroundColor: '#D1FAE5', borderLeftColor: '#059669' }]}>
              <Text style={[styles.autoCloseTxt, { color: '#065F46' }]}>
                ✅  Checkout time verified by admin
                {item.missedCheckout.adminRemark ? `\nAdmin: "${item.missedCheckout.adminRemark}"` : ''}
              </Text>
            </View>
          )}
          {item.missedCheckout?.status === 'rejected' && (
            <View style={[styles.autoCloseBadge, { backgroundColor: '#FEF3C7', borderLeftColor: '#D97706' }]}>
              <Text style={[styles.autoCloseTxt, { color: '#92400E' }]}>
                ✏️  Checkout time corrected by admin
                {item.missedCheckout.adminRemark ? `\nAdmin: "${item.missedCheckout.adminRemark}"` : ''}
              </Text>
            </View>
          )}
          {item.missedCheckout?.status === 'pending_admin' && (
            <View style={[styles.autoCloseBadge, { backgroundColor: '#EFF6FF', borderLeftColor: '#3B82F6' }]}>
              <Text style={[styles.autoCloseTxt, { color: '#1D4ED8' }]}>
                ⏳  Claimed checkout time pending admin verification
              </Text>
            </View>
          )}
          {/* Auto-close warning — only shown when not yet resolved via missed-checkout flow */}
          {item.autoCloseReason && !item.missedCheckout?.status && (
            <View style={styles.autoCloseBadge}>
              <Text style={styles.autoCloseTxt}>
                {item.autoCloseReason === 'no_status_confirmation'
                  ? '⚠️  No checkout recorded — status not confirmed after shift end'
                  : '⚠️  Checkout not recorded — auto-closed'}
              </Text>
            </View>
          )}

          {/* Times row */}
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
            <View style={styles.timeDivider} />
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Total</Text>
              <Text style={[styles.timeVal, { color: COLORS.primary }]}>
                {item.checkOutTime ? fmtMins(totalMins) : '—'}
              </Text>
            </View>
          </View>

          {/* Worked / break hours row */}
          {totalMins > 0 && (
            <View style={styles.hoursRow}>
              <View style={styles.hourItem}>
                <View style={[styles.hourDot, { backgroundColor: COLORS.success }]} />
                <Text style={styles.hourLbl}>Worked</Text>
                <Text style={[styles.hourVal, { color: COLORS.success }]}>
                  {item.checkOutTime ? fmtMins(workMins) : '—'}
                </Text>
              </View>
              {item.checkOutTime && breakMins > 0 && (
                <View style={styles.hourItem}>
                  <View style={[styles.hourDot, { backgroundColor: COLORS.warning }]} />
                  <Text style={styles.hourLbl}>Break</Text>
                  <Text style={[styles.hourVal, { color: COLORS.warning }]}>{fmtMins(breakMins)}</Text>
                </View>
              )}
            </View>
          )}

          {/* Expanded timeline */}
          {isExpanded && (
            <View style={styles.timelineWrap}>
              {renderTimeline(item)}
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={[styles.header, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>My Attendance</Text>
          <Text style={styles.subtitle}>From 27 Jul 2026 to Today</Text>
        </View>
        <TouchableOpacity
          style={styles.exportBtn}
          onPress={handleExportExcel}
          disabled={exporting}
          activeOpacity={0.8}
        >
          <Text style={styles.exportBtnTxt}>
            {exporting ? 'Exporting…' : '📥 Export .xlsx'}
          </Text>
        </TouchableOpacity>
      </View>

      {/* Summary stats */}
      <View style={styles.statsRow}>
        {[
          { label: 'Present',    val: stats.present,       color: COLORS.success,  bg: COLORS.successLight },
          { label: 'Late',       val: stats.late,          color: COLORS.warning,  bg: COLORS.warningLight },
          { label: 'Leave',      val: stats.leaveCount,    color: COLORS.info,     bg: COLORS.infoLight },
          { label: 'Rate',       val: `${stats.rate}%`,    color: stats.rate >= 80 ? COLORS.success : COLORS.warning, bg: stats.rate >= 80 ? COLORS.successLight : COLORS.warningLight },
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
          ListHeaderComponent={
            <AttendanceCalendar
              records={records}
              onSelectDate={(dateStr) => {
                const rec = records.find(r => (r.date || r.dateKey) === dateStr);
                if (rec) setExpandedId(rec.id || rec.date || dateStr);
              }}
            />
          }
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
  subtitle: { fontSize: 11, color: COLORS.textSecondary, textAlign: 'right', maxWidth: 160 },

  statsRow: { flexDirection: 'row', paddingHorizontal: 16, paddingVertical: 14, gap: 8 },
  statCard: { flex: 1, borderRadius: 14, paddingVertical: 12, alignItems: 'center' },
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
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  cardDate: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  lateHint: { fontSize: 11, color: COLORS.warning, marginTop: 2 },
  expandCaret: { fontSize: 10, fontWeight: '700' },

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
  },
  timeItem: { flex: 1, alignItems: 'center' },
  timeDivider: { width: 1, height: 28, backgroundColor: COLORS.border },
  timeLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  timeVal: { fontSize: 13, fontWeight: '700', color: COLORS.text },

  hoursRow: {
    flexDirection: 'row',
    gap: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 10,
    marginTop: 10,
  },
  hourItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  hourDot:  { width: 8, height: 8, borderRadius: 4 },
  hourLbl:  { fontSize: 11, color: COLORS.textSecondary },
  hourVal:  { fontSize: 12, fontWeight: '700' },

  // Timeline (expanded)
  timelineWrap: {
    marginTop: 14,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    paddingTop: 14,
  },
  timeline: { paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', minHeight: 36 },
  timelineLeft: { width: 20, alignItems: 'center' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 3 },
  timelineLine: { flex: 1, width: 2, borderRadius: 1, marginTop: 2 },
  timelineContent: { flex: 1, paddingLeft: 10, paddingBottom: 12 },
  timelineTime: { fontSize: 14, fontWeight: '800', marginBottom: 1 },
  timelineLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },

  autoCloseBadge: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 6,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.warning,
  },
  autoCloseTxt: { fontSize: 11, color: COLORS.warning, fontWeight: '600', lineHeight: 15 },

  leaveReason: { fontSize: 13, color: COLORS.textSecondary, marginTop: 4, marginBottom: 4 },
  leaveRemarkBox: {
    marginTop: 8,
    borderLeftWidth: 3,
    paddingLeft: 10,
    paddingVertical: 4,
    backgroundColor: COLORS.background,
    borderRadius: 6,
  },
  leaveRemarkLbl: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 2 },
  leaveRemarkTxt: { fontSize: 13, color: COLORS.text },

  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyTxt: { fontSize: 16, fontWeight: '700', color: COLORS.textSecondary },
  emptyHint: { fontSize: 13, color: COLORS.textMuted, marginTop: 6, textAlign: 'center', paddingHorizontal: 32 },

  exportBtn: {
    backgroundColor: COLORS.text,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnTxt: {
    color: '#FFF',
    fontSize: 12,
    fontWeight: '700',
  },
});

export default HistoryScreen;
