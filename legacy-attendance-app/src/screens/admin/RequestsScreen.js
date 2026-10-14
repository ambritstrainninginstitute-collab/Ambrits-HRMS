/**
 * RequestsScreen — Admin screen for leave requests and system alerts.
 *
 * Two segments:
 *   Leave Requests — view, filter and action (approve / reject + optional remark)
 *   Alerts         — checkout reminders and system notifications
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, ActivityIndicator, ScrollView, Alert,
  Dimensions, RefreshControl,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import LeaveService from '../../services/LeaveService';
import { COLORS } from '../../utils/constants';
import { formatDate, formatTime } from '../../utils/helpers';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const FILTER_OPTIONS = [
  { key: 'pending',  label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all',      label: 'All' },
];

const ALERT_FILTER_OPTIONS = [
  { key: 'all',          label: 'All' },
  { key: 'late_arrival', label: 'Late Arrival' },
  { key: 'check_in',     label: 'Check In' },
  { key: 'check_out',    label: 'Check Out' },
  { key: 'leave_request',label: 'Requests' },
  { key: 'early_exit',   label: 'Early Exit' },
  { key: 'others',       label: 'Others' },
];

const RequestsScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();

  const [segment,     setSegment]     = useState('alerts'); // 'alerts' | 'requests'
  const [requests,    setRequests]    = useState([]);
  const [alerts,      setAlerts]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [filter,      setFilter]      = useState('pending');
  const [expandedId,  setExpandedId]  = useState(null);
  const [editingId,   setEditingId]   = useState(null);
  const [remarks,     setRemarks]     = useState({});  // { [id]: string }
  const [resolvingId, setResolvingId] = useState(null);
  const [dismissingId,setDismissingId]= useState(null);

  const [alertFilter, setAlertFilter] = useState('all');

  const scrollViewRef   = useRef(null);
  const [outerScrollEnabled, setOuterScrollEnabled] = useState(true);
  const screenWidth    = Dimensions.get('window').width;

  useEffect(() => {
    // Notification for new leave requests is handled in AdminDashboard (always mounted).
    // This screen only needs the data for display — no duplicate notification here.
    const unsubReq = LeaveService.subscribeAllRequests(data => {
      setRequests(data);
      setLoading(false);
    });
    const unsubAlerts = LeaveService.subscribeUnreadAlerts(data => setAlerts(data));
    return () => { unsubReq(); unsubAlerts(); };
  }, []);

  const filteredRequests = requests.filter(r =>
    filter === 'all' ? true : r.status === filter
  );

  const filteredAlerts = alerts.filter(a => {
    if (alertFilter === 'all') return true;
    if (alertFilter === 'others') {
      return ['checkout_reminder', 'client_visit', 'absent', 'missed_checkout_reason'].includes(a.type);
    }
    if (alertFilter === 'early_exit') return a.type === 'early_checkout';
    return a.type === alertFilter;
  });

  const pendingCount = requests.filter(r => r.status === 'pending').length;

  // ── Handlers ──────────────────────────────────────────────────────

  const handleResolve = async (requestId, status) => {
    const remark = (remarks[requestId] ?? '').trim();
    if (status === 'rejected' && !remark) {
      setExpandedId(requestId);
      Alert.alert('Remark required', 'Please provide a reason before rejecting this leave request.');
      return;
    }
    setResolvingId(requestId + status);
    try {
      await LeaveService.resolveRequest(requestId, status, remark);
      setExpandedId(null);
      setEditingId(null);
    } catch (err) {
      console.error(err);
      Alert.alert('Error', getSafeErrorMessage(err));
    } finally {
      setResolvingId(null);
    }
  };

  const handleDismissAlert = async (alertId) => {
    setDismissingId(alertId);
    try {
      await LeaveService.dismissAlert(alertId);
    } catch (err) {
      console.warn('[RequestsScreen] dismissAlert:', err);
    } finally {
      setDismissingId(null);
    }
  };

  const handleDismissAll = () => {
    Alert.alert('Dismiss All', 'Mark all alerts as read?', [
      { text: 'Cancel' },
      {
        text: 'Dismiss All',
        style: 'destructive',
        onPress: async () => {
          try { await LeaveService.dismissAllAlerts(); }
          catch (err) {
            console.error(err);
            Alert.alert('Error', getSafeErrorMessage(err));
          }
        },
      },
    ]);
  };

  const handleAlertPress = (item) => {
    if (item.type === 'leave_request') {
      // Switch to Leave Requests tab and set filter to pending
      scrollToSegment('requests');
      setFilter('pending');
    } else if (item.employeeId) {
      // Navigate to Employee Detail
      navigation.navigate('EmployeeDetail', {
        employeeId:   item.employeeId,
        employeeName: item.employeeName,
        initialDate:  item.date, // Pass date to focus on it
      });
    }
  };

  const scrollToSegment = (key) => {
    setSegment(key);
    const index = key === 'alerts' ? 0 : 1;
    scrollViewRef.current?.scrollTo({ x: index * screenWidth, animated: true });
  };

  const onMomentumScrollEnd = (e) => {
    const x = e.nativeEvent.contentOffset.x;
    const index = Math.round(x / screenWidth);
    setSegment(index === 0 ? 'alerts' : 'requests');
  };

  // ── Helpers ───────────────────────────────────────────────────────

  const statusColor = (s) => ({
    pending:  COLORS.warning,
    approved: COLORS.success,
    rejected: COLORS.error,
  }[s] ?? COLORS.textMuted);

  const statusBg = (s) => ({
    pending:  COLORS.warningLight,
    approved: COLORS.successLight,
    rejected: COLORS.errorLight,
  }[s] ?? COLORS.border);

  const alertIcon = (type) => ({
    check_in:               '✅',
    check_out:              '🏁',
    leave_request:          '📋',
    checkout_reminder:      '⏰',
    late_arrival:           '🕐',
    early_checkout:         '🚪',
    client_visit:           '🏢',
    absent:                 '❌',
    missed_checkout_reason: '⚠️',
    forgot_checkout:        '❗',
    auto_checkout_alert:    '❗',
  }[type] ?? '🔔');

  const alertTypeLabel = (type) => ({
    check_in:               'Check In',
    check_out:              'Check Out',
    leave_request:          'Leave Request',
    checkout_reminder:      'Checkout Reminder',
    late_arrival:           'Late Arrival',
    early_checkout:         'Early Exit',
    client_visit:           'Client Visit',
    absent:                 'Absent',
    missed_checkout_reason: 'Missed Checkout',
    forgot_checkout:        'Auto-Closed (Forgot Checkout)',
    auto_checkout_alert:    'Auto-Closed (Forgot Checkout)',
  }[type] ?? 'Alert');

  const alertIconBg = (type) => ({
    check_in:               COLORS.successLight,
    check_out:              COLORS.primaryLight,
    leave_request:          COLORS.primaryLight,
    checkout_reminder:      COLORS.warningLight,
    late_arrival:           COLORS.warningLight,
    early_checkout:         COLORS.warningLight,
    client_visit:           COLORS.infoLight,
    absent:                 COLORS.errorLight,
    missed_checkout_reason: COLORS.warningLight,
    forgot_checkout:        '#FEF3C7',
    auto_checkout_alert:    '#FEF3C7',
  }[type] ?? COLORS.warningLight);

  // ── Renderers ─────────────────────────────────────────────────────

  const renderRequest = ({ item }) => {
    const isPending  = item.status === 'pending';
    const isEditing  = editingId === item.id;
    const showActions = isPending || isEditing;
    const isExpanded = showActions || expandedId === item.id;
    const remark = remarks[item.id] ?? '';
    const dateText = item.startDate
      ? `${formatDate(item.startDate)}${item.endDate && item.endDate !== item.startDate ? ` - ${formatDate(item.endDate)}` : ''}`
      : formatDate(item.date);

    return (
      <View style={styles.card}>
        <View style={[styles.cardBar, { backgroundColor: statusColor(item.status) }]} />
        <View style={styles.cardBody}>

          {/* Header row */}
          <View style={styles.cardHeaderRow}>
            <View style={{ flex: 1 }}>
              <TouchableOpacity
                onPress={() => navigation.navigate('EmployeeDetail', {
                  employeeId:   item.employeeId,
                  employeeName: item.employeeName,
                })}
                activeOpacity={0.6}
              >
                <Text style={[styles.empName, { color: COLORS.primary }]}>{item.employeeName ?? '—'}</Text>
              </TouchableOpacity>
              <View style={styles.dateRow}>
                <Text style={styles.cardDate}>{dateText}</Text>
                {!!item.type && <Text style={styles.typeBadge}>{item.type}</Text>}
              </View>
            </View>
            <View style={styles.statusColumn}>
              <View style={[styles.statusBadge, { backgroundColor: statusBg(item.status) }]}>
                <Text style={[styles.statusBadgeTxt, { color: statusColor(item.status) }]}>
                  {item.status?.toUpperCase()}
                </Text>
              </View>
              {!isPending && !isEditing && (
                <TouchableOpacity
                  style={styles.changeDecisionBtn}
                  onPress={() => {
                    setEditingId(item.id);
                    setExpandedId(item.id);
                    setRemarks(prev => ({ ...prev, [item.id]: item.adminRemark || '' }));
                  }}
                  activeOpacity={0.7}
                >
                  <Text style={styles.changeDecisionTxt}>Change Decision</Text>
                </TouchableOpacity>
              )}
            </View>
          </View>

          {/* Reason */}
          <View style={styles.reasonBox}>
            <Text style={styles.fieldLabel}>REASON</Text>
            <Text style={styles.reasonText}>{item.reason}</Text>
          </View>

          {/* Admin remark (resolved only) */}
          {!isPending && item.adminRemark && !isEditing ? (
            <View style={[styles.remarkBox, { borderColor: statusColor(item.status) + '40' }]}>
              <Text style={[styles.fieldLabel, { color: statusColor(item.status) }]}>ADMIN REMARK</Text>
              <Text style={styles.remarkText}>"{item.adminRemark}"</Text>
            </View>
          ) : !isPending && !isEditing ? (
            <Text style={styles.noRemarkTxt}>No remark added.</Text>
          ) : null}

          {/* Actions (pending or change decision) */}
          {showActions && (
            <View style={styles.actionsArea}>
              <View style={styles.remarkHeaderRow}>
                <Text style={styles.remarkLabel}>
                  Admin Remark {!remark.trim() && <Text style={styles.requiredTxt}>(Required for rejection)</Text>}
                </Text>
                {isEditing && (
                  <TouchableOpacity
                    onPress={() => {
                      setEditingId(null);
                      setExpandedId(null);
                    }}
                    activeOpacity={0.7}
                  >
                    <Text style={styles.cancelEditTxt}>Cancel</Text>
                  </TouchableOpacity>
                )}
              </View>

              {isExpanded && (
                <TextInput
                  style={styles.remarkInput}
                  placeholder="Enter reason for approval or rejection..."
                  placeholderTextColor={COLORS.textMuted}
                  value={remark}
                  onChangeText={v => setRemarks(prev => ({ ...prev, [item.id]: v }))}
                  multiline
                  maxLength={300}
                />
              )}

              <View style={styles.btnRow}>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.approveBtn]}
                  onPress={() => handleResolve(item.id, 'approved')}
                  disabled={!!resolvingId}
                  activeOpacity={0.8}
                >
                  {resolvingId === item.id + 'approved'
                    ? <ActivityIndicator color={COLORS.white} size="small" />
                    : <Text style={styles.actionBtnTxt}>✓  Approve</Text>
                  }
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.actionBtn, styles.rejectBtn]}
                  onPress={() => handleResolve(item.id, 'rejected')}
                  disabled={!!resolvingId}
                  activeOpacity={0.8}
                >
                  {resolvingId === item.id + 'rejected'
                    ? <ActivityIndicator color={COLORS.white} size="small" />
                    : <Text style={styles.actionBtnTxt}>✕  Reject</Text>
                  }
                </TouchableOpacity>
              </View>
            </View>
          )}
        </View>
      </View>
    );
  };

  const renderAlert = ({ item }) => (
    <TouchableOpacity
      style={styles.alertCard}
      onPress={() => handleAlertPress(item)}
      activeOpacity={0.7}
    >
      <View style={[styles.alertIconWrap, { backgroundColor: alertIconBg(item.type) }]}>
        <Text style={styles.alertEmoji}>{alertIcon(item.type)}</Text>
      </View>
      <View style={styles.alertBody}>
        <Text style={styles.alertTitle}>{item.title || alertTypeLabel(item.type)}</Text>
        <Text style={styles.alertMessage}>{item.message}</Text>
        {item.createdAt && (
          <Text style={styles.alertTime}>{formatTime(item.createdAt)} · {formatDate(item.date)}</Text>
        )}
      </View>
      <TouchableOpacity
        style={styles.dismissBtn}
        onPress={(e) => {
          e.stopPropagation(); // Don't trigger card press
          handleDismissAlert(item.id);
        }}
        disabled={dismissingId === item.id}
        activeOpacity={0.7}
      >
        {dismissingId === item.id
          ? <ActivityIndicator color={COLORS.textMuted} size="small" />
          : <Text style={styles.dismissBtnTxt}>Dismiss</Text>
        }
      </TouchableOpacity>
    </TouchableOpacity>
  );

  // ── Render ────────────────────────────────────────────────────────

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <TouchableOpacity 
            onPress={() => navigation.goBack()} 
            style={styles.backBtn}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            activeOpacity={0.7}
          >
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <View>
            <Text style={styles.title}>Notifications</Text>
            <Text style={styles.subtitle}>Leave requests & alerts</Text>
          </View>
        </View>

        {segment === 'alerts' && alerts.length > 0 && (
          <TouchableOpacity style={styles.dismissAllBtn} onPress={handleDismissAll} activeOpacity={0.8}>
            <Text style={styles.dismissAllTxt}>Dismiss all</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* Segment control */}
      <View style={styles.segmentWrap}>
        {[
          { key: 'alerts',   label: 'Alerts',         badge: alerts.length },
          { key: 'requests', label: 'Leave Requests', badge: pendingCount },
        ].map(seg => (
          <TouchableOpacity
            key={seg.key}
            style={[styles.segBtn, segment === seg.key && styles.segBtnActive]}
            onPress={() => scrollToSegment(seg.key)}
            activeOpacity={0.8}
          >
            <Text style={[styles.segTxt, segment === seg.key && styles.segTxtActive]}>
              {seg.label}
            </Text>
            {seg.badge > 0 && (
              <View style={[styles.segBadge, segment === seg.key && styles.segBadgeActive]}>
                <Text style={[styles.segBadgeTxt, segment === seg.key && { color: COLORS.primary }]}>
                  {seg.badge}
                </Text>
              </View>
            )}
          </TouchableOpacity>
        ))}
      </View>

      {/* ── Tab Content (Horizontal Swiping) ── */}
      <ScrollView
        ref={scrollViewRef}
        horizontal
        pagingEnabled
        scrollEnabled={outerScrollEnabled}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onMomentumScrollEnd}
        decelerationRate="fast"
        refreshControl={
          <RefreshControl 
            refreshing={loading} 
            onRefresh={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 800);
            }} 
            colors={[COLORS.primary]} 
          />
        }
      >
        {/* ── Alerts Page ── */}
        <View style={{ width: screenWidth }}>
          {/* Filter pills for alerts */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0, marginBottom: 4 }}
            contentContainerStyle={styles.filterRow}
            onTouchStart={() => setOuterScrollEnabled(false)}
            onTouchEnd={() => setOuterScrollEnabled(true)}
            onTouchCancel={() => setOuterScrollEnabled(true)}
          >
            {ALERT_FILTER_OPTIONS.map(f => {
              const count = f.key === 'all'
                ? alerts.length
                : alerts.filter(a => {
                    if (f.key === 'others') {
                      return ['checkout_reminder', 'client_visit', 'absent', 'missed_checkout_reason'].includes(a.type);
                    }
                    if (f.key === 'early_exit') return a.type === 'early_checkout';
                    return a.type === f.key;
                  }).length;
              
              if (count === 0 && f.key !== 'all') return null;

              return (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.pill, alertFilter === f.key && styles.pillActive]}
                  onPress={() => setAlertFilter(f.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.pillTxt, alertFilter === f.key && styles.pillTxtActive]}>
                    {f.label} {count > 0 ? `(${count})` : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {alerts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🔔</Text>
              <Text style={styles.emptyTitle}>No unread alerts</Text>
              <Text style={styles.emptyDesc}>
                Overtime reminders and system notifications will appear here.
              </Text>
            </View>
          ) : filteredAlerts.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🔍</Text>
              <Text style={styles.emptyTitle}>No matching alerts</Text>
              <Text style={styles.emptyDesc}>
                Try selecting a different filter.
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredAlerts}
              keyExtractor={item => item.id}
              renderItem={renderAlert}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>

        {/* ── Leave Requests Page ── */}
        <View style={{ width: screenWidth }}>
          {/* Filter pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ flexGrow: 0, flexShrink: 0, marginBottom: 4 }}
            contentContainerStyle={styles.filterRow}
            onTouchStart={() => setOuterScrollEnabled(false)}
            onTouchEnd={() => setOuterScrollEnabled(true)}
            onTouchCancel={() => setOuterScrollEnabled(true)}
          >
            {FILTER_OPTIONS.map(f => {
              const count = f.key === 'all'
                ? requests.length
                : requests.filter(r => r.status === f.key).length;
              return (
                <TouchableOpacity
                  key={f.key}
                  style={[styles.pill, filter === f.key && styles.pillActive]}
                  onPress={() => setFilter(f.key)}
                  activeOpacity={0.8}
                >
                  <Text style={[styles.pillTxt, filter === f.key && styles.pillTxtActive]}>
                    {f.label} {count > 0 ? `(${count})` : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {loading ? (
            <View style={styles.center}>
              <ActivityIndicator color={COLORS.primary} size="large" />
            </View>
          ) : filteredRequests.length === 0 ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>📋</Text>
              <Text style={styles.emptyTitle}>No {filter === 'all' ? '' : filter} requests</Text>
              <Text style={styles.emptyDesc}>
                {filter === 'pending'
                  ? 'All leave requests have been reviewed.'
                  : 'Leave requests will appear here when employees submit them.'}
              </Text>
            </View>
          ) : (
            <FlatList
              data={filteredRequests}
              keyExtractor={item => item.id}
              renderItem={renderRequest}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
            />
          )}
        </View>
      </ScrollView>

    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center:    { flex: 1, justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 16,
    paddingVertical: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.1,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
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
  title:    { fontSize: 18, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 12, color: COLORS.textSecondary, marginTop: 1 },
  dismissAllBtn: {
    backgroundColor: COLORS.errorLight,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  dismissAllTxt: { fontSize: 13, color: COLORS.error, fontWeight: '600' },

  // Segment
  segmentWrap: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    paddingHorizontal: 16,
    gap: 4,
  },
  segBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    gap: 6,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  segBtnActive: { borderBottomColor: COLORS.primary },
  segTxt:       { fontSize: 13, fontWeight: '600', color: COLORS.textMuted },
  segTxtActive: { color: COLORS.primary },
  segBadge: {
    backgroundColor: COLORS.border,
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 5,
  },
  segBadgeActive: { backgroundColor: COLORS.primaryLight },
  segBadgeTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },

  // Filter pills
  filterRow: { paddingHorizontal: 16, paddingVertical: 8, gap: 8, flexDirection: 'row', alignItems: 'center' },
  pill: {
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.card,
  },
  pillActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  pillTxt: { fontSize: 13, fontWeight: '600', color: COLORS.text },
  pillTxtActive: { color: COLORS.white },

  listContent: { padding: 16, paddingBottom: 40 },

  // Request card
  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 16,
    marginBottom: 12,
    overflow: 'hidden',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cardBar:  { width: 4 },
  cardBody: { flex: 1, padding: 16 },

  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  empName:  { fontSize: 15, fontWeight: '700', color: COLORS.text },
  cardDate: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  dateRow: { flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 6, marginTop: 2 },
  typeBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    backgroundColor: COLORS.primaryLight,
    borderRadius: 6,
    paddingHorizontal: 6,
    paddingVertical: 1,
  },
  statusColumn: { alignItems: 'flex-end', gap: 4, marginLeft: 8 },
  changeDecisionBtn: { paddingVertical: 2 },
  changeDecisionTxt: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.primary,
    textDecorationLine: 'underline',
  },

  statusBadge: {
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 4,
    alignSelf: 'flex-start',
  },
  statusBadgeTxt: { fontSize: 11, fontWeight: '700', letterSpacing: 0.5 },

  fieldLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    letterSpacing: 0.5,
    marginBottom: 4,
    textTransform: 'uppercase',
  },

  reasonBox: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
  },
  reasonText: { fontSize: 13, color: COLORS.text, lineHeight: 18 },

  remarkBox: {
    backgroundColor: COLORS.background,
    borderRadius: 10,
    padding: 10,
    marginBottom: 10,
    borderWidth: 1,
  },
  remarkText:   { fontSize: 13, color: COLORS.textSecondary, fontStyle: 'italic', lineHeight: 18 },
  noRemarkTxt:  { fontSize: 12, color: COLORS.textMuted, fontStyle: 'italic', marginBottom: 4 },

  actionsArea:     { marginTop: 4 },
  remarkHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  remarkLabel: {
    flex: 1,
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.textSecondary,
    textTransform: 'uppercase',
  },
  requiredTxt: { color: COLORS.error, textTransform: 'none' },
  cancelEditTxt: { fontSize: 11, fontWeight: '700', color: COLORS.textMuted },
  remarkToggleBtn: { paddingVertical: 6, alignSelf: 'flex-start' },
  remarkToggleTxt: { fontSize: 12, color: COLORS.primary, fontWeight: '600' },
  remarkInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 10,
    padding: 10,
    fontSize: 13,
    color: COLORS.text,
    marginTop: 6,
    marginBottom: 10,
    minHeight: 70,
    textAlignVertical: 'top',
  },

  btnRow:     { flexDirection: 'row', gap: 8, marginTop: 4 },
  actionBtn: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 2,
  },
  approveBtn:   { backgroundColor: COLORS.success, shadowColor: COLORS.success, shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  rejectBtn:    { backgroundColor: COLORS.error,   shadowColor: COLORS.error,   shadowOpacity: 0.3, shadowRadius: 4, shadowOffset: { width: 0, height: 2 } },
  actionBtnTxt: { color: COLORS.white, fontSize: 13, fontWeight: '700' },

  // Alert card
  alertCard: {
    flexDirection: 'row',
    backgroundColor: COLORS.card,
    borderRadius: 14,
    marginBottom: 10,
    padding: 14,
    alignItems: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  alertIconWrap: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: COLORS.warningLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  alertEmoji:   { fontSize: 20 },
  alertBody:    { flex: 1 },
  alertTitle:   { fontSize: 13, fontWeight: '700', color: COLORS.text, marginBottom: 2 },
  alertMessage: { fontSize: 12, color: COLORS.textSecondary, lineHeight: 16 },
  alertTime:    { fontSize: 11, color: COLORS.textMuted, marginTop: 4 },

  dismissBtn: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
    marginLeft: 10,
  },
  dismissBtnTxt: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary },

  // Empty state
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    paddingTop: 80,
  },
  emptyIcon:  { fontSize: 48, marginBottom: 16 },
  emptyTitle: { fontSize: 17, fontWeight: '700', color: COLORS.text, marginBottom: 8, textAlign: 'center' },
  emptyDesc:  { fontSize: 13, color: COLORS.textSecondary, textAlign: 'center', lineHeight: 19 },
});

export default RequestsScreen;
