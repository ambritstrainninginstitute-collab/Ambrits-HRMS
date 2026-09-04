/**
 * EmployeeManagement — Admin screen
 * Lists all registered employees with search, avatar initials, role badge,
 * join date, and a remove action.
 * Admins can add new employees or admins via the + button (top right).
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet, Modal,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
  ScrollView, KeyboardAvoidingView, Platform, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { firestore } from '../../config/firebase';
import AttendanceService from '../../services/AttendanceService';
import { useAuth } from '../../context/AuthContext';
import { COLLECTIONS, ROLES, COLORS } from '../../utils/constants';
import { formatDate, getInitials, workStatusDot, getTodayKey, validatePassword } from '../../utils/helpers';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const STATUS_FILTERS = [
  { key: 'all',           label: 'All' },
  { key: 'working',       label: 'Working' },
  { key: 'on_break',      label: 'On Break' },
  { key: 'client_visit',  label: 'Client Visit' },
  { key: 'on_leave',      label: 'On Leave' },
  { key: 'overtime',      label: 'Overtime' },
  { key: 'offline',       label: 'Offline' },
  { key: 'present_today', label: 'Present Today' },
  { key: 'late_today',    label: 'Late Today' },
  { key: 'wfh',           label: 'WFH Access' },
];

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

// ── Role Selection Modal ──────────────────────────────────────────────
const RolePickerModal = ({ visible, onClose, onSelect }) => (
  <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
    <View style={styles.overlay}>
      <View style={styles.roleCard}>
        {/* Header */}
        <View style={styles.roleHeader}>
          <View style={styles.roleIconWrap}>
            <Text style={styles.roleIconText}>👤</Text>
          </View>
          <Text style={styles.roleTitle}>Add New Account</Text>
          <Text style={styles.roleSubtitle}>
            Select the role for the new account you want to create.
          </Text>
        </View>

        {/* Employee option */}
        <TouchableOpacity
          style={styles.roleOption}
          onPress={() => onSelect(ROLES.EMPLOYEE)}
          activeOpacity={0.8}
        >
          <View style={[styles.roleOptIcon, { backgroundColor: COLORS.primaryLight }]}>
            <Text style={styles.roleOptEmoji}>🧑‍💼</Text>
          </View>
          <View style={styles.roleOptInfo}>
            <Text style={styles.roleOptTitle}>Employee</Text>
            <Text style={styles.roleOptDesc}>Standard access — attendance tracking, leave requests, history</Text>
          </View>
          <Text style={styles.roleOptArrow}>›</Text>
        </TouchableOpacity>

        {/* Admin option */}
        <TouchableOpacity
          style={[styles.roleOption, { marginBottom: 0 }]}
          onPress={() => onSelect(ROLES.ADMIN)}
          activeOpacity={0.8}
        >
          <View style={[styles.roleOptIcon, { backgroundColor: '#F5F3FF' }]}>
            <Text style={styles.roleOptEmoji}>🛡️</Text>
          </View>
          <View style={styles.roleOptInfo}>
            <Text style={styles.roleOptTitle}>Administrator</Text>
            <Text style={styles.roleOptDesc}>Full access — manage employees, reports, settings, and approvals</Text>
          </View>
          <Text style={styles.roleOptArrow}>›</Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.roleCancelBtn} onPress={onClose} activeOpacity={0.7}>
          <Text style={styles.roleCancelTxt}>Cancel</Text>
        </TouchableOpacity>
      </View>
    </View>
  </Modal>
);

// ── Schedule constants (reused in registration modal) ────────────────────────
const SCHED_GRACE_OPTIONS    = [0, 5, 10, 15, 20, 30];
const SCHED_MIN_WORK_OPTIONS = [4, 5, 6, 7, 8, 9, 10];
const padH = (n) => String(parseInt(n, 10) || 0).padStart(2, '0');

