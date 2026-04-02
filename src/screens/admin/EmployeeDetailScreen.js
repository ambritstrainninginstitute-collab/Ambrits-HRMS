/**
 * EmployeeDetailScreen — Admin view of a specific employee's attendance history.
 *
 * Route params: { employeeId, employeeName, employeeData }
 *
 * Cards match ReportsScreen style:
 *   - Collapsed: date, status badge, check-in/out times, working/break stats
 *   - Expanded (tap): full day timeline
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator,
  Modal, TextInput, Alert, ScrollView,
  KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';

import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { COLLECTIONS, ROLES, COLORS } from '../../utils/constants';
import {
  formatTime,
  formatDate,
  formatDateShort,
  getTodayKey,
  lateByMinutes,
  workStatusColor,
  workStatusLabel,
  statusColor as getStatusColor,
  statusBgColor as getStatusBgColor,
  getInitials,
} from '../../utils/helpers';

// ── Helpers ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

function fmtMins(mins) {
  if (!mins || mins <= 0) return '—';
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
}

function computeWorkBreak(record) {
  const sessions      = record.sessions ?? [];
  const statusHistory = record.statusHistory ?? [];
  const now           = new Date();

  let totalMins = 0;
  if (sessions.length > 0) {
    for (const s of sessions) {
      if (!s.checkInTime) continue;
      const inT  = new Date(s.checkInTime);
      const outT = s.checkOutTime
        ? new Date(s.checkOutTime)
        : (record.checkOutTime ? null : now);
      if (!outT) continue;
      const diff = Math.floor((outT - inT) / 60000);
      if (diff > 0) totalMins += diff;
    }
  } else if (record.checkInTime) {
    const inT  = record.checkInTime?.toDate ? record.checkInTime.toDate() : new Date(record.checkInTime);
    const outT = record.checkOutTime
      ? (record.checkOutTime?.toDate ? record.checkOutTime.toDate() : new Date(record.checkOutTime))
      : now;
    totalMins = Math.max(0, Math.floor((outT - inT) / 60000));
  }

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

// ── Edit Modal ────────────────────────────────────────────────────────────────
const EditProfileModal = ({ visible, employee, onClose, onSave }) => {
  const [name, setName]         = useState(employee?.name || '');
  const [email, setEmail]       = useState(employee?.email || '');
  const [phone, setPhone]       = useState(employee?.phone || '');
  const [employeeId, setEmployeeId] = useState(employee?.employeeId || '');
  const [jobTitle, setJobTitle] = useState(employee?.jobTitle || '');
  const [dept, setDept]         = useState(employee?.department || '');
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (visible && employee) {
      setName(employee.name || '');
      setEmail(employee.email || '');
      setPhone(employee.phone || '');
      setEmployeeId(employee.employeeId || '');
      setJobTitle(employee.jobTitle || '');
      setDept(employee.department || '');
    }
  }, [visible, employee]);

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Missing Field', 'Name is required.');
      return;
    }
    setLoading(true);
    try {
      await onSave({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        employeeId: employeeId.trim() || null,
        jobTitle: jobTitle.trim() || null,
        department: dept.trim() || null,
      });
      onClose();
    } catch (err) {
      Alert.alert('Update Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <TouchableOpacity
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={onClose}
        >
          <TouchableOpacity
            style={styles.editCard}
            activeOpacity={1}
            onPress={() => {}}
          >
            <View style={styles.editHeader}>
              <Text style={styles.editTitle}>Edit Employee Profile</Text>
              <TouchableOpacity onPress={onClose} style={styles.editCloseBtn}>
                <Text style={styles.editCloseTxt}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. John Smith"
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.fieldLabel}>Email</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. john@company.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
              />
              <Text style={styles.fieldNote}>Updates profile email only. Login email is managed separately.</Text>

              <Text style={styles.fieldLabel}>Phone Number</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. +1 555 000 0000"
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />

              <Text style={styles.fieldLabel}>Employee ID</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. TZ-001"
                value={employeeId}
                onChangeText={setEmployeeId}
                autoCapitalize="characters"
              />

              <Text style={styles.fieldLabel}>Position / Job Title</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. Senior Developer"
                value={jobTitle}
                onChangeText={setJobTitle}
              />

              <Text style={styles.fieldLabel}>Department</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. Engineering"
                value={dept}
                onChangeText={setDept}
              />

              <TouchableOpacity
                style={[styles.saveProfileBtn, loading && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator color={COLORS.white} />
                ) : (
                  <Text style={styles.saveProfileBtnTxt}>Save Changes</Text>
                )}
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelLink} onPress={onClose}>
                <Text style={styles.cancelLinkTxt}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ── Component ──────────────────────────────────────────────────────────────────
const EmployeeDetailScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const { employeeId, employeeName, employeeData } = route.params ?? {};
  const { isAdmin } = useAuth();

  const [employeeProfile, setEmployeeProfile] = useState(employeeData);
  const [records, setRecords]       = useState([]);
  const [loading, setLoading]       = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);

  useEffect(() => {
    if (!employeeId) return;
    const unsub = firestore()
      .collection(COLLECTIONS.USERS)
      .doc(employeeId)
      .onSnapshot(doc => {
        if (doc.exists) {
          setEmployeeProfile({ id: doc.id, ...doc.data() });
        }
      }, err => console.error('[EmployeeDetail] Profile Listener Error:', err));

    return () => unsub();
  }, [employeeId]);

  useEffect(() => {
    if (!employeeId) { setLoading(false); return; }

    const todayKeyVal = getTodayKey();
    let pastRecords = [];
    let liveToday   = null;

    const merge = () => {
      const all = liveToday
        ? [liveToday, ...pastRecords.filter(r => r.date !== todayKeyVal)]
        : pastRecords;
      setRecords(all);
    };

    // Real-time subscription for today's record
    const unsubToday = AttendanceService.subscribeTodayRecord(employeeId, (record) => {
      liveToday = record ? { ...record } : null;
      merge();
    });

    // One-time fetch for historical records (past dates, not today)
    AttendanceService.getEmployeeHistory(employeeId, 30)
      .then(data => {
        pastRecords = (data ?? []).filter(r => r.date !== todayKeyVal);
        merge();
      })
      .catch(err => console.error('[EmployeeDetail]', err))
      .finally(() => setLoading(false));

    return () => unsubToday();
  }, [employeeId]);

  const monthlyStats = useMemo(() => {
    const total   = records.length;
    const present = records.filter(r => r.status === 'present').length;
    const late    = records.filter(r => r.status === 'late').length;
    const rate    = total > 0 ? Math.round(((present + late) / total) * 100) : 0;
    const durations = records
      .filter(r => r.checkInTime && r.checkOutTime)
      .map(r => {
        const s = r.checkInTime?.toDate ? r.checkInTime.toDate() : new Date(r.checkInTime);
        const e = r.checkOutTime?.toDate ? r.checkOutTime.toDate() : new Date(r.checkOutTime);
        return (e - s) / 60000;
      });
    const avgMins  = durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
    const avgHours = avgMins > 0 ? `${Math.floor(avgMins / 60)}h ${avgMins % 60}m` : '—';
    return { total, present, late, rate, avgHours };
  }, [records]);

  const bgColor  = avatarColor(employeeName ?? '');
  const initials = getInitials(employeeName ?? '');
  const joinDate = employeeProfile?.createdAt
    ? formatDate(employeeProfile.createdAt.toDate?.().toISOString().slice(0, 10) ?? '')
    : null;
  const currentStatus = employeeProfile?.currentStatus ?? null;
  const statusColor   = workStatusColor(currentStatus);
  const statusLabel   = currentStatus ? workStatusLabel(currentStatus) : 'Offline';

  const handleUpdateProfile = async (updates) => {
    try {
      await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update(updates);
      Alert.alert('Success', 'Employee profile updated successfully.');
    } catch (err) {
      console.error('[EmployeeDetail] Update error:', err);
      throw err;
    }
  };

  // ── Render each day card ────────────────────────────────────────────────────
  const renderRecord = ({ item, index }) => {
    const { startHour, startMinute, lateGraceMinutes } = SettingsService.getSettings();
    const lateMins    = lateByMinutes(item.checkInTime, startHour, startMinute, lateGraceMinutes);
    const color       = getStatusColor(item.status);
    const bgCol       = getStatusBgColor(item.status);
    const isExpanded  = expandedId === (item.id ?? item.date);
    const { totalMins, breakMins, workMins } = computeWorkBreak(item);
    const timelineEvents = isExpanded ? buildTimeline(item) : [];

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => setExpandedId(isExpanded ? null : (item.id ?? item.date))}
        activeOpacity={0.85}
      >
        {/* Left colour bar */}
        <View style={[styles.cardBar, { backgroundColor: color }]} />

        <View style={styles.cardBody}>
          {/* Top row: index + date + badge + caret */}
          <View style={styles.topRow}>
            <View style={styles.dateBlock}>
              <Text style={styles.cardIndex}>{index + 1}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.cardDate}>
                  {item.date ? formatDateShort(item.date) : '—'}
                </Text>
                {lateMins > 0 && (
                  <Text style={styles.lateHint}>Late by {lateMins}m</Text>
                )}
              </View>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <View style={[styles.badge, { backgroundColor: bgCol }]}>
                <Text style={[styles.badgeTxt, { color }]}>{item.status?.toUpperCase() ?? '—'}</Text>
              </View>
              <Text style={styles.caret}>{isExpanded ? '▲' : '▼'}</Text>
            </View>
          </View>

          {/* Auto-close warning */}
          {item.autoCloseReason && (
            <View style={styles.autoCloseBadge}>
              <Text style={styles.autoCloseTxt}>
                {item.autoCloseReason === 'no_status_confirmation'
                  ? '⚠️  No checkout recorded — status not confirmed'
                  : '⚠️  Checkout not recorded — auto-closed'}
              </Text>
            </View>
          )}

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
                {item.checkOutTime ? formatTime(item.checkOutTime) : item.autoCloseReason ? '—' : 'Still In'}
              </Text>
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Total</Text>
              <Text style={[styles.timeVal, { color: COLORS.primary }]}>{fmtMins(totalMins)}</Text>
            </View>
          </View>

          {/* Working / Break row */}
          {totalMins > 0 && (
            <View style={styles.hoursRow}>
              <View style={styles.hourItem}>
                <View style={[styles.hourDot, { backgroundColor: COLORS.success }]} />
                <Text style={styles.hourLbl}>Working</Text>
                <Text style={[styles.hourVal, { color: COLORS.success }]}>{fmtMins(workMins)}</Text>
              </View>
              {breakMins > 0 && (
                <View style={styles.hourItem}>
                  <View style={[styles.hourDot, { backgroundColor: COLORS.warning }]} />
                  <Text style={styles.hourLbl}>Break</Text>
                  <Text style={[styles.hourVal, { color: COLORS.warning }]}>{fmtMins(breakMins)}</Text>
                </View>
              )}
              {(item.sessions?.length ?? 0) > 1 && (
                <View style={styles.hourItem}>
                  <View style={[styles.hourDot, { backgroundColor: COLORS.info }]} />
                  <Text style={styles.hourLbl}>Sessions</Text>
                  <Text style={[styles.hourVal, { color: COLORS.info }]}>{item.sessions.length}</Text>
                </View>
              )}
            </View>
          )}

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
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} activeOpacity={0.7}>
          <Text style={styles.backArrow}>‹</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle} numberOfLines={1}>{employeeName ?? 'Employee Detail'}</Text>
        {isAdmin ? (
          <TouchableOpacity
            style={styles.editBtnHeader}
            onPress={() => setEditModalVisible(true)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          >
            <Text style={styles.editBtnTextHeader}>Edit</Text>
          </TouchableOpacity>
        ) : (
          <View style={{ width: 40 }} />
        )}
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
              {/* Colored Header */}
              <View style={[styles.profileHeader, { backgroundColor: bgColor + '10' }]}>
                {/* Avatar with accent ring */}
                <View style={[styles.avatarRing, { borderColor: bgColor + '35' }]}>
                  <View style={[styles.avatar, { backgroundColor: bgColor + '20' }]}>
                    <Text style={[styles.avatarText, { color: bgColor }]}>{initials}</Text>
                  </View>
                </View>
                <Text style={styles.empName}>{employeeName ?? '—'}</Text>
                {employeeProfile?.jobTitle ? (
                  <Text style={styles.empRole}>
                    {employeeProfile.jobTitle}
                  </Text>
                ) : null}
                <View style={[styles.currentStatusBadge, { backgroundColor: statusColor + '18', borderColor: statusColor + '50' }]}>
                  <View style={[styles.statusDotInline, { backgroundColor: statusColor }]} />
                  <Text style={[styles.currentStatusTxt, { color: statusColor }]}>{statusLabel}</Text>
                </View>
                {employeeProfile?.role === ROLES.ADMIN && (
                   <View style={styles.adminBadge}>
                     <Text style={styles.adminBadgeTxt}>ADMINISTRATOR</Text>
                   </View>
                )}
              </View>

              {/* Toggle Details Row */}
              <TouchableOpacity
                style={styles.toggleRow}
                onPress={() => setDetailsOpen(prev => !prev)}
                activeOpacity={0.7}
              >
                <Text style={styles.toggleLabel}>
                  {detailsOpen ? 'Hide Details' : 'View Details'}
                </Text>
                <Text style={styles.toggleChevron}>{detailsOpen ? '▲' : '▼'}</Text>
              </TouchableOpacity>

              {/* Collapsible 2×2 Detail Grid */}
              {detailsOpen && (
                <View style={styles.detailGrid}>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Employee ID</Text>
                    <Text selectable style={styles.detailValue}>{employeeProfile?.employeeId ?? '—'}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Phone</Text>
                    <Text selectable style={styles.detailValue}>{employeeProfile?.phone ?? '—'}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Email</Text>
                    <Text selectable style={styles.detailValue}>{employeeProfile?.email ?? '—'}</Text>
                  </View>
                  <View style={styles.detailItem}>
                    <Text style={styles.detailLabel}>Department</Text>
                    <Text selectable style={styles.detailValue}>{employeeProfile?.department ?? '—'}</Text>
                  </View>
                </View>
              )}

              {/* Join Date Footer */}
              {joinDate && (
                <View style={styles.joinFooter}>
                  <Text style={styles.empJoined}>📅  Joined {joinDate}</Text>
                </View>
              )}
            </View>

            {/* Monthly Summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Last 30 Days Summary</Text>
              <View style={styles.summaryRow}>
                {[
                  { label: 'Total Days',   value: monthlyStats.total,    color: COLORS.primary },
                  { label: 'Present',      value: monthlyStats.present,  color: COLORS.success },
                  { label: 'Late',         value: monthlyStats.late,     color: COLORS.warning },
                  { label: 'Avg Hours',    value: monthlyStats.avgHours, color: COLORS.info },
                  { label: 'Attendance %', value: `${monthlyStats.rate}%`, color: monthlyStats.rate >= 80 ? COLORS.success : COLORS.warning },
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
              <Text style={styles.sectionSub}>Last 30 days · tap to expand</Text>
            </View>
          </>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={COLORS.primary} size="large" />
              <Text style={styles.loadingTxt}>Loading history…</Text>
            </View>
          ) : (
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyText}>No attendance records in the last 30 days.</Text>
            </View>
          )
        }
      />
      <EditProfileModal
        visible={editModalVisible}
        employee={employeeProfile}
        onClose={() => setEditModalVisible(false)}
        onSave={handleUpdateProfile}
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
    backgroundColor: COLORS.card,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
  },
  backArrow: {
    fontSize: 28,
    color: COLORS.primary,
    fontWeight: '700',
    textAlign: 'center',
    includeFontPadding: false,
    marginLeft: -3,
  },
  headerTitle: { flex: 1, fontSize: 17, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginHorizontal: 8 },

  listContent: { paddingBottom: 40 },

  // Employee info
  infoCard: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    marginHorizontal: 16,
    marginVertical: 16,
    elevation: 4,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 5 },
    overflow: 'hidden',
  },
  profileHeader: {
    alignItems: 'center',
    paddingTop: 28,
    paddingBottom: 20,
    paddingHorizontal: 20,
    borderBottomWidth: 0,
  },
  avatarRing: {
    width: 84,
    height: 84,
    borderRadius: 42,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 14,
  },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 26, fontWeight: '800' },
  empName: { fontSize: 20, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginBottom: 3 },
  empRole: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center', marginBottom: 12 },
  currentStatusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 20,
    borderWidth: 1.5,
    paddingHorizontal: 14,
    paddingVertical: 6,
    gap: 7,
  },
  statusDotInline: { width: 8, height: 8, borderRadius: 4 },
  currentStatusTxt: { fontSize: 10, fontWeight: '800', textTransform: 'uppercase', letterSpacing: 0.6 },

  // Toggle row
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 12,
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
    gap: 6,
  },
  toggleLabel: { fontSize: 13, fontWeight: '700', color: COLORS.primary },
  toggleChevron: { fontSize: 10, color: COLORS.primary, fontWeight: '700' },

  // Detail grid
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    paddingTop: 4,
    paddingBottom: 16,
  },
  detailItem: {
    width: '50%',
    paddingVertical: 8,
    paddingRight: 8,
  },
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  detailValue: { fontSize: 14, fontWeight: '600', color: COLORS.text },

  joinFooter: {
    backgroundColor: COLORS.background,
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  empJoined: { fontSize: 12, color: COLORS.textMuted, fontWeight: '500' },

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

  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, marginBottom: 10 },
  sectionTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  sectionSub: { fontSize: 12, color: COLORS.textSecondary },

  // Day card
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    marginHorizontal: 16,
    marginBottom: 10,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  cardBar:  { width: 4 },
  cardBody: { flex: 1, padding: 14 },

  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 10 },
  dateBlock: { flexDirection: 'row', alignItems: 'flex-start', flex: 1, marginRight: 8 },
  cardIndex: { fontSize: 12, color: COLORS.textMuted, width: 22, fontWeight: '600', paddingTop: 1 },
  cardDate:  { fontSize: 14, fontWeight: '700', color: COLORS.text },
  lateHint:  { fontSize: 11, color: COLORS.warning, marginTop: 2 },
  badge:     { borderRadius: 20, paddingHorizontal: 8, paddingVertical: 3 },
  badgeTxt:  { fontSize: 9, fontWeight: '700', letterSpacing: 0.5, textTransform: 'uppercase' },
  caret:     { fontSize: 10, fontWeight: '700', color: COLORS.textMuted },

  autoCloseBadge: {
    backgroundColor: COLORS.warningLight,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 5,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.warning,
  },
  autoCloseTxt: { fontSize: 11, color: COLORS.warning, fontWeight: '600', lineHeight: 15 },

  // Times
  timesRow: { flexDirection: 'row', alignItems: 'center', borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10, marginBottom: 10 },
  timeItem: { flex: 1, alignItems: 'center' },
  timeDivider: { width: 1, height: 26, backgroundColor: COLORS.border },
  timeLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.3, marginBottom: 3 },
  timeVal: { fontSize: 12, fontWeight: '700', color: COLORS.text },

  // Working / break
  hoursRow: { flexDirection: 'row', gap: 12, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 10 },
  hourItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  hourDot:  { width: 8, height: 8, borderRadius: 4 },
  hourLbl:  { fontSize: 11, color: COLORS.textSecondary },
  hourVal:  { fontSize: 12, fontWeight: '700' },

  // Timeline (expanded)
  timelineWrap: { marginTop: 14, borderTopWidth: 1, borderTopColor: COLORS.border, paddingTop: 14, paddingLeft: 4 },
  timelineRow: { flexDirection: 'row', minHeight: 36 },
  timelineLeft: { width: 20, alignItems: 'center' },
  timelineDot: { width: 12, height: 12, borderRadius: 6, marginTop: 3 },
  timelineLine: { flex: 1, width: 2, borderRadius: 1, marginTop: 2 },
  timelineContent: { flex: 1, paddingLeft: 10, paddingBottom: 12 },
  timelineTime: { fontSize: 14, fontWeight: '800', marginBottom: 1 },
  timelineLabel: { fontSize: 12, color: COLORS.textSecondary, fontWeight: '500' },

  center: { alignItems: 'center', paddingTop: 60 },
  loadingTxt: { marginTop: 12, fontSize: 14, color: COLORS.textSecondary },
  empty: { alignItems: 'center', paddingTop: 60, paddingHorizontal: 32 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { fontSize: 15, fontWeight: '600', color: COLORS.textSecondary, textAlign: 'center' },

  // Edit Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  editCard: {
    backgroundColor: COLORS.card,
    borderTopLeftRadius: 30,
    borderTopRightRadius: 30,
    padding: 24,
    paddingBottom: Platform.OS === 'ios' ? 40 : 24,
    maxHeight: '90%',
  },
  editHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  editTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: COLORS.text,
  },
  editCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: COLORS.background,
    justifyContent: 'center',
    alignItems: 'center',
  },
  editCloseTxt: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '700',
  },
  fieldNote: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: -10,
    marginBottom: 16,
    fontStyle: 'italic',
  },
  roleToggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  roleToggleBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    alignItems: 'center',
    backgroundColor: COLORS.card,
  },
  roleToggleBtnActive: {
    borderColor: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
  },
  roleToggleBtnActiveAdmin: {
    borderColor: COLORS.secondary,
    backgroundColor: COLORS.secondaryLight,
  },
  roleToggleTxt: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.textSecondary,
  },
  roleToggleTxtActive: {
    color: COLORS.text,
  },
  saveProfileBtn: {
    backgroundColor: COLORS.primary,
    paddingVertical: 15,
    borderRadius: 14,
    alignItems: 'center',
    marginTop: 10,
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  saveProfileBtnTxt: {
    color: COLORS.white,
    fontSize: 16,
    fontWeight: '700',
  },
  cancelLink: {
    alignItems: 'center',
    paddingVertical: 15,
  },
  cancelLinkTxt: {
    fontSize: 15,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  editBtnHeader: {
    backgroundColor: COLORS.primary + '15',
    paddingHorizontal: 16,
    paddingVertical: 6,
    borderRadius: 8,
  },
  editBtnTextHeader: {
    color: COLORS.primary,
    fontWeight: '700',
    fontSize: 14,
  },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  fieldInput: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12,
    paddingHorizontal: 14, fontSize: 15,
    color: COLORS.text, marginBottom: 16, backgroundColor: COLORS.background,
    height: 52,
  },
  adminBadge: {
    marginTop: 8,
    backgroundColor: COLORS.secondary + '15',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: COLORS.secondary + '30',
  },
  adminBadgeTxt: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.secondary,
    letterSpacing: 0.5,
  },
});

export default EmployeeDetailScreen;
