import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
  StatusBar, Modal, FlatList, Pressable, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '../../context/AuthContext';
import { firestore } from '../../config/firebase';
import { COLORS, COLLECTIONS } from '../../utils/constants';
import AttendanceService from '../../services/AttendanceService';
import { getTodayKey } from '../../utils/helpers';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const DEFAULT_SETTINGS = {
  startHour: 9,
  startMinute: 0,
  endHour: 18,
  endMinute: 0,
  lateGraceMinutes: 15,
  minWorkHours: 8,
};

const GRACE_OPTIONS    = [0, 5, 10, 15, 20, 30];
const MIN_WORK_OPTIONS = [4, 5, 6, 7, 8, 9, 10];

const WORK_STATUS_CONFIG = {
  working:      { label: 'Working',      color: '#059669', bg: '#ECFDF5' },
  on_break:     { label: 'On Break',     color: '#D97706', bg: '#FFFBEB' },
  overtime:     { label: 'Overtime',     color: '#7C3AED', bg: '#F5F3FF' },
  client_visit: { label: 'Client Visit', color: '#DC2626', bg: '#FEF2F2' },
  on_leave:     { label: 'On Leave',     color: '#2563EB', bg: '#EFF6FF' },
  offline:      { label: 'Offline',      color: '#64748B', bg: '#F1F5F9' },
};

const getStatusConfig = (status) =>
  WORK_STATUS_CONFIG[status] ?? { label: 'Active', color: '#059669', bg: '#ECFDF5' };

const formatTimeStr = (ts) => {
  if (!ts) return '';
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
  } catch {
    return '';
  }
};

const getElapsed = (ts) => {
  if (!ts) return null;
  try {
    const d = ts?.toDate ? ts.toDate() : new Date(ts);
    if (isNaN(d.getTime())) return null;
    const mins = Math.floor((Date.now() - d.getTime()) / 60000);
    if (mins < 0) return null;
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    return h > 0 ? `${h}h ${m}m` : `${m}m`;
  } catch {
    return null;
  }
};

const CLOSE_REASON_LABEL = {
  admin_recheck:          'Auto-closed by system',
  admin_force_checkout:   'Force-closed by admin',
  missed_checkout:        'Auto-closed (missed)',
  no_status_confirmation: 'Auto-closed (no confirm)',
  midnight_auto_checkout: 'Auto-closed (midnight)',
};