// ── Registration Form Modal ───────────────────────────────────────────
const RegistrationModal = ({ visible, role, onClose, onSuccess }) => {
  const { adminCreateUser } = useAuth();

  const [name, setName]           = useState('');
  const [email, setEmail]         = useState('');
  const [password, setPassword]   = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [phone, setPhone]         = useState('');
  const [jobTitle, setJobTitle]   = useState('');
  const [department, setDept]     = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm]   = useState(false);
  const [loading, setLoading]     = useState(false);

  // Work schedule (employee only — admins always use global settings)
  const [useCustomSched, setUseCustomSched]   = useState(false);
  const [schStartHour,   setSchStartHour]     = useState('9');
  const [schStartMin,    setSchStartMin]      = useState('0');
  const [schStartAmPm,   setSchStartAmPm]     = useState('AM');
  const [schEndHour,     setSchEndHour]       = useState('6');
  const [schEndMin,      setSchEndMin]        = useState('0');
  const [schEndAmPm,     setSchEndAmPm]       = useState('PM');
  const [schGrace,       setSchGrace]         = useState(15);
  const [schMinHours,    setSchMinHours]      = useState(8);
  const [allowWFH,       setAllowWFH]         = useState(false);

  const isAdmin = role === ROLES.ADMIN;

  const reset = () => {
    setName(''); setEmail(''); setPassword(''); setConfirmPw('');
    setPhone(''); setJobTitle(''); setDept('');
    setShowPassword(false); setShowConfirm(false);
    setUseCustomSched(false);
    setSchStartHour('9'); setSchStartMin('0'); setSchStartAmPm('AM');
    setSchEndHour('6'); setSchEndMin('0'); setSchEndAmPm('PM');
    setSchGrace(15); setSchMinHours(8);
    setAllowWFH(false);
  };

  const handleClose = () => { reset(); onClose(); };

  const handleSubmit = async () => {
    if (!name.trim() || !email.trim() || !password) {
      Alert.alert('Missing Fields', 'Name, email and password are required.');
      return;
    }
    
    // Validate password strength
    const pwValidation = validatePassword(password);
    if (!pwValidation.valid) {
      Alert.alert('Weak Password', pwValidation.message);
      return;
    }
    
    if (password !== confirmPw) {
      Alert.alert('Password Mismatch', 'Passwords do not match.');
      return;
    }

    // Validate custom schedule if enabled
    let workSchedule = { useCustomSchedule: false };
    if (!isAdmin && useCustomSched) {
      const shVal = parseInt(schStartHour, 10);
      const sm = parseInt(schStartMin,  10);
      const ehVal = parseInt(schEndHour,   10);
      const em = parseInt(schEndMin,    10);
      
      if (isNaN(shVal) || shVal < 1 || shVal > 12) { Alert.alert('Invalid Schedule', 'Start hour must be 1–12.'); return; }
      if (isNaN(sm) || sm < 0 || sm > 59) { Alert.alert('Invalid Schedule', 'Start minute must be 0–59.'); return; }
      if (isNaN(ehVal) || ehVal < 1 || ehVal > 12) { Alert.alert('Invalid Schedule', 'End hour must be 1–12.'); return; }
      if (isNaN(em) || em < 0 || em > 59) { Alert.alert('Invalid Schedule', 'End minute must be 0–59.'); return; }
      
      let sh = shVal;
      if (schStartAmPm === 'PM' && shVal < 12) sh += 12;
      if (schStartAmPm === 'AM' && shVal === 12) sh = 0;

      let eh = ehVal;
      if (schEndAmPm === 'PM' && ehVal < 12) eh += 12;
      if (schEndAmPm === 'AM' && ehVal === 12) eh = 0;
      
      if (sh * 60 + sm >= eh * 60 + em)   { Alert.alert('Invalid Schedule', 'Start time must be before end time.'); return; }

      const defaultWeekly = {};
      ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].forEach(d => {
        defaultWeekly[d] = {
          startHour: sh, startMinute: sm,
          endHour: eh, endMinute: em,
          isOff: d === 'sunday',
        };
      });

      workSchedule = {
        useCustomSchedule: true,
        startHour: sh, startMinute: sm,
        endHour: eh,   endMinute: em,
        lateGraceMinutes: schGrace,
        minWorkHours: schMinHours,
        salaryDay: 10,
        weeklySchedule: defaultWeekly,
      };
    }

    setLoading(true);
    try {
      await adminCreateUser({ name, email, password, phone, jobTitle, department, role, workSchedule, allowWFH });
      reset();
      onSuccess(role);
    } catch (err) {
      console.error(err);
      Alert.alert('Registration Failed', getSafeErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const roleLabel = isAdmin ? 'Administrator' : 'Employee';
  const roleColor = isAdmin ? COLORS.secondary : COLORS.primary;
  const roleLight = isAdmin ? '#F5F3FF' : COLORS.primaryLight;
  const roleEmoji = isAdmin ? '🛡️' : '🧑‍💼';

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={handleClose}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={styles.overlay}>
          <View style={styles.formSheet}>
            {/* Form Header */}
            <View style={styles.formHeader}>
              <View style={[styles.formRoleBadge, { backgroundColor: roleLight }]}>
                <Text style={styles.formRoleEmoji}>{roleEmoji}</Text>
                <Text style={[styles.formRoleLabel, { color: roleColor }]}>New {roleLabel}</Text>
              </View>
              <TouchableOpacity onPress={handleClose} style={styles.formCloseBtn} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <Text style={styles.formCloseTxt}>✕</Text>
              </TouchableOpacity>
            </View>

            <Text style={styles.formTitle}>Create {roleLabel} Account</Text>
            <Text style={styles.formSubtitle}>
              {isAdmin
                ? 'This account will have full administrative privileges.'
                : 'This account will have standard employee access.'}
            </Text>

            <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
              {/* Required fields */}
              <View style={styles.sectionLabel}>
                <Text style={styles.sectionLabelTxt}>REQUIRED</Text>
              </View>

              <Text style={styles.fieldLabel}>Full Name</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="John Doe"
                placeholderTextColor={COLORS.textMuted}
                value={name}
                onChangeText={setName}
              />

              <Text style={styles.fieldLabel}>Email Address</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="john@company.com"
                placeholderTextColor={COLORS.textMuted}
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
              />

              <Text style={styles.fieldLabel}>Password</Text>
              <View style={styles.fieldContainer}>
                <TextInput
                  style={styles.fieldInputFlex}
                  placeholder="Min. 6 characters"
                  placeholderTextColor={COLORS.textMuted}
                  value={password}
                  onChangeText={setPassword}
                  secureTextEntry={!showPassword}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowPassword(!showPassword)}
                >
                  <Text style={styles.eyeTxt}>{showPassword ? '👁️' : '🔒'}</Text>
                </TouchableOpacity>
              </View>

              <Text style={styles.fieldLabel}>Confirm Password</Text>
              <View style={styles.fieldContainer}>
                <TextInput
                  style={styles.fieldInputFlex}
                  placeholder="Re-enter password"
                  placeholderTextColor={COLORS.textMuted}
                  value={confirmPw}
                  onChangeText={setConfirmPw}
                  secureTextEntry={!showConfirm}
                />
                <TouchableOpacity
                  style={styles.eyeBtn}
                  onPress={() => setShowConfirm(!showConfirm)}
                >
                  <Text style={styles.eyeTxt}>{showConfirm ? '👁️' : '🔒'}</Text>
                </TouchableOpacity>
              </View>

              {/* Optional fields */}
              <View style={[styles.sectionLabel, { marginTop: 8 }]}>
                <Text style={styles.sectionLabelTxt}>OPTIONAL</Text>
              </View>

              <Text style={styles.fieldLabel}>Job Title</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. Software Engineer"
                placeholderTextColor={COLORS.textMuted}
                value={jobTitle}
                onChangeText={setJobTitle}
              />

              <Text style={styles.fieldLabel}>Department</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="e.g. Engineering"
                placeholderTextColor={COLORS.textMuted}
                value={department}
                onChangeText={setDept}
              />

              <Text style={styles.fieldLabel}>Phone Number</Text>
              <TextInput
                style={styles.fieldInput}
                placeholder="+1 234 567 8900"
                placeholderTextColor={COLORS.textMuted}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
              />

              {/* Work Schedule — only shown when creating an Employee account */}
              {!isAdmin && (
                <>
                  <View style={[styles.sectionLabel, { marginTop: 8 }]}>
                    <Text style={styles.sectionLabelTxt}>WFH ACCESS</Text>
                  </View>

                  <TouchableOpacity
                    style={regSchedStyles.toggleRow}
                    onPress={() => setAllowWFH(v => !v)}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={regSchedStyles.toggleLabel}>Allow Work From Home (WFH)</Text>
                      <Text style={regSchedStyles.toggleSub}>
                        {allowWFH
                          ? 'Employee can check-in remotely'
                          : 'Requires office beacon range'}
                      </Text>
                    </View>
                    <View style={[regSchedStyles.pill, allowWFH && regSchedStyles.pillOn]}>
                      <View style={[regSchedStyles.thumb, allowWFH && regSchedStyles.thumbOn]} />
                    </View>
                  </TouchableOpacity>

                  <View style={[styles.sectionLabel, { marginTop: 8 }]}>
                    <Text style={styles.sectionLabelTxt}>WORK SCHEDULE</Text>
                  </View>

                  <TouchableOpacity
                    style={regSchedStyles.toggleRow}
                    onPress={() => setUseCustomSched(v => !v)}
                    activeOpacity={0.8}
                  >
                    <View style={{ flex: 1 }}>
                      <Text style={regSchedStyles.toggleLabel}>Custom Schedule</Text>
                      <Text style={regSchedStyles.toggleSub}>
                        {useCustomSched
                          ? 'Enter custom shift times below'
                          : 'Will use the global office hours'}
                      </Text>
                    </View>
                    <View style={[regSchedStyles.pill, useCustomSched && regSchedStyles.pillOn]}>
                      <View style={[regSchedStyles.thumb, useCustomSched && regSchedStyles.thumbOn]} />
                    </View>
                  </TouchableOpacity>

                  {useCustomSched && (
                    <>
                      {/* Start time */}
                      <Text style={regSchedStyles.timeLabel}>Shift Start Time</Text>
                      <View style={regSchedStyles.timeRow}>
                        <View style={regSchedStyles.timeField}>
                          <Text style={regSchedStyles.timeFieldLbl}>Hour (1–12)</Text>
                          <TextInput
                            style={regSchedStyles.timeInput}
                            value={schStartHour}
                            onChangeText={setSchStartHour}
                            keyboardType="number-pad"
                            maxLength={2}
                            placeholder="9"
                            placeholderTextColor={COLORS.textMuted}
                          />
                        </View>
                        <Text style={regSchedStyles.timeSep}>:</Text>
                        <View style={regSchedStyles.timeField}>
                          <Text style={regSchedStyles.timeFieldLbl}>Min (0–59)</Text>
                          <TextInput
                            style={regSchedStyles.timeInput}
                            value={schStartMin}
                            onChangeText={setSchStartMin}
                            keyboardType="number-pad"
                            maxLength={2}
                            placeholder="0"
                            placeholderTextColor={COLORS.textMuted}
                          />
                        </View>
                        
                        <TouchableOpacity
                          style={[
                            regSchedStyles.timeInput,
                            { justifyContent: 'center', paddingHorizontal: 10, minWidth: 54, height: 48, borderColor: COLORS.primary, backgroundColor: schStartAmPm === 'AM' ? '#E0F2FE' : '#FEE2E2' }
                          ]}
                          onPress={() => setSchStartAmPm(v => v === 'AM' ? 'PM' : 'AM')}
                        >
                          <Text style={{ fontSize: 14, fontWeight: '800', color: schStartAmPm === 'AM' ? '#0369A1' : '#B91C1C', textAlign: 'center' }}>
                            {schStartAmPm}
                          </Text>
                        </TouchableOpacity>

                        <Text style={regSchedStyles.timePreview}>
                          {`${padH(schStartHour)}:${padH(schStartMin)} ${schStartAmPm}`}
                        </Text>
                      </View>

                      {/* End time */}
                      <Text style={regSchedStyles.timeLabel}>Shift End Time</Text>
                      <View style={regSchedStyles.timeRow}>
                        <View style={regSchedStyles.timeField}>
                          <Text style={regSchedStyles.timeFieldLbl}>Hour (1–12)</Text>
                          <TextInput
                            style={regSchedStyles.timeInput}
                            value={schEndHour}
                            onChangeText={setSchEndHour}
                            keyboardType="number-pad"
                            maxLength={2}
                            placeholder="6"
                            placeholderTextColor={COLORS.textMuted}
                          />
                        </View>
                        <Text style={regSchedStyles.timeSep}>:</Text>
                        <View style={regSchedStyles.timeField}>
                          <Text style={regSchedStyles.timeFieldLbl}>Min (0–59)</Text>
                          <TextInput
                            style={regSchedStyles.timeInput}
                            value={schEndMin}
                            onChangeText={setSchEndMin}
                            keyboardType="number-pad"
                            maxLength={2}
                            placeholder="0"
                            placeholderTextColor={COLORS.textMuted}
                          />
                        </View>

                        <TouchableOpacity
                          style={[
                            regSchedStyles.timeInput,
                            { justifyContent: 'center', paddingHorizontal: 10, minWidth: 54, height: 48, borderColor: COLORS.primary, backgroundColor: schEndAmPm === 'AM' ? '#E0F2FE' : '#FEE2E2' }
                          ]}
                          onPress={() => setSchEndAmPm(v => v === 'AM' ? 'PM' : 'AM')}
                        >
                          <Text style={{ fontSize: 14, fontWeight: '800', color: schEndAmPm === 'AM' ? '#0369A1' : '#B91C1C', textAlign: 'center' }}>
                            {schEndAmPm}
                          </Text>
                        </TouchableOpacity>

                        <Text style={regSchedStyles.timePreview}>
                          {`${padH(schEndHour)}:${padH(schEndMin)} ${schEndAmPm}`}
                        </Text>
                      </View>

                      {/* Grace period */}
                      <Text style={regSchedStyles.timeLabel}>Late Grace Period</Text>
                      <View style={regSchedStyles.chipRow}>
                        {SCHED_GRACE_OPTIONS.map(g => (
                          <TouchableOpacity
                            key={g}
                            style={[regSchedStyles.chip, schGrace === g && regSchedStyles.chipActive]}
                            onPress={() => setSchGrace(g)}
                          >
                            <Text style={[regSchedStyles.chipTxt, schGrace === g && regSchedStyles.chipTxtActive]}>
                              {g === 0 ? 'None' : `${g}m`}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>

                      {/* Min work hours */}
                      <Text style={regSchedStyles.timeLabel}>Minimum Work Hours</Text>
                      <View style={regSchedStyles.chipRow}>
                        {SCHED_MIN_WORK_OPTIONS.map(h => (
                          <TouchableOpacity
                            key={h}
                            style={[regSchedStyles.chip, schMinHours === h && regSchedStyles.chipActive]}
                            onPress={() => setSchMinHours(h)}
                          >
                            <Text style={[regSchedStyles.chipTxt, schMinHours === h && regSchedStyles.chipTxtActive]}>
                              {h}h
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </>
                  )}
                </>
              )}

              {/* Submit */}
              <TouchableOpacity
                style={[styles.submitBtn, { backgroundColor: roleColor }, loading && styles.btnDisabled]}
                onPress={handleSubmit}
                disabled={loading}
                activeOpacity={0.85}
              >
                {loading
                  ? <ActivityIndicator color={COLORS.white} />
                  : <Text style={styles.submitBtnTxt}>Create {roleLabel} Account</Text>
                }
              </TouchableOpacity>

              <TouchableOpacity style={styles.cancelBtn} onPress={handleClose} activeOpacity={0.7}>
                <Text style={styles.cancelBtnTxt}>Cancel</Text>
              </TouchableOpacity>

              <View style={{ height: 40 }} />
            </ScrollView>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

// ── Main Screen ───────────────────────────────────────────────────────
const EmployeeManagement = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const [employees, setEmployees]             = useState(() => AttendanceService._employeesCache || []);
  const [search, setSearch]                   = useState('');
  const [loading, setLoading]                 = useState(() => (AttendanceService._employeesCache?.length > 0 ? false : true));
  const [statusFilter, setStatusFilter]       = useState(route.params?.initialFilter ?? 'all');
  const [selectedDepts, setSelectedDepts]     = useState(['All']);
  const [todayAttendance, setTodayAttendance] = useState(() => {
    const cached = AttendanceService.getCachedRecords(getTodayKey()) || [];
    const map = {};
    cached.forEach(r => {
      if (r.userId) map[r.userId] = r;
      if (r.id) map[r.id] = r;
      if (r.employeeId) map[r.employeeId] = r;
      if (r.hikvisionId) map[String(r.hikvisionId)] = r;
    });
    return map;
  });
  const [deptPickerOpen, setDeptPickerOpen]   = useState(false);

  // Add-user flow
  const [rolePickerVisible, setRolePickerVisible]   = useState(false);
  const [regVisible, setRegVisible]                 = useState(false);
  const [selectedRole, setSelectedRole]             = useState(null);

  const availableDepts = useMemo(() => {
    const depts = new Set(['All']);
    employees.forEach(emp => { if (emp.department) depts.add(emp.department); });
    return Array.from(depts).sort();
  }, [employees]);

  const statsSummary = useMemo(() => {
    const total   = employees.length;
    let working = 0;
    let breaks = 0;
    let offline = 0;

    employees.forEach(e => {
      const todayRec = todayAttendance[e.id];
      if (!todayRec) {
        offline++;
      } else if (todayRec.checkOutTime) {
        offline++;
      } else if (todayRec.workStatus === 'on_break' || todayRec.workStatus === 'break') {
        breaks++;
      } else {
        working++;
      }
    });

    return { total, working, breaks, offline };
  }, [employees, todayAttendance]);

  useEffect(() => {
    if (route.params?.initialFilter !== undefined) {
      setStatusFilter(route.params.initialFilter);
    }
  }, [route.params?.initialFilter]);

  useEffect(() => {
    const unsub = firestore()
      .collection(COLLECTIONS.USERS)
      .onSnapshot((snap) => {
        const list = (snap?.docs ?? [])
          .map(d => ({ id: d.id, ...d.data() }))
          .filter(u => u.role !== 'admin' && u.name !== 'Seed Admin')
          .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
        AttendanceService._employeesCache = list;
        setEmployees(list);
        setLoading(false);
      }, (err) => {
        console.error('[EmployeeMgmt]', err);
        setLoading(false);
      });
    return () => unsub();
  }, []);

  useEffect(() => {
    const unsub = AttendanceService.subscribeToDate(getTodayKey(), (records) => {
      const map = {};
      records.forEach(r => {
        if (r.userId) map[r.userId] = r;
        if (r.id) map[r.id] = r;
        if (r.employeeId) map[r.employeeId] = r;
        if (r.hikvisionId) map[String(r.hikvisionId)] = r;
      });
      setTodayAttendance(map);
    });
    return () => unsub();
  }, []);

  const getEmpTodayRec = (emp) => {
    if (!emp) return null;
    return todayAttendance[emp.id] || (emp.employeeId && todayAttendance[emp.employeeId]) || (emp.hikvisionId && todayAttendance[emp.hikvisionId]) || null;
  };

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    let list = q
      ? employees.filter(e =>
          e.name?.toLowerCase().includes(q) ||
          e.employeeId?.toLowerCase().includes(q) ||
          e.email?.toLowerCase().includes(q)
        )
      : employees;

    if (statusFilter === 'present_today') {
      list = list.filter(e => {
        const tr = getEmpTodayRec(e);
        return tr && (tr.status === 'present' || tr.status === 'late');
      });
    } else if (statusFilter === 'late_today') {
      list = list.filter(e => {
        const tr = getEmpTodayRec(e);
        return tr && tr.status === 'late';
      });
    } else if (statusFilter === 'wfh') {
      list = list.filter(e => e.allowWFH === true);
    } else if (statusFilter === 'working') {
      list = list.filter(e => {
        const tr = getEmpTodayRec(e);
        return tr && !tr.checkOutTime && tr.workStatus !== 'on_break' && tr.workStatus !== 'break';
      });
    } else if (statusFilter === 'on_break') {
      list = list.filter(e => {
        const tr = getEmpTodayRec(e);
        return tr && !tr.checkOutTime && (tr.workStatus === 'on_break' || tr.workStatus === 'break');
      });
    } else if (statusFilter === 'offline') {
      list = list.filter(e => {
        const tr = getEmpTodayRec(e);
        return !tr || !!tr.checkOutTime;
      });
    } else if (statusFilter !== 'all') {
      list = list.filter(e => (e.currentStatus ?? 'offline') === statusFilter);
    }

    if (selectedDepts.length > 0 && !selectedDepts.includes('All')) {
      list = list.filter(e => e.department && selectedDepts.includes(e.department));
    }

    return list;
  }, [search, employees, statusFilter, todayAttendance, selectedDepts]);

  const confirmRemove = (employee) => {
    Alert.alert(
      'Remove Employee',
      `Remove ${employee.name ?? 'this employee'} from the system? Their attendance records will be retained.`,
      [
        { text: 'Cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            try {
              await firestore().collection(COLLECTIONS.USERS).doc(employee.id).delete();
            } catch (err) {
              console.error(err);
              Alert.alert('Error', getSafeErrorMessage(err));
            }
          },
        },
      ],
    );
  };

  const handleRoleSelected = (role) => {
    setSelectedRole(role);
    setRolePickerVisible(false);
    setTimeout(() => setRegVisible(true), 300); // slight delay for smooth transition
  };

  const handleRegistrationSuccess = (role) => {
    setRegVisible(false);
    const label = role === ROLES.ADMIN ? 'Administrator' : 'Employee';
    Alert.alert(
      'Account Created',
      `The new ${label} account has been created successfully. They can now sign in with their credentials.`,
      [{ text: 'OK' }]
    );
  };

  const renderEmployee = ({ item }) => {
    const initials  = getInitials(item.name ?? '');
    const bgColor   = avatarColor(item.name ?? '');
    const joinDate  = item.createdAt
      ? formatDate(item.createdAt.toDate?.().toISOString().slice(0, 10) ?? '')
      : null;
    const todayRec = todayAttendance[item.id];
    let displayStatus = 'offline';
    if (todayRec && !todayRec.checkOutTime) {
      if (todayRec.workStatus === 'on_break' || todayRec.workStatus === 'break') {
        displayStatus = 'on_break';
      } else {
        displayStatus = 'working';
      }
    }
    const statusDot = workStatusDot(displayStatus);

    return (
      <TouchableOpacity
        style={styles.card}
        onPress={() => navigation.navigate('EmployeeDetail', {
          employeeId:   item.id,
          employeeName: item.name,
          employeeData: item,
        })}
        activeOpacity={0.8}
      >
        <View style={[styles.avatar, { backgroundColor: bgColor + '22' }]}>
          <Text style={[styles.avatarText, { color: bgColor }]}>{initials}</Text>
        </View>
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.statusDot}>{statusDot}</Text>
            <Text style={styles.name} numberOfLines={1}>{item.name ?? '—'}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleTxt}>{item.role ?? 'Employee'}</Text>
            </View>
            {item.allowWFH === true && (
              <View style={[styles.roleBadge, { backgroundColor: '#CCFBF1', marginLeft: 6 }]}>
                <Text style={[styles.roleTxt, { color: '#0F766E' }]}>🏡 WFH</Text>
              </View>
            )}
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            ID: {item.employeeId ?? '—'}  ·  {item.email ?? '—'}
          </Text>
          {joinDate ? <Text style={styles.joined}>Joined {joinDate}</Text> : null}
        </View>
        <TouchableOpacity
          onPress={() => confirmRemove(item)}
          style={styles.removeBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Text style={styles.removeTxt}>✕</Text>
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  const DeptPickerModal = () => (
    <Modal visible={deptPickerOpen} transparent animationType="slide" onRequestClose={() => setDeptPickerOpen(false)}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={() => setDeptPickerOpen(false)}>
        <View style={styles.pickerSheet}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>Filter by Department</Text>
            <TouchableOpacity onPress={() => setDeptPickerOpen(false)}>
              <Text style={styles.closeTxt}>Done</Text>
            </TouchableOpacity>
          </View>
          <FlatList
            data={availableDepts.map(d => ({ key: d, label: d }))}
            keyExtractor={item => item.key}
            renderItem={({ item }) => {
              const isActive = selectedDepts.includes(item.key);
              return (
                <TouchableOpacity
                  style={[styles.pickerItem, isActive && styles.pickerItemActive]}
                  onPress={() => {
                    setSelectedDepts([item.key]);
                    setDeptPickerOpen(false);
                  }}
                >
                  <Text style={[styles.pickerItemTxt, isActive && styles.pickerItemTxtActive]}>{item.label}</Text>
                  {isActive && <Text style={styles.checkIcon}>✓</Text>}
                </TouchableOpacity>
              );
            }}
          />
        </View>
      </TouchableOpacity>
    </Modal>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Employees</Text>
          <Text style={styles.headerSubtitle}>Manage your organization's workforce</Text>
        </View>
        {/* + Add button */}
        <TouchableOpacity
          style={styles.addBtn}
          onPress={() => setRolePickerVisible(true)}
          activeOpacity={0.8}
        >
          <Text style={styles.addBtnTxt}>+</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.summaryRow}>
        {[
          { label: 'Total',  val: statsSummary.total,   color: COLORS.primary,   bg: COLORS.primaryLight },
          { label: 'Active', val: statsSummary.working, color: COLORS.success,   bg: COLORS.successLight },
          { label: 'Break',  val: statsSummary.breaks,  color: COLORS.warning,   bg: COLORS.warningLight },
          { label: 'Off',    val: statsSummary.offline, color: COLORS.textMuted, bg: COLORS.background },
        ].map(s => (
          <View key={s.label} style={[styles.summaryCard, { backgroundColor: s.bg }]}>
            <Text style={[styles.summaryVal, { color: s.color }]}>{s.val}</Text>
            <Text style={[styles.summaryLbl, { color: s.color }]}>{s.label}</Text>
          </View>
        ))}
      </View>

      <View style={styles.searchWrap}>
        <Text style={styles.searchIcon}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, ID or email…"
          placeholderTextColor={COLORS.textMuted}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
          returnKeyType="search"
        />
      </View>

      <View style={styles.filterBarWrap}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterBarContent}>
          {STATUS_FILTERS.map(opt => {
            const isActive = statusFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setStatusFilter(opt.key)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterPillTxt, isActive && styles.filterPillTxtActive]}>{opt.label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.deptRow}>
        <TouchableOpacity style={styles.deptBtn} onPress={() => setDeptPickerOpen(true)}>
          <Text style={styles.deptLbl}>Filter by Department</Text>
          <View style={styles.deptValRow}>
            <Text style={styles.deptVal} numberOfLines={1}>{selectedDepts.join(', ')}</Text>
            <Text style={styles.deptIcon}>▼</Text>
          </View>
        </TouchableOpacity>
      </View>

      <DeptPickerModal />

      {loading ? (
        <View style={styles.loaderWrap}>
          <ActivityIndicator color={COLORS.primary} size="large" />
          <Text style={styles.loaderTxt}>Loading employees…</Text>
        </View>
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id ?? Math.random().toString()}
          renderItem={renderEmployee}
          contentContainerStyle={styles.listContent}
          refreshControl={
            <RefreshControl 
              refreshing={loading} 
              onRefresh={() => {
                // The onSnapshot already handles updates, but we can simulate a refresh feedback
                setLoading(true);
                setTimeout(() => setLoading(false), 800);
              }} 
              colors={[COLORS.primary]} 
            />
          }
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyText}>No employees found.</Text>
            </View>
          }
        />
      )}

      {/* Role Picker */}
      <RolePickerModal
        visible={rolePickerVisible}
        onClose={() => setRolePickerVisible(false)}
        onSelect={handleRoleSelected}
      />

      {/* Registration Form */}
      <RegistrationModal
        visible={regVisible}
        role={selectedRole}
        onClose={() => setRegVisible(false)}
        onSuccess={handleRegistrationSuccess}
      />
    </View>
  );
};

