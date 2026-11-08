import React, { useState } from 'react';
import { format, parseISO } from 'date-fns';
import AttendanceService from '../../services/AttendanceService';
import SettingsService from '../../services/SettingsService';
import { statusForCheckIn } from './checkInStatus';

// `employee` is passed by HRMS only. With it, a day that has no record yet (Absent) can be filled in, and the day's
// status follows the new check-in time. Without it the modal behaves as the Attendance app always had it.
export default function EditAttendanceTimeModal({ record, dateKey, onClose, onSuccess, employee = null }) {
  const toDate = t => t?.toDate ? t.toDate() : (t ? new Date(t) : null);
  // getEmployeeHistory fills a missing day with a synthetic absent record that carries an id (`absent_<date>_<empId>`) but has no document.
  // HRMS fills missing days with a synthetic absent record (it has an id but no document behind it). A stored absent record
  // with no punch is also an "add", just on an existing document.
  const noDocument = Boolean(record.isSyntheticAbsent) || !(record.id || record.userId);
  const isNew = Boolean(employee) && (noDocument || (String(record.status).toLowerCase() === 'absent' && !record.checkInTime));
  const pad2 = (n) => String(n).padStart(2, '0');
  const shift = employee ? SettingsService.getSettingsForUser(employee, parseISO(dateKey)) : null;
  const shiftTime = (h, m, fallback) => (h === undefined ? fallback : `${pad2(h)}:${pad2(m ?? 0)}`);

  const currentIn = toDate(record.checkInTime) || new Date();
  const currentOut = toDate(record.checkOutTime) || new Date();

  // A new entry starts from the employee's own shift, not from the time of day it is being typed.
  const [inTimeStr, setInTimeStr] = useState(isNew ? shiftTime(shift?.startHour, shift?.startMinute, '09:00') : format(currentIn, 'HH:mm'));
  const [outTimeStr, setOutTimeStr] = useState(isNew ? shiftTime(shift?.endHour, shift?.endMinute, '18:00') : (currentOut ? format(currentOut, 'HH:mm') : '18:00'));
  const [adminNote, setAdminNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError('');

    try {
      // The times typed here are local office times. Building them with a trailing Z made them UTC, so 09:00 was saved as
      // 14:30 IST and every re-save of an unchanged record moved it another 5.5 hours.
      const checkInIso = new Date(`${dateKey}T${inTimeStr}:00`).toISOString();
      const checkOutIso = new Date(`${dateKey}T${outTimeStr}:00`).toISOString();

      await AttendanceService.updateAttendanceTimeByAdmin({
        dateKey,
        docId: employee && noDocument ? undefined : record.id || record.userId,
        checkInTimeStr: checkInIso,
        checkOutTimeStr: checkOutIso,
        adminNote: adminNote.trim() || 'Verified by Admin (CCTV)',
        ...(employee ? {
          status: statusForCheckIn(inTimeStr, shift),
          employee: {
            uid: employee.authUid || employee.attendanceUid || employee.uid || employee.id,
            employeeId: employee.employeeId,
            name: employee.name,
            hikvisionId: employee.hikvisionId,
          },
        } : {}),
      });

      if (onSuccess) onSuccess();
      onClose();
    } catch (err) {
      console.error('Failed to update attendance time:', err);
      setError(err.message || 'Failed to save attendance time.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(4px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      zIndex: 9999, padding: '16px'
    }}>
      <div style={{
        background: '#FFFFFF', borderRadius: 20, width: '100%', maxWidth: 460,
        boxShadow: '0 20px 40px rgba(0,0,0,0.2)', overflow: 'hidden',
        border: '1px solid #E2E8F0', animation: 'modalFadeIn 0.2s ease-out'
      }}>
        {/* Header */}
        <div style={{
          background: 'linear-gradient(135deg, #1E3A8A 0%, #0F172A 100%)',
          padding: '20px 24px', color: '#FFFFFF', position: 'relative'
        }}>
          <div style={{ fontSize: 18, fontWeight: 800 }}>{isNew ? 'Add Attendance' : 'Adjust Attendance Time'}</div>
          <div style={{ fontSize: 13, color: '#93C5FD', marginTop: 2 }}>
            {record.employeeName || 'Employee'} • {dateKey}
          </div>
          <button
            onClick={onClose}
            style={{
              position: 'absolute', top: 18, right: 20, background: 'rgba(255,255,255,0.15)',
              border: 'none', color: '#fff', width: 32, height: 32, borderRadius: 16,
              fontSize: 16, fontWeight: 800, cursor: 'pointer', display: 'flex',
              alignItems: 'center', justifyContent: 'center'
            }}>
            ✕
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSave} style={{ padding: '24px' }}>
          {/* Warning Banner for Auto Checked Out */}
          {isNew && (
            <div data-testid="manual-attendance-note" style={{
              background: '#ECFDF5', border: '1px solid #A7F3D0', borderRadius: 12,
              padding: '12px 14px', marginBottom: 20, fontSize: 12, color: '#065F46', fontWeight: 600, lineHeight: 1.4
            }}>
              No punch was recorded for this day. Saving adds this attendance and marks the day Present, or Late if the check-in is after the grace time.
            </div>
          )}
          {!isNew && (record.autoCheckedOut || !record.checkOutTime) && (
            <div style={{
              background: '#FEF3C7', border: '1px solid #FCD34D', borderRadius: 12,
              padding: '12px 14px', marginBottom: 20, display: 'flex', gap: 10, alignItems: 'flex-start'
            }}>
              <span style={{ fontSize: 18 }}>⚠️</span>
              <div style={{ fontSize: 12, color: '#92400E', fontWeight: 600, lineHeight: 1.4 }}>
                <strong>Forgot to Check Out:</strong> System auto checked out at 11:59 PM. Verify CCTV footage to set exact departure time.
              </div>
            </div>
          )}

          {error && (
            <div style={{ background: '#FEE2E2', color: '#991B1B', padding: '10px 14px', borderRadius: 10, fontSize: 13, fontWeight: 700, marginBottom: 16 }}>
              {error}
            </div>
          )}

          {/* Check-In Time */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 6, letterSpacing: 0.5 }}>
              CHECK-IN TIME
            </label>
            <input
              type="time"
              value={inTimeStr}
              onChange={e => setInTimeStr(e.target.value)}
              required
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 10,
                border: '1px solid #CBD5E1', fontSize: 15, fontWeight: 700,
                color: '#0F172A', outline: 'none', background: '#F8FAFC'
              }}
            />
          </div>

          {/* Check-Out Time */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 6, letterSpacing: 0.5 }}>
              CHECK-OUT TIME (VERIFIED FROM CCTV)
            </label>
            <input
              type="time"
              value={outTimeStr}
              onChange={e => setOutTimeStr(e.target.value)}
              required
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 10,
                border: '1px solid #CBD5E1', fontSize: 15, fontWeight: 700,
                color: '#0F172A', outline: 'none', background: '#F8FAFC'
              }}
            />
          </div>

          {/* Admin CCTV Verification Note */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: 12, fontWeight: 800, color: '#475569', marginBottom: 6, letterSpacing: 0.5 }}>
              ADMIN VERIFICATION NOTE{isNew ? ' (REQUIRED)' : ''}
            </label>
            <textarea
              placeholder={isNew ? 'e.g. Forgot to punch; client saw her in office. Times given by the client.' : 'e.g. Verified via CCTV camera #2: Employee left office building at 06:15 PM'}
              value={adminNote}
              onChange={e => setAdminNote(e.target.value)}
              required={isNew}
              data-testid="admin-note"
              rows={3}
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 10,
                border: '1px solid #CBD5E1', fontSize: 13, fontWeight: 600,
                color: '#0F172A', outline: 'none', resize: 'vertical'
              }}
            />
          </div>

          {/* Action Buttons */}
          <div style={{ display: 'flex', gap: 12, justifyContent: 'flex-end' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '10px 20px', borderRadius: 12, border: '1px solid #CBD5E1',
                background: '#F1F5F9', color: '#475569', fontSize: 14, fontWeight: 700, cursor: 'pointer'
              }}>
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              style={{
                padding: '10px 24px', borderRadius: 12, border: 'none',
                background: 'linear-gradient(135deg, #004AAD 0%, #1E3A8A 100%)',
                color: '#FFFFFF', fontSize: 14, fontWeight: 800, cursor: 'pointer',
                opacity: saving ? 0.7 : 1, boxShadow: '0 4px 12px rgba(0,74,173,0.3)'
              }}>
              {saving ? 'Saving...' : 'Save & Notify Employee'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
