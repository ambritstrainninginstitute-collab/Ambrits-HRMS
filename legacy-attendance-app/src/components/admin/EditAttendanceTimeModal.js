import React, { useState } from 'react';
import {
  View, Text, StyleSheet, Modal, TouchableOpacity,
  TextInput, ActivityIndicator, Alert, ScrollView,
  KeyboardAvoidingView, Platform
} from 'react-native';
import { format } from 'date-fns';
import AttendanceService from '../../services/AttendanceService';
import { COLORS } from '../../utils/constants';

export default function EditAttendanceTimeModal({ record, dateKey, onClose, onSuccess }) {
  const toDate = t => t?.toDate ? t.toDate() : (t ? new Date(t) : null);
  
  const currentIn = toDate(record.checkInTime) || new Date();
  const currentOut = toDate(record.checkOutTime) || new Date();

  const [inHour, setInHour] = useState(format(currentIn, 'hh'));
  const [inMin, setInMin] = useState(format(currentIn, 'mm'));
  const [inAmPm, setInAmPm] = useState(format(currentIn, 'a'));

  const [outHour, setOutHour] = useState(currentOut ? format(currentOut, 'hh') : '06');
  const [outMin, setOutMin] = useState(currentOut ? format(currentOut, 'mm') : '00');
  const [outAmPm, setOutAmPm] = useState(currentOut ? format(currentOut, 'a') : 'PM');

  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);

  const convertTo24Hour = (hStr, mStr, ampm) => {
    let h = parseInt(hStr, 10) || 0;
    const m = parseInt(mStr, 10) || 0;
    if (ampm === 'PM' && h < 12) h += 12;
    if (ampm === 'AM' && h === 12) h = 0;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const in24 = convertTo24Hour(inHour, inMin, inAmPm);
      const out24 = convertTo24Hour(outHour, outMin, outAmPm);

      const checkInIso = `${dateKey}T${in24}:00.000Z`;
      const checkOutIso = `${dateKey}T${out24}:00.000Z`;

      await AttendanceService.updateAttendanceTimeByAdmin({
        dateKey,
        docId: record.id || record.userId,
        checkInTimeStr: checkInIso,
        checkOutTimeStr: checkOutIso,
        adminNote: adminNote.trim() || 'Verified by Admin (CCTV)'
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to update attendance time:', err);
      Alert.alert('Error', err.message || 'Failed to save attendance time.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <KeyboardAvoidingView 
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.overlay}
      >
        <View style={styles.card}>
          {/* Header */}
          <View style={styles.header}>
            <View>
              <Text style={styles.title}>Adjust Attendance Time</Text>
              <Text style={styles.subTitle}>{record.employeeName || 'Employee'} • {dateKey}</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Text style={styles.closeBtnTxt}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.body} keyboardShouldPersistTaps="handled">
            {/* Warning Banner */}
            {(record.autoCheckedOut || !record.checkOutTime) && (
              <View style={styles.warningBox}>
                <Text style={styles.warningIcon}>⚠️</Text>
                <Text style={styles.warningText}>
                  Forgot to Check Out: System auto checked out at 11:59 PM. Verify CCTV footage to set exact departure time.
                </Text>
              </View>
            )}

            {/* Check-In Time Pickers */}
            <Text style={styles.fieldLabel}>CHECK-IN TIME</Text>
            <View style={styles.timePickerRow}>
              <TextInput
                style={styles.timeInput}
                value={inHour}
                onChangeText={setInHour}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="HH"
              />
              <Text style={styles.colon}>:</Text>
              <TextInput
                style={styles.timeInput}
                value={inMin}
                onChangeText={setInMin}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="MM"
              />
              <View style={styles.ampmRow}>
                <TouchableOpacity
                  style={[styles.ampmBtn, inAmPm === 'AM' && styles.ampmBtnActive]}
                  onPress={() => setInAmPm('AM')}
                >
                  <Text style={[styles.ampmTxt, inAmPm === 'AM' && styles.ampmTxtActive]}>AM</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ampmBtn, inAmPm === 'PM' && styles.ampmBtnActive]}
                  onPress={() => setInAmPm('PM')}
                >
                  <Text style={[styles.ampmTxt, inAmPm === 'PM' && styles.ampmTxtActive]}>PM</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Check-Out Time Pickers */}
            <Text style={styles.fieldLabel}>CHECK-OUT TIME (CCTV VERIFIED)</Text>
            <View style={styles.timePickerRow}>
              <TextInput
                style={styles.timeInput}
                value={outHour}
                onChangeText={setOutHour}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="HH"
              />
              <Text style={styles.colon}>:</Text>
              <TextInput
                style={styles.timeInput}
                value={outMin}
                onChangeText={setOutMin}
                keyboardType="number-pad"
                maxLength={2}
                placeholder="MM"
              />
              <View style={styles.ampmRow}>
                <TouchableOpacity
                  style={[styles.ampmBtn, outAmPm === 'AM' && styles.ampmBtnActive]}
                  onPress={() => setOutAmPm('AM')}
                >
                  <Text style={[styles.ampmTxt, outAmPm === 'AM' && styles.ampmTxtActive]}>AM</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.ampmBtn, outAmPm === 'PM' && styles.ampmBtnActive]}
                  onPress={() => setOutAmPm('PM')}
                >
                  <Text style={[styles.ampmTxt, outAmPm === 'PM' && styles.ampmTxtActive]}>PM</Text>
                </TouchableOpacity>
              </View>
            </View>

            {/* Admin Verification Note */}
            <Text style={styles.fieldLabel}>ADMIN CCTV VERIFICATION NOTE</Text>
            <TextInput
              style={styles.noteInput}
              value={adminNote}
              onChangeText={setAdminNote}
              placeholder="e.g. CCTV verified: Employee left building at 06:15 PM"
              placeholderTextColor="#94A3B8"
              multiline
              numberOfLines={3}
            />

            {/* Action Buttons */}
            <View style={styles.btnRow}>
              <TouchableOpacity style={styles.cancelBtn} onPress={onClose} disabled={saving}>
                <Text style={styles.cancelBtnTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.saveBtn} onPress={handleSave} disabled={saving}>
                {saving ? (
                  <ActivityIndicator color="#FFF" />
                ) : (
                  <Text style={styles.saveBtnTxt}>Save Changes</Text>
                )}
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.65)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
  },
  card: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '100%',
    maxWidth: 440,
    maxHeight: '90%',
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
  },
  header: {
    backgroundColor: '#004AAD',
    paddingHorizontal: 20,
    paddingVertical: 18,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  title: {
    fontSize: 17,
    fontWeight: '800',
    color: '#FFFFFF',
  },
  subTitle: {
    fontSize: 12,
    color: '#BFDBFE',
    marginTop: 2,
    fontWeight: '600',
  },
  closeBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeBtnTxt: {
    color: '#FFF',
    fontSize: 15,
    fontWeight: '800',
  },
  body: {
    padding: 20,
  },
  warningBox: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 16,
  },
  warningIcon: {
    fontSize: 16,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
    lineHeight: 16,
  },
  fieldLabel: {
    fontSize: 11,
    fontWeight: '800',
    color: '#475569',
    letterSpacing: 0.5,
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  timePickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 18,
  },
  timeInput: {
    flex: 1,
    height: 46,
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '800',
    color: '#0F172A',
  },
  colon: {
    fontSize: 18,
    fontWeight: '800',
    color: '#64748B',
  },
  ampmRow: {
    flexDirection: 'row',
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    padding: 3,
    gap: 4,
  },
  ampmBtn: {
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
  },
  ampmBtnActive: {
    backgroundColor: '#004AAD',
  },
  ampmTxt: {
    fontSize: 12,
    fontWeight: '800',
    color: '#64748B',
  },
  ampmTxtActive: {
    color: '#FFF',
  },
  noteInput: {
    backgroundColor: '#F8FAFC',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    padding: 12,
    fontSize: 13,
    fontWeight: '600',
    color: '#0F172A',
    minHeight: 70,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
    marginBottom: 10,
  },
  cancelBtn: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#F1F5F9',
    alignItems: 'center',
  },
  cancelBtnTxt: {
    fontSize: 14,
    fontWeight: '700',
    color: '#64748B',
  },
  saveBtn: {
    flex: 1.5,
    paddingVertical: 12,
    borderRadius: 10,
    backgroundColor: '#004AAD',
    alignItems: 'center',
  },
  saveBtnTxt: {
    fontSize: 14,
    fontWeight: '800',
    color: '#FFF',
  },
});
