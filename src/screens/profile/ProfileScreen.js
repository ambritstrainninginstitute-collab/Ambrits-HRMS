import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TextInput, TouchableOpacity,
  ScrollView, Alert, ActivityIndicator, KeyboardAvoidingView, Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { useAuth } from '../../context/AuthContext';
import { firestore } from '../../config/firebase';
import { COLORS, COLLECTIONS } from '../../utils/constants';

const ProfileScreen = () => {
  const insets = useSafeAreaInsets();
  const navigation = useNavigation();
  const { user, profile, isAdmin } = useAuth();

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
          jobTitle:   jobTitle.trim() || null,
          department: department.trim() || null,
        });
      setDirty(false);
      Alert.alert('Success', 'Profile updated successfully.');
    } catch (err) {
      Alert.alert('Error', 'Could not save changes. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const initials = (profile?.name ?? '?')
    .split(' ')
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View style={[styles.container, { paddingTop: insets.top }]}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
            <Text style={styles.backArrow}>←</Text>
          </TouchableOpacity>
          <Text style={styles.headerTitle}>My Profile</Text>
          <View style={{ width: 40 }} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={[styles.scroll, { paddingBottom: insets.bottom + 32 }]}
          keyboardShouldPersistTaps="handled"
        >
          {/* Avatar */}
          <View style={styles.avatarSection}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
            <Text style={styles.avatarName}>{profile?.name ?? ''}</Text>
            <View style={styles.rolePill}>
              <Text style={styles.roleText}>
                {profile?.role === 'admin' ? 'Administrator' : 'Employee'}
              </Text>
            </View>
          </View>

          {/* Read-only info */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Account Info</Text>
            <InfoRow label="Employee ID" value={profile?.employeeId ?? '—'} />
            <InfoRow label="Role" value={profile?.role === 'admin' ? 'Administrator' : 'Employee'} />
          </View>

          {/* Editable fields */}
          <View style={styles.card}>
            <Text style={styles.sectionTitle}>Personal Details</Text>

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
              note="Used for display. Login email can only be changed from account settings."
            />
            <Field
              label="Phone Number"
              value={phone}
              onChangeText={handleChange(setPhone)}
              placeholder="+60 12-345 6789"
              keyboardType="phone-pad"
              last={!isAdmin}
            />

            {isAdmin ? (
              <>
                <Field
                  label="Job Title"
                  value={jobTitle}
                  onChangeText={handleChange(setJobTitle)}
                  placeholder="e.g. Software Engineer"
                  autoCapitalize="words"
                />
                <Field
                  label="Department"
                  value={department}
                  onChangeText={handleChange(setDepartment)}
                  placeholder="e.g. Engineering"
                  autoCapitalize="words"
                  last
                />
              </>
            ) : (
              <>
                <InfoRow label="Job Title"  value={jobTitle  || '—'} />
                <InfoRow label="Department" value={department || '—'} last />
              </>
            )}
          </View>

          {/* Save button */}
          <TouchableOpacity
            style={[styles.saveBtn, (!dirty || saving) && styles.saveBtnDisabled]}
            onPress={handleSave}
            disabled={!dirty || saving}
            activeOpacity={0.8}
          >
            {saving ? (
              <ActivityIndicator color={COLORS.white} />
            ) : (
              <Text style={styles.saveBtnText}>Save Changes</Text>
            )}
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

const Field = ({ label, value, onChangeText, placeholder, keyboardType, autoCapitalize, note, last }) => (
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
    {note ? <Text style={styles.fieldNote}>{note}</Text> : null}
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
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backArrow: {
    fontSize: 20,
    color: COLORS.text,
    fontWeight: '600',
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: COLORS.text,
  },

  scroll: {
    padding: 16,
    gap: 14,
  },

  // Avatar section
  avatarSection: {
    alignItems: 'center',
    paddingVertical: 24,
  },
  avatar: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: COLORS.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 4 },
    elevation: 6,
  },
  avatarText: {
    fontSize: 28,
    fontWeight: '700',
    color: COLORS.white,
  },
  avatarName: {
    fontSize: 20,
    fontWeight: '700',
    color: COLORS.text,
    marginBottom: 6,
  },
  rolePill: {
    backgroundColor: COLORS.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 4,
    borderRadius: 20,
  },
  roleText: {
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.primary,
  },

  // Card
  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 18,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 3 },
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: COLORS.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 0.6,
    marginBottom: 14,
  },

  // Info rows (read-only)
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
  },
  infoLabel: {
    fontSize: 14,
    color: COLORS.textSecondary,
    fontWeight: '500',
  },
  infoValue: {
    fontSize: 14,
    fontWeight: '600',
    color: COLORS.text,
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
    fontSize: 12,
    fontWeight: '600',
    color: COLORS.textSecondary,
    marginBottom: 6,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  fieldInput: {
    fontSize: 15,
    color: COLORS.text,
    paddingVertical: 6,
    borderBottomWidth: 1.5,
    borderBottomColor: COLORS.border,
  },
  fieldNote: {
    fontSize: 11,
    color: COLORS.textMuted,
    marginTop: 4,
    fontStyle: 'italic',
  },

  // Save button
  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginTop: 4,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  saveBtnDisabled: {
    backgroundColor: COLORS.textMuted,
    shadowOpacity: 0,
    elevation: 0,
  },
  saveBtnText: {
    fontSize: 16,
    fontWeight: '700',
    color: COLORS.white,
  },
});

export default ProfileScreen;
