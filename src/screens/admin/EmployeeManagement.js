/**
 * EmployeeManagement — Admin screen
 * Lists all registered employees with search, avatar initials, role badge,
 * join date, and a remove action.
 */

import React, { useState, useEffect, useMemo } from 'react';
import {
  View, Text, FlatList, StyleSheet, Modal,
  TouchableOpacity, TextInput, Alert, ActivityIndicator, ScrollView,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute } from '@react-navigation/native';
import { firestore } from '../../config/firebase';
import AttendanceService from '../../services/AttendanceService';
import { COLLECTIONS, ROLES, COLORS } from '../../utils/constants';
import { formatDate, getInitials, workStatusColor, workStatusDot, getTodayKey } from '../../utils/helpers';

const STATUS_FILTERS = [
  { key: 'all',           label: 'All' },
  { key: 'working',       label: 'Working' },
  { key: 'on_break',      label: 'On Break' },
  { key: 'on_leave',      label: 'On Leave' },
  { key: 'overtime',      label: 'Overtime' },
  { key: 'offline',       label: 'Offline' },
  { key: 'present_today', label: 'Present Today' },
  { key: 'late_today',    label: 'Late Today' },
];

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const EmployeeManagement = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const route = useRoute();
  const [employees, setEmployees]           = useState([]);
  const [filtered, setFiltered]             = useState([]);
  const [search, setSearch]                 = useState('');
  const [loading, setLoading]               = useState(true);
  const [statusFilter, setStatusFilter]     = useState(route.params?.initialFilter ?? 'all');
  const [selectedDepts, setSelectedDepts]   = useState(['All']);
  const [todayAttendance, setTodayAttendance] = useState({});

  const [deptPickerOpen, setDeptPickerOpen]     = useState(false);

  const availableDepts = useMemo(() => {
    const depts = new Set(['All']);
    employees.forEach(emp => {
      if (emp.department) depts.add(emp.department);
    });
    return Array.from(depts).sort();
  }, [employees]);

  const statsSummary = useMemo(() => {
    const total   = employees.length;
    const working = employees.filter(e => e.currentStatus === 'working').length;
    const breaks  = employees.filter(e => e.currentStatus === 'on_break').length;
    const offline = employees.filter(e => !e.currentStatus || e.currentStatus === 'offline').length;
    return { total, working, breaks, offline };
  }, [employees]);

  useEffect(() => {
    if (route.params?.initialFilter !== undefined) {
      setStatusFilter(route.params.initialFilter);
    }
  }, [route.params?.initialFilter]);

  useEffect(() => {
    const unsub = firestore()
      .collection(COLLECTIONS.USERS)
      .where('role', '==', ROLES.EMPLOYEE)
      .onSnapshot((snap) => {
        const list = (snap?.docs ?? [])
          .map(d => ({ id: d.id, ...d.data() }))
          .sort((a, b) => (a.name ?? '').localeCompare(b.name ?? ''));
        setEmployees(list);
        setFiltered(list);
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
        if (r.employeeId) map[r.employeeId] = r.status;
      });
      setTodayAttendance(map);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    const q = search.toLowerCase().trim();
    let list = q
      ? employees.filter(e =>
          e.name?.toLowerCase().includes(q) ||
          e.employeeId?.toLowerCase().includes(q) ||
          e.email?.toLowerCase().includes(q)
        )
      : employees;

    if (statusFilter === 'present_today') {
      list = list.filter(e => todayAttendance[e.id] === 'present');
    } else if (statusFilter === 'late_today') {
      list = list.filter(e => todayAttendance[e.id] === 'late');
    } else if (statusFilter !== 'all') {
      list = list.filter(e => (e.currentStatus ?? 'offline') === statusFilter);
    }

    if (selectedDepts.length > 0 && !selectedDepts.includes('All')) {
      list = list.filter(e => e.department && selectedDepts.includes(e.department));
    }

    setFiltered(list);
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
              Alert.alert('Error', err?.message ?? 'Could not remove employee.');
            }
          },
        },
      ],
    );
  };

  const renderEmployee = ({ item }) => {
    const initials  = getInitials(item.name ?? '');
    const bgColor   = avatarColor(item.name ?? '');
    const joinDate  = item.createdAt
      ? formatDate(item.createdAt.toDate?.().toISOString().slice(0, 10) ?? '')
      : null;
    const statusDot   = item.currentStatus ? workStatusDot(item.currentStatus) : '⚫';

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
              <Text style={styles.roleTxt}>Employee</Text>
            </View>
          </View>
          <Text style={styles.meta} numberOfLines={1}>
            ID: {item.employeeId ?? '—'}  ·  {item.email ?? '—'}
          </Text>
          {joinDate ? (
            <Text style={styles.joined}>Joined {joinDate}</Text>
          ) : null}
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

  const PickerModal = ({ visible, onClose, onSelect, options, title, selectedKeys, multi = false }) => (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <TouchableOpacity style={styles.modalOverlay} activeOpacity={1} onPress={onClose}>
        <View style={styles.pickerSheet}>
          <View style={styles.pickerHeader}>
            <Text style={styles.pickerTitle}>{title}</Text>
            <TouchableOpacity onPress={onClose}><Text style={styles.closeTxt}>Done</Text></TouchableOpacity>
          </View>
          <FlatList
            data={options}
            keyExtractor={item => item.key}
            renderItem={({ item }) => {
              const isActive = multi
                ? selectedKeys.includes(item.key)
                : selectedKeys === item.key;

              return (
                <TouchableOpacity
                  style={[styles.pickerItem, isActive && styles.pickerItemActive]}
                  onPress={() => {
                    if (multi) {
                      if (item.key === 'All') {
                        onSelect(['All']);
                      } else {
                        let next = selectedKeys.filter(k => k !== 'All');
                        if (next.includes(item.key)) {
                          next = next.filter(k => k !== item.key);
                        } else {
                          next.push(item.key);
                        }
                        if (next.length === 0) next = ['All'];
                        onSelect(next);
                      }
                    } else {
                      onSelect(item.key);
                      onClose();
                    }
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
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Employees</Text>
          <Text style={styles.headerSubtitle}>Manage your organization's workforce</Text>
        </View>
      </View>

      <View style={styles.summaryRow}>
        {[
          { label: 'Total',  val: statsSummary.total,   color: COLORS.primary, bg: COLORS.primaryLight },
          { label: 'Active', val: statsSummary.working, color: COLORS.success, bg: COLORS.successLight },
          { label: 'Break',  val: statsSummary.breaks,  color: COLORS.warning, bg: COLORS.warningLight },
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
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filterBarContent}
        >
          {STATUS_FILTERS.map(opt => {
            const isActive = statusFilter === opt.key;
            return (
              <TouchableOpacity
                key={opt.key}
                style={[styles.filterPill, isActive && styles.filterPillActive]}
                onPress={() => setStatusFilter(opt.key)}
                activeOpacity={0.7}
              >
                <Text style={[styles.filterPillTxt, isActive && styles.filterPillTxtActive]}>
                  {opt.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.deptRow}>
        <TouchableOpacity style={styles.deptBtn} onPress={() => setDeptPickerOpen(true)}>
          <Text style={styles.deptLbl}>Filter by Department</Text>
          <View style={styles.deptValRow}>
            <Text style={styles.deptVal} numberOfLines={1}>
              {selectedDepts.join(', ')}
            </Text>
            <Text style={styles.deptIcon}>▼</Text>
          </View>
        </TouchableOpacity>
      </View>

      <PickerModal
        visible={deptPickerOpen}
        onClose={() => setDeptPickerOpen(false)}
        onSelect={setSelectedDepts}
        options={availableDepts.map(d => ({ key: d, label: d }))}
        title="Filter by Department"
        selectedKeys={selectedDepts}
        multi={true}
      />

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
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyIcon}>👥</Text>
              <Text style={styles.emptyText}>No employees found.</Text>
            </View>
          }
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  header: { paddingHorizontal: 20, paddingVertical: 16 },
  title: { fontSize: 24, fontWeight: '800', color: COLORS.text },
  headerSubtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },
  summaryRow: { flexDirection: 'row', paddingHorizontal: 16, marginBottom: 12, gap: 8 },
  summaryCard: { flex: 1, borderRadius: 12, paddingVertical: 12, alignItems: 'center' },
  summaryVal: { fontSize: 16, fontWeight: '800' },
  summaryLbl: { fontSize: 9, fontWeight: '700', marginTop: 3, textTransform: 'uppercase', letterSpacing: 0.3 },
  searchWrap: {
    marginHorizontal: 16, marginBottom: 12, backgroundColor: COLORS.card,
    borderRadius: 14, borderWidth: 1, borderColor: COLORS.border,
    paddingHorizontal: 16, flexDirection: 'row', alignItems: 'center', height: 50,
  },
  searchIcon: { fontSize: 15, marginRight: 8 },
  searchInput: { flex: 1, fontSize: 15, color: COLORS.text },
  
  // Status Pills
  filterBarWrap: { marginBottom: 8 },
  filterBarContent: { paddingHorizontal: 16, gap: 8, paddingBottom: 4 },
  filterPill: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: COLORS.card,
    borderWidth: 1.5,
    borderColor: COLORS.border,
  },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterPillTxt: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  filterPillTxtActive: { color: COLORS.white },

  // Dept Dropdown
  deptRow: { paddingHorizontal: 16, marginBottom: 12 },
  deptBtn: {
    backgroundColor: COLORS.card,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  deptLbl: { fontSize: 10, color: COLORS.textMuted, textTransform: 'uppercase', fontWeight: '700', marginBottom: 2 },
  deptValRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deptVal: { fontSize: 14, fontWeight: '700', color: COLORS.text },
  deptIcon: { fontSize: 10, color: COLORS.textMuted },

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
});

export default EmployeeManagement;