const styles = StyleSheet.create({
  flex: { flex: 1 },
  container: { flex: 1, backgroundColor: COLORS.background },

  // ── Header ──
  header: {
    paddingHorizontal: 20,
    paddingVertical: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  headerSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  addBtn: {
    width: 42, height: 42, borderRadius: 21,
    backgroundColor: COLORS.primary,
    justifyContent: 'center', alignItems: 'center',
    elevation: 4,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  addBtnTxt: { color: COLORS.white, fontSize: 26, fontWeight: '400', lineHeight: 30, marginTop: -2 },

  // ── Summary ──
  summaryRow: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 12, gap: 8 },
  summaryCard: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  summaryVal: { fontSize: 16, fontWeight: '800' },
  summaryLbl: { fontSize: 9, fontWeight: '700', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.3 },

  // ── Search ──
  searchWrap: {
    marginHorizontal: 16, marginBottom: 12, backgroundColor: COLORS.card,
    borderRadius: 14, borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', height: 50,
  },
  searchIcon: { fontSize: 15, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },

  // ── Status Pills ──
  filterBarWrap: { marginBottom: 8 },
  filterBarContent: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  filterPill: {
    paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
    backgroundColor: COLORS.card, borderWidth: 1.5, borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterPillTxt: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  filterPillTxtActive: { color: COLORS.white },

  // ── Dept Dropdown ──
  deptRow: { paddingHorizontal: 16, marginBottom: 12 },
  deptBtn: {
    backgroundColor: COLORS.card, borderRadius: 12, borderWidth: 1,
    borderColor: COLORS.border, paddingHorizontal: 14, paddingVertical: 10,
  },
  deptLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', fontWeight: '700', marginBottom: 2 },
  deptValRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deptVal: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  deptIcon: { fontSize: 10, color: COLORS.textMuted },

  // ── Dept picker modal ──
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.45)', justifyContent: 'flex-end' },
  pickerSheet: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '70%', paddingBottom: 40 },
  pickerHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  pickerTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text },
  closeTxt: { color: COLORS.primary, fontWeight: '700', fontSize: 15 },
  pickerItem: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: 20, borderBottomWidth: 0.5, borderBottomColor: COLORS.border },
  pickerItemActive: { backgroundColor: COLORS.primaryLight + '44' },
  pickerItemTxt: { fontSize: 15, color: COLORS.text },
  pickerItemTxtActive: { color: COLORS.primary, fontWeight: '700' },
  checkIcon: { color: COLORS.primary, fontSize: 18 },

  // ── List ──
  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  loaderTxt: { marginTop: 12, fontSize: 14, color: COLORS.textSecondary },
  listContent: { paddingHorizontal: 16, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card, borderRadius: 16, padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center', elevation: 2, shadowColor: '#000',
    shadowOpacity: 0.05, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  avatar: { width: 48, height: 48, borderRadius: 24, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  avatarText: { fontSize: 18, fontWeight: '800' },
  info: { flex: 1, marginRight: 10 },
  nameRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 3 },
  statusDot: { fontSize: 11 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.text, flex: 1 },
  roleBadge: { backgroundColor: COLORS.primaryLight, borderRadius: 10, paddingHorizontal: 8, paddingVertical: 3 },
  roleTxt: { fontSize: 10, fontWeight: '700', color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.3 },
  meta: { fontSize: 12, color: COLORS.textSecondary },
  joined: { fontSize: 11, color: COLORS.textMuted, marginTop: 3 },
  removeBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: '#FEE2E2', justifyContent: 'center', alignItems: 'center' },
  removeTxt: { fontSize: 12, color: '#DC2626', fontWeight: '800' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 40, marginBottom: 12 },
  emptyText: { color: COLORS.textSecondary, fontSize: 15, textAlign: 'center' },

  // ── Shared overlay ──
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.55)', justifyContent: 'center', alignItems: 'center', padding: 20 },

  // ── Role picker modal ──
  roleCard: {
    backgroundColor: COLORS.card, borderRadius: 24, padding: 24,
    width: '100%', maxWidth: 420,
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  roleHeader: { alignItems: 'center', marginBottom: 24 },
  roleIconWrap: {
    width: 60, height: 60, borderRadius: 30,
    backgroundColor: COLORS.primaryLight,
    justifyContent: 'center', alignItems: 'center', marginBottom: 12,
  },
  roleIconText: { fontSize: 28 },
  roleTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 6 },
  roleSubtitle: { fontSize: 14, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 20 },
  roleOption: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.background, borderRadius: 16,
    padding: 16, marginBottom: 12,
    borderWidth: 1.5, borderColor: COLORS.border,
  },
  roleOptIcon: { width: 48, height: 48, borderRadius: 14, justifyContent: 'center', alignItems: 'center', marginRight: 14 },
  roleOptEmoji: { fontSize: 24 },
  roleOptInfo: { flex: 1 },
  roleOptTitle: { fontSize: 16, fontWeight: '700', color: COLORS.text, marginBottom: 3 },
  roleOptDesc: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 16 },
  roleOptArrow: { fontSize: 22, color: COLORS.textMuted, fontWeight: '300' },
  roleCancelBtn: { marginTop: 8, alignItems: 'center', paddingVertical: 10 },
  roleCancelTxt: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '600' },

  // ── Registration form modal ──
  formSheet: {
    backgroundColor: COLORS.card,
    borderRadius: 24,
    padding: 24,
    width: '100%',
    maxWidth: 460,
    maxHeight: '92%',
    shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 20,
    shadowOffset: { width: 0, height: 8 }, elevation: 10,
  },
  formHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 },
  formRoleBadge: { flexDirection: 'row', alignItems: 'center', borderRadius: 20, paddingHorizontal: 12, paddingVertical: 6, gap: 6 },
  formRoleEmoji: { fontSize: 16 },
  formRoleLabel: { fontSize: 13, fontWeight: '700' },
  formCloseBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.background, justifyContent: 'center', alignItems: 'center' },
  formCloseTxt: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '700' },
  formTitle: { fontSize: 20, fontWeight: '800', color: COLORS.text, marginBottom: 4 },
  formSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginBottom: 20, lineHeight: 18 },
  sectionLabel: { marginBottom: 12 },
  sectionLabelTxt: { fontSize: 10, fontWeight: '800', color: COLORS.textMuted, letterSpacing: 1.2 },
  fieldLabel: { fontSize: 13, fontWeight: '600', color: COLORS.text, marginBottom: 6 },
  fieldInput: {
    borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 12,
    paddingHorizontal: 14, fontSize: 15,
    color: COLORS.text, marginBottom: 16, backgroundColor: COLORS.background,
    height: 52,
  },
  fieldContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    marginBottom: 16,
    backgroundColor: COLORS.background,
    overflow: 'hidden',
    height: 52,
  },
  fieldInputFlex: {
    flex: 1,
    paddingHorizontal: 14,
    fontSize: 15,
    color: COLORS.text,
  },
  eyeBtn: {
    paddingHorizontal: 16,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  eyeTxt: {
    fontSize: 18,
  },
  submitBtn: {
    borderRadius: 12, paddingVertical: 15,
    alignItems: 'center', marginTop: 8,
  },
  btnDisabled: { opacity: 0.6 },
  submitBtnTxt: { color: COLORS.white, fontSize: 16, fontWeight: '700' },
  cancelBtn: { alignItems: 'center', paddingVertical: 14 },
  cancelBtnTxt: { fontSize: 15, color: COLORS.textSecondary, fontWeight: '600' },
});

