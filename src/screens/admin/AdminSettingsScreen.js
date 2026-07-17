import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
  SafeAreaView, StatusBar, Modal, FlatList, Pressable,
} from 'react-native';
import { useAuth } from '../../context/AuthContext';
import { firestore } from '../../config/firebase';
import { COLORS } from '../../utils/constants';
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

const formatTime = (ts) => {
  if (!ts) return '';
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const getElapsed = (ts) => {
  if (!ts) return null;
  const d = ts?.toDate ? ts.toDate() : new Date(ts);
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 0) return null;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const CLOSE_REASON_LABEL = {
  admin_recheck:        'Auto-closed by system',
  admin_force_checkout: 'Force-closed by admin',
  missed_checkout:      'Auto-closed (missed)',
  no_status_confirmation: 'Auto-closed (no confirm)',
};

// ─────────────────────────────────────────────────────────────────────────────

const AdminSettingsScreen = () => {
  const { profile, logout } = useAuth();

  // ── Office Hours ──────────────────────────────────────────────────────────
  const [settings, setSettings]         = useState(DEFAULT_SETTINGS);
  const [loading, setLoading]           = useState(true);
  const [saving, setSaving]             = useState(false);
  const [isEditing, setIsEditing]       = useState(false);
  const [tempSettings, setTempSettings] = useState(DEFAULT_SETTINGS);

  // ── Modal state ───────────────────────────────────────────────────────────
  const [modalVisible,   setModalVisible]   = useState(false);
  const [btnLoading,     setBtnLoading]     = useState(false);
  const [modalTab,       setModalTab]       = useState('active');   // 'active' | 'revert'
  const [activeRecords,  setActiveRecords]  = useState([]);         // still checked in
  const [closedRecords,  setClosedRecords]  = useState([]);         // auto-closed today
  const [selectedIds,    setSelectedIds]    = useState(new Set());
  const [submitting,     setSubmitting]     = useState(false);

  // ── Load office settings ──────────────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const doc = await firestore().collection('config').doc('officeSettings').get();
        if (!cancelled && doc.exists) {
          const data = { ...DEFAULT_SETTINGS, ...doc.data() };
          setSettings(data);
          setTempSettings(data);
        }
      } catch (err) {
        console.error('[AdminSettings] load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ── Office Hours handlers ─────────────────────────────────────────────────
  const handleSaveSettings = async () => {
    const { startHour, startMinute, endHour, endMinute } = tempSettings;
    if (Number(endHour) * 60 + Number(endMinute) <= Number(startHour) * 60 + Number(startMinute)) {
      Alert.alert('Invalid Times', 'Work end time must be after work start time.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        startHour:        Number(tempSettings.startHour),
        startMinute:      Number(tempSettings.startMinute),
        endHour:          Number(tempSettings.endHour),
        endMinute:        Number(tempSettings.endMinute),
        lateGraceMinutes: Number(tempSettings.lateGraceMinutes),
        minWorkHours:     Number(tempSettings.minWorkHours),
      };
      await firestore().collection('config').doc('officeSettings').set(payload);
      setSettings(payload);
      setIsEditing(false);
      Alert.alert('Saved', 'Office configuration updated.');
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const toggleEdit   = () => { if (isEditing) handleSaveSettings(); else { setTempSettings({ ...settings }); setIsEditing(true); } };
  const handleCancel = () => { setTempSettings({ ...settings }); setIsEditing(false); };
  const updateSetting = (key, value) => setTempSettings(prev => ({ ...prev, [key]: value }));

  const handleSignOut = () => {
    Alert.alert('Sign Out', 'Are you sure you want to log out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Log Out', style: 'destructive', onPress: logout },
    ]);
  };

  // ── Modal open ────────────────────────────────────────────────────────────
  const handleOpenModal = async () => {
    setBtnLoading(true);
    try {
      const dateKey = getTodayKey();
      const [active, closed] = await Promise.all([
        AttendanceService.getOpenCheckoutRecords(dateKey),
        AttendanceService.getAutoCheckedOutRecords(dateKey),
      ]);
      setActiveRecords(active);
      setClosedRecords(closed);

      // Default to whichever tab has data; prefer 'active'
      const startTab = active.length > 0 ? 'active' : (closed.length > 0 ? 'revert' : 'active');
      setModalTab(startTab);
      setSelectedIds(new Set(
        startTab === 'active'
          ? active.map(r => r.employeeId)
          : closed.map(r => r.employeeId)
      ));
      setModalVisible(true);
    } catch (err) {
      Alert.alert('Error', 'Could not load attendance data. Please try again.');
    } finally {
      setBtnLoading(false);
    }
  };

  const closeModal = () => {
    if (submitting) return;
    setModalVisible(false);
    setActiveRecords([]);
    setClosedRecords([]);
    setSelectedIds(new Set());
  };

  // ── Tab switch ────────────────────────────────────────────────────────────
  const switchTab = (tab) => {
    setModalTab(tab);
    const records = tab === 'active' ? activeRecords : closedRecords;
    setSelectedIds(new Set(records.map(r => r.employeeId)));
  };

  // ── Selection ─────────────────────────────────────────────────────────────
  const toggleEmployee = useCallback((employeeId) => {
    setSelectedIds(prev => {
      const next = new Set(prev);
      next.has(employeeId) ? next.delete(employeeId) : next.add(employeeId);
      return next;
    });
  }, []);

  const currentRecords = modalTab === 'active' ? activeRecords : closedRecords;

  const toggleSelectAll = () => {
    if (selectedIds.size === currentRecords.length) setSelectedIds(new Set());
    else setSelectedIds(new Set(currentRecords.map(r => r.employeeId)));
  };

  // ── Force Checkout ────────────────────────────────────────────────────────
  const handleConfirmCheckout = () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    Alert.alert(
      'Confirm Force Checkout',
      `You are about to force checkout ${count} employee${count !== 1 ? 's' : ''}.\n\nTheir attendance will be closed and marked as "Admin Initiated". This cannot be undone automatically — use Revert if needed.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Checkout ${count}`, style: 'destructive', onPress: executeCheckout },
      ],
    );
  };

  const executeCheckout = async () => {
    setSubmitting(true);
    try {
      const dateKey = getTodayKey();
      const { count } = await AttendanceService.adminForceCheckoutSelected(dateKey, [...selectedIds]);
      // Refresh modal data
      const [active, closed] = await Promise.all([
        AttendanceService.getOpenCheckoutRecords(dateKey),
        AttendanceService.getAutoCheckedOutRecords(dateKey),
      ]);
      setActiveRecords(active);
      setClosedRecords(closed);
      setSelectedIds(new Set());
      Alert.alert('Checkout Complete', `${count} employee${count !== 1 ? 's have' : ' has'} been checked out successfully.`);
    } catch (err) {
      Alert.alert('Error', 'Force checkout failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Revert ────────────────────────────────────────────────────────────────
  const handleConfirmRevert = () => {
    if (selectedIds.size === 0) return;
    const count = selectedIds.size;
    Alert.alert(
      'Confirm Revert Checkout',
      `Restore ${count} employee${count !== 1 ? 's' : ''} back to "Checked In / Working" status?\n\nThis undoes the system auto-checkout and marks them as actively working again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: `Revert ${count}`, onPress: executeRevert },
      ],
    );
  };

  const executeRevert = async () => {
    setSubmitting(true);
    try {
      const dateKey = getTodayKey();
      const { count } = await AttendanceService.adminRevertCheckouts(dateKey, [...selectedIds]);
      // Refresh modal data
      const [active, closed] = await Promise.all([
        AttendanceService.getOpenCheckoutRecords(dateKey),
        AttendanceService.getAutoCheckedOutRecords(dateKey),
      ]);
      setActiveRecords(active);
      setClosedRecords(closed);
      setSelectedIds(new Set(active.map(r => r.employeeId)));
      setModalTab('active');
      Alert.alert('Revert Complete', `${count} employee${count !== 1 ? 's have' : ' has'} been restored to checked-in status.`);
    } catch (err) {
      Alert.alert('Error', 'Revert failed. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // ── Sub-components ────────────────────────────────────────────────────────
  const Section = ({ title, children, description, showEdit = false }) => (
    <View style={styles.section}>
      <View style={styles.sectionHeadRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.sectionTitle}>{title}</Text>
          {description && <Text style={styles.sectionDesc}>{description}</Text>}
        </View>
        {showEdit && (
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {isEditing && (
              <TouchableOpacity onPress={handleCancel} style={styles.cancelBtn}>
                <Text style={styles.cancelBtnText}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity onPress={toggleEdit} style={[styles.editBtn, isEditing && styles.saveBtnActive]}>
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
  );

  const EmployeeRow = ({ item, isRevertTab }) => {
    const isSelected  = selectedIds.has(item.employeeId);
    const statusCfg   = getStatusConfig(isRevertTab ? 'offline' : item.workStatus);
    const checkInStr  = formatTime(item.checkInTime);
    const elapsed     = isRevertTab
      ? (item.checkOutTime ? `Closed ${formatTime(item.checkOutTime)}` : null)
      : getElapsed(item.checkInTime);
    const closedLabel = isRevertTab
      ? (item.autoCloseReason
          ? (CLOSE_REASON_LABEL[item.autoCloseReason] ?? 'Auto-closed')
          : 'Checked out manually')
      : null;

    return (
      <TouchableOpacity
        style={[styles.empRow, isSelected && (isRevertTab ? styles.empRowSelectedRevert : styles.empRowSelected)]}
        onPress={() => toggleEmployee(item.employeeId)}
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
  };

  // ── Loading guard ─────────────────────────────────────────────────────────
  if (loading) {
    return (
      <View style={[styles.container, styles.center]}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#fff" />

      <View style={styles.header}>
        <Text style={styles.headerTitle}>System Settings</Text>
        <Text style={styles.headerBadge}>Admin: {profile?.name}</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* ── OFFICE HOURS ── */}
        <Section title="OFFICE HOURS" description="Operational timings for employee attendance." showEdit>
          {(() => {
            const start12H = tempSettings.startHour % 12 || 12;
            const startAmPm = tempSettings.startHour >= 12 ? 'PM' : 'AM';
            const end12H = tempSettings.endHour % 12 || 12;
            const endAmPm = tempSettings.endHour >= 12 ? 'PM' : 'AM';
            
            return (
              <View style={styles.timeGroup}>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Starts At</Text>
                  <View style={[styles.timeInputRow, !isEditing && styles.disabledInput]}>
                    <TextInput style={styles.timeInput} value={String(start12H)}
                      onChangeText={v => {
                        const n = parseInt(v, 10);
                        if (!isNaN(n) && n >= 1 && n <= 12) {
                          let finalH = n;
                          const isPm = tempSettings.startHour >= 12;
                          if (isPm && n < 12) finalH += 12;
                          if (!isPm && n === 12) finalH = 0;
                          updateSetting('startHour', finalH);
                        } else if (v === '') {
                          updateSetting('startHour', tempSettings.startHour >= 12 ? 12 : 0);
                        }
                      }}
                      keyboardType="numeric" maxLength={2} editable={isEditing} />
                    <Text style={styles.timeColon}>:</Text>
                    <TextInput style={styles.timeInput} value={String(tempSettings.startMinute).padStart(2, '0')}
                      onChangeText={v => { const n = parseInt(v, 10); if (!isNaN(n) && n >= 0 && n <= 59) updateSetting('startMinute', n); else if (v === '') updateSetting('startMinute', 0); }}
                      keyboardType="numeric" maxLength={2} editable={isEditing} />
                    
                    <TouchableOpacity
                      style={{
                        backgroundColor: startAmPm === 'AM' ? '#E0F2FE' : '#FEE2E2',
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        marginLeft: 4,
                      }}
                      disabled={!isEditing}
                      onPress={() => {
                        const isPm = tempSettings.startHour >= 12;
                        let newH = tempSettings.startHour;
                        if (isPm) newH -= 12;
                        else newH += 12;
                        updateSetting('startHour', newH);
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: startAmPm === 'AM' ? '#0369A1' : '#B91C1C' }}>
                        {startAmPm}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
                <View style={styles.field}>
                  <Text style={styles.fieldLabel}>Ends At</Text>
                  <View style={[styles.timeInputRow, !isEditing && styles.disabledInput]}>
                    <TextInput style={styles.timeInput} value={String(end12H)}
                      onChangeText={v => {
                        const n = parseInt(v, 10);
                        if (!isNaN(n) && n >= 1 && n <= 12) {
                          let finalH = n;
                          const isPm = tempSettings.endHour >= 12;
                          if (isPm && n < 12) finalH += 12;
                          if (!isPm && n === 12) finalH = 0;
                          updateSetting('endHour', finalH);
                        } else if (v === '') {
                          updateSetting('endHour', tempSettings.endHour >= 12 ? 12 : 0);
                        }
                      }}
                      keyboardType="numeric" maxLength={2} editable={isEditing} />
                    <Text style={styles.timeColon}>:</Text>
                    <TextInput style={styles.timeInput} value={String(tempSettings.endMinute).padStart(2, '0')}
                      onChangeText={v => { const n = parseInt(v, 10); if (!isNaN(n) && n >= 0 && n <= 59) updateSetting('endMinute', n); else if (v === '') updateSetting('endMinute', 0); }}
                      keyboardType="numeric" maxLength={2} editable={isEditing} />
                    
                    <TouchableOpacity
                      style={{
                        backgroundColor: endAmPm === 'AM' ? '#E0F2FE' : '#FEE2E2',
                        paddingHorizontal: 8,
                        paddingVertical: 4,
                        borderRadius: 6,
                        marginLeft: 4,
                      }}
                      disabled={!isEditing}
                      onPress={() => {
                        const isPm = tempSettings.endHour >= 12;
                        let newH = tempSettings.endHour;
                        if (isPm) newH -= 12;
                        else newH += 12;
                        updateSetting('endHour', newH);
                      }}
                    >
                      <Text style={{ fontSize: 13, fontWeight: '800', color: endAmPm === 'AM' ? '#0369A1' : '#B91C1C' }}>
                        {endAmPm}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            );
          })()}

          <Text style={[styles.innerLabel, { marginTop: 16 }]}>Late Grace Period (minutes)</Text>
          <View style={styles.optionsGrid}>
            {GRACE_OPTIONS.map(opt => {
              const active = tempSettings.lateGraceMinutes === opt;
              return (
                <TouchableOpacity key={opt} style={[styles.optionBtn, active && styles.optionBtnActive, !isEditing && !active && { opacity: 0.5 }]}
                  onPress={() => isEditing && updateSetting('lateGraceMinutes', opt)} activeOpacity={isEditing ? 0.7 : 1}>
                  <Text style={[styles.optionBtnText, active && styles.optionBtnTextActive]}>{opt === 0 ? 'None' : `${opt}m`}</Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text style={[styles.innerLabel, { marginTop: 16 }]}>Minimum Work Hours / Day</Text>
          <View style={styles.optionsGrid}>
            {MIN_WORK_OPTIONS.map(opt => {
              const active = tempSettings.minWorkHours === opt;
              return (
                <TouchableOpacity key={opt} style={[styles.optionBtn, active && styles.optionBtnActive, !isEditing && !active && { opacity: 0.5 }]}
                  onPress={() => isEditing && updateSetting('minWorkHours', opt)} activeOpacity={isEditing ? 0.7 : 1}>
                  <Text style={[styles.optionBtnText, active && styles.optionBtnTextActive]}>{opt}h</Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Section>

        {/* ── ATTENDANCE MANAGEMENT ── */}
        <Section title="ATTENDANCE MANAGEMENT" description="Review and manage employee check-in and checkout statuses.">
          <View style={styles.actionCard}>
            <View style={styles.actionIconWrap}>
              <Text style={styles.actionIcon}>⏱</Text>
            </View>
            <View style={styles.actionCardBody}>
              <Text style={styles.actionCardTitle}>Checkout Management</Text>
              <Text style={styles.actionCardDesc}>
                View active check-ins, selectively force checkout employees, or revert system auto-checkouts.
              </Text>
            </View>
          </View>
          <TouchableOpacity
            style={[styles.openModalBtn, btnLoading && styles.openModalBtnDisabled]}
            onPress={handleOpenModal}
            activeOpacity={0.75}
            disabled={btnLoading}
          >
            {btnLoading
              ? <ActivityIndicator size="small" color="#fff" />
              : <Text style={styles.openModalBtnText}>Manage Checkouts</Text>
            }
          </TouchableOpacity>
          <Text style={styles.actionFootnote}>
            Force checkouts are logged as "Admin Initiated" and can be reverted from the same panel.
          </Text>
        </Section>

        {/* Sign Out */}
        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut} activeOpacity={0.7}>
          <Text style={styles.signOutBtnText}>Sign Out from Attendance App</Text>
        </TouchableOpacity>

      </ScrollView>

      {/* ── MODAL ── */}
      <Modal visible={modalVisible} animationType="slide" transparent onRequestClose={closeModal}>
        <Pressable style={styles.modalBackdrop} onPress={closeModal} />

        <View style={styles.modalSheet}>

          {/* Handle bar */}
          <View style={styles.handleBar} />

          {/* Header */}
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Checkout Management</Text>
            <Text style={styles.modalSubtitle}>
              {formatTime(new Date())} · {new Date().toLocaleDateString([], { weekday: 'short', day: 'numeric', month: 'short' })}
            </Text>
          </View>

          {/* Tabs */}
          <View style={styles.tabBar}>
            <TouchableOpacity
              style={[styles.tab, modalTab === 'active' && styles.tabActive]}
              onPress={() => switchTab('active')}
              activeOpacity={0.7}
            >
              <Text style={[styles.tabText, modalTab === 'active' && styles.tabTextActive]}>
                Active Check-ins
              </Text>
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
              <Text style={[styles.tabText, modalTab === 'revert' && styles.tabTextRevertActive]}>
                Revert Checkouts
              </Text>
              {closedRecords.length > 0 && (
                <View style={[styles.tabBadge, modalTab === 'revert' && styles.tabBadgeRevert]}>
                  <Text style={[styles.tabBadgeText, modalTab === 'revert' && styles.tabBadgeTextRevert]}>
                    {closedRecords.length}
                  </Text>
                </View>
              )}
            </TouchableOpacity>
          </View>

          {/* Select All bar */}
          {currentRecords.length > 0 && (
            <View style={styles.selectAllBar}>
              <TouchableOpacity onPress={toggleSelectAll} style={styles.selectAllBtn} activeOpacity={0.6}>
                <View style={[
                  styles.selectAllCheck,
                  selectedIds.size === currentRecords.length && (modalTab === 'revert' ? styles.selectAllCheckRevert : styles.selectAllCheckActive),
                ]}>
                  {selectedIds.size === currentRecords.length && <View style={styles.selectAllCheckInner} />}
                </View>
                <Text style={styles.selectAllText}>
                  {selectedIds.size === currentRecords.length ? 'Deselect All' : 'Select All'}
                </Text>
              </TouchableOpacity>
              <Text style={styles.selectedCountText}>{selectedIds.size} selected</Text>
            </View>
          )}

          {/* List */}
          {currentRecords.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>{modalTab === 'active' ? '✓' : '↩'}</Text>
              <Text style={styles.emptyTitle}>
                {modalTab === 'active' ? 'No Active Check-ins' : 'Nothing to Revert'}
              </Text>
              <Text style={styles.emptyDesc}>
                {modalTab === 'active'
                  ? 'All employees have been checked out for today.'
                  : 'No checked-out employees found for today.'}
              </Text>
              {modalTab === 'active' && closedRecords.length > 0 && (
                <TouchableOpacity style={styles.switchTabHint} onPress={() => switchTab('revert')} activeOpacity={0.7}>
                  <Text style={styles.switchTabHintText}>
                    {closedRecords.length} checked-out employee{closedRecords.length !== 1 ? 's' : ''} available to revert →
                  </Text>
                </TouchableOpacity>
              )}
            </View>
          ) : (
            <FlatList
              data={currentRecords}
              keyExtractor={item => item.employeeId}
              renderItem={({ item }) => <EmployeeRow item={item} isRevertTab={modalTab === 'revert'} />}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={styles.separator} />}
            />
          )}

          {/* Footer */}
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
                  : <Text style={styles.checkoutBtnText}>
                      Force Checkout{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
                    </Text>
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
                  : <Text style={styles.revertBtnText}>
                      Revert to Checked In{selectedIds.size > 0 ? ` (${selectedIds.size})` : ''}
                    </Text>
                }
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.cancelModalBtn}
              onPress={closeModal}
              disabled={submitting}
              activeOpacity={0.7}
            >
              <Text style={styles.cancelModalBtnText}>Close</Text>
            </TouchableOpacity>
          </View>

        </View>
      </Modal>

    </SafeAreaView>
  );
};

// ─────────────────────────────────────────────────────────────────────────────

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
  sectionBodyEditing: { borderColor: COLORS.primary, backgroundColor: COLORS.primary + '05' },

  editBtn:           { backgroundColor: COLORS.primary + '15', paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8 },
  editBtnText:       { color: COLORS.primary, fontSize: 12, fontWeight: '700' },
  saveBtnActive:     { backgroundColor: COLORS.primary },
  saveBtnTextActive: { color: '#fff' },
  cancelBtn:         { paddingHorizontal: 10, paddingVertical: 6 },
  cancelBtnText:     { color: '#64748B', fontSize: 12, fontWeight: '600' },

  timeGroup:    { flexDirection: 'row', gap: 16 },
  field:        { flex: 1 },
  fieldLabel:   { fontSize: 10, fontWeight: '700', color: '#94A3B8', textTransform: 'uppercase', marginBottom: 8 },
  timeInputRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 14, borderWidth: 1.5, borderColor: '#E2E8F0', paddingHorizontal: 8 },
  disabledInput:{ backgroundColor: '#F8FAFC', borderColor: '#F1F5F9' },
  timeInput:    { flex: 1, paddingVertical: 10, fontSize: 18, fontWeight: '800', color: '#0F172A', textAlign: 'center' },
  timeColon:    { fontSize: 18, fontWeight: '800', color: '#94A3B8', marginHorizontal: 2 },

  innerLabel:       { fontSize: 12, fontWeight: '600', color: '#475569', marginBottom: 12 },
  optionsGrid:      { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  optionBtn:        { paddingHorizontal: 16, paddingVertical: 8, borderRadius: 10, backgroundColor: '#F1F5F9', borderWidth: 1, borderColor: '#F1F5F9' },
  optionBtnActive:  { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  optionBtnText:    { fontSize: 13, fontWeight: '600', color: '#475569' },
  optionBtnTextActive: { color: '#fff' },

  // Attendance Management card
  actionCard:      { flexDirection: 'row', alignItems: 'flex-start', gap: 12, marginBottom: 14 },
  actionIconWrap:  { width: 40, height: 40, borderRadius: 12, backgroundColor: '#FFF7ED', alignItems: 'center', justifyContent: 'center' },
  actionIcon:      { fontSize: 18 },
  actionCardBody:  { flex: 1 },
  actionCardTitle: { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 3 },
  actionCardDesc:  { fontSize: 12, color: '#64748B', lineHeight: 17 },
  openModalBtn:         { backgroundColor: '#D97706', paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  openModalBtnDisabled: { opacity: 0.6 },
  openModalBtnText:     { color: '#fff', fontWeight: '700', fontSize: 14 },
  actionFootnote:  { fontSize: 11, color: '#94A3B8', marginTop: 10, lineHeight: 15, textAlign: 'center' },

  signOutBtn:     { backgroundColor: '#fff', paddingVertical: 16, borderRadius: 16, alignItems: 'center', borderWidth: 1, borderColor: '#EF4444' + '40', marginTop: 20 },
  signOutBtnText: { color: '#EF4444', fontWeight: '700', fontSize: 15 },

  // ── Modal ────────────────────────────────────────────────────────────────
  modalBackdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)' },
  modalSheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    maxHeight: '82%',
    paddingBottom: 24,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.12,
    shadowRadius: 16,
    elevation: 20,
  },
  handleBar: { width: 36, height: 4, borderRadius: 2, backgroundColor: '#CBD5E1', alignSelf: 'center', marginTop: 12, marginBottom: 4 },

  modalHeader:   { paddingHorizontal: 20, paddingTop: 12, paddingBottom: 16 },
  modalTitle:    { fontSize: 18, fontWeight: '800', color: '#0F172A' },
  modalSubtitle: { fontSize: 12, color: '#94A3B8', marginTop: 3 },

  // Tabs
  tabBar: { flexDirection: 'row', marginHorizontal: 20, marginBottom: 0, backgroundColor: '#F1F5F9', borderRadius: 14, padding: 4 },
  tab:    { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 8, borderRadius: 10, gap: 6 },
  tabActive:      { backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  tabRevertActive:{ backgroundColor: '#fff', shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4, elevation: 2 },
  tabText:            { fontSize: 12, fontWeight: '600', color: '#94A3B8' },
  tabTextActive:      { color: '#D97706' },
  tabTextRevertActive:{ color: '#2563EB' },
  tabBadge:           { borderRadius: 8, paddingHorizontal: 6, paddingVertical: 1, backgroundColor: '#E2E8F0' },
  tabBadgeActive:     { backgroundColor: '#FFF7ED' },
  tabBadgeRevert:     { backgroundColor: '#EFF6FF' },
  tabBadgeText:       { fontSize: 10, fontWeight: '800', color: '#94A3B8' },
  tabBadgeTextActive: { color: '#D97706' },
  tabBadgeTextRevert: { color: '#2563EB' },

  // Select All
  selectAllBar:     { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingVertical: 10, backgroundColor: '#F8FAFC', marginTop: 8, borderTopWidth: 1, borderTopColor: '#E2E8F0' },
  selectAllBtn:     { flexDirection: 'row', alignItems: 'center', gap: 8 },
  selectAllCheck:   { width: 20, height: 20, borderRadius: 6, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center' },
  selectAllCheckActive: { borderColor: '#D97706', backgroundColor: '#D97706' },
  selectAllCheckRevert: { borderColor: '#2563EB', backgroundColor: '#2563EB' },
  selectAllCheckInner:  { width: 10, height: 10, borderRadius: 3, backgroundColor: '#fff' },
  selectAllText:        { fontSize: 13, fontWeight: '600', color: '#475569' },
  selectedCountText:    { fontSize: 12, color: '#94A3B8', fontWeight: '600' },

  // Employee rows
  listContent: { paddingHorizontal: 16, paddingTop: 6, paddingBottom: 8 },
  separator:   { height: 1, backgroundColor: '#F8FAFC', marginLeft: 44 },

  empRow:             { flexDirection: 'row', alignItems: 'center', paddingVertical: 11, paddingHorizontal: 10, borderRadius: 14, gap: 10 },
  empRowSelected:     { backgroundColor: '#FFF7ED' },
  empRowSelectedRevert:{ backgroundColor: '#EFF6FF' },
  statusDot:          { width: 10, height: 10, borderRadius: 5, flexShrink: 0 },
  empInfo:            { flex: 1 },
  empName:            { fontSize: 14, fontWeight: '700', color: '#0F172A', marginBottom: 4 },
  empMeta:            { flexDirection: 'row', alignItems: 'center', gap: 7, flexWrap: 'wrap' },
  statusPill:         { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6 },
  statusPillText:     { fontSize: 11, fontWeight: '700' },
  closedPill:         { paddingHorizontal: 7, paddingVertical: 2, borderRadius: 6, backgroundColor: '#F1F5F9' },
  closedPillText:     { fontSize: 11, fontWeight: '600', color: '#64748B' },
  empTime:            { fontSize: 11, color: '#94A3B8', fontWeight: '500' },
  checkbox:           { width: 22, height: 22, borderRadius: 11, borderWidth: 2, borderColor: '#CBD5E1', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  checkboxSelected:   { borderColor: '#D97706', backgroundColor: '#D97706' },
  checkboxRevert:     { borderColor: '#2563EB', backgroundColor: '#2563EB' },
  checkboxInner:      { width: 10, height: 10, borderRadius: 5, backgroundColor: '#fff' },

  // Empty state
  emptyState:      { paddingVertical: 40, alignItems: 'center', paddingHorizontal: 32 },
  emptyIcon:       { fontSize: 36, marginBottom: 12 },
  emptyTitle:      { fontSize: 16, fontWeight: '800', color: '#0F172A', marginBottom: 6 },
  emptyDesc:       { fontSize: 13, color: '#94A3B8', textAlign: 'center', lineHeight: 18 },
  switchTabHint:   { marginTop: 16, paddingHorizontal: 16, paddingVertical: 10, backgroundColor: '#EFF6FF', borderRadius: 12 },
  switchTabHintText:{ fontSize: 13, fontWeight: '600', color: '#2563EB' },

  // Footer buttons
  modalFooter:  { paddingHorizontal: 20, paddingTop: 10, gap: 8 },
  checkoutBtn:  { backgroundColor: '#D97706', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  checkoutBtnText: { color: '#fff', fontWeight: '800', fontSize: 15 },
  revertBtn:    { backgroundColor: '#2563EB', paddingVertical: 15, borderRadius: 14, alignItems: 'center' },
  revertBtnText:{ color: '#fff', fontWeight: '800', fontSize: 15 },
  btnDisabled:  { opacity: 0.4 },
  cancelModalBtn:    { backgroundColor: '#F1F5F9', paddingVertical: 13, borderRadius: 14, alignItems: 'center' },
  cancelModalBtnText:{ color: '#475569', fontWeight: '700', fontSize: 14 },
});

export default AdminSettingsScreen;
