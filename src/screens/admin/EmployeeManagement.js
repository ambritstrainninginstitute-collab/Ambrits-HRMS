/**
 * EmployeeManagement — Admin screen
 * Lists all registered employees and lets the admin view their status.
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, FlatList, StyleSheet,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, ROLES, COLORS } from '../../utils/constants';
import { formatDate } from '../../utils/helpers';

const EmployeeManagement = () => {
  const insets = useSafeAreaInsets();
  const [employees, setEmployees] = useState([]);
  const [filtered, setFiltered]   = useState([]);
  const [search, setSearch]       = useState('');
  const [loading, setLoading]     = useState(true);

  useEffect(() => {
    const unsub = firestore()
      .collection(COLLECTIONS.USERS)
      .where('role', '==', ROLES.EMPLOYEE)
      .onSnapshot((snap) => {
        const list = snap.docs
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
    const q = search.toLowerCase();
    setFiltered(
      q
        ? employees.filter(e =>
            e.name?.toLowerCase().includes(q) ||
            e.employeeId?.toLowerCase().includes(q) ||
            e.email?.toLowerCase().includes(q)
          )
        : employees
    );
  }, [search, employees]);

  const confirmRemove = (employee) => {
    Alert.alert(
      'Remove Employee',
      `Remove ${employee.name} from the system? This will not delete their attendance records.`,
      [
        { text: 'Cancel' },
        {
          text: 'Remove', style: 'destructive',
          onPress: async () => {
            try {
              await firestore().collection(COLLECTIONS.USERS).doc(employee.id).delete();
            } catch (err) {
              Alert.alert('Error', err.message);
            }
          },
        },
      ],
    );
  };

  const renderEmployee = ({ item }) => (
    <View style={styles.card}>
      <View style={styles.avatar}>
        <Text style={styles.avatarText}>{item.name?.charAt(0)?.toUpperCase() ?? '?'}</Text>
      </View>
      <View style={styles.info}>
        <Text style={styles.name}>{item.name}</Text>
        <Text style={styles.meta}>ID: {item.employeeId}  ·  {item.email}</Text>
        {item.createdAt && (
          <Text style={styles.joined}>
            Joined {formatDate(item.createdAt.toDate?.().toISOString().slice(0, 10) ?? '')}
          </Text>
        )}
      </View>
      <TouchableOpacity onPress={() => confirmRemove(item)} style={styles.removeBtn}>
        <Text style={styles.removeTxt}>✕</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Employees</Text>
        <Text style={styles.count}>{employees.length} total</Text>
      </View>

      {/* Search */}
      <View style={styles.searchBox}>
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name, ID or email…"
          placeholderTextColor={COLORS.textSecondary}
          value={search}
          onChangeText={setSearch}
          clearButtonMode="while-editing"
        />
      </View>

      {loading ? (
        <ActivityIndicator color={COLORS.primary} style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filtered}
          keyExtractor={item => item.id}
          renderItem={renderEmployee}
          contentContainerStyle={styles.listContent}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Text style={styles.emptyText}>
                {search ? 'No results found.' : 'No employees registered yet.'}
              </Text>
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
    flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center',
    paddingHorizontal: 20, paddingVertical: 16,
  },
  title: { fontSize: 22, fontWeight: '800', color: COLORS.text },
  count: { fontSize: 14, color: COLORS.textSecondary, fontWeight: '600' },
  searchBox: { paddingHorizontal: 20, marginBottom: 12 },
  searchInput: {
    backgroundColor: COLORS.card, borderRadius: 12,
    paddingHorizontal: 14, paddingVertical: 11,
    fontSize: 15, color: COLORS.text,
    borderWidth: 1.5, borderColor: COLORS.border,
  },
  listContent: { paddingHorizontal: 20, paddingBottom: 32 },
  card: {
    backgroundColor: COLORS.card, borderRadius: 14,
    padding: 14, marginBottom: 10,
    flexDirection: 'row', alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.04,
    shadowRadius: 6, shadowOffset: { width: 0, height: 2 }, elevation: 1,
  },
  avatar: {
    width: 44, height: 44, borderRadius: 22,
    backgroundColor: COLORS.primary + '22',
    justifyContent: 'center', alignItems: 'center', marginRight: 12,
  },
  avatarText: { fontSize: 18, fontWeight: '700', color: COLORS.primary },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '700', color: COLORS.text },
  meta: { fontSize: 12, color: COLORS.textSecondary, marginTop: 2 },
  joined: { fontSize: 11, color: COLORS.textSecondary, marginTop: 2 },
  removeBtn: {
    width: 30, height: 30, borderRadius: 15,
    backgroundColor: COLORS.error + '15',
    justifyContent: 'center', alignItems: 'center',
  },
  removeTxt: { fontSize: 12, color: COLORS.error, fontWeight: '700' },
  empty: { alignItems: 'center', paddingTop: 60 },
  emptyText: { fontSize: 15, color: COLORS.textSecondary },
});

export default EmployeeManagement;