// ── Top-level Styles defined FIRST so components can reference without TDZ ──
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F8FAFC' },
  center:    { justifyContent: 'center', alignItems: 'center' },

  header: { backgroundColor: '#fff', paddingHorizontal: 20, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: '#E2E8F0' },
  headerTitle: { fontSize: 24, fontWeight: '800', color: '#0F172A', letterSpacing: -0.5 },
  headerBadge: { fontSize: 13, color: '#64748B', marginTop: 2 },

  scrollContent: { padding: 20, paddingBottom: 60 },

  section:        { marginBottom: 32 },
  sectionHeadRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: 12 },
  sectionTitle:   { fontSize: 11, fontWeight: '800', color: '#64748B', letterSpacing: 1.5 },
  sectionDesc:    { fontSize: 12, color: '#94A3B8', marginTop: 4, lineHeight: 16, paddingRight: 80 },
  sectionBody:    { backgroundColor: '#fff', borderRadius: 20, padding: 16, borderWidth: 1, borderColor: '#E2E8F0' },
  sectionBodyEditing: { borderColor: COLORS.primary },

  editBtn:        { backgroundColor: '#EFF6FF', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  editBtnText:    { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  saveBtnActive:  { backgroundColor: COLORS.primary },
  saveBtnTextActive: { color: '#fff' },
  cancelBtn:      { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  cancelBtnText:  { color: '#64748B', fontSize: 12, fontWeight: '700' },

  timeGroup:      { flexDirection: 'row', gap: 16 },
  field:          { flex: 1 },
  fieldLabel:     { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 8 },
  timeInputRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: '#F8FAFC', borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 10, height: 44 },
  disabledInput:  { backgroundColor: '#F1F5F9', borderColor: '#E2E8F0' },
  timeInput:      { width: 32, textAlign: 'center', fontSize: 16, fontWeight: '700', color: '#0F172A' },
  timeColon:      { fontSize: 16, fontWeight: '700', color: '#64748B', marginHorizontal: 2 },

  innerLabel:     { fontSize: 12, fontWeight: '700', color: '#64748B', marginBottom: 8 },
  optionsGrid:    { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionBtn:      { paddingVertical: 8, paddingHorizontal: 14, borderRadius: 8, backgroundColor: '#F8FAFC', borderWidth: 1, borderColor: '#E2E8F0' },
  optionBtnActive:{ backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionBtnText:  { fontSize: 13, fontWeight: '700', color: '#64748B' },
  optionBtnTextActive: { color: '#fff' },

  actionCard:     { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 14 },
  actionIconWrap: { width: 40, height: 40, borderRadius: 10, backgroundColor: '#EFF6FF', justifyContent: 'center', alignItems: 'center' },
  actionIcon:     { fontSize: 20 },
  actionCardBody: { flex: 1 },
  actionCardTitle:{ fontSize: 15, fontWeight: '700', color: '#0F172A' },
  actionCardDesc: { fontSize: 12, color: '#64748B', marginTop: 2, lineHeight: 16 },

  openModalBtn:   { backgroundColor: COLORS.primary, borderRadius: 10, paddingVertical: 12, alignItems: 'center' },
  openModalBtnDisabled: { opacity: 0.6 },
  openModalBtnText: { color: '#fff', fontSize: 14, fontWeight: '700' },

  signOutBtn:     { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FEE2E2', borderRadius: 12, paddingVertical: 14, alignItems: 'center', marginTop: 10 },
  signOutBtnText: { color: '#DC2626', fontSize: 14, fontWeight: '700' },

  modalOverlay:   { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalCard:      { backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
  modalHeader:    { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  modalTitle:     { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalSubtitle:  { fontSize: 12, color: '#64748B' },
  modalCloseBtn:  { padding: 4 },
  modalCloseTxt:  { fontSize: 18, fontWeight: '800', color: '#64748B' },

  modalBackdrop:  { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)' },
  modalSheet:     { backgroundColor: '#fff', borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, maxHeight: '80%' },
  handleBar:      { width: 40, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1', alignSelf: 'center', marginBottom: 14 },

  tabBar:         { flexDirection: 'row', gap: 8, marginBottom: 14, borderBottomWidth: 1, borderBottomColor: '#E2E8F0', paddingBottom: 10 },
  tab:            { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 6, paddingHorizontal: 12, borderRadius: 8 },
  tabActive:      { backgroundColor: '#EFF6FF' },
  tabRevertActive:{ backgroundColor: '#FEF2F2' },
  tabText:        { fontSize: 13, fontWeight: '700', color: '#64748B' },
  tabTextActive:  { color: COLORS.primary },
  tabTextRevertActive: { color: '#DC2626' },
  tabBadge:       { backgroundColor: '#CBD5E1', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 10 },
  tabBadgeActive: { backgroundColor: COLORS.primary },
  tabBadgeRevert: { backgroundColor: '#DC2626' },
  tabBadgeText:   { color: '#fff', fontSize: 10, fontWeight: '700' },
  tabBadgeTextActive: { color: '#fff' },
  tabBadgeTextRevert: { color: '#fff' },

  selectAllBar:   { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10, paddingVertical: 4 },
  selectAllBtn:   { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectAllCheck: { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center' },
  selectAllCheckActive: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  selectAllCheckRevert: { borderColor: '#DC2626', backgroundColor: '#DC2626' },
  selectAllCheckInner: { width: 8, height: 8, backgroundColor: '#fff', borderRadius: 2 },
  selectAllText:  { fontSize: 12, fontWeight: '700', color: '#64748B' },
  selectedCountText: { fontSize: 12, color: '#64748B' },

  emptyState:     { paddingVertical: 40, alignItems: 'center' },
  emptyIcon:      { fontSize: 32, marginBottom: 8, color: '#94A3B8' },
  emptyTitle:     { fontSize: 16, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  emptyDesc:      { fontSize: 13, color: '#64748B', textAlign: 'center' },

  listContent:    { paddingBottom: 20 },
  empRow:         { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, paddingHorizontal: 12, borderRadius: 10, backgroundColor: '#F8FAFC' },
  empRowSelected: { backgroundColor: '#EFF6FF', borderWidth: 1, borderColor: '#BFDBFE' },
  empRowSelectedRevert: { backgroundColor: '#FEF2F2', borderWidth: 1, borderColor: '#FECACA' },
  statusDot:      { width: 8, height: 8, borderRadius: 4, marginRight: 10 },
  empInfo:        { flex: 1 },
  empName:        { fontSize: 14, fontWeight: '700', color: '#0F172A' },
  empMeta:        { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 2 },
  statusPill:     { paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  statusPillText: { fontSize: 10, fontWeight: '700' },
  closedPill:     { backgroundColor: '#F1F5F9', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  closedPillText: { fontSize: 10, color: '#64748B', fontWeight: '600' },
  empTime:        { fontSize: 11, color: '#64748B' },
  checkbox:       { width: 18, height: 18, borderRadius: 4, borderWidth: 1.5, borderColor: '#CBD5E1', justifyContent: 'center', alignItems: 'center', marginLeft: 10 },
  checkboxSelected: { borderColor: COLORS.primary, backgroundColor: COLORS.primary },
  checkboxRevert: { borderColor: '#DC2626', backgroundColor: '#DC2626' },
  checkboxInner:  { width: 8, height: 8, backgroundColor: '#fff', borderRadius: 2 },
  separator:      { height: 6 },

  modalFooter:    { marginTop: 14, gap: 8 },
  checkoutBtn:    { backgroundColor: COLORS.primary, paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  revertBtn:      { backgroundColor: '#DC2626', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  checkoutBtnText:{ color: '#fff', fontSize: 14, fontWeight: '700' },
  revertBtnText:  { color: '#fff', fontSize: 14, fontWeight: '700' },
  cancelModalBtn: { backgroundColor: '#F1F5F9', paddingVertical: 12, borderRadius: 10, alignItems: 'center' },
  cancelModalBtnText: { color: '#64748B', fontSize: 14, fontWeight: '700' },
  btnDisabled:    { opacity: 0.5 },
});

// ── Top-level pure Section component ──────────────────────────────────────────
const Section = React.memo(({
  title,
  children,
  description,
  showEdit = false,
  isEditing = false,
  saving = false,
  onCancel,
  onToggleEdit,
}) => (
  <View style={styles.section}>
    <View style={styles.sectionHeadRow}>
      <View style={{ flex: 1 }}>
        <Text style={styles.sectionTitle}>{title}</Text>
        {description ? <Text style={styles.sectionDesc}>{description}</Text> : null}
      </View>
      {showEdit && (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {isEditing && (
            <TouchableOpacity onPress={onCancel} style={styles.cancelBtn} activeOpacity={0.7}>
              <Text style={styles.cancelBtnText}>Cancel</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={onToggleEdit} style={[styles.editBtn, isEditing && styles.saveBtnActive]} activeOpacity={0.7}>
            {saving
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={[styles.editBtnText, isEditing && styles.saveBtnTextActive]}>{isEditing ? 'Save' : 'Edit Rule'}</Text>
            }
          </TouchableOpacity>
        </View>
      )}
    </View>
    <View style={[styles.sectionBody, isEditing && styles.sectionBodyEditing]}>{children}</View>
  </View>
));

// ── Top-level pure EmployeeRow component ──────────────────────────────────────
const EmployeeRow = React.memo(({ item, isRevertTab, isSelected, onToggle }) => {
  const statusCfg   = getStatusConfig(isRevertTab ? 'offline' : item.workStatus);
  const checkInStr  = formatTimeStr(item.checkInTime);
  const elapsed     = isRevertTab
    ? (item.checkOutTime ? `Closed ${formatTimeStr(item.checkOutTime)}` : null)
    : getElapsed(item.checkInTime);
  const closedLabel = isRevertTab
    ? (item.autoCloseReason
        ? (CLOSE_REASON_LABEL[item.autoCloseReason] ?? 'Auto-closed')
        : 'Checked out manually')
    : null;

  return (
    <TouchableOpacity
      style={[styles.empRow, isSelected && (isRevertTab ? styles.empRowSelectedRevert : styles.empRowSelected)]}
      onPress={() => onToggle(item.employeeId || item.id)}
      activeOpacity={0.6}
    >
      <View style={[styles.statusDot, { backgroundColor: isRevertTab ? '#94A3B8' : statusCfg.color }]} />
      <View style={styles.empInfo}>
        <Text style={styles.empName} numberOfLines={1}>{item.employeeName}</Text>
        <View style={styles.empMeta}>
          {!isRevertTab && (
            <View style={[styles.statusPill, { backgroundColor: statusCfg.bg }]}>
              <Text style={[styles.statusPillText, { color: statusCfg.color }]}>{statusCfg.label}</Text>
            </View>
          )}
          {isRevertTab && closedLabel && (
            <View style={styles.closedPill}>
              <Text style={styles.closedPillText}>{closedLabel}</Text>
            </View>
          )}
          {checkInStr ? (
            <Text style={styles.empTime}>
              {isRevertTab ? `In ${checkInStr}` : `Checked in ${checkInStr}`}
              {elapsed ? `  ·  ${elapsed}` : ''}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={[
        styles.checkbox,
        isSelected && (isRevertTab ? styles.checkboxRevert : styles.checkboxSelected),
      ]}>
        {isSelected && <View style={styles.checkboxInner} />}
      </View>
    </TouchableOpacity>
  );
});

export default function AdminSettingsScreen() {
  const insets = useSafeAreaInsets();
  const { profile, logout } = useAuth();

  // ── Office Hours ──────────────────────────────────────────────────────────
  const [settings,       setSettings]       = useState(DEFAULT_SETTINGS);
  const [tempSettings,   setTempSettings]   = useState(DEFAULT_SETTINGS);
  const [isEditing,      setIsEditing]      = useState(false);
  const [loading,        setLoading]        = useState(false);
  const [saving,         setSaving]         = useState(false);

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalVisible,   setModalVisible]   = useState(false);
  const [btnLoading,     setBtnLoading]     = useState(false);
  const [modalTab,       setModalTab]       = useState('active'); // 'active' | 'revert'
  const [activeRecords,  setActiveRecords]  = useState([]);
  const [closedRecords,  setClosedRecords]  = useState([]);
  const [selectedIds,    setSelectedIds]    = useState(new Set());
  const [submitting,     setSubmitting]     = useState(false);

  // ── Department management state ───────────────────────────────────────────
  const [departments,           setDepartments]           = useState([]);
  const [newDeptName,           setNewDeptName]           = useState('');
  const [allEmployees,          setAllEmployees]          = useState([]);
  const [selectedDeptForStaff,  setSelectedDeptForStaff]  = useState(null);
  const [staffModalVisible,     setStaffModalVisible]     = useState(false);

  const toggleStaffDept = useCallback(async (empId, currentDept, targetDept) => {
    try {
      const newDept = currentDept === targetDept ? null : targetDept;
      await firestore().collection('users').doc(empId).update({ department: newDept });
    } catch (err) {
      Alert.alert('Error', getSafeErrorMessage(err));
    }
  }, []);

  useEffect(() => {
    const unsubDepts = firestore().collection('departments').onSnapshot(
      snap => {
        if (snap) {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          setDepartments(list);
        }
      },
      err => console.warn('[AdminSettings] depts snapshot error:', err)
    );

    const unsubEmps = firestore().collection('users').onSnapshot(
      snap => {
        if (snap) {
          setAllEmployees(snap.docs.map(d => ({ id: d.id, ...d.data() })));
        }
      },
      err => console.warn('[AdminSettings] emps snapshot error:', err)
    );

    return () => {
      unsubDepts();
      unsubEmps();
    };
  }, []);

  const departmentCounts = useMemo(() => {
    const map = {};
    allEmployees.forEach(e => {
      if (e && e.department) {
        map[e.department] = (map[e.department] || 0) + 1;
      }
    });
    return map;
  }, [allEmployees]);

  const handleAddDept = useCallback(async () => {
    const name = newDeptName.trim();
    if (!name) return;
    try {
      await firestore().collection('departments').add({ name, createdAt: new Date() });
      setNewDeptName('');
    } catch (err) {
      Alert.alert('Error', getSafeErrorMessage(err));
    }
  }, [newDeptName]);

  const handleDeleteDept = useCallback(async (deptId, name) => {
    Alert.alert('Delete Department', `Are you sure you want to delete "${name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await firestore().collection('departments').doc(deptId).delete();
          } catch (err) {
            Alert.alert('Error', getSafeErrorMessage(err));
          }
        },
      },
    ]);
  }, []);

  // ── Load office settings ──────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const doc = await firestore().collection('config').doc('officeSettings').get();
        if (!cancelled && doc.exists) {
          const d = doc.data() || {};
          const merged = {
            startHour: typeof d.startHour === 'number' ? d.startHour : DEFAULT_SETTINGS.startHour,
            startMinute: typeof d.startMinute === 'number' ? d.startMinute : DEFAULT_SETTINGS.startMinute,
            endHour: typeof d.endHour === 'number' ? d.endHour : DEFAULT_SETTINGS.endHour,
            endMinute: typeof d.endMinute === 'number' ? d.endMinute : DEFAULT_SETTINGS.endMinute,
            lateGraceMinutes: typeof d.lateGraceMinutes === 'number' ? d.lateGraceMinutes : DEFAULT_SETTINGS.lateGraceMinutes,
            minWorkHours: typeof d.minWorkHours === 'number' ? d.minWorkHours : DEFAULT_SETTINGS.minWorkHours,
          };
          setSettings(merged);
          setTempSettings(merged);
        }
      } catch (err) {
        console.warn('[AdminSettings] load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ── Office Hours handlers ─────────────────────────────────────────────────
  const handleSaveSettings = useCallback(async () => {
    setSaving(true);
    try {
      await firestore().collection('config').doc('officeSettings').set(tempSettings, { merge: true });
      setSettings(tempSettings);
      setIsEditing(false);
      Alert.alert('Success', 'Office settings updated successfully.');
    } catch (err) {
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  }, [tempSettings]);

  const toggleEdit = useCallback(() => {
    if (isEditing) {
      handleSaveSettings();
    } else {
      setTempSettings({ ...settings });
      setIsEditing(true);
    }
  }, [isEditing, handleSaveSettings, settings]);

  const handleCancel = useCallback(() => {
    setTempSettings({ ...settings });
    setIsEditing(false);
  }, [settings]);

  const updateSetting = useCallback((key, value) => {
    setTempSettings(prev => ({ ...(prev || DEFAULT_SETTINGS), [key]: value }));
  }, []);

  const handleSignOut = useCallback(() => {
    Alert.alert('Sign Out', 'Are you sure you want to log out from Ambrits Attendance?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  }, [logout]);

  // ── Modal open ────────────────────────────────────────────────────────────
  const handleOpenModal = useCallback(async () => {
    setBtnLoading(true);
    try {
      const dateKey = getTodayKey();
      const [active, closed] = await Promise.all([
        AttendanceService.getOpenCheckoutRecords(dateKey),
        AttendanceService.getAutoCheckedOutRecords(dateKey),
      ]);
      setActiveRecords(active || []);
      setClosedRecords(closed || []);

      const startTab = (active && active.length > 0) ? 'active' : ((closed && closed.length > 0) ? 'revert' : 'active');
      setModalTab(startTab);
      const initial = startTab === 'active' ? active : closed;
      setSelectedIds(new Set((initial || []).map(r => r.employeeId)));
      setModalVisible(true);
    } catch (err) {
      Alert.alert('Error', 'Failed to load checkout records.');
    } finally {
      setBtnLoading(false);
    }
  }, []);

  const closeModal = useCallback(() => {
    if (submitting) return;
    setModalVisible(false);
    setActiveRecords([]);
    setClosedRecords([]);
    setSelectedIds(new Set());
  }, [submitting]);

  const switchTab = useCallback((tab) => {
    setModalTab(tab);
    const records = tab === 'active' ? activeRecords : closedRecords;
    setSelectedIds(new Set(records.map(r => r.employeeId)));
  }, [activeRecords, closedRecords]);

  const toggleEmployee = useCallback((employeeId) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(employeeId) ? next.delete(employeeId) : next.add(employeeId);
      return next;
    });
  }, []);

  const currentRecords = modalTab === 'active' ? activeRecords : closedRecords;

  const toggleSelectAll = useCallback(() => {
    if (selectedIds.size === currentRecords.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(currentRecords.map(r => r.employeeId)));
  }, [selectedIds, currentRecords]);

  const executeCheckout = useCallback(async () => {
    setSubmitting(true);
    try {
      const dateKey = getTodayKey();
      const { count } = await AttendanceService.adminForceCheckoutSelected(dateKey, [...selectedIds]);
      const [active, closed] = await Promise.all([
        AttendanceService.getOpenCheckoutRecords(dateKey),
        AttendanceService.getAutoCheckedOutRecords(dateKey),
      ]);
      setActiveRecords(active || []);
      setClosedRecords(closed || []);
      setSelectedIds(new Set());
      Alert.alert('Checkout Complete', `${count} employee${count !== 1 ? 's have' : ' has'} been checked out.`);
    } catch (err) {
      Alert.alert('Error', 'Force checkout failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [selectedIds]);

  const handleConfirmCheckout = useCallback(() => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    Alert.alert(
      'Confirm Force Checkout',
      `Check out ${count} employee${count !== 1 ? 's' : ''} now? They will be marked as "Left".`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Check Out ${count}`, style: 'destructive', onPress: executeCheckout },
      ],
    );
  }, [selectedIds, executeCheckout]);

  const executeRevert = useCallback(async () => {
    setSubmitting(true);
    try {
      const dateKey = getTodayKey();
      const { count } = await AttendanceService.adminRevertCheckouts(dateKey, [...selectedIds]);
      const [active, closed] = await Promise.all([
        AttendanceService.getOpenCheckoutRecords(dateKey),
        AttendanceService.getAutoCheckedOutRecords(dateKey),
      ]);
      setActiveRecords(active || []);
      setClosedRecords(closed || []);
      setSelectedIds(new Set());
      Alert.alert('Revert Complete', `${count} employee${count !== 1 ? 's have' : ' has'} been restored to checked-in status.`);
    } catch (err) {
      Alert.alert('Error', 'Revert failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }, [selectedIds]);

  const handleConfirmRevert = useCallback(() => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    Alert.alert(
      'Confirm Revert Checkout',
      `Restore ${count} employee${count !== 1 ? 's' : ''} back to "Checked In / Working" status?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Revert ${count}`, onPress: executeRevert },
      ],
    );
  }, [selectedIds, executeRevert]);

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets?.top || 0 }]}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  const startHVal = typeof tempSettings?.startHour === 'number' ? tempSettings.startHour : 9;
  const start12H = startHVal % 12 || 12;
  const startAmPm = startHVal >= 12 ? 'PM' : 'AM';

  const endHVal = typeof tempSettings?.endHour === 'number' ? tempSettings.endHour : 18;
  const end12H = endHVal % 12 || 12;
  const endAmPm = endHVal >= 12 ? 'PM' : 'AM';

  return (
    <View style={[styles.container, { paddingTop: insets?.top || 0 }]}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>System Settings</Text>
        <Text style={styles.headerBadge}>Admin: {profile?.name || 'Administrator'}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* ── OFFICE HOURS ── */}
        <Section
          title="OFFICE HOURS"
          description="Operational timings for employee attendance."
          showEdit
          isEditing={isEditing}
          saving={saving}
          onCancel={handleCancel}
          onToggleEdit={toggleEdit}
        >
          <View style={styles.timeGroup}>
            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Starts At</Text>
              <View style={[styles.timeInputRow, !isEditing && styles.disabledInput]}>
                <TextInput
                  style={styles.timeInput}
                  value={String(start12H)}
                  onChangeText={v => {
                    const n = parseInt(v, 10);
                    if (!isNaN(n) && n >= 1 && n <= 12) {
                      let finalH = n;
                      const isPm = (tempSettings?.startHour || 9) >= 12;
                      if (isPm && n < 12) finalH += 12;
                      if (!isPm && n === 12) finalH = 0;
                      updateSetting('startHour', finalH);
                    } else if (v === '') {
                      updateSetting('startHour', (tempSettings?.startHour || 9) >= 12 ? 12 : 0);
                    }
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  editable={isEditing}
                />
                <Text style={styles.timeColon}>:</Text>
                <TextInput
                  style={styles.timeInput}
                  value={String(tempSettings?.startMinute ?? 0).padStart(2, '0')}
                  onChangeText={v => {
                    const n = parseInt(v, 10);
                    if (!isNaN(n) && n >= 0 && n <= 59) updateSetting('startMinute', n);
                    else if (v === '') updateSetting('startMinute', 0);
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  editable={isEditing}
                />
                <TouchableOpacity
                  onPress={() => {
                    if (!isEditing) return;
                    const curH = tempSettings?.startHour || 9;
                    updateSetting('startHour', curH >= 12 ? curH - 12 : curH + 12);
                  }}
                  style={{ marginLeft: 6, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: isEditing ? '#E2E8F0' : 'transparent', borderRadius: 4 }}
                  disabled={!isEditing}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary }}>{startAmPm}</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.field}>
              <Text style={styles.fieldLabel}>Ends At</Text>
              <View style={[styles.timeInputRow, !isEditing && styles.disabledInput]}>
                <TextInput
                  style={styles.timeInput}
                  value={String(end12H)}
                  onChangeText={v => {
                    const n = parseInt(v, 10);
                    if (!isNaN(n) && n >= 1 && n <= 12) {
                      let finalH = n;
                      const isPm = (tempSettings?.endHour || 18) >= 12;
                      if (isPm && n < 12) finalH += 12;
                      if (!isPm && n === 12) finalH = 0;
                      updateSetting('endHour', finalH);
                    } else if (v === '') {
                      updateSetting('endHour', (tempSettings?.endHour || 18) >= 12 ? 12 : 0);
                    }
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  editable={isEditing}
                />
                <Text style={styles.timeColon}>:</Text>
                <TextInput
                  style={styles.timeInput}
                  value={String(tempSettings?.endMinute ?? 0).padStart(2, '0')}
                  onChangeText={v => {
                    const n = parseInt(v, 10);
                    if (!isNaN(n) && n >= 0 && n <= 59) updateSetting('endMinute', n);
                    else if (v === '') updateSetting('endMinute', 0);
                  }}
                  keyboardType="numeric"
                  maxLength={2}
                  editable={isEditing}
                />
                <TouchableOpacity
                  onPress={() => {
                    if (!isEditing) return;
                    const curH = tempSettings?.endHour || 18;
                    updateSetting('endHour', curH >= 12 ? curH - 12 : curH + 12);
                  }}
                  style={{ marginLeft: 6, paddingHorizontal: 6, paddingVertical: 2, backgroundColor: isEditing ? '#E2E8F0' : 'transparent', borderRadius: 4 }}
                  disabled={!isEditing}
                >
                  <Text style={{ fontSize: 11, fontWeight: '800', color: COLORS.primary }}>{endAmPm}</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Section>

        {/* ── LATE ARRIVAL GRACE PERIOD ── */}
        <Section
          title="LATE ARRIVAL GRACE PERIOD"
          description="Buffer time allowed before check-in is flagged as LATE."
          showEdit
          isEditing={isEditing}
          saving={saving}
          onCancel={handleCancel}
          onToggleEdit={toggleEdit}
        >
          <Text style={styles.innerLabel}>Allowed Delay (Minutes)</Text>
          <View style={styles.optionsGrid}>
            {GRACE_OPTIONS.map((val) => {
              const active = (tempSettings?.lateGraceMinutes ?? 15) === val;
              return (
                <TouchableOpacity
                  key={val}
                  style={[styles.optionBtn, active && styles.optionBtnActive]}
                  onPress={() => isEditing && updateSetting('lateGraceMinutes', val)}
                  disabled={!isEditing}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.optionBtnText, active && styles.optionBtnTextActive]}>
                    {val === 0 ? 'No Grace' : `${val} mins`}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Section>

        {/* ── MINIMUM WORK HOURS ── */}
        <Section
          title="MINIMUM WORK HOURS"
          description="Required daily working duration for complete shift credit."
          showEdit
          isEditing={isEditing}
          saving={saving}
          onCancel={handleCancel}
          onToggleEdit={toggleEdit}
        >
          <Text style={styles.innerLabel}>Required Hours / Day</Text>
          <View style={styles.optionsGrid}>
            {MIN_WORK_OPTIONS.map((val) => {
              const active = (tempSettings?.minWorkHours ?? 8) === val;
              return (
                <TouchableOpacity
                  key={val}
                  style={[styles.optionBtn, active && styles.optionBtnActive]}
                  onPress={() => isEditing && updateSetting('minWorkHours', val)}
                  disabled={!isEditing}
                  activeOpacity={0.7}
                >
                  <Text style={[styles.optionBtnText, active && styles.optionBtnTextActive]}>
                    {val} hrs
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Section>

        {/* ── CHECKOUT MANAGEMENT ── */}
        <Section title="CHECKOUT MANAGEMENT" description="Force checkout or revert checkouts for employees.">
          <View style={styles.actionCard}>
            <View style={styles.actionIconWrap}>
              <Text style={styles.actionIcon}>🚪</Text>
            </View>
            <View style={styles.actionCardBody}>
              <Text style={styles.actionCardTitle}>Employee Checkouts</Text>
              <Text style={styles.actionCardDesc}>
                Close active sessions or restore checked-out employees back to working.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.openModalBtn, btnLoading && styles.openModalBtnDisabled]}
            onPress={handleOpenModal}
            disabled={btnLoading}
            activeOpacity={0.8}
          >
            {btnLoading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <Text style={styles.openModalBtnText}>Manage Checkouts</Text>
            )}
          </TouchableOpacity>
        </Section>

        {/* ── DEPARTMENTS MANAGEMENT ── */}
        <Section title="COMPANY DEPARTMENTS" description="Organize employees into teams and functional units.">
          <View style={{ flexDirection: 'row', gap: 8, marginBottom: 16 }}>
            <TextInput
              style={{
                flex: 1, backgroundColor: '#F8FAFC', borderRadius: 10,
                borderWidth: 1, borderColor: '#E2E8F0', paddingHorizontal: 12, height: 44,
                fontSize: 14, color: '#0F172A',
              }}
              placeholder="e.g. Overseas Dept, Accounts"
              placeholderTextColor="#94A3B8"
              value={newDeptName}
              onChangeText={setNewDeptName}
            />
            <TouchableOpacity
              style={{
                backgroundColor: COLORS.primary, borderRadius: 10,
                paddingHorizontal: 16, justifyContent: 'center', alignItems: 'center', height: 44,
              }}
              onPress={handleAddDept}
              activeOpacity={0.8}
            >
              <Text style={{ color: '#fff', fontSize: 13, fontWeight: '700' }}>+ Add</Text>
            </TouchableOpacity>
          </View>

          <View style={{ gap: 8 }}>
            {departments.map(dept => {
              const count = departmentCounts[dept.name] || 0;
              return (
                <View
                  key={dept.id}
                  style={{
                    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
                    paddingVertical: 12, paddingHorizontal: 14, backgroundColor: '#F8FAFC',
                    borderRadius: 10, borderWidth: 1, borderColor: '#E2E8F0',
                  }}
                >
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>{dept.name}</Text>
                    <Text style={{ fontSize: 12, color: '#64748B' }}>{count} employee{count !== 1 ? 's' : ''}</Text>
                  </View>
                  <TouchableOpacity
                    style={{
                      backgroundColor: '#EFF6FF', paddingHorizontal: 12, paddingVertical: 6,
                      borderRadius: 8, marginRight: 8,
                    }}
                    onPress={() => {
                      setSelectedDeptForStaff(dept.name);
                      setStaffModalVisible(true);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: COLORS.primary }}>Manage Staff</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={{ padding: 6 }}
                    onPress={() => handleDeleteDept(dept.id, dept.name)}
                    activeOpacity={0.7}
                  >
                    <Text style={{ color: '#EF4444', fontWeight: 'bold', fontSize: 16 }}>✕</Text>
                  </TouchableOpacity>
                </View>
              );
            })}
          </View>
        </Section>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.7}>
          <Text style={styles.signOutBtnText}>Sign Out from Attendance App</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ── MANAGE DEPARTMENT STAFF MODAL ── */}
      <Modal
        visible={staffModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setStaffModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalCard, { maxHeight: '80%' }]}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Manage {selectedDeptForStaff} Staff</Text>
              <TouchableOpacity onPress={() => setStaffModalVisible(false)} style={styles.modalCloseBtn}>
                <Text style={styles.modalCloseTxt}>✕</Text>
              </TouchableOpacity>
            </View>
            <Text style={{ fontSize: 13, color: '#64748B', marginBottom: 12 }}>
              Tap an employee to add or remove them from {selectedDeptForStaff}:
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled">
              {allEmployees
                .filter(e => e && e.role !== 'admin')
                .map(emp => {
                  const isAssigned = emp.department === selectedDeptForStaff;
                  return (
                    <TouchableOpacity
                      key={emp.id}
                      style={{
                        flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
                        paddingVertical: 12, paddingHorizontal: 14, borderRadius: 10,
                        backgroundColor: isAssigned ? '#EFF6FF' : '#F8FAFC',
                        borderWidth: 1, borderColor: isAssigned ? '#BFDBFE' : '#E2E8F0',
                        marginBottom: 8,
                      }}
                      onPress={() => toggleStaffDept(emp.id, emp.department, selectedDeptForStaff)}
                      activeOpacity={0.7}
                    >
                      <View>
                        <Text style={{ fontSize: 14, fontWeight: '700', color: '#0F172A' }}>{emp.name}</Text>
                        <Text style={{ fontSize: 12, color: '#64748B' }}>
                          {emp.department ? `Current: ${emp.department}` : 'No Department'}
                        </Text>
                      </View>
                      <Text style={{ fontSize: 13, fontWeight: '800', color: isAssigned ? '#004AAD' : '#64748B' }}>
                        {isAssigned ? '✓ Assigned' : '+ Add'}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* ── FORCE CHECKOUT MODAL ── */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeModal}>
        <Pressable style={styles.modalBackdrop} onPress={closeModal} />
        <View style={styles.modalSheet}>
          <View style={styles.handleBar} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Checkout Management</Text>
            <Text style={styles.modalSubtitle}>{formatTimeStr(new Date())}</Text>
          </View>

          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tab, modalTab === 'active' && styles.tabActive]}
              onPress={() => switchTab('active')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, modalTab === 'active' && styles.tabTextActive]}>Active Check-ins</Text>
              {activeRecords.length > 0 && (
                <View style={[styles.tabBadge, modalTab === 'active' && styles.tabBadgeActive]}>
                  <Text style={[styles.tabBadgeText, modalTab === 'active' && styles.tabBadgeTextActive]}>
                    {activeRecords.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.tab, modalTab === 'revert' && styles.tabRevertActive]}
              onPress={() => switchTab('revert')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, modalTab === 'revert' && styles.tabTextRevertActive]}>Revert Checkouts</Text>
              {closedRecords.length > 0 && (
                <View style={[styles.tabBadge, modalTab === 'revert' && styles.tabBadgeRevert]}>
                  <Text style={[styles.tabBadgeText, modalTab === 'revert' && styles.tabBadgeTextRevert]}>
                    {closedRecords.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          <View style={styles.selectAllBar}>
            <TouchableOpacity style={styles.selectAllBtn} onPress={toggleSelectAll} activeOpacity={0.7}>
              <View style={[
                styles.selectAllCheck,
                selectedIds.size === currentRecords.length && currentRecords.length > 0 && (
                  modalTab === 'revert' ? styles.selectAllCheckRevert : styles.selectAllCheckActive
                ),
              ]}>
                {selectedIds.size === currentRecords.length && currentRecords.length > 0 && (
                  <View style={styles.selectAllCheckInner} />
                )}
              </View>
              <Text style={styles.selectAllText}>Select All ({currentRecords.length})</Text>
            </TouchableOpacity>
            <Text style={styles.selectedCountText}>{selectedIds.size} selected</Text>
          </View>

          {currentRecords.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>✓</Text>
              <Text style={styles.emptyTitle}>
                {modalTab === 'active' ? 'No Active Check-ins' : 'Nothing to Revert'}
              </Text>
              <Text style={styles.emptyDesc}>
                {modalTab === 'active'
                  ? 'All employees have been checked out for today.'
                  : 'No checked-out employees found for today.'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={currentRecords}
              keyExtractor={item => item.employeeId || item.id}
              renderItem={({ item }) => (
                <EmployeeRow
                  item={item}
                  isRevertTab={modalTab === 'revert'}
                  isSelected={selectedIds.has(item.employeeId || item.id)}
                  onToggle={toggleEmployee}
                />
              )}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          )}

          <View style={styles.modalFooter}>
            {currentRecords.length > 0 && modalTab === 'active' && (
              <TouchableOpacity
                style={[styles.checkoutBtn, (selectedIds.size === 0 || submitting) && styles.btnDisabled]}
                onPress={handleConfirmCheckout}
                disabled={selectedIds.size === 0 || submitting}
                activeOpacity={0.8}
              >
                {submitting
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.checkoutBtnText}>Force Checkout ({selectedIds.size})</Text>
                }
              </TouchableOpacity>
            )}

            {currentRecords.length > 0 && modalTab === 'revert' && (
              <TouchableOpacity
                style={[styles.revertBtn, (selectedIds.size === 0 || submitting) && styles.btnDisabled]}
                onPress={handleConfirmRevert}
                disabled={selectedIds.size === 0 || submitting}
                activeOpacity={0.8}
              >
                {submitting
                  ? <ActivityIndicator size="small" color="#fff" />
                  : <Text style={styles.revertBtnText}>Revert to Checked In ({selectedIds.size})</Text>
                }
              </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.cancelModalBtn} onPress={closeModal} disabled={submitting} activeOpacity={0.7}>
              <Text style={styles.cancelModalBtnText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

    </View>
  );
}
