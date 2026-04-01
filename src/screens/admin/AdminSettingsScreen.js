/**
 * AdminSettingsScreen
 *
 * - Load/save office settings from Firestore /config/officeSettings
 * - Configure work start/end time, late grace period, min work hours
 * - View and update admin code from /config/adminCode
 */

import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, TextInput, Alert, ActivityIndicator,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { firestore } from '../../config/firebase';
import { COLORS } from '../../utils/constants';

const DEFAULT_SETTINGS = {
  startHour: 9,
  startMinute: 0,
  endHour: 18,
  endMinute: 0,
  lateGraceMinutes: 15,
  minWorkHours: 8,
};

const GRACE_OPTIONS   = [0, 5, 10, 15, 20, 30];
const MIN_WORK_OPTIONS = [4, 5, 6, 7, 8, 9, 10];

const AdminSettingsScreen = () => {
  const insets = useSafeAreaInsets();

  const [settings, setSettings]     = useState(DEFAULT_SETTINGS);
  const [loading, setLoading]       = useState(true);
  const [saving, setSaving]         = useState(false);

  // Load settings and admin code from Firestore
  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const settingsDoc = await firestore().collection('config').doc('officeSettings').get();
        if (!cancelled) {
          if (settingsDoc.exists) {
            setSettings({ ...DEFAULT_SETTINGS, ...settingsDoc.data() });
          }
        }
      } catch (err) {
        console.error('[AdminSettings] load error:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => { cancelled = true; };
  }, []);

  const handleSaveSettings = async () => {
    // Basic validation
    const { startHour, startMinute, endHour, endMinute } = settings;
    const startTotal = Number(startHour) * 60 + Number(startMinute);
    const endTotal   = Number(endHour)   * 60 + Number(endMinute);
    if (endTotal <= startTotal) {
      Alert.alert('Invalid Times', 'Work end time must be after work start time.');
      return;
    }
    setSaving(true);
    try {
      await firestore().collection('config').doc('officeSettings').set({
        startHour:         Number(settings.startHour),
        startMinute:       Number(settings.startMinute),
        endHour:           Number(settings.endHour),
        endMinute:         Number(settings.endMinute),
        lateGraceMinutes:  Number(settings.lateGraceMinutes),
        minWorkHours:      Number(settings.minWorkHours),
      });
      Alert.alert('Saved', 'Office settings have been updated.');
    } catch (err) {
      Alert.alert('Error', err?.message ?? 'Could not save settings.');
    } finally {
      setSaving(false);
    }
  };


  const updateSetting = (key, value) => {
    setSettings(prev => ({ ...prev, [key]: value }));
  };

  const StepperRow = ({ label, value, options, settingKey }) => (
    <View style={styles.stepperRow}>
      <Text style={styles.stepperLabel}>{label}</Text>
      <View style={styles.stepperOptions}>
        {options.map(opt => (
          <TouchableOpacity
            key={opt}
            style={[styles.stepperBtn, value === opt && styles.stepperBtnActive]}
            onPress={() => updateSetting(settingKey, opt)}
          >
            <Text style={[styles.stepperBtnTxt, value === opt && styles.stepperBtnTxtActive]}>
              {opt}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  if (loading) {
    return (
      <View style={[styles.container, styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator color={COLORS.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Settings</Text>
        <Text style={styles.subtitle}>Office configuration</Text>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scrollContent}>

        {/* Work Hours Card */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Work Hours</Text>

          {/* Start Time */}
          <Text style={styles.fieldLabel}>Work Start Time</Text>
          <View style={styles.timeRow}>
            <View style={styles.timeInputWrap}>
              <Text style={styles.timeInputLabel}>Hour (0–23)</Text>
              <TextInput
                style={styles.timeInput}
                value={String(settings.startHour)}
                onChangeText={v => {
                  const n = parseInt(v, 10);
                  if (!isNaN(n) && n >= 0 && n <= 23) updateSetting('startHour', n);
                  else if (v === '') updateSetting('startHour', 0);
                }}
                keyboardType="numeric"
                maxLength={2}
                placeholder="9"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            <Text style={styles.timeSeparator}>:</Text>
            <View style={styles.timeInputWrap}>
              <Text style={styles.timeInputLabel}>Minute (0/15/30/45)</Text>
              <TextInput
                style={styles.timeInput}
                value={String(settings.startMinute)}
                onChangeText={v => {
                  const n = parseInt(v, 10);
                  if (!isNaN(n) && n >= 0 && n <= 59) updateSetting('startMinute', n);
                  else if (v === '') updateSetting('startMinute', 0);
                }}
                keyboardType="numeric"
                maxLength={2}
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>

          {/* End Time */}
          <Text style={[styles.fieldLabel, { marginTop: 16 }]}>Work End Time</Text>
          <View style={styles.timeRow}>
            <View style={styles.timeInputWrap}>
              <Text style={styles.timeInputLabel}>Hour (0–23)</Text>
              <TextInput
                style={styles.timeInput}
                value={String(settings.endHour)}
                onChangeText={v => {
                  const n = parseInt(v, 10);
                  if (!isNaN(n) && n >= 0 && n <= 23) updateSetting('endHour', n);
                  else if (v === '') updateSetting('endHour', 0);
                }}
                keyboardType="numeric"
                maxLength={2}
                placeholder="18"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
            <Text style={styles.timeSeparator}>:</Text>
            <View style={styles.timeInputWrap}>
              <Text style={styles.timeInputLabel}>Minute (0/15/30/45)</Text>
              <TextInput
                style={styles.timeInput}
                value={String(settings.endMinute)}
                onChangeText={v => {
                  const n = parseInt(v, 10);
                  if (!isNaN(n) && n >= 0 && n <= 59) updateSetting('endMinute', n);
                  else if (v === '') updateSetting('endMinute', 0);
                }}
                keyboardType="numeric"
                maxLength={2}
                placeholder="0"
                placeholderTextColor={COLORS.textMuted}
              />
            </View>
          </View>
        </View>

        {/* Late Grace Period */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Late Grace Period</Text>
          <Text style={styles.cardDesc}>Check-ins within this many minutes of start time are marked Present.</Text>
          <StepperRow
            label="Grace minutes"
            value={settings.lateGraceMinutes}
            options={GRACE_OPTIONS}
            settingKey="lateGraceMinutes"
          />
        </View>

        {/* Minimum Work Hours */}
        <View style={styles.card}>
          <Text style={styles.cardTitle}>Minimum Work Hours</Text>
          <Text style={styles.cardDesc}>Minimum hours required for a full day of attendance.</Text>
          <StepperRow
            label="Hours"
            value={settings.minWorkHours}
            options={MIN_WORK_OPTIONS}
            settingKey="minWorkHours"
          />
        </View>

        {/* Save Settings Button */}
        <TouchableOpacity
          style={[styles.saveBtn, saving && styles.saveBtnDisabled]}
          onPress={handleSaveSettings}
          disabled={saving}
          activeOpacity={0.8}
        >
          {saving
            ? <ActivityIndicator color={COLORS.white} />
            : <Text style={styles.saveBtnTxt}>Save Settings</Text>
          }
        </TouchableOpacity>


      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.background },
  center: { justifyContent: 'center', alignItems: 'center' },

  header: {
    backgroundColor: COLORS.card,
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.border,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
  },
  title: { fontSize: 20, fontWeight: '800', color: COLORS.text },
  subtitle: { fontSize: 13, color: COLORS.textSecondary, marginTop: 2 },

  scrollContent: { padding: 16, paddingBottom: 40 },

  card: {
    backgroundColor: COLORS.card,
    borderRadius: 16,
    padding: 16,
    marginBottom: 14,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 2 },
  },
  cardTitle: { fontSize: 15, fontWeight: '700', color: COLORS.text, marginBottom: 4 },
  cardDesc: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 14, lineHeight: 17 },

  fieldLabel: { fontSize: 12, fontWeight: '600', color: COLORS.textSecondary, marginBottom: 8, textTransform: 'uppercase', letterSpacing: 0.3 },

  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  timeInputWrap: { flex: 1 },
  timeInputLabel: { fontSize: 10, color: COLORS.textMuted, marginBottom: 6 },
  timeInput: {
    backgroundColor: COLORS.background,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontSize: 18,
    fontWeight: '700',
    color: COLORS.text,
    textAlign: 'center',
  },
  timeSeparator: { fontSize: 22, fontWeight: '800', color: COLORS.textSecondary, marginTop: 16 },

  stepperRow: { marginTop: 8 },
  stepperLabel: { fontSize: 12, color: COLORS.textSecondary, marginBottom: 8 },
  stepperOptions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepperBtn: {
    paddingHorizontal: 16,
    paddingVertical: 9,
    borderRadius: 20,
    borderWidth: 1.5,
    borderColor: COLORS.border,
    backgroundColor: COLORS.background,
  },
  stepperBtnActive: {
    backgroundColor: COLORS.primary,
    borderColor: COLORS.primary,
  },
  stepperBtnTxt: { fontSize: 13, fontWeight: '600', color: COLORS.textSecondary },
  stepperBtnTxtActive: { color: COLORS.white },

  saveBtn: {
    backgroundColor: COLORS.primary,
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 14,
    elevation: 3,
    shadowColor: COLORS.primary,
    shadowOpacity: 0.3,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
  },
  saveBtnDisabled: { opacity: 0.6 },
  saveBtnTxt: { color: COLORS.white, fontSize: 15, fontWeight: '700', letterSpacing: 0.3 },

});

export default AdminSettingsScreen;
