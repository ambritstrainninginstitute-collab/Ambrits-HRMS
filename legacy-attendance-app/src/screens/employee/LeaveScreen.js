import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet, TouchableOpacity,
  ActivityIndicator, Modal, TextInput, ScrollView, Platform, KeyboardAvoidingView, Alert,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../../context/AuthContext';
import LeaveService from '../../services/LeaveService';
import { COLORS } from '../../utils/constants';
import { getTodayKey, formatDateLong } from '../../utils/helpers';
import AppHeader from '../../ui/components/AppHeader';
import Screen from '../../ui/components/Screen';

export default function LeaveScreen() {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { profile, user } = useAuth();
  const targetEmpId = profile?.id || profile?.uid || user?.uid;

  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');

  const [showModal, setShowModal] = useState(false);
  const [leaveReason, setLeaveReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [leaveDurationType, setLeaveDurationType] = useState('full_day');
  const [halfDayPeriod, setHalfDayPeriod] = useState('AM');
  const [leaveStartDate, setLeaveStartDate] = useState(getTodayKey());
  const [leaveEndDate, setLeaveEndDate] = useState(getTodayKey());
  const [leaveType, setLeaveType] = useState('casual');

  useEffect(() => {
    if (!targetEmpId) return;
    setLoading(true);
    const unsub = LeaveService.subscribeToMyRequests(targetEmpId, (data) => {
      setRequests(data ?? []);
      setLoading(false);
    });
    return () => unsub?.();
  }, [targetEmpId]);

  const filteredRequests = requests.filter(r => {
    if (activeFilter === 'all') return true;
    return (r.status || '').toLowerCase() === activeFilter;
  });

  const handleApplyLeave = async () => {
    if (!leaveReason.trim()) {
      Alert.alert('Reason Required', 'Please enter a reason for your leave request.');
      return;
    }
    setSubmitting(true);
    try {
      await LeaveService.applyLeave({
        userId: targetEmpId,
        userName: profile?.name || 'Employee',
        leaveType,
        durationType: leaveDurationType,
        halfDayPeriod,
        startDate: leaveStartDate,
        endDate: leaveDurationType === 'multi_day' ? leaveEndDate : leaveStartDate,
        reason: leaveReason.trim(),
      });
      setShowModal(false);
      setLeaveReason('');
      Alert.alert('Request Sent', 'Your leave application has been submitted to admin.');
    } catch (err) {
      Alert.alert('Error', err?.message || 'Could not submit request.');
    } finally {
      setSubmitting(false);
    }
  };

  const renderLeaveCard = ({ item }) => {
    const status = String(item.status || 'pending').toLowerCase();
    const isApproved = status === 'approved';
    const isRejected = status === 'rejected';
    const accentColor = isApproved ? COLORS.success : isRejected ? COLORS.error : COLORS.warning;

    const sDate = typeof item.startDate === 'string' ? item.startDate : formatDate(item.startDate);
    const eDate = typeof item.endDate === 'string' ? item.endDate : formatDate(item.endDate);
    const dateDisplay = sDate ? (eDate && eDate !== sDate ? `${sDate} → ${eDate}` : sDate) : '—';
    const leaveTypeTxt = String(item.leaveType || 'Casual').toUpperCase();
    const reasonTxt = typeof item.reason === 'string' ? item.reason : (item.reason ? String(item.reason) : '');
    const adminRemarkTxt = typeof item.adminRemark === 'string' ? item.adminRemark : (item.adminRemark ? String(item.adminRemark) : null);

    return (
      <View style={[styles.card, { borderLeftColor: accentColor }]}>
        <View style={styles.cardHeader}>
          <View style={[styles.typeBadge, { backgroundColor: COLORS.primaryLight }]}>
            <Text style={styles.typeBadgeTxt}>{leaveTypeTxt}</Text>
          </View>
          <View style={[styles.statusBadge, { backgroundColor: accentColor + '20' }]}>
            <Text style={[styles.statusBadgeTxt, { color: accentColor }]}>{status.toUpperCase()}</Text>
          </View>
        </View>

        <Text style={styles.cardDates}>{dateDisplay}</Text>
        {!!reasonTxt && <Text style={styles.cardReason}>"{reasonTxt}"</Text>}

        {adminRemarkTxt ? (
          <View style={styles.adminRemarkBox}>
            <Text style={styles.adminRemarkLbl}>ADMIN REMARK</Text>
            <Text style={styles.adminRemarkTxt}>{adminRemarkTxt}</Text>
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <Screen>
      <AppHeader titleTop="Leave" titleBottom="Management" onPressBell={() => navigation.navigate('Notifications')} onPressProfile={() => navigation.navigate('Profile')} />

      <View style={styles.container}>
        {/* Top Action Bar */}
        <View style={styles.topBar}>
          <Text style={styles.screenTitle}>Leave Applications</Text>
          <TouchableOpacity style={styles.applyBtn} onPress={() => setShowModal(true)}>
            <Text style={styles.applyBtnTxt}>+ Apply Leave</Text>
          </TouchableOpacity>
        </View>

        {/* Filter Pills */}
        <View style={styles.filterRow}>
          {['all', 'pending', 'approved', 'rejected'].map(f => (
            <TouchableOpacity key={f} style={[styles.filterPill, activeFilter === f && styles.filterPillActive]} onPress={() => setActiveFilter(f)}>
              <Text style={[styles.filterPillTxt, activeFilter === f && styles.filterPillTxtActive]}>{f.toUpperCase()}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {loading ? (
          <View style={styles.loaderWrap}>
            <ActivityIndicator size="large" color={COLORS.primary} />
          </View>
        ) : (
          <FlatList
            data={filteredRequests}
            keyExtractor={r => r.id}
            renderItem={renderLeaveCard}
            contentContainerStyle={styles.listContent}
            ListEmptyComponent={
              <View style={styles.emptyWrap}>
                <Text style={styles.emptyIcon}>🌴</Text>
                <Text style={styles.emptyTxt}>No leave applications found.</Text>
              </View>
            }
          />
        )}
      </View>

      {/* Apply Leave Modal */}
      <Modal visible={showModal} animationType="slide" transparent onRequestClose={() => setShowModal(false)}>
        <KeyboardAvoidingView style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>New Leave Request</Text>
              <TouchableOpacity onPress={() => setShowModal(false)}><Text style={styles.modalClose}>✕</Text></TouchableOpacity>
            </View>

            <ScrollView style={{ padding: 20 }}>
              <Text style={styles.label}>Leave Type</Text>
              <View style={styles.rowBtnGroup}>
                {['casual', 'sick', 'earned'].map(t => (
                  <TouchableOpacity key={t} style={[styles.selectBtn, leaveType === t && styles.selectBtnActive]} onPress={() => setLeaveType(t)}>
                    <Text style={[styles.selectBtnTxt, leaveType === t && styles.selectBtnTxtActive]}>{t.toUpperCase()}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Duration</Text>
              <View style={styles.rowBtnGroup}>
                {[
                  { id: 'full_day', label: 'Full Day' },
                  { id: 'half_day', label: 'Half Day' },
                  { id: 'multi_day', label: 'Multi Day' },
                ].map(d => (
                  <TouchableOpacity key={d.id} style={[styles.selectBtn, leaveDurationType === d.id && styles.selectBtnActive]} onPress={() => setLeaveDurationType(d.id)}>
                    <Text style={[styles.selectBtnTxt, leaveDurationType === d.id && styles.selectBtnTxtActive]}>{d.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={styles.label}>Reason</Text>
              <TextInput style={styles.textArea} placeholder="State reason for leave..." multiline numberOfLines={4} value={leaveReason} onChangeText={setLeaveReason} />

              <TouchableOpacity style={[styles.submitBtn, submitting && { opacity: 0.6 }]} onPress={handleApplyLeave} disabled={submitting}>
                {submitting ? <ActivityIndicator color="#fff" /> : <Text style={styles.submitBtnTxt}>Submit Leave Request</Text>}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </Screen>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  topBar: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 20, paddingTop: 16 },
  screenTitle: { fontSize: 18, fontWeight: '800', color: COLORS.text },
  applyBtn: { backgroundColor: COLORS.primary, paddingHorizontal: 14, paddingVertical: 8, borderRadius: 20 },
  applyBtnTxt: { color: '#FFF', fontWeight: '700', fontSize: 13 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 20, marginVertical: 12, gap: 8 },
  filterPill: { paddingHorizontal: 12, paddingVertical: 6, borderRadius: 16, backgroundColor: COLORS.card, borderWidth: 1, borderColor: COLORS.border },
  filterPillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  filterPillTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  filterPillTxtActive: { color: '#FFF' },
  loaderWrap: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  listContent: { paddingHorizontal: 20, paddingBottom: 32 },
  card: { backgroundColor: COLORS.card, borderRadius: 12, padding: 14, marginBottom: 12, borderLeftWidth: 4, elevation: 1 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  typeBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  typeBadgeTxt: { fontSize: 10, fontWeight: '800', color: COLORS.primary },
  statusBadge: { paddingHorizontal: 8, paddingVertical: 2, borderRadius: 8 },
  statusBadgeTxt: { fontSize: 10, fontWeight: '800' },
  cardDates: { fontSize: 14, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  cardReason: { fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic' },
  adminRemarkBox: { marginTop: 8, backgroundColor: '#F8FAFC', padding: 8, borderRadius: 6, borderLeftWidth: 2, borderLeftColor: COLORS.primary },
  adminRemarkLbl: { fontSize: 9, fontWeight: '800', color: COLORS.textMuted },
  adminRemarkTxt: { fontSize: 12, color: COLORS.text },
  emptyWrap: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 36, marginBottom: 8 },
  emptyTxt: { fontSize: 14, color: COLORS.textMuted },
  modalSheet: { backgroundColor: COLORS.card, borderTopLeftRadius: 24, borderTopRightRadius: 24, maxHeight: '80%' },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', padding: 20, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  modalTitle: { fontSize: 16, fontWeight: '800', color: COLORS.text },
  modalClose: { fontSize: 18, color: COLORS.textMuted, fontWeight: 'bold' },
  label: { fontSize: 12, fontWeight: '700', color: COLORS.textMuted, marginTop: 12, marginBottom: 6, textTransform: 'uppercase' },
  rowBtnGroup: { flexDirection: 'row', gap: 8 },
  selectBtn: { flex: 1, paddingVertical: 10, borderRadius: 8, borderWidth: 1, borderColor: COLORS.border, alignItems: 'center' },
  selectBtnActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  selectBtnTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textSecondary },
  selectBtnTxtActive: { color: '#FFF' },
  textArea: { borderWidth: 1, borderColor: COLORS.border, borderRadius: 8, padding: 10, fontSize: 14, backgroundColor: COLORS.background, textAlignVertical: 'top' },
  submitBtn: { backgroundColor: COLORS.primary, paddingVertical: 14, borderRadius: 12, alignItems: 'center', marginTop: 20, marginBottom: 40 },
  submitBtnTxt: { color: '#FFF', fontWeight: '800', fontSize: 15 },
});