// Styles scoped to the schedule section inside RegistrationModal
const regSchedStyles = StyleSheet.create({
  toggleRow:   { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.background, borderRadius: 12, padding: 14, marginBottom: 16, gap: 12 },
  toggleLabel: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  toggleSub:   { fontSize: 12, color: COLORS.textSecondary },
  pill:        { width: 44, height: 26, borderRadius: 13, backgroundColor: COLORS.border, justifyContent: 'center', paddingHorizontal: 3 },
  pillOn:      { backgroundColor: COLORS.primary },
  thumb:       { width: 20, height: 20, borderRadius: 10, backgroundColor: COLORS.white, elevation: 2, shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 2, shadowOffset: { width: 0, height: 1 } },
  thumbOn:     { alignSelf: 'flex-end' },
  timeLabel:   { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, textTransform: 'uppercase', letterSpacing: 0.4, marginBottom: 8, marginTop: 4 },
  timeRow:     { flexDirection: 'row', alignItems: 'flex-end', gap: 8, marginBottom: 14 },
  timeField:   { flex: 1 },
  timeFieldLbl:{ fontSize: 10, color: COLORS.textMuted, fontWeight: '600', marginBottom: 4 },
  timeInput:   { borderWidth: 1.5, borderColor: COLORS.border, borderRadius: 10, paddingHorizontal: 10, fontSize: 18, fontWeight: '700', color: COLORS.text, height: 48, backgroundColor: COLORS.background, textAlign: 'center' },
  timeSep:     { fontSize: 22, fontWeight: '700', color: COLORS.textMuted, paddingBottom: 10 },
  timePreview: { fontSize: 15, fontWeight: '800', color: COLORS.primary, paddingBottom: 10, minWidth: 48, textAlign: 'right' },
  chipRow:     { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 },
  chip:        { paddingHorizontal: 12, paddingVertical: 7, borderRadius: 20, borderWidth: 1.5, borderColor: COLORS.border, backgroundColor: COLORS.background },
  chipActive:    { borderColor: COLORS.primary, backgroundColor: COLORS.primaryLight },
  chipTxt:       { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },
  chipTxtActive: { color: COLORS.primary, fontWeight: '700' },
});

export default EmployeeManagement;
