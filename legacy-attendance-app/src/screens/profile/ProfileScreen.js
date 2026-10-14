import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { firestore } from '../../config/firebase';
import SettingsService from '../../services/SettingsService';
import { COLORS, COLLECTIONS } from '../../utils/constants';

const ProfileScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, profile, isAdmin, logout } = useAuth();

  const [isEditing,  setIsEditing]  = useState(false);
  const [name,       setName]       = useState('');
  const [email,      setEmail]      = useState('');
  const [phone,      setPhone]      = useState('');
  const [jobTitle,   setJobTitle]   = useState('');
  const [department, setDepartment] = useState('');
  const [saving,     setSaving]     = useState(false);
  const [dirty,      setDirty]      = useState(false);

  // Populate fields from profile on mount / profile update
  useEffect(() => {
    if (!profile) return;
    setName(profile.name ?? '');
    setEmail(profile.email ?? '');
    setPhone(profile.phone ?? '');
    setJobTitle(profile.jobTitle ?? '');
    setDepartment(profile.department ?? '');
    setDirty(false);
  }, [profile]);

  const handleChange = (setter) => (value) => {
    setter(value);
    setDirty(true);
  };

  const handleSave = async () => {
    const trimmedName = name.trim();
    if (!trimmedName) {
      Alert.alert('Validation', 'Name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      await firestore()
        .collection(COLLECTIONS.USERS)
        .doc(user.uid)
        .update({
          name:       trimmedName,
          email:      email.trim(),
          phone:      phone.trim() || null,
          // We only allow editing Name, Email, and Phone as per requested change.
          // Job Title and Department are display-only here.
        });
      setDirty(false);
      setIsEditing(false);
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (err) {
      Alert.alert('Error', 'Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleEdit = () => {
    if (isEditing && dirty) {
      handleSave();
    } else {
      setIsEditing(!isEditing);
    }
  };

  const handleLogout = () => {
    Alert.alert('Sign Out', 'Are you sure you want to sign out?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: logout },
    ]);
  };

  const initials = (profile?.name ?? '?')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  const avatarBg = COLORS.primary;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }} activeOpacity={0.7}>
            <Text style={styles.backArrow}>‹</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Profile</Text>
          <TouchableOpacity 
            onPress={toggleEdit} 
            disabled={saving}
            style={[styles.editBtn, isEditing && styles.saveModeBtn]}
          >
            {saving ? (
              <ActivityIndicator size="small" color={COLORS.white} />
            ) : (
              <Text style={[styles.editBtnText, isEditing && styles.saveModeBtnText]}>
                {isEditing ? 'Save' : 'Edit'}
              </Text>
            )}
          </TouchableOpacity>
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Professional Avatar Section (from Admin-style) */}
          <View style={styles.profileHeader}>
            <View style={[styles.avatarRing, { borderColor: avatarBg + '35' }]}>
              <View style={[styles.avatar, { backgroundColor: avatarBg + '20' }]}>
                <Text style={[styles.avatarText, { color: avatarBg }]}>{initials || '?'}</Text>
              </View>
            </View>
            <Text style={styles.empName}>{profile?.name ?? '—'}</Text>
            <View style={[styles.roleBadge, { backgroundColor: COLORS.primaryLight, borderColor: COLORS.primary + '50' }]}>
              <Text style={styles.roleBadgeTxt}>
                {profile?.role === 'admin' ? 'Administrator' : 'Employee'}
              </Text>
            </View>
          </View>

          {/* Account Card (Read-only) */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Account Information</Text>
            <View style={styles.grid}>
              <GridItem label="Employee ID" value={profile?.employeeId ?? '—'} />
              <GridItem label="Role" value={profile?.role === 'admin' ? 'Admin' : 'Employee'} />
            </View>
          </View>

          {/* Personal Card (Editable) */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Personal Details</Text>
            {isEditing ? (
              <>
                <Field
                  label="Full Name"
                  value={name}
                  onChangeText={handleChange(setName)}
                  placeholder="Your full name"
                  autoCapitalize="words"
                />
                <Field
                  label="Email"
                  value={email}
                  onChangeText={handleChange(setEmail)}
                  placeholder="your@email.com"
                  keyboardType="email-address"
                  autoCapitalize="none"
                />
                <Field
                  label="Phone Number"
                  value={phone}
                  onChangeText={handleChange(setPhone)}
                  placeholder="+60 123 4567"
                  keyboardType="phone-pad"
                  last
                />
              </>
            ) : (
              <>
                <InfoRow label="Full Name" value={name || '—'} />
                <InfoRow label="Email"     value={email || '—'} />
                <InfoRow label="Phone"     value={phone || '—'} last />
              </>
            )}
          </View>

          {/* Work Card (Read-only) */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Work Details</Text>
            <View style={styles.grid}>
              <GridItem label="Job Title"  value={jobTitle || '—'} />
              <GridItem label="Department" value={department || '—'} />
            </View>
          </View>

          {/* Work Schedule Card (Read-only) — Only for Employees */}
          {!isAdmin && (
            <View style={styles.card}>
              <View style={styles.schedHeader}>
                <Text style={styles.sectionTitle}>Work Schedule</Text>
                {profile?.workSchedule?.useCustomSchedule && (
                  <View style={styles.customBadge}>
                    <Text style={styles.customBadgeTxt}>Custom</Text>
                  </View>
                )}
              </View>
              {(() => {
                const sched = SettingsService.getSettingsForUser(profile);
                const p2 = (n) => String(n ?? 0).padStart(2, '0');
                const isCustom = profile?.workSchedule?.useCustomSchedule === true;
                return (
                  <>
                    <View style={styles.grid}>
                      <GridItem label="Shift Start" value={`${p2(sched.startHour)}:${p2(sched.startMinute)}`} />
                      <GridItem label="Shift End"   value={`${p2(sched.endHour)}:${p2(sched.endMinute)}`} />
                    </View>
                    {!isCustom && (
                      <Text style={styles.schedNote}>Global office hours apply.</Text>
                    )}
                  </>
                );
              })()}
            </View>
          )}

          {/* Sign Out Button */}
          <TouchableOpacity
            style={styles.logoutBtn}
            onPress={handleLogout}
            activeOpacity={0.7}
          >
            <Text style={styles.logoutBtnText}>Sign Out</Text>
          </TouchableOpacity>

        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
};

// ── Sub-components ────────────────────────────────────────────────────────────

const InfoRow = ({ label, value, last }) => (
  <View style={[styles.infoRow, last && { borderBottomWidth: 0 }]}>
    <Text style={styles.infoLabel}>{label}</Text>
    <Text style={styles.infoValue}>{value}</Text>
  </View>
);

const GridItem = ({ label, value }) => (
  <View style={styles.gridItem}>
    <Text style={styles.gridLabel}>{label}</Text>
    <Text style={styles.gridValue}>{value}</Text>
  </View>
);

const Field = ({ label, value, onChangeText, placeholder, keyboardType, autoCapitalize, last }) => (
  <View style={[styles.fieldWrap, !last && styles.fieldBorder]}>
    <Text style={styles.fieldLabel}>{label}</Text>
    <TextInput
      style={styles.fieldInput}
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={COLORS.textMuted}
      keyboardType={keyboardType ?? 'default'}
      autoCapitalize={autoCapitalize ?? 'sentences'}
      returnKeyType="done"
    />
  </View>
);

// ── Styles ────────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.background,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    backgroundColor: COLORS.card,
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
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: COLORS.text,
  },
  editBtn: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.primary,
  },
  saveModeBtn: {
    backgroundColor: COLORS.success,
    borderColor: COLORS.success,
  },
  editBtnText: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.primary,
  },
  saveModeBtnText: {
    color: COLORS.white,
  },

  scroll: {
    padding: 16,
    gap: 16,
  },

  // Profile Header (Styled like Admin-view)
  profileHeader: {
    alignItems: 'center',
    paddingVertical: 20,
    backgroundColor: COLORS.card,
    borderRadius: 24,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
  },
  avatarRing: {
    width: 90,
    height: 90,
    borderRadius: 45,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    justifyContent: 'center',
    alignItems: 'center',
  },
  avatarText: { fontSize: 28, fontWeight: '800' },
  empName: { fontSize: 22, fontWeight: '800', color: COLORS.text, textAlign: 'center', marginBottom: 8 },
  roleBadge: {
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 20,
    borderWidth: 1,
  },
  roleBadgeTxt: { fontSize: 11, fontWeight: '800', color: COLORS.primary, textTransform: 'uppercase', letterSpacing: 0.5 },

  // Card
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 20,
    padding: 20,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.03,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 2 },
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '800',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginBottom: 16,
  },

  // Grid Info
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  gridItem: {
    width: '50%',
    marginBottom: 4,
  },
  gridLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    marginBottom: 4,
  },
  gridValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
  },

  // Info rows
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '600',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '700',
    color: COLORS.text,
    flex: 1,
    textAlign: 'right',
  },

  // Editable fields
  fieldWrap: {
    paddingVertical: 10,
  },
  fieldBorder: {
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: COLORS.primary,
    marginBottom: 6,
    textTransform: 'uppercase',
  },
  fieldInput: {
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 8,
    paddingHorizontal: 0,
    fontWeight: '600',
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.primary + '30',
  },

  // Sign out button
  logoutBtn: {
    marginTop: 10,
    paddingVertical: 16,
    borderRadius: 16,
    backgroundColor: COLORS.errorLight,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: COLORS.error + '20',
  },
  logoutBtnText: {
    fontSize: 15,
    fontWeight: '700',
    color: COLORS.error,
  },

  // Schedule extras
  schedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  customBadge: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: COLORS.primary + '30',
    marginTop: -16, // align with section title
  },
  customBadgeTxt: {
    fontSize: 9,
    fontWeight: '800',
    color: COLORS.primary,
    textTransform: 'uppercase',
  },
  schedNote: {
    fontSize: 11,
    color: COLORS.textMuted,
    fontStyle: 'italic',
    marginTop: 12,
  },
});

export default ProfileScreen;
