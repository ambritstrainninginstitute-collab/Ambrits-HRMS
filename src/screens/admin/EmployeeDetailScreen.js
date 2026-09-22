/**
 * EmployeeDetailScreen — Admin view of a specific employee's attendance history.
 *
 * Route params: { employeeId, employeeName, employeeData }
 *
 * Cards match ReportsScreen style:
 *   - Collapsed: date, status badge, check-in/out times, working/break stats
 *   - Expanded (tap): full day timeline
 */

import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, ActivityIndicator,
  Modal, TextInput, Alert, ScrollView,
  KeyboardAvoidingView, Platform, Animated, LayoutAnimation, UIManager,
  Dimensions, Switch,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { BarChart } from 'react-native-gifted-charts';

import { subDays } from 'date-fns';
import { exportAttendanceWorkbook } from '../../utils/attendanceExcelExport';
import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import LeaveService from '../../services/LeaveService';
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
import AttendanceCalendar from '../../components/AttendanceCalendar';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

// ── Helpers ───────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

// ── Interactive Widgets ──────────────────────────────────────────────────────


// ── Wheel Picker ──────────────────────────────────────────────────────────────

const WHEEL_ITEM_H = 60;

const WheelColumn = ({ items, selectedIdx, onSelect, width = 80 }) => {
  const ref        = useRef(null);
  const [activeIdx, setActiveIdx] = useState(selectedIdx);
  // Prevents scroll events emitted by programmatic scrollTo from re-calling onSelect
  const progRef    = useRef(false);
  // Tracks whether a momentum scroll followed the drag (to avoid double-commit)
  const hasMomentum = useRef(false);

  // snapToOffsets is more reliable than snapToInterval on Android; combined with a
  // numeric decelerationRate it lets a hard fling traverse multiple items instead
  // of locking to the next neighbour.
  const snapOffsets = useMemo(
    () => items.map((_, i) => i * WHEEL_ITEM_H),
    [items.length],
  );

  useEffect(() => {
    progRef.current = true;
    ref.current?.scrollTo({ y: selectedIdx * WHEEL_ITEM_H, animated: false });
    setActiveIdx(selectedIdx);
    const t = setTimeout(() => { progRef.current = false; }, 150);
    return () => clearTimeout(t);
  }, [selectedIdx]);

  const commit = (y) => {
    if (progRef.current) return;
    const idx = Math.min(Math.max(0, Math.round(y / WHEEL_ITEM_H)), items.length - 1);
    setActiveIdx(idx);
    onSelect(idx);
  };

  return (
    <View style={{ width, height: WHEEL_ITEM_H * 5, overflow: 'hidden' }}>
      {/* selection band */}
      <View pointerEvents="none" style={tpStyles.selBand} />

      <ScrollView
        ref={ref}
        showsVerticalScrollIndicator={false}
        snapToOffsets={snapOffsets}
        snapToAlignment="start"
        disableIntervalMomentum={false}
        decelerationRate={Platform.OS === 'ios' ? 'fast' : 0.92}
        onScrollBeginDrag={() => { hasMomentum.current = false; }}
        onMomentumScrollBegin={() => { hasMomentum.current = true; }}
        onMomentumScrollEnd={e => commit(e.nativeEvent.contentOffset.y)}
        onScrollEndDrag={e => {
          // onScrollEndDrag fires before onMomentumScrollBegin; wait briefly to
          // see if momentum follows — if so, onMomentumScrollEnd handles commit.
          const y = e.nativeEvent.contentOffset.y;
          setTimeout(() => {
            if (hasMomentum.current) return;
            const idx = Math.min(Math.max(0, Math.round(y / WHEEL_ITEM_H)), items.length - 1);
            // Slow drags skip momentum entirely — animate to the snap target ourselves.
            if (y !== idx * WHEEL_ITEM_H) {
              progRef.current = true;
              ref.current?.scrollTo({ y: idx * WHEEL_ITEM_H, animated: true });
              setTimeout(() => { progRef.current = false; }, 250);
            }
            commit(y);
          }, 80);
        }}
        contentContainerStyle={{ paddingVertical: WHEEL_ITEM_H * 2 }}
      >
        {items.map((item, idx) => {
          const isSel = idx === activeIdx;
          return (
            <TouchableOpacity
              key={idx}
              activeOpacity={0.7}
              style={{ height: WHEEL_ITEM_H, justifyContent: 'center', alignItems: 'center' }}
              onPress={() => {
                if (progRef.current) return;
                progRef.current = true;
                setActiveIdx(idx);
                onSelect(idx);
                ref.current?.scrollTo({ y: idx * WHEEL_ITEM_H, animated: true });
                setTimeout(() => { progRef.current = false; }, 400);
              }}
            >
              <Text style={[tpStyles.wheelItem, isSel && tpStyles.wheelItemSel]}>
                {item}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>
    </View>
  );
};

// ── Time Picker Modal ─────────────────────────────────────────────────────────

const HOURS_12 = Array.from({ length: 12 }, (_, i) => String(i + 1));
const MINUTES  = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0'));
const PERIODS  = ['AM', 'PM'];

const TimePickerModal = ({ visible, title, hour24, minute, onConfirm, onCancel }) => {
  const toState = (h24, m) => {
    const pIdx = h24 >= 12 ? 1 : 0;
    const h12  = h24 % 12 || 12;
    return { hIdx: h12 - 1, mIdx: m, pIdx };
  };

  const [hIdx, setHIdx] = useState(0);
  const [mIdx, setMIdx] = useState(0);
  const [pIdx, setPIdx] = useState(0);

  useEffect(() => {
    if (visible) {
      const s = toState(hour24, minute);
      setHIdx(s.hIdx); setMIdx(s.mIdx); setPIdx(s.pIdx);
    }
  }, [visible, hour24, minute]);

  const handleConfirm = () => {
    const h12 = hIdx + 1;
    const h24 = pIdx === 0 ? (h12 === 12 ? 0 : h12) : (h12 === 12 ? 12 : h12 + 12);
    onConfirm(h24, mIdx);
  };

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onCancel}>
      <View style={tpStyles.overlay}>
        <View style={tpStyles.popup}>
          <Text style={tpStyles.popupTitle}>{title}</Text>
          <View style={tpStyles.wheelsRow}>
            <WheelColumn items={HOURS_12} selectedIdx={hIdx} onSelect={setHIdx} width={72} />
            <Text style={tpStyles.colonSep}>:</Text>
            <WheelColumn items={MINUTES}  selectedIdx={mIdx} onSelect={setMIdx} width={72} />
            <WheelColumn items={PERIODS}  selectedIdx={pIdx} onSelect={setPIdx} width={64} />
          </View>
          <TouchableOpacity style={tpStyles.doneBtn} onPress={handleConfirm}>
            <Text style={tpStyles.doneTxt}>Done</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={onCancel} style={tpStyles.cancelLnk}>
            <Text style={tpStyles.cancelLnkTxt}>Cancel</Text>
          </TouchableOpacity>
        </View>
      </View>
    </Modal>
  );
};

const tpStyles = StyleSheet.create({
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'center', alignItems: 'center' },
  popup:       { backgroundColor: COLORS.card, borderRadius: 24, padding: 24, width: 320, alignItems: 'center', elevation: 16, shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 16, shadowOffset: { width: 0, height: 8 } },
  popupTitle:  { fontSize: 13, fontWeight: '800', color: COLORS.textMuted, marginBottom: 20, letterSpacing: 1.2, textTransform: 'uppercase' },
  wheelsRow:   { flexDirection: 'row', alignItems: 'center', gap: 4 },
  colonSep:    { fontSize: 36, fontWeight: '700', color: COLORS.text, marginBottom: 4, paddingHorizontal: 2 },
  wheelItem:   { fontSize: 28, fontWeight: '400', color: COLORS.border },
  wheelItemSel:{ fontSize: 44, fontWeight: '800', color: COLORS.primary },
  selBand:     { position: 'absolute', top: WHEEL_ITEM_H * 2, left: 0, right: 0, height: WHEEL_ITEM_H, borderTopWidth: 1.5, borderBottomWidth: 1.5, borderColor: COLORS.primary + '30', backgroundColor: COLORS.primary + '08', zIndex: 1 },
  doneBtn:     { marginTop: 20, backgroundColor: COLORS.primary, borderRadius: 14, paddingVertical: 13, paddingHorizontal: 40, alignSelf: 'stretch', alignItems: 'center', elevation: 4, shadowColor: COLORS.primary, shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  doneTxt:     { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  cancelLnk:   { paddingVertical: 12 },
  cancelLnkTxt:{ color: COLORS.textSecondary, fontSize: 14, fontWeight: '600' },
});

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
  // A missing checkout only legitimately means "still running" for TODAY's
  // record. On an earlier date it's a forgotten punch — falling back to
  // "now" credited whole days of phantom worked time (and overtime on top)
  // until the punch got corrected.
  const isOpenEndedToday = record.date ? record.date === getTodayKey() : true;

  let totalMins = 0;
  if (sessions.length > 0) {
    for (const s of sessions) {
      if (!s.checkInTime) continue;
      const inT  = new Date(s.checkInTime);
      const outT = s.checkOutTime
        ? new Date(s.checkOutTime)
        : (record.checkOutTime ? null : (isOpenEndedToday ? now : null));
      if (!outT) continue;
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

// ── Work Schedule Modal ───────────────────────────────────────────────────────

const GRACE_OPTIONS    = [0, 5, 10, 15, 20, 30];
const MIN_WORK_OPTIONS = [4, 5, 6, 7, 8, 9, 10];

const DEFAULT_SCHEDULE = {
  useCustomSchedule: false,
  startHour: 9, startMinute: 0,
  endHour: 18,  endMinute: 0,
  lateGraceMinutes: 15,
  minWorkHours: 8,
};

function pad(n) { return String(n).padStart(2, '0'); }
function fmtScheduleTime(h, m) { return `${pad(h)}:${pad(m)}`; }

const DAYS_KEYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

const WorkScheduleModal = ({ visible, currentSchedule, globalSettings, onClose, onSave }) => {
  const merged = { ...DEFAULT_SCHEDULE, ...globalSettings, ...(currentSchedule?.useCustomSchedule ? currentSchedule : {}) };

  const [useCustom,  setUseCustom]  = useState(merged.useCustomSchedule);
  const [startH,     setStartH]     = useState(merged.startHour);
  const [startM,     setStartM]     = useState(merged.startMinute);
  const [endH,       setEndH]       = useState(merged.endHour);
  const [endM,       setEndM]       = useState(merged.endMinute);
  const [grace,      setGrace]      = useState(merged.lateGraceMinutes);
  const [minHours,   setMinHours]   = useState(merged.minWorkHours);
  const [salaryDay,  setSalaryDay]  = useState(currentSchedule?.salaryDay ?? 10);
  const [weeklySchedule, setWeeklySchedule] = useState(() => {
    const ws = currentSchedule?.weeklySchedule || {};
    const initial = {};
    DAYS_KEYS.forEach(d => {
      initial[d] = {
        startHour: ws[d]?.startHour ?? merged.startHour,
        startMinute: ws[d]?.startMinute ?? merged.startMinute,
        endHour: ws[d]?.endHour ?? merged.endHour,
        endMinute: ws[d]?.endMinute ?? merged.endMinute,
        isOff: ws[d]?.isOff ?? (d === 'sunday'),
      };
    });
    return initial;
  });

  const [saving,     setSaving]     = useState(false);
  const [pickerTarget, setPickerTarget] = useState(null); // { day, type: 'start' | 'end' } | null

  useEffect(() => {
    if (visible) {
      const m2 = { ...DEFAULT_SCHEDULE, ...globalSettings, ...(currentSchedule?.useCustomSchedule ? currentSchedule : {}) };
      setUseCustom(currentSchedule?.useCustomSchedule ?? false);
      setStartH(m2.startHour);
      setStartM(m2.startMinute);
      setEndH(m2.endHour);
      setEndM(m2.endMinute);
      setGrace(m2.lateGraceMinutes);
      setMinHours(m2.minWorkHours);
      setSalaryDay(currentSchedule?.salaryDay ?? 10);

      const ws = currentSchedule?.weeklySchedule || {};
      const nextWs = {};
      DAYS_KEYS.forEach(d => {
        nextWs[d] = {
          startHour: ws[d]?.startHour ?? m2.startHour,
          startMinute: ws[d]?.startMinute ?? m2.startMinute,
          endHour: ws[d]?.endHour ?? m2.endHour,
          endMinute: ws[d]?.endMinute ?? m2.endMinute,
          isOff: ws[d]?.isOff ?? (d === 'sunday'),
        };
      });
      setWeeklySchedule(nextWs);
    }
  }, [visible, currentSchedule, globalSettings]);

  const handleCopyMonday = () => {
    const mon = weeklySchedule.monday;
    if (!mon) return;
    setWeeklySchedule(prev => {
      const next = { ...prev };
      ['tuesday', 'wednesday', 'thursday', 'friday'].forEach(d => {
        next[d] = { ...mon };
      });
      return next;
    });
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await onSave({
        useCustomSchedule: useCustom,
        startHour: startH, startMinute: startM,
        endHour: endH,   endMinute: endM,
        lateGraceMinutes: grace,
        minWorkHours: minHours,
        salaryDay,
        weeklySchedule,
      });
      onClose();
    } catch (err) {
      console.error(err);
      Alert.alert('Save Failed', getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const fmtDisplay = (h, m) => {
    const period = h >= 12 ? 'PM' : 'AM';
    const dispH  = h % 12 || 12;
    return `${dispH}:${pad(m)} ${period}`;
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <TouchableOpacity style={wsStyles.overlay} activeOpacity={1} onPress={onClose}>
          <TouchableOpacity style={wsStyles.sheet} activeOpacity={1} onPress={() => {}}>
            <View style={wsStyles.header}>
              <Text style={wsStyles.title}>Work Schedule & Shift Rules</Text>
              <TouchableOpacity onPress={onClose} style={wsStyles.closeBtn}>
                <Text style={wsStyles.closeTxt}>✕</Text>
              </TouchableOpacity>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              <View style={wsStyles.noteBox}>
                <Text style={wsStyles.noteTxt}>
                  When disabled, this employee uses global office timings set in Admin Settings.
                </Text>
              </View>

              <TouchableOpacity
                style={wsStyles.toggleRow}
                onPress={() => setUseCustom(v => !v)}
                activeOpacity={0.8}
              >
                <View style={wsStyles.toggleInfo}>
                  <Text style={wsStyles.toggleLabel}>Custom Schedule</Text>
                  <Text style={wsStyles.toggleSub}>
                    {useCustom ? 'Using day-wise weekly shift schedule below' : 'Using global office timings'}
                  </Text>
                </View>
                <View style={[wsStyles.togglePill, useCustom && wsStyles.togglePillOn]}>
                  <View style={[wsStyles.toggleThumb, useCustom && wsStyles.toggleThumbOn]} />
                </View>
              </TouchableOpacity>

              {useCustom && (
                <View style={wsStyles.customContainer}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                    <Text style={wsStyles.sectionLabel}>Weekly Day-Wise Shifts</Text>
                    <TouchableOpacity onPress={handleCopyMonday} style={{ backgroundColor: '#E0F2FE', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 }}>
                      <Text style={{ fontSize: 11, fontWeight: '700', color: '#0284C7' }}>Copy Mon to Tue–Fri</Text>
                    </TouchableOpacity>
                  </View>

                  {/* Day-by-day rows */}
                  {DAYS_KEYS.map(dayKey => {
                    const dayConf = weeklySchedule[dayKey] || {};
                    const isOff = dayConf.isOff;
                    const dayCap = dayKey.charAt(0).toUpperCase() + dayKey.slice(1);

                    return (
                      <View key={dayKey} style={{ backgroundColor: '#F8FAFC', padding: 12, borderRadius: 12, marginBottom: 8, borderWidth: 1, borderColor: '#E2E8F0' }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A', width: 90 }}>{dayCap}</Text>
                          
                          {isOff ? (
                            <View style={{ flex: 1, backgroundColor: '#F1F5F9', paddingVertical: 6, paddingHorizontal: 10, borderRadius: 8, marginHorizontal: 8 }}>
                              <Text style={{ fontSize: 12, fontWeight: '700', color: '#64748B', textAlign: 'center' }}>OFF DAY / HOLIDAY</Text>
                            </View>
                          ) : (
                            <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around', marginHorizontal: 4 }}>
                              <TouchableOpacity onPress={() => setPickerTarget({ day: dayKey, type: 'start' })} style={{ backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>In: {fmtDisplay(dayConf.startHour, dayConf.startMinute)}</Text>
                              </TouchableOpacity>
                              <Text style={{ fontSize: 12, color: '#94A3B8' }}>–</Text>
                              <TouchableOpacity onPress={() => setPickerTarget({ day: dayKey, type: 'end' })} style={{ backgroundColor: '#FFF', borderWidth: 1, borderColor: '#CBD5E1', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 6 }}>
                                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0F172A' }}>Out: {fmtDisplay(dayConf.endHour, dayConf.endMinute)}</Text>
                              </TouchableOpacity>
                            </View>
                          )}

                          <TouchableOpacity
                            onPress={() => {
                              setWeeklySchedule(prev => ({
                                ...prev,
                                [dayKey]: { ...prev[dayKey], isOff: !isOff }
                              }));
                            }}
                            style={{ backgroundColor: isOff ? '#FEE2E2' : '#DCFCE7', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 8 }}
                          >
                            <Text style={{ fontSize: 11, fontWeight: '800', color: isOff ? '#B91C1C' : '#15803D' }}>{isOff ? 'OFF' : 'WORK'}</Text>
                          </TouchableOpacity>
                        </View>
                      </View>
                    );
                  })}

                  {/* Grace period */}
                  <Text style={[wsStyles.sectionLabel, { marginTop: 12 }]}>Late Grace Period</Text>
                  <View style={wsStyles.chipRow}>
                    {GRACE_OPTIONS.map(g => (
                      <TouchableOpacity
                        key={g}
                        style={[wsStyles.chip, grace === g && wsStyles.chipActive]}
                        onPress={() => setGrace(g)}
                      >
                        <Text style={[wsStyles.chipTxt, grace === g && wsStyles.chipTxtActive]}>
                          {g === 0 ? 'None' : `${g} min`}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>

                  {/* Minimum work hours */}
                  <Text style={wsStyles.sectionLabel}>Minimum Work Hours</Text>
                  <View style={wsStyles.chipRow}>
                    {MIN_WORK_OPTIONS.map(h => (
                      <TouchableOpacity
                        key={h}
                        style={[wsStyles.chip, minHours === h && wsStyles.chipActive]}
                        onPress={() => setMinHours(h)}
                      >
                        <Text style={[wsStyles.chipTxt, minHours === h && wsStyles.chipTxtActive]}>
                          {h}h
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              )}

              {pickerTarget && (
                <TimePickerModal
                  visible={true}
                  title={`${pickerTarget.day.toUpperCase()} ${pickerTarget.type.toUpperCase()}`}
                  hour24={weeklySchedule[pickerTarget.day]?.[pickerTarget.type === 'start' ? 'startHour' : 'endHour'] ?? 9}
                  minute={weeklySchedule[pickerTarget.day]?.[pickerTarget.type === 'start' ? 'startMinute' : 'endMinute'] ?? 0}
                  onConfirm={(h, m) => {
                    const d = pickerTarget.day;
                    const t = pickerTarget.type;
                    setWeeklySchedule(prev => ({
                      ...prev,
                      [d]: {
                        ...prev[d],
                        [t === 'start' ? 'startHour' : 'endHour']: h,
                        [t === 'start' ? 'startMinute' : 'endMinute']: m,
                      }
                    }));
                    setPickerTarget(null);
                  }}
                  onCancel={() => setPickerTarget(null)}
                />
              )}

              <TouchableOpacity
                style={[wsStyles.saveBtn, saving && { opacity: 0.7 }]}
                onPress={handleSave}
                disabled={saving}
              >
                {saving
                  ? <ActivityIndicator color={COLORS.white} />
                  : <Text style={wsStyles.saveBtnTxt}>Save Work Schedule</Text>
                }
              </TouchableOpacity>
              <TouchableOpacity style={wsStyles.cancelLink} onPress={onClose}>
                <Text style={wsStyles.cancelLinkTxt}>Cancel</Text>
              </TouchableOpacity>
            </ScrollView>
          </TouchableOpacity>
        </TouchableOpacity>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const wsStyles = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  sheet:      { backgroundColor: COLORS.card, borderTopLeftRadius: 30, borderTopRightRadius: 30, padding: 24, paddingBottom: Platform.OS === 'ios' ? 40 : 24, maxHeight: '90%' },
  header:     { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 },
  title:      { fontSize: 20, fontWeight: '800', color: COLORS.text },
  closeBtn:   { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  closeTxt:   { fontSize: 14, color: COLORS.textSecondary, fontWeight: '700' },
  noteBox:    { backgroundColor: COLORS.primaryLight ?? '#EFF6FF', borderRadius: 10, padding: 12, marginBottom: 16 },
  noteTxt:    { fontSize: 12, color: COLORS.primary, fontWeight: '500', lineHeight: 17 },
  toggleRow:  { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 14, padding: 14, marginBottom: 20, gap: 12 },
  toggleInfo: { flex: 1 },
  toggleLabel:{ fontSize: 15, fontWeight: '700', color: COLORS.text },
  toggleSub:  { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  togglePill: { width: 44, height: 26, borderRadius: 13, backgroundColor: COLORS.border, justifyContent: 'center', paddingHorizontal: 3 },
  togglePillOn:  { backgroundColor: COLORS.primary },
  toggleThumb:   { width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.white, elevation: 2, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  toggleThumbOn: { alignSelf: 'flex-end' },
  sectionLabel:  { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 10, marginTop: 4 },
  timeRow:  { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 18 },
  timeField:{ flex: 1 },
  timeFieldLabel: { fontSize: 10, color: COLORS.textMuted, fontWeight: '600', marginBottom: 4 },
  timeInput:{ borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 12, fontSize: 18, fontWeight: '700', color: COLORS.text, height: 48, backgroundColor: COLORS.background, textAlign: 'center' },
  timeSep:  { fontSize: 22, fontWeight: '700', color: COLORS.textMuted, paddingBottom: 10 },
  timePreview: { fontSize: 16, fontWeight: '800', color: COLORS.primary, paddingBottom: 10, minWidth: 50, textAlign: 'right' },
  chipRow:  { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 18 },
  chip:     { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.background },
  chipActive:    { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight ?? '#EFF6FF' },
  chipTxt:       { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  chipTxtActive: { color: COLORS.primary, fontWeight: '700' },
  saveBtn:       { backgroundColor: COLORS.primary, paddingVertical: 15, borderRadius: 14, alignItems: 'center', marginTop: 12, elevation: 4, shadowColor: COLORS.primary, shadowOpacity: 0.3, shadowRadius: 8, shadowOffset: { width: 0, height: 4 } },
  saveBtnTxt:    { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  cancelLink:    { alignItems: 'center', paddingVertical: 14 },
  cancelLinkTxt: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '600' },

  // Time Cards
  customContainer: { paddingVertical: 10 },
  timeRowGrid:     { flexDirection: 'row', gap: 12, marginBottom: 24 },
  timeCard:        { flex: 1, backgroundColor: COLORS.background, borderRadius: 16, borderWidth: 1.5, borderColor: COLORS.border, paddingVertical: 16, alignItems: 'center' },
  timeCardLabel:   { fontSize: 10, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 1, marginBottom: 6 },
  timeCardValue:   { fontSize: 22, fontWeight: '800', color: COLORS.primary },
  timeCardHint:    { fontSize: 10, color: COLORS.textSecondary, marginTop: 4 },
});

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
      console.error(err);
      Alert.alert('Update Failed', getSafeErrorMessage(err));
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

              {/* Interactive Department Quick Picker */}
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginTop: 4, marginBottom: 16 }}>
                {['Engineering', 'Design', 'Sales', 'Marketing', 'HR', 'Finance', 'Operations'].map(d => (
                  <TouchableOpacity
                    key={d}
                    style={{
                      paddingHorizontal: 10, paddingVertical: 5, borderRadius: 12,
                      backgroundColor: dept === d ? '#004AAD' : '#F1F5F9',
                      borderWidth: 1, borderColor: dept === d ? '#004AAD' : '#CBD5E1',
                    }}
                    onPress={() => setDept(d)}
                  >
                    <Text style={{ fontSize: 11, fontWeight: '700', color: dept === d ? '#FFF' : '#475569' }}>
                      {dept === d ? `✓ ${d}` : `+ ${d}`}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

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
  const { isAdmin, loading: isAuthLoading } = useAuth();

  useEffect(() => {
    if (!isAuthLoading && !isAdmin) {
      Alert.alert('Access Denied', 'You do not have permission to access this screen.');
      navigation.goBack();
    }
  }, [isAdmin, isAuthLoading, navigation]);

  const [employeeProfile, setEmployeeProfile] = useState(employeeData);
  const [records, setRecords]       = useState(() => {
    const cached = AttendanceService._historyCache?.get(employeeId)?.records;
    return cached || [];
  });
  const [leaves, setLeaves]         = useState([]);
  const [loading, setLoading]       = useState(() => {
    const cached = AttendanceService._historyCache?.get(employeeId)?.records;
    return cached && cached.length > 0 ? false : true;
  });
  const [expandedId, setExpandedId] = useState(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [exporting, setExporting] = useState(false);
  const detailsAnim = useRef(new Animated.Value(0)).current;
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [scheduleModalVisible, setScheduleModalVisible] = useState(false);
  const [globalSettings, setGlobalSettings] = useState(null);
  const flatListRef = useRef(null);
  const scrolledToDateRef = useRef(null); // track which date we scrolled to

  const handleExportEmployee = async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const now = new Date();
      const startDate = subDays(now, 30);
      const endDate = now;

      await exportAttendanceWorkbook({
        startDate,
        endDate,
        employeeStats: [{
          emp: { id: employeeId, name: employeeName, ...employeeProfile },
          records: records.map(r => ({ ...r, dateKey: r.date || r.dateKey }))
        }],
        filterLabel: employeeProfile?.department || 'Individual Staff',
        selectedEmployeeName: employeeName
      });
    } catch (err) {
      if (err?.message !== 'User did not share' && !err?.message?.includes('dismissed')) {
        Alert.alert('Export Failed', err?.message ?? 'Could not export employee report.');
      }
    } finally {
      setExporting(false);
    }
  };

  // ── Admin missed-checkout verification ───────────────────────────────
  const [verifyTarget, setVerifyTarget]   = useState(null); // { item, dateKey, recordId }
  const [rejectMode,   setRejectMode]     = useState(false);
  const [rejectRemark, setRejectRemark]   = useState('');
  const [rejectHour,   setRejectHour]     = useState(6);
  const [rejectMinute, setRejectMinute]   = useState(0);
  const [rejectAmPm,   setRejectAmPm]     = useState('PM');
  const [verifying,    setVerifying]      = useState(false);
  const [breakdownModal, setBreakdownModal] = useState(null); // { title, type, empName, items }

  const openBreakdownModal = (type) => {
    let items = [];
    let title = '';

    if (type === 'present') {
      title = 'Present Days Breakdown';
      items = records.filter(r => (r?.status || '').toLowerCase() === 'present' || (r?.status || '').toLowerCase() === 'late').map(r => {
        const inD = r.checkInTime?.toDate ? r.checkInTime.toDate() : (r.checkInTime ? new Date(r.checkInTime) : null);
        const outD = r.checkOutTime?.toDate ? r.checkOutTime.toDate() : (r.checkOutTime ? new Date(r.checkOutTime) : null);
        let lateMins = 0;
        if (inD && !isNaN(inD.getTime())) {
          const startH = globalSettings?.startHour ?? 9;
          const startM = globalSettings?.startMinute ?? 0;
          const checkInMins = inD.getHours() * 60 + inD.getMinutes();
          lateMins = Math.max(0, checkInMins - (startH * 60 + startM));
        }
        return {
          dateKey: r.date,
          checkInTime: inD,
          checkOutTime: outD,
          status: r.status,
          lateMins,
          shiftBounds: `${String(globalSettings?.startHour ?? 9).padStart(2, '0')}:${String(globalSettings?.startMinute ?? 0).padStart(2, '0')} - ${String(globalSettings?.endHour ?? 18).padStart(2, '0')}:${String(globalSettings?.endMinute ?? 0).padStart(2, '0')}`
        };
      });
    } else if (type === 'late') {
      title = 'Late Arrivals Breakdown';
      items = records.filter(r => (r?.status || '').toLowerCase() === 'late').map(r => {
        const inD = r.checkInTime?.toDate ? r.checkInTime.toDate() : (r.checkInTime ? new Date(r.checkInTime) : null);
        const outD = r.checkOutTime?.toDate ? r.checkOutTime.toDate() : (r.checkOutTime ? new Date(r.checkOutTime) : null);
        let lateMins = 0;
        if (inD && !isNaN(inD.getTime())) {
          const startH = globalSettings?.startHour ?? 9;
          const startM = globalSettings?.startMinute ?? 0;
          const checkInMins = inD.getHours() * 60 + inD.getMinutes();
          lateMins = Math.max(0, checkInMins - (startH * 60 + startM));
        }
        return {
          dateKey: r.date,
          checkInTime: inD,
          checkOutTime: outD,
          status: 'late',
          lateMins,
          shiftBounds: `${String(globalSettings?.startHour ?? 9).padStart(2, '0')}:${String(globalSettings?.startMinute ?? 0).padStart(2, '0')} - ${String(globalSettings?.endHour ?? 18).padStart(2, '0')}:${String(globalSettings?.endMinute ?? 0).padStart(2, '0')}`
        };
      });
    } else if (type === 'leave') {
      title = 'Approved Leaves Breakdown';
      items = leaves.map(l => ({
        dateKey: `${l.startDate || l.date}${l.endDate && l.endDate !== l.startDate ? ` to ${l.endDate}` : ''}`,
        checkInTime: null,
        checkOutTime: null,
        status: 'on_leave',
        lateMins: 0,
        shiftBounds: `${l.daysRequested || 1} day(s) · ${l.reason || 'Approved Leave'}`
      }));
    } else if (type === 'absent') {
      title = 'Absences Breakdown (Last 30 Days)';
      const today = new Date();
      const SYSTEM_START = new Date('2026-07-27');
      const empCreated = employeeProfile?.createdAt?.toDate ? employeeProfile.createdAt.toDate() : (employeeProfile?.createdAt ? new Date(employeeProfile.createdAt) : SYSTEM_START);
      const attendanceStart = empCreated > SYSTEM_START ? empCreated : SYSTEM_START;
      
      for (let i = 0; i < 30; i++) {
        const d = new Date();
        d.setDate(today.getDate() - i);
        if (d.getDay() === 0 || d.getDay() === 6) continue;
        if (d < attendanceStart) continue;
        const dateStr = d.toISOString().slice(0, 10);
        const hasRec = records.some(r => r.date === dateStr && (r.status === 'present' || r.status === 'late'));
        if (hasRec) continue;
        const isOnLeave = leaves.some(l => {
          const start = l.startDate ?? l.date;
          const end = l.endDate ?? l.date ?? l.startDate;
          return start && end && dateStr >= start && dateStr <= end;
        });
        if (isOnLeave) continue;
        items.push({
          dateKey: dateStr,
          checkInTime: null,
          checkOutTime: null,
          status: 'absent',
          lateMins: 0,
          shiftBounds: 'Scheduled Working Day'
        });
      }
    }

    setBreakdownModal({
      title,
      type,
      empName: employeeName || 'Employee',
      items
    });
  };

  useEffect(() => {
    Animated.timing(detailsAnim, {
      toValue: detailsOpen ? 1 : 0,
      duration: 300,
      useNativeDriver: false,
    }).start();
  }, [detailsOpen]);

  // Load global office settings once (needed as baseline for schedule modal)
  useEffect(() => {
    firestore().collection('config').doc('officeSettings').get()
      .then(doc => { if (doc.exists) setGlobalSettings(doc.data()); })
      .catch(() => {});
  }, []);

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

    // Real-time subscription for historical records (past dates, not today)
    const unsubHistory = AttendanceService.subscribeEmployeeHistory(employeeId, 30, (data) => {
      pastRecords = (data ?? []).filter(r => r.date !== todayKeyVal);
      merge();
      setLoading(false);
    });

    // Real-time subscription for employee leaves
    const unsubLeaves = LeaveService.subscribeEmployeeLeaves(employeeId, (data) => {
      setLeaves(data);
    });

    return () => { unsubToday(); unsubHistory(); unsubLeaves(); };
  }, [employeeId]);

  // ── Handle initialDate from params (navigation from Alert) ───────
  useEffect(() => {
    if (route.params?.initialDate && records.length > 0) {
      const dateToFind = route.params.initialDate;
      
      // If we already scrolled to this specific date, don't do it again
      if (scrolledToDateRef.current === dateToFind) return;

      const idx = records.findIndex(r => r.date === dateToFind);
      if (idx !== -1) {
        scrolledToDateRef.current = dateToFind;
        
        // Expand the item
        setExpandedId(records[idx].id ?? records[idx].date);
        
        // Delay to allow expansion animation + list rendering to settle
        // We use a bit more time for expansion to complete
        setTimeout(() => {
          if (flatListRef.current) {
            try {
              flatListRef.current.scrollToIndex({ 
                index: idx, 
                animated: true, 
                viewPosition: 0, // Top of viewport
                viewOffset: 0,
              });
            } catch (err) {
              // If index not yet rendered, the onScrollToIndexFailed handler will take over
              console.warn('[EmployeeDetail] scrollToIndex failed:', err);
            }
          }
        }, 1000);
      }
    }
  }, [route.params?.initialDate, records]);

  const monthlyStats = useMemo(() => {
    const total   = records.length;
    const presentOnly = records.filter(r => r.status === 'present').length;
    const lateCount   = records.filter(r => r.status === 'late').length;
    const presentTotal = presentOnly + lateCount;
    
    // Leaves calculation
    const leavesCount = leaves.reduce((sum, l) => sum + (l.daysRequested || 0), 0);
    
    // Absent calculation: check last 30 calendar days (only from employee start date)
    let absentCount = 0;
    let workingDaysCount = 0;
    const today = new Date();
    // Attendance tracking start: employee createdAt or system go-live, whichever is later
    const SYSTEM_START = new Date('2026-07-27');
    const empCreated = employeeProfile?.createdAt?.toDate ? employeeProfile.createdAt.toDate() : (employeeProfile?.createdAt ? new Date(employeeProfile.createdAt) : SYSTEM_START);
    const attendanceStart = empCreated > SYSTEM_START ? empCreated : SYSTEM_START;
    
    for (let i = 0; i < 30; i++) {
      const d = new Date();
      d.setDate(today.getDate() - i);
      // Skip weekends
      if (d.getDay() === 0 || d.getDay() === 6) continue;
      // Skip dates before attendance tracking started
      if (d < attendanceStart) continue;
      
      workingDaysCount++;
      const dateStr = d.toISOString().slice(0, 10);
      
      // Check if they checked in on this day
      const hasRecord = records.some(r => r.date === dateStr && (r.status === 'present' || r.status === 'late'));
      if (hasRecord) continue;
      
      // Check if they were on approved leave on this day
      const isOnLeave = leaves.some(l => {
        const start = l.startDate ?? l.date;
        const end = l.endDate ?? l.date ?? l.startDate;
        return start && end && dateStr >= start && dateStr <= end;
      });
      if (isOnLeave) continue;
      
      absentCount++;
    }
    
    // Late arrival time analysis
    const lateRecords = records.filter(r => r.status === 'late' && r.checkInTime);
    const startH = globalSettings?.startHour ?? 9;
    const startM = globalSettings?.startMinute ?? 0;
    
    let totalLateMins = 0;
    lateRecords.forEach(r => {
      const checkIn = r.checkInTime?.toDate ? r.checkInTime.toDate() : new Date(r.checkInTime);
      const checkInMinutes = checkIn.getHours() * 60 + checkIn.getMinutes();
      const startMinutes = startH * 60 + startM;
      if (checkInMinutes > startMinutes) {
        totalLateMins += (checkInMinutes - startMinutes);
      }
    });
    const avgLateMins = lateRecords.length > 0 ? Math.round(totalLateMins / lateRecords.length) : 0;
    
    // Attendance rate based on actual expected working days (weekdays minus leaves)
    const expectedWorkingDays = Math.max(1, workingDaysCount - leavesCount);
    const rate = Math.min(100, Math.max(0, Math.round((presentTotal / expectedWorkingDays) * 100)));
    
    const durations = records
      .filter(r => r.checkInTime && r.checkOutTime)
      .map(r => {
        const s = r.checkInTime?.toDate ? r.checkInTime.toDate() : new Date(r.checkInTime);
        const e = r.checkOutTime?.toDate ? r.checkOutTime.toDate() : new Date(r.checkOutTime);
        return (e - s) / 60000;
      });
    const avgMins  = durations.length > 0 ? Math.round(durations.reduce((a, b) => a + b, 0) / durations.length) : 0;
    const avgHours = avgMins > 0 ? `${Math.floor(avgMins / 60)}h ${avgMins % 60}m` : '—';
    
    // Bar Chart Data (last 14 days for better fit)
    const recentRecords = [...records].slice(0, 14).reverse();
    const barData = recentRecords.map(r => {
      let hours = 0;
      if (r.checkInTime && r.checkOutTime) {
        const s = r.checkInTime?.toDate ? r.checkInTime.toDate() : new Date(r.checkInTime);
        const e = r.checkOutTime?.toDate ? r.checkOutTime.toDate() : new Date(r.checkOutTime);
        hours = (e - s) / 3600000; // convert ms to hours
      }
      return {
        value: Number(hours.toFixed(1)),
        label: r.date ? r.date.slice(8, 10) : '', // just the day number
        frontColor: hours >= 8 ? COLORS.success : hours > 0 ? COLORS.warning : COLORS.border,
      };
    });

    return { total, present: presentTotal, late: lateCount, rate, avgHours, barData, absent: absentCount, leavesCount, avgLateMins };
  }, [records, leaves, globalSettings]);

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

  const handleUpdateSchedule = async (schedule) => {
    const nowIso = new Date().toISOString();
    const currentSched = employeeProfile?.workSchedule || {};
    const historyEntry = currentSched.useCustomSchedule ? {
      effectiveFrom: currentSched.effectiveFrom || employeeProfile?.createdAt?.toDate?.().toISOString() || '2026-07-27T00:00:00.000Z',
      effectiveUntil: nowIso,
      weeklySchedule: currentSched.weeklySchedule || {},
      useCustomSchedule: true,
      lateGraceMinutes: currentSched.lateGraceMinutes ?? 15,
      minWorkHours: currentSched.minWorkHours ?? 8,
    } : null;

    const existingHistory = Array.isArray(currentSched.scheduleHistory) ? currentSched.scheduleHistory : [];
    const updatedHistory = historyEntry ? [...existingHistory, historyEntry] : existingHistory;

    const updatedSchedule = {
      ...schedule,
      effectiveFrom: nowIso,
      updatedAt: nowIso,
      scheduleHistory: updatedHistory,
    };

    const targetDocId = employeeId || employeeProfile?.id || employeeData?.id;
    if (!targetDocId) {
      throw new Error('Employee ID missing. Cannot save schedule.');
    }

    await firestore().collection(COLLECTIONS.USERS).doc(targetDocId).update({ workSchedule: updatedSchedule });
    setEmployeeProfile(prev => ({ ...prev, workSchedule: updatedSchedule }));
    Alert.alert('Saved', schedule.useCustomSchedule
      ? 'Custom work schedule applied (effective from now).'
      : 'Reverted to global office hours.');
  };

  const handleVerify = async (action, target) => {
    const tgt = target ?? verifyTarget;
    if (!tgt) return;
    setVerifying(true);
    try {
      let adminOverrideTime;
      if (action === 'reject') {
        const h24 = rejectAmPm === 'PM'
          ? (rejectHour === 12 ? 12 : rejectHour + 12)
          : (rejectHour === 12 ? 0 : rejectHour);
        const base = new Date(tgt.item.date + 'T00:00:00');
        base.setHours(h24, rejectMinute, 0, 0);
        adminOverrideTime = base.toISOString();
      }

      await AttendanceService.adminVerifyMissedCheckout(
        tgt.dateKey,
        tgt.recordId,
        action,
        'admin',
        { adminRemark: rejectRemark.trim() || undefined, adminOverrideTime },
      );

      setVerifyTarget(null);
      setRejectMode(false);
      setRejectRemark('');
      Alert.alert(
        action === 'approve' ? 'Approved' : 'Rejected',
        action === 'approve'
          ? 'Checkout time has been approved and recorded.'
          : 'Checkout time has been corrected and recorded.',
      );
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      setVerifying(false);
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

          {/* Missed checkout banner */}
          {item.missedCheckout && !item.checkOutTime && item.missedCheckout.status === 'pending_admin' && (
            <View style={styles.pendingBadge}>
              <Text style={styles.pendingBadgeTxt}>
                🕐  Checkout pending admin verification
              </Text>
            </View>
          )}
          {item.missedCheckout?.status === 'approved' && (
            <View style={[styles.pendingBadge, { backgroundColor: '#D1FAE5' }]}>
              <Text style={[styles.pendingBadgeTxt, { color: '#065F46' }]}>
                ✅  Checkout time verified by admin
              </Text>
            </View>
          )}
          {item.missedCheckout?.status === 'rejected' && (
            <View style={[styles.pendingBadge, { backgroundColor: '#FEE2E2' }]}>
              <Text style={[styles.pendingBadgeTxt, { color: '#991B1B' }]}>
                ✏️  Checkout time corrected by admin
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
              {item.checkOutTime ? (
                <Text style={styles.timeVal}>{formatTime(item.checkOutTime)}</Text>
              ) : item.missedCheckout?.status === 'pending_admin' ? (
                <View>
                  <Text style={[styles.timeVal, { color: '#D97706', fontSize: 11 }]}>
                    Claimed: {formatTime(new Date(item.missedCheckout.claimedCheckoutTime))}
                  </Text>
                  <Text style={{ fontSize: 10, color: '#D97706' }}>Pending verification</Text>
                </View>
              ) : (
                <Text style={styles.timeVal}>Still In</Text>
              )}
            </View>
            <View style={styles.timeDivider} />
            <View style={styles.timeItem}>
              <Text style={styles.timeLbl}>Total</Text>
              <Text style={[styles.timeVal, { color: COLORS.primary }]}>
                {item.checkOutTime ? fmtMins(totalMins) : '—'}
              </Text>
            </View>
          </View>

          {/* Worked / Break row */}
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

          {/* Admin verification panel — shown when expanded and pending */}
          {isExpanded && item.missedCheckout?.status === 'pending_admin' && !item.checkOutTime && (
            <View style={vStyles.panel}>
              <Text style={vStyles.panelTitle}>Missed Checkout Claim</Text>
              <View style={vStyles.row}>
                <Text style={vStyles.lbl}>Reason:</Text>
                <Text style={vStyles.val}>{item.missedCheckout.reason}</Text>
              </View>
              <View style={vStyles.row}>
                <Text style={vStyles.lbl}>Claimed time:</Text>
                <Text style={[vStyles.val, { color: '#D97706', fontWeight: '700' }]}>
                  {formatTime(new Date(item.missedCheckout.claimedCheckoutTime))}
                </Text>
              </View>
              <View style={vStyles.btnRow}>
                <TouchableOpacity
                  style={vStyles.approveBtn}
                  onPress={() => {
                    const tgt = { item, dateKey: item.date, recordId: item.id };
                    Alert.alert(
                      'Approve Claimed Time',
                      `Set checkout to ${formatTime(new Date(item.missedCheckout.claimedCheckoutTime))} as stated by the employee?`,
                      [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Approve', onPress: () => handleVerify('approve', tgt) },
                      ],
                    );
                  }}
                >
                  <Text style={vStyles.approveTxt}>Approve</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={vStyles.rejectBtn}
                  onPress={() => {
                    setVerifyTarget({ item, dateKey: item.date, recordId: item.id });
                    setRejectMode(true);
                  }}
                >
                  <Text style={vStyles.rejectTxt}>Reject &amp; Correct</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>

      {/* ── Reject & Correct Modal ─────────────────────────────────────── */}
      <Modal
        visible={rejectMode && !!verifyTarget}
        transparent
        animationType="slide"
        onRequestClose={() => { setRejectMode(false); setVerifyTarget(null); }}
      >
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <TouchableOpacity style={vStyles.overlay} activeOpacity={1} onPress={() => { setRejectMode(false); setVerifyTarget(null); }}>
            <TouchableOpacity style={vStyles.sheet} activeOpacity={1} onPress={() => {}}>
              <Text style={vStyles.sheetTitle}>Correct Checkout Time</Text>
              <Text style={vStyles.sheetSub}>
                Enter the actual checkout time for{' '}
                <Text style={{ fontWeight: '700' }}>{verifyTarget?.item?.date ?? ''}</Text>
              </Text>

              <Text style={vStyles.sheetLbl}>Correct time</Text>
              <View style={vStyles.timeRow}>
                <WheelColumn
                  items={HOURS_12}
                  selectedIdx={rejectHour - 1}
                  onSelect={i => setRejectHour(i + 1)}
                  width={64}
                />
                <Text style={vStyles.timeSep}>:</Text>
                <WheelColumn
                  items={MINUTES}
                  selectedIdx={rejectMinute}
                  onSelect={setRejectMinute}
                  width={64}
                />
                <WheelColumn
                  items={PERIODS}
                  selectedIdx={rejectAmPm === 'AM' ? 0 : 1}
                  onSelect={i => setRejectAmPm(PERIODS[i])}
                  width={64}
                />
              </View>

              <Text style={vStyles.sheetLbl}>Remark (optional)</Text>
              <TextInput
                style={vStyles.remarkInput}
                placeholder="e.g. CCTV confirms 5:30 PM departure"
                placeholderTextColor="#9CA3AF"
                value={rejectRemark}
                onChangeText={setRejectRemark}
                multiline
              />

              <TouchableOpacity
                style={[vStyles.confirmBtn, verifying && { opacity: 0.5 }]}
                onPress={() => handleVerify('reject')}
                disabled={verifying}
              >
                {verifying
                  ? <ActivityIndicator color="#fff" />
                  : <Text style={vStyles.confirmTxt}>Save Corrected Time</Text>
                }
              </TouchableOpacity>
            </TouchableOpacity>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>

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
        ref={flatListRef}
        data={records}
        keyExtractor={item => item.id ?? Math.random().toString()}
        renderItem={renderRecord}
        contentContainerStyle={styles.listContent}
        onScrollToIndexFailed={info => {
          flatListRef.current?.scrollToOffset({ offset: info.averageItemLength * info.index, animated: true });
        }}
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
                onPress={() => {
                  LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
                  setDetailsOpen(prev => !prev);
                }}
                activeOpacity={0.7}
              >
                <View style={styles.toggleLine} />
                <View style={styles.togglePill}>
                  <Text style={styles.toggleLabel}>
                    {detailsOpen ? 'Hide Profile Details' : 'View Full Profile Details'}
                  </Text>
                  <Text style={styles.toggleChevron}>{detailsOpen ? '▲' : '▼'}</Text>
                </View>
                <View style={styles.toggleLine} />
              </TouchableOpacity>

              {/* Collapsible Details */}
              {detailsOpen && (
                <View style={styles.expandedContent}>
                  {/* Account Details Section */}
                  <View style={styles.detailSection}>
                    <Text style={styles.sectionHeading}>Account Details</Text>
                    <View style={styles.detailGrid}>
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>Employee ID</Text>
                        <Text selectable style={styles.detailValue}>{employeeProfile?.employeeId ?? '—'}</Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>Department</Text>
                        <Text selectable style={styles.detailValue}>{employeeProfile?.department ?? '—'}</Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>Phone</Text>
                        <Text selectable style={styles.detailValue}>{employeeProfile?.phone ?? '—'}</Text>
                      </View>
                      <View style={styles.detailItem}>
                        <Text style={styles.detailLabel}>Email</Text>
                        <Text selectable style={styles.detailValue}>{employeeProfile?.email ?? '—'}</Text>
                      </View>
                    </View>
                  </View>

                  {/* Work Schedule Section (Admin only) */}
                  {isAdmin && (
                    <View style={[styles.detailSection, styles.scheduleSection]}>
                      <View style={styles.sectionHeaderInner}>
                        <Text style={styles.sectionHeading}>Work Schedule</Text>
                        <TouchableOpacity
                          style={styles.manageBtn}
                          onPress={() => setScheduleModalVisible(true)}
                        >
                          <Text style={styles.manageBtnTxt}>Manage</Text>
                        </TouchableOpacity>
                      </View>

                      {(() => {
                        const ws = employeeProfile?.workSchedule;

                        if (ws?.useCustomSchedule) {
                          return (
                            <View style={styles.scheduleInfoBox}>
                              <View style={styles.scheduleStatusRow}>
                                <View style={[styles.statusDotSmall, { backgroundColor: COLORS.primary }]} />
                                <Text style={styles.scheduleStatusTxt}>Individual Custom Schedule</Text>
                              </View>
                              <Text style={styles.scheduleTimeTxt}>
                                {`${pad(ws.startHour)}:${pad(ws.startMinute ?? 0)}  –  ${pad(ws.endHour)}:${pad(ws.endMinute ?? 0)}`}
                              </Text>
                              <Text style={styles.scheduleMetaTxt}>
                                {`Grace: ${ws.lateGraceMinutes ?? 15} min  ·  Min Work: ${ws.minWorkHours ?? 8}h`}
                              </Text>
                            </View>
                          );
                        }
                        const gs = globalSettings;
                        return (
                          <View style={styles.scheduleInfoBox}>
                            <View style={styles.scheduleStatusRow}>
                              <View style={[styles.statusDotSmall, { backgroundColor: COLORS.textMuted }]} />
                              <Text style={[styles.scheduleStatusTxt, { color: COLORS.textSecondary }]}>Using Company Office Timings</Text>
                            </View>
                            {gs && (
                              <Text style={styles.scheduleTimeTxt}>
                                {`${pad(gs.startHour ?? 9)}:${pad(gs.startMinute ?? 0)}  –  ${pad(gs.endHour ?? 18)}:${pad(gs.endMinute ?? 0)}`}
                              </Text>
                            )}
                          </View>
                        );
                      })()}
                    </View>
                  )}

                   {/* WFH Access Section (Admin only) */}
                  {isAdmin && employeeProfile?.role !== ROLES.ADMIN && (
                    <View style={[styles.detailSection, { marginTop: 12 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.sectionHeading}>WFH Access Control</Text>
                          <Text style={{ fontSize: 13, color: COLORS.textSecondary, marginTop: 4 }}>
                            {employeeProfile?.allowWFH
                              ? 'Allow WFH check-ins (remotely)'
                              : 'Requires office beacon range to check-in'}
                          </Text>
                        </View>
                        <Switch
                          value={employeeProfile?.allowWFH === true}
                          onValueChange={async (val) => {
                            try {
                              await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                allowWFH: val
                              });
                              setEmployeeProfile(prev => ({ ...prev, allowWFH: val }));
                            } catch (err) {
                              console.error(err);
                              Alert.alert('Error', getSafeErrorMessage(err));
                            }
                          }}
                          trackColor={{ false: '#CBD5E1', true: '#99F6E4' }}
                          thumbColor={employeeProfile?.allowWFH ? '#0D9488' : '#64748B'}
                        />
                      </View>
                    </View>
                  )}

                  {/* Cover Late Time (Admin only) */}
                  {isAdmin && employeeProfile?.role !== ROLES.ADMIN && (
                    <View style={[styles.detailSection, { marginTop: 12 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.sectionHeading}>Cover Late Time</Text>
                          <Text style={{ fontSize: 13, color: COLORS.textSecondary, marginTop: 4 }}>
                            {employeeProfile?.coverLateTime
                              ? 'Late arrival time added to shift end'
                              : 'No late compensation — standard shift end'}
                          </Text>
                        </View>
                        <Switch
                          value={employeeProfile?.coverLateTime === true}
                          onValueChange={async (val) => {
                            try {
                              await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                coverLateTime: val
                              });
                              setEmployeeProfile(prev => ({ ...prev, coverLateTime: val }));
                              Alert.alert('Updated', `Late time coverage ${val ? 'enabled' : 'disabled'} for ${employeeProfile?.name || 'employee'}`);
                            } catch (err) {
                              console.error(err);
                              Alert.alert('Error', getSafeErrorMessage(err));
                            }
                          }}
                          trackColor={{ false: '#CBD5E1', true: '#FCD34D' }}
                          thumbColor={employeeProfile?.coverLateTime ? '#D97706' : '#64748B'}
                        />
                      </View>
                    </View>
                  )}

                  {/* Device Control (Admin only) */}
                  {isAdmin && employeeProfile?.role !== ROLES.ADMIN && (
                    <View style={[styles.detailSection, { marginTop: 12 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.sectionHeading}>Device Binding</Text>
                          <Text style={{ fontSize: 13, color: COLORS.textSecondary, marginTop: 4 }}>
                            {employeeProfile?.authorizedDeviceId
                              ? `Bound to device: ${employeeProfile.authorizedDeviceId.slice(0, 8)}...`
                              : 'No device bound yet (binds on next check-in)'}
                          </Text>
                        </View>
                        {employeeProfile?.authorizedDeviceId ? (
                          <TouchableOpacity
                            onPress={async () => {
                              try {
                                await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                  authorizedDeviceId: firestore.FieldValue.delete()
                                });
                                setEmployeeProfile(prev => {
                                  const next = { ...prev };
                                  delete next.authorizedDeviceId;
                                  return next;
                                });
                                Alert.alert('Success', 'Device binding reset successfully!');
                              } catch (err) {
                                console.error(err);
                                Alert.alert('Error', getSafeErrorMessage(err));
                              }
                            }}
                            style={{
                              backgroundColor: '#EF4444',
                              paddingHorizontal: 12,
                              paddingVertical: 6,
                              borderRadius: 6,
                            }}
                          >
                            <Text style={{ color: '#fff', fontSize: 12, fontWeight: 'bold' }}>Reset</Text>
                          </TouchableOpacity>
                        ) : null}
                      </View>
                    </View>
                  )}

                  {/* Notification Control (Admin only) */}
                  {isAdmin && employeeProfile?.role !== ROLES.ADMIN && (
                    <View style={[styles.detailSection, { marginTop: 12 }]}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                        <View style={{ flex: 1, paddingRight: 10 }}>
                          <Text style={styles.sectionHeading}>Employee Notifications</Text>
                          <Text style={{ fontSize: 13, color: COLORS.textSecondary, marginTop: 4 }}>
                            Configure push alerts & reminders for this employee
                          </Text>
                        </View>
                        <Switch
                          value={employeeProfile?.notificationSettings?.enabled !== false}
                          onValueChange={async (val) => {
                            try {
                              const updated = {
                                ...(employeeProfile?.notificationSettings || {}),
                                enabled: val,
                                shiftReminder: employeeProfile?.notificationSettings?.shiftReminder !== false,
                                shiftReminderMinutes: employeeProfile?.notificationSettings?.shiftReminderMinutes || 10,
                                lateAlert: employeeProfile?.notificationSettings?.lateAlert !== false,
                                dailyWorkSummary: employeeProfile?.notificationSettings?.dailyWorkSummary !== false,
                              };
                              await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                notificationSettings: updated,
                              });
                              setEmployeeProfile(prev => ({ ...prev, notificationSettings: updated }));
                            } catch (err) {
                              console.error(err);
                              Alert.alert('Error', getSafeErrorMessage(err));
                            }
                          }}
                          trackColor={{ false: '#CBD5E1', true: '#93C5FD' }}
                          thumbColor={employeeProfile?.notificationSettings?.enabled !== false ? COLORS.primary : '#64748B'}
                        />
                      </View>

                      {employeeProfile?.notificationSettings?.enabled !== false && (
                        <View style={{ marginTop: 14, paddingTop: 12, borderTopWidth: 1, borderTopColor: '#E2E8F0' }}>
                          {/* 1. Shift Reminder */}
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.text }}>Upcoming Shift Reminder</Text>
                              <Text style={{ fontSize: 11, color: COLORS.textMuted }}>Alerts employee to reach office before shift start</Text>
                            </View>
                            <Switch
                              value={employeeProfile?.notificationSettings?.shiftReminder !== false}
                              onValueChange={async (val) => {
                                try {
                                  const updated = {
                                    ...(employeeProfile?.notificationSettings || {}),
                                    enabled: true,
                                    shiftReminder: val,
                                    shiftReminderMinutes: employeeProfile?.notificationSettings?.shiftReminderMinutes || 10,
                                  };
                                  await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                    notificationSettings: updated,
                                  });
                                  setEmployeeProfile(prev => ({ ...prev, notificationSettings: updated }));
                                } catch (err) {
                                  Alert.alert('Error', getSafeErrorMessage(err));
                                }
                              }}
                              trackColor={{ false: '#CBD5E1', true: '#86EFAC' }}
                              thumbColor={employeeProfile?.notificationSettings?.shiftReminder !== false ? '#15803D' : '#64748B'}
                            />
                          </View>

                          {/* Reminder time pills if enabled */}
                          {employeeProfile?.notificationSettings?.shiftReminder !== false && (
                            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 14, marginLeft: 4 }}>
                              <Text style={{ fontSize: 11, fontWeight: '600', color: COLORS.textSecondary, marginRight: 4 }}>Remind:</Text>
                              {[5, 10, 15, 30].map(mins => {
                                const currentMins = employeeProfile?.notificationSettings?.shiftReminderMinutes || 10;
                                const isSel = currentMins === mins;
                                return (
                                  <TouchableOpacity
                                    key={mins}
                                    onPress={async () => {
                                      try {
                                        const updated = {
                                          ...(employeeProfile?.notificationSettings || {}),
                                          enabled: true,
                                          shiftReminder: true,
                                          shiftReminderMinutes: mins,
                                        };
                                        await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                          notificationSettings: updated,
                                        });
                                        setEmployeeProfile(prev => ({ ...prev, notificationSettings: updated }));
                                      } catch (err) {
                                        Alert.alert('Error', getSafeErrorMessage(err));
                                      }
                                    }}
                                    style={{
                                      paddingHorizontal: 10,
                                      paddingVertical: 4,
                                      borderRadius: 12,
                                      backgroundColor: isSel ? COLORS.primary : '#F1F5F9',
                                      borderWidth: 1,
                                      borderColor: isSel ? COLORS.primary : '#CBD5E1',
                                    }}
                                  >
                                    <Text style={{ fontSize: 11, fontWeight: '700', color: isSel ? '#FFF' : COLORS.textSecondary }}>
                                      {mins} min
                                    </Text>
                                  </TouchableOpacity>
                                );
                              })}
                            </View>
                          )}

                          {/* 2. Late Arrival Notice */}
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.text }}>Late Arrival Notice</Text>
                              <Text style={{ fontSize: 11, color: COLORS.textMuted }}>Alerts employee when punched in past grace period</Text>
                            </View>
                            <Switch
                              value={employeeProfile?.notificationSettings?.lateAlert !== false}
                              onValueChange={async (val) => {
                                try {
                                  const updated = {
                                    ...(employeeProfile?.notificationSettings || {}),
                                    enabled: true,
                                    lateAlert: val,
                                  };
                                  await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                    notificationSettings: updated,
                                  });
                                  setEmployeeProfile(prev => ({ ...prev, notificationSettings: updated }));
                                } catch (err) {
                                  Alert.alert('Error', getSafeErrorMessage(err));
                                }
                              }}
                              trackColor={{ false: '#CBD5E1', true: '#FDE68A' }}
                              thumbColor={employeeProfile?.notificationSettings?.lateAlert !== false ? '#D97706' : '#64748B'}
                            />
                          </View>

                          {/* 3. Daily Work Summary on Checkout */}
                          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 }}>
                            <View style={{ flex: 1, paddingRight: 8 }}>
                              <Text style={{ fontSize: 13, fontWeight: '700', color: COLORS.text }}>Daily Work Summary</Text>
                              <Text style={{ fontSize: 11, color: COLORS.textMuted }}>Sends total working hours notification on checkout</Text>
                            </View>
                            <Switch
                              value={employeeProfile?.notificationSettings?.dailyWorkSummary !== false}
                              onValueChange={async (val) => {
                                try {
                                  const updated = {
                                    ...(employeeProfile?.notificationSettings || {}),
                                    enabled: true,
                                    dailyWorkSummary: val,
                                  };
                                  await firestore().collection(COLLECTIONS.USERS).doc(employeeId).update({
                                    notificationSettings: updated,
                                  });
                                  setEmployeeProfile(prev => ({ ...prev, notificationSettings: updated }));
                                } catch (err) {
                                  Alert.alert('Error', getSafeErrorMessage(err));
                                }
                              }}
                              trackColor={{ false: '#CBD5E1', true: '#BFDBFE' }}
                              thumbColor={employeeProfile?.notificationSettings?.dailyWorkSummary !== false ? '#2563EB' : '#64748B'}
                            />
                          </View>
                        </View>
                      )}
                    </View>
                  )}
                </View>
              )}

              {/* Join Date Footer */}
              {joinDate && (
                <View style={styles.joinFooter}>
                  <Text style={styles.empJoined}>📅 Joined {joinDate}</Text>
                </View>
              )}
            </View>

            {/* Monthly Summary */}
            <View style={styles.summaryCard}>
              <Text style={styles.summaryTitle}>Last 30 Days Summary</Text>
              <View style={styles.summaryRow}>
                {[
                  { key: 'present', label: 'Present Days',  value: monthlyStats.present,  color: COLORS.success, clickable: true },
                  { key: 'absent',  label: 'Absent Days',   value: monthlyStats.absent,   color: COLORS.danger || '#EF4444', clickable: true },
                  { key: 'leave',   label: 'Total Leaves',  value: monthlyStats.leavesCount, color: COLORS.primary, clickable: true },
                  { key: 'late',    label: 'Late Arrivals', value: `${monthlyStats.late} times`, color: COLORS.warning, clickable: true },
                  { key: null,      label: 'Avg Late Time', value: monthlyStats.avgLateMins > 0 ? (monthlyStats.avgLateMins >= 60 ? `${Math.floor(monthlyStats.avgLateMins / 60)}h ${monthlyStats.avgLateMins % 60}m` : `${monthlyStats.avgLateMins}m`) : '—', color: COLORS.info, clickable: false },
                  { key: null,      label: 'Attendance %',  value: `${monthlyStats.rate}%`, color: monthlyStats.rate >= 80 ? COLORS.success : COLORS.warning, clickable: false },
                ].map(s => (
                  <TouchableOpacity
                    key={s.label}
                    style={[styles.summaryItem, s.clickable && styles.summaryItemClickable]}
                    onPress={() => s.clickable && openBreakdownModal(s.key)}
                    activeOpacity={s.clickable ? 0.7 : 1}
                    disabled={!s.clickable}
                  >
                    <Text style={[styles.summaryValue, { color: s.color }]}>{s.value}</Text>
                    <Text style={styles.summaryLabel}>{s.label}</Text>
                    {s.clickable && (
                      <Text style={styles.summaryTapHint}>Tap to view</Text>
                    )}
                  </TouchableOpacity>
                ))}
              </View>

              {/* Hours Worked Bar Chart */}
              {monthlyStats.barData && monthlyStats.barData.length > 0 && (
                <View style={styles.barChartContainer}>
                  <Text style={styles.chartTitle}>Hours Worked (Last 14 Days)</Text>
                  <View style={{ marginLeft: -10, marginTop: 10 }}>
                    <BarChart
                      data={monthlyStats.barData}
                      width={Dimensions.get('window').width - 80}
                      height={120}
                      barWidth={14}
                      spacing={10}
                      roundedTop
                      roundedBottom
                      hideRules
                      xAxisThickness={1}
                      yAxisThickness={0}
                      yAxisTextStyle={{ color: COLORS.textMuted, fontSize: 10 }}
                      noOfSections={4}
                      maxValue={12}
                      xAxisColor={COLORS.border}
                      isAnimated
                      animationDuration={800}
                    />
                  </View>
                </View>
              )}
            </View>

            {/* Monthly Attendance Calendar */}
            <View style={{ marginHorizontal: 16 }}>
              <AttendanceCalendar
                records={records}
                onSelectDate={(dateStr) => setExpandedId(prev => prev === dateStr ? null : dateStr)}
              />
            </View>

            {/* History header */}
            <View style={[styles.sectionHeader, { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }]}>
              <View>
                <Text style={styles.sectionTitle}>Attendance History</Text>
                <Text style={styles.sectionSub}>Last 30 days · tap to expand</Text>
              </View>
              <TouchableOpacity
                onPress={handleExportEmployee}
                disabled={exporting}
                style={{
                  backgroundColor: '#E0F2FE',
                  paddingHorizontal: 12,
                  paddingVertical: 6,
                  borderRadius: 12,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 4
                }}
              >
                <Text style={{ fontSize: 12, fontWeight: '700', color: '#0284C7' }}>
                  {exporting ? 'Exporting...' : '📊 Export .xlsx'}
                </Text>
              </TouchableOpacity>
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
      <WorkScheduleModal
        visible={scheduleModalVisible}
        currentSchedule={employeeProfile?.workSchedule}
        globalSettings={globalSettings}
        onClose={() => setScheduleModalVisible(false)}
        onSave={handleUpdateSchedule}
      />

      {/* ── Breakdown Modal (Present / Late / Absent / Leave Detailed View) ── */}
      {breakdownModal && (
        <Modal
          visible={true}
          transparent
          animationType="slide"
          onRequestClose={() => setBreakdownModal(null)}
        >
          <View style={styles.breakdownOverlay}>
            <View style={styles.breakdownCard}>
              {/* Header */}
              <View style={styles.breakdownHeader}>
                <View style={{ flex: 1, paddingRight: 10 }}>
                  <Text style={styles.breakdownTitle}>{breakdownModal.title}</Text>
                  <Text style={styles.breakdownSub}>
                    {breakdownModal.empName} • Found {breakdownModal.items.length} {breakdownModal.items.length === 1 ? 'record' : 'records'}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.breakdownCloseBtn}
                  onPress={() => setBreakdownModal(null)}
                >
                  <Text style={styles.breakdownCloseTxt}>✕</Text>
                </TouchableOpacity>
              </View>

              {/* Items List */}
              <ScrollView style={{ padding: 14 }} showsVerticalScrollIndicator={false}>
                {breakdownModal.items.length === 0 ? (
                  <Text style={styles.noBreakdownTxt}>
                    No {breakdownModal.type} records found for the last 30 days.
                  </Text>
                ) : (
                  breakdownModal.items.map((item, idx) => {
                    const cIn = item.checkInTime ? formatTime(item.checkInTime) : '—';
                    const cOut = item.checkOutTime ? formatTime(item.checkOutTime) : (item.checkInTime ? 'Active / Open' : '—');
                    const isItemLate = item.status === 'late' || (item.lateMins && item.lateMins > 0);

                    return (
                      <View key={idx} style={styles.breakdownItem}>
                        <View style={styles.bItemTop}>
                          <Text style={styles.bItemDate}>📅 {item.dateKey}</Text>
                          <View style={[
                            styles.bItemPill,
                            breakdownModal.type === 'present' ? { backgroundColor: isItemLate ? '#FFFBEB' : '#ECFDF5', borderColor: isItemLate ? '#FCD34D' : '#6EE7B7' } :
                            breakdownModal.type === 'late' ? { backgroundColor: '#FFFBEB', borderColor: '#FCD34D' } :
                            breakdownModal.type === 'leave' ? { backgroundColor: '#EFF6FF', borderColor: '#93C5FD' } :
                            { backgroundColor: '#FEF2F2', borderColor: '#FCA5A5' }
                          ]}>
                            <Text style={[
                              styles.bItemPillTxt,
                              breakdownModal.type === 'present' ? { color: isItemLate ? '#D97706' : '#059669' } :
                              breakdownModal.type === 'late' ? { color: '#D97706' } :
                              breakdownModal.type === 'leave' ? { color: '#004AAD' } :
                              { color: '#DC2626' }
                            ]}>
                              {breakdownModal.type === 'present' ? (isItemLate ? `Late (+${item.lateMins}m)` : 'On Time') :
                               breakdownModal.type === 'late' ? (item.lateMins > 0 ? `${item.lateMins}m late` : 'Late') :
                               breakdownModal.type === 'leave' ? 'Leave' : 'Absent'}
                            </Text>
                          </View>
                        </View>
                        <View style={styles.bItemGrid}>
                          <View>
                            <Text style={styles.bItemLbl}>CHECK IN</Text>
                            <Text style={[styles.bItemVal, { color: item.checkInTime ? '#059669' : '#94A3B8' }]}>{cIn}</Text>
                          </View>
                          <View>
                            <Text style={styles.bItemLbl}>CHECK OUT</Text>
                            <Text style={[styles.bItemVal, { color: item.checkOutTime ? '#0284C7' : '#94A3B8' }]}>{cOut}</Text>
                          </View>
                          <View>
                            <Text style={styles.bItemLbl}>SHIFT BOUNDS</Text>
                            <Text style={styles.bItemVal}>{item.shiftBounds || '09:00 - 18:00'}</Text>
                          </View>
                        </View>
                      </View>
                    );
                  })
                )}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}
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

  listContent: { paddingBottom: Dimensions.get('window').height * 0.7 },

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
  toggleLine: {
    flex: 1,
    height: 1,
    backgroundColor: COLORS.border,
  },
  togglePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.background,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: COLORS.border,
    gap: 6,
  },
  toggleLabel: { fontSize: 11, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.5 },
  toggleChevron: { fontSize: 9, color: COLORS.primary, fontWeight: '800' },

  // Expanded Content
  expandedContent: {
    paddingHorizontal: 16,
    paddingBottom: 16,
    backgroundColor: COLORS.background,
  },
  detailSection: {
    marginBottom: 20,
  },
  scheduleSection: {
    backgroundColor: COLORS.primaryLight,
    padding: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: COLORS.primary + '15',
  },
  sectionHeaderInner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionHeading: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  manageBtn: {
    backgroundColor: COLORS.primary,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 6,
  },
  manageBtnTxt: {
    color: COLORS.white,
    fontSize: 11,
    fontWeight: '700',
  },

  // Detail grid
  detailGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginTop: 4,
  },
  detailItem: {
    width: '50%',
    paddingVertical: 8,
    paddingRight: 8,
  },
  detailLabel: { fontSize: 10, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: 4 },
  detailValue: { fontSize: 13, fontWeight: '600', color: COLORS.text },

  // Schedule Info Box
  scheduleInfoBox: {
    gap: 4,
  },
  scheduleStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDotSmall: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  scheduleStatusTxt: {
    fontSize: 12,
    fontWeight: '700',
    color: COLORS.primary,
  },
  scheduleTimeTxt: {
    fontSize: 16,
    fontWeight: '800',
    color: COLORS.text,
    marginVertical: 2,
  },
  scheduleMetaTxt: {
    fontSize: 11,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },

  joinFooter: {
    backgroundColor: COLORS.background + '50',
    paddingVertical: 10,
    paddingHorizontal: 20,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: COLORS.border,
  },
  empJoined: { fontSize: 11, color: COLORS.textMuted, fontWeight: '600', textTransform: 'uppercase', letterSpacing: 0.5 },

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
  summaryRow: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between', gap: 12 },
  summaryItem: { alignItems: 'center', width: '30%', minWidth: 80, marginBottom: 8 },
  summaryValue: { fontSize: 16, fontWeight: '800' },
  summaryLabel: { fontSize: 9, color: COLORS.textMuted, marginTop: 2, textAlign: 'center' },
  barChartContainer: { marginTop: 24, paddingTop: 16, borderTopWidth: 1, borderTopColor: COLORS.border },
  chartTitle: { fontSize: 13, fontWeight: '700', color: COLORS.textSecondary, marginBottom: 8, letterSpacing: 0.5 },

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
  summaryItemClickable: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  summaryTapHint: {
    fontSize: 7.5,
    color: '#004AAD',
    fontWeight: '800',
    textTransform: 'uppercase',
    marginTop: 3,
  },
  breakdownOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    padding: 16,
  },
  breakdownCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    overflow: 'hidden',
    maxHeight: '85%',
  },
  breakdownHeader: {
    backgroundColor: '#0F172A',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  breakdownSub: {
    fontSize: 11,
    color: '#94A3B8',
    marginTop: 2,
    fontWeight: '600',
  },
  breakdownCloseBtn: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  breakdownCloseTxt: {
    color: '#FFF',
    fontSize: 14,
    fontWeight: '800',
  },
  noBreakdownTxt: {
    textAlign: 'center',
    paddingVertical: 20,
    color: '#94A3B8',
    fontSize: 13,
  },
  breakdownItem: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    padding: 12,
    marginBottom: 10,
  },
  bItemTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  bItemDate: {
    fontSize: 12,
    fontWeight: '800',
    color: '#0F172A',
  },
  bItemPill: {
    backgroundColor: '#FFFBEB',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FCD34D',
  },
  bItemPillTxt: {
    fontSize: 10,
    fontWeight: '800',
    color: '#D97706',
  },
  bItemGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#F1F5F9',
  },
  bItemLbl: {
    fontSize: 8,
    fontWeight: '800',
    color: '#94A3B8',
  },
  bItemVal: {
    fontSize: 11,
    fontWeight: '700',
    color: '#334155',
    marginTop: 2,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 16,
    paddingHorizontal: 16,
  },
  pendingBadge:    { backgroundColor: '#FEF3C7', borderRadius: 6, paddingHorizontal: 10, paddingVertical: 5, marginBottom: 6 },
  pendingBadgeTxt: { fontSize: 12, color: '#92400E', fontWeight: '600' },
});

// ── Verification panel + reject modal styles ──────────────────────────────────
const vStyles = StyleSheet.create({
  panel:       { marginTop: 14, padding: 14, backgroundColor: '#FFFBEB', borderRadius: 10, borderWidth: 1, borderColor: '#FCD34D' },
  panelTitle:  { fontWeight: '700', fontSize: 14, color: '#92400E', marginBottom: 8 },
  row:         { flexDirection: 'row', gap: 6, marginBottom: 6, flexWrap: 'wrap' },
  lbl:         { fontSize: 13, color: '#6B7280', fontWeight: '600' },
  val:         { fontSize: 13, color: '#111827', flex: 1 },
  btnRow:      { flexDirection: 'row', gap: 10, marginTop: 12 },
  approveBtn:  { flex: 1, backgroundColor: '#059669', borderRadius: 8, paddingVertical: 10, alignItems: 'center' },
  approveTxt:  { color: '#fff', fontWeight: '700', fontSize: 14 },
  rejectBtn:   { flex: 1, backgroundColor: '#fff', borderRadius: 8, paddingVertical: 10, alignItems: 'center', borderWidth: 1, borderColor: '#DC2626' },
  rejectTxt:   { color: '#DC2626', fontWeight: '700', fontSize: 14 },
  // reject modal
  overlay:     { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  sheet:       { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 24, paddingBottom: 36 },
  sheetTitle:  { fontSize: 18, fontWeight: '700', color: '#111827', marginBottom: 4 },
  sheetSub:    { fontSize: 14, color: '#6B7280', marginBottom: 16 },
  sheetLbl:    { fontSize: 14, fontWeight: '600', color: '#374151', marginTop: 14, marginBottom: 6 },
  timeRow:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4 },
  timeSep:     { fontSize: 28, fontWeight: '700', color: '#374151', paddingHorizontal: 2 },
  remarkInput: { borderWidth: 1, borderColor: '#D1D5DB', borderRadius: 10, padding: 12, fontSize: 14, color: '#111827', backgroundColor: '#fff', minHeight: 60, textAlignVertical: 'top' },
  confirmBtn:  { backgroundColor: '#DC2626', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 20 },
  confirmTxt:  { color: '#fff', fontWeight: '700', fontSize: 16 },
});

export default EmployeeDetailScreen;
