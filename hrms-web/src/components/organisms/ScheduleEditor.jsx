import React, { useState, useEffect } from 'react';
import { doc, updateDoc } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import Card from '../atoms/Card';
import Button from '../atoms/Button';
import Input from '../atoms/Input';
import Toggle from '../atoms/Toggle';
import { toast } from '../Toast';
import { getSafeErrorMessage } from '../../utils/errorHelpers';
import './ScheduleEditor.css';
import { salaryDayOf } from '../../services/salaryCycle';
import { db } from '../../modules/hrms/services/HrmsDataAdapter';

const DAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

// ── 12-Hour <-> 24-Hour Conversion Helpers ────────────────────────────────────
const hour24To12 = (h24, m24) => {
  const h = Number(h24) || 0;
  const m = Number(m24) || 0;
  const period = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return {
    hour12: String(h12).padStart(2, '0'),
    minute: String(m).padStart(2, '0'),
    period,
  };
};

const hour12To24 = (time12) => {
  let h12 = Number(time12?.hour12) || 9;
  const m = Number(time12?.minute) || 0;
  const period = time12?.period || 'AM';

  if (period === 'PM' && h12 < 12) h12 += 12;
  if (period === 'AM' && h12 === 12) h12 = 0;

  return { hour: h12, minute: m };
};

// ── 12-Hour Time Picker Component ─────────────────────────────────────────────
const selectStyle = {
  padding: '6px 8px',
  borderRadius: '8px',
  border: '1px solid #CBD5E1',
  backgroundColor: '#FFFFFF',
  color: '#0F172A',
  fontSize: '13px',
  fontWeight: '600',
  fontFamily: 'inherit',
  cursor: 'pointer',
  outline: 'none',
};

const periodSelectStyle = {
  ...selectStyle,
  backgroundColor: '#F1F5F9',
  borderColor: '#94A3B8',
  fontWeight: '700',
  color: '#004AAD',
};

function Time12Picker({ value, onChange, disabled, idPrefix }) {
  const hours = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0'));
  const minutes = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

  const curVal = value || { hour12: '09', minute: '00', period: 'AM' };

  return (
    <div style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
      <select
        value={curVal.hour12}
        onChange={(e) => onChange({ ...curVal, hour12: e.target.value })}
        disabled={disabled}
        data-testid={`${idPrefix}-hour`}
        style={selectStyle}
        aria-label="Hour"
      >
        {hours.map((h) => (
          <option key={h} value={h}>
            {h}
          </option>
        ))}
      </select>
      <span style={{ fontWeight: 800, color: '#64748B', fontSize: '14px' }}>:</span>
      <select
        value={curVal.minute}
        onChange={(e) => onChange({ ...curVal, minute: e.target.value })}
        disabled={disabled}
        data-testid={`${idPrefix}-min`}
        style={selectStyle}
        aria-label="Minute"
      >
        {minutes.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <select
        value={curVal.period}
        onChange={(e) => onChange({ ...curVal, period: e.target.value })}
        disabled={disabled}
        data-testid={`${idPrefix}-period`}
        style={periodSelectStyle}
        aria-label="AM or PM"
      >
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
}

export default function ScheduleEditor({ employee, isOpen, onClose, onSave, readOnly = false, hero = false }) {
  const [useCustomSchedule, setUseCustomSchedule] = useState(true);
  const [weeklySchedule, setWeeklySchedule] = useState({});
  const [salaryDay, setSalaryDay] = useState(10);
  const [lateGraceMinutes, setLateGraceMinutes] = useState(15);
  const [minWorkHours, setMinWorkHours] = useState(8);
  const [allowWFH, setAllowWFH] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    if (employee && isOpen) {
      const schedule = employee.workSchedule || {};
      const initialWeekly = schedule.weeklySchedule || {};

      setUseCustomSchedule(schedule.useCustomSchedule ?? true);

      const defaultWeekly = DAYS.reduce((acc, day) => {
        const dayData = initialWeekly[day] || {};
        const isSunday = day === 'sunday';

        const startH = dayData.startHour ?? schedule.startHour ?? 9;
        const startM = dayData.startMinute ?? schedule.startMinute ?? 0;
        const endH = dayData.endHour ?? schedule.endHour ?? 18;
        const endM = dayData.endMinute ?? schedule.endMinute ?? 0;

        acc[day] = {
          isOff: dayData.isOff ?? isSunday,
          startTime: hour24To12(startH, startM),
          endTime: hour24To12(endH, endM),
        };
        return acc;
      }, {});

      setWeeklySchedule(defaultWeekly);
      setSalaryDay(salaryDayOf(employee)); // the payroll salary day, so this screen and payroll never disagree
      setLateGraceMinutes(schedule.lateGraceMinutes ?? 15);
      setMinWorkHours(schedule.minWorkHours ?? 8);
      setAllowWFH(employee.allowWFH ?? false);
    }
  }, [employee, isOpen]);

  if (!isOpen || !employee) return null;

  const handleDayChange = (day, field, value) => {
    setWeeklySchedule((prev) => ({
      ...prev,
      [day]: { ...prev[day], [field]: value },
    }));
  };

  const copyMondayToWeekdays = () => {
    const mondayData = weeklySchedule.monday;
    if (!mondayData) return;
    setWeeklySchedule((prev) => {
      const next = { ...prev };
      ['tuesday', 'wednesday', 'thursday', 'friday'].forEach((day) => {
        next[day] = {
          isOff: mondayData.isOff,
          startTime: { ...mondayData.startTime },
          endTime: { ...mondayData.endTime },
        };
      });
      return next;
    });
    toast.info('Copied Monday timing to Tue-Fri');
  };

  const setStandardDefault = () => {
    setWeeklySchedule((prev) => {
      const next = { ...prev };
      DAYS.forEach((day) => {
        const isSunday = day === 'sunday';
        next[day] = {
          isOff: isSunday,
          startTime: { hour12: '09', minute: '00', period: 'AM' },
          endTime: { hour12: '06', minute: '00', period: 'PM' },
        };
      });
      return next;
    });
    toast.info('Applied Standard 09:00 AM - 06:00 PM Schedule');
  };

  const handleSave = async () => {
    if (readOnly) {
      toast.info('Strict Read-Only Mode (Testing): Database modifications are locked to protect client data.');
      return;
    }
    try {
      setIsSaving(true);

      const formattedWeekly = {};
      DAYS.forEach((day) => {
        const data = weeklySchedule[day];
        if (data.isOff) {
          formattedWeekly[day] = { isOff: true };
        } else {
          const start24 = hour12To24(data.startTime);
          const end24 = hour12To24(data.endTime);
          formattedWeekly[day] = {
            isOff: false,
            startHour: start24.hour,
            startMinute: start24.minute,
            endHour: end24.hour,
            endMinute: end24.minute,
          };
        }
      });

      const nowIso = new Date().toISOString();
      const currentSched = employee.workSchedule || {};
      const historyEntry = currentSched.useCustomSchedule ? {
        effectiveFrom: currentSched.effectiveFrom || employee.createdAt?.toDate?.().toISOString() || '2026-07-27T00:00:00.000Z',
        effectiveUntil: nowIso,
        weeklySchedule: currentSched.weeklySchedule || {},
        useCustomSchedule: true,
        lateGraceMinutes: currentSched.lateGraceMinutes ?? 15,
        minWorkHours: currentSched.minWorkHours ?? 8,
      } : null;

      const existingHistory = Array.isArray(currentSched.scheduleHistory) ? currentSched.scheduleHistory : [];
      const updatedHistory = historyEntry ? [...existingHistory, historyEntry] : existingHistory;

      // Extract flat fallback from Monday or first active day
      const firstActiveDay = DAYS.find(d => formattedWeekly[d] && !formattedWeekly[d].isOff);
      const fallbackStartH = firstActiveDay ? formattedWeekly[firstActiveDay].startHour : 9;
      const fallbackStartM = firstActiveDay ? formattedWeekly[firstActiveDay].startMinute : 0;
      const fallbackEndH = firstActiveDay ? formattedWeekly[firstActiveDay].endHour : 18;
      const fallbackEndM = firstActiveDay ? formattedWeekly[firstActiveDay].endMinute : 0;

      const updateData = {
        'workSchedule.useCustomSchedule': useCustomSchedule,
        'workSchedule.salaryDay': Number(salaryDay),
        'workSchedule.weeklySchedule': formattedWeekly,
        'workSchedule.startHour': fallbackStartH,
        'workSchedule.startMinute': fallbackStartM,
        'workSchedule.endHour': fallbackEndH,
        'workSchedule.endMinute': fallbackEndM,
        'workSchedule.lateGraceMinutes': Number(lateGraceMinutes),
        'workSchedule.minWorkHours': Number(minWorkHours),
        'workSchedule.effectiveFrom': nowIso,
        'workSchedule.updatedAt': nowIso,
        'workSchedule.scheduleHistory': updatedHistory,
        allowWFH,
      };

      const docRef = doc(firestore, 'users', employee.uid || employee.id);
      await updateDoc(docRef, updateData);
      // Keep HR's copy in step: payroll, leave, attendance and the profile read hrms_employees.salaryDay first.
      // HR files someone under their employee ID or, for a login-only joiner, their login uid: try both before giving up.
      const dayPatch = { salaryDay: Number(salaryDay), cycleCutoffDay: Number(salaryDay) };
      const loginId = employee.uid || employee.id;
      await db.updateEmployee(employee.employeeId || loginId, dayPatch)
        .catch((e) => (employee.employeeId && loginId && /no employee matches/.test(e?.message || '') ? db.updateEmployee(loginId, dayPatch) : Promise.reject(e)))
        .catch((e) => toast.warning('Salary day saved for attendance only', `Payroll still has day ${salaryDayOf(employee)}: ${e?.message || getSafeErrorMessage(e)}`));

      // `toast` is an object (toast.success / toast.error); calling it like a function threw, so after a save the message never
      // showed and the window never closed.
      toast.success('Schedule saved', `${employee.name || 'Employee'}'s work rules are updated — effective from now.`);
      if (onSave) onSave();
      onClose();
    } catch (error) {
      toast.error('Schedule not saved', getSafeErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="schedule-editor-overlay" onClick={onClose} data-testid="schedule-overlay">
      <div
        className="schedule-editor-modal"
        data-testid="schedule-editor-modal"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: '620px',
          borderRadius: '16px',
          overflow: 'hidden',
          background: '#FFFFFF',
          boxShadow: '0 25px 50px -12px rgba(15, 23, 42, 0.25)',
        }}
      >
        {hero && (
          <div className="hrms-modal-hero">
            <span className="hrms-modal-hero-icon">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            </span>
            <div className="hrms-modal-hero-text">
              <h3>{`Work Schedule — ${employee.name || 'Employee'}`}</h3>
              <p>Custom daily shift timings for this employee.</p>
            </div>
            <button type="button" aria-label="Close" className="hrms-modal-hero-close" onClick={onClose}>✕</button>
          </div>
        )}
        <Card title={`Work Schedule — ${employee.name || 'Employee'}`}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', maxHeight: '78vh', overflowY: 'auto', padding: '4px 8px' }}>
            
            {readOnly && (
              <div style={{ background: '#EFF6FF', border: '1px solid #BFDBFE', borderRadius: '8px', padding: '8px 12px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '12px', color: '#1E40AF' }}>
                <span>🔒</span>
                <span><strong>Strict Read-Only Test Mode:</strong> Live custom schedule inspected directly from Firestore. Modifications are disabled to protect client data.</span>
              </div>
            )}

            {/* Custom Schedule Master Toggle */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justify: 'space-between',
                padding: '12px 16px',
                borderRadius: '12px',
                background: useCustomSchedule ? '#EFF6FF' : '#F8FAFC',
                border: `1px solid ${useCustomSchedule ? '#BFDBFE' : '#E2E8F0'}`,
              }}
            >
              <div>
                <div style={{ fontSize: '15px', fontWeight: '700', color: '#0F172A' }}>Enable Custom Schedule</div>
                <div style={{ fontSize: '12px', color: '#64748B' }}>
                  {useCustomSchedule ? 'Individual daily timings active' : 'Uses global office default hours'}
                </div>
              </div>
              <Toggle
                checked={useCustomSchedule}
                onChange={setUseCustomSchedule}
                data-testid="use-custom-schedule-toggle"
              />
            </div>

            {useCustomSchedule && (
              <>
                {/* Action Buttons */}
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '13px', fontWeight: '700', color: '#334155', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
                    12-Hour Shift Timings
                  </span>
                  <div style={{ display: 'flex', gap: '8px' }}>
                    <Button size="small" variant="secondary" onClick={setStandardDefault} data-testid="set-standard-btn">
                      Default 9 AM–6 PM
                    </Button>
                    <Button size="small" variant="secondary" onClick={copyMondayToWeekdays} data-testid="copy-monday-btn">
                      Copy Mon to Tue–Fri
                    </Button>
                  </div>
                </div>

                {/* Day-by-Day 12-Hour Schedule List */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {DAYS.map((day) => {
                    const dayData = weeklySchedule[day] || {};
                    const isOff = dayData.isOff || false;

                    return (
                      <div
                        key={day}
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justify: 'space-between',
                          gap: '12px',
                          padding: '10px 14px',
                          borderRadius: '10px',
                          border: '1px solid',
                          borderColor: isOff ? '#FCA5A5' : '#E2E8F0',
                          backgroundColor: isOff ? '#FEF2F2' : '#FFFFFF',
                          transition: 'all 0.15s ease',
                        }}
                      >
                        <div style={{ width: '85px', textTransform: 'capitalize', fontWeight: '700', fontSize: '14px', color: isOff ? '#991B1B' : '#0F172A' }}>
                          {day}
                        </div>

                        {isOff ? (
                          <div style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
                            <span
                              style={{
                                padding: '4px 12px',
                                borderRadius: '99px',
                                background: '#FEE2E2',
                                color: '#991B1B',
                                fontSize: '12px',
                                fontWeight: '700',
                                letterSpacing: '0.3px',
                              }}
                            >
                              🌴 OFF DAY / HOLIDAY
                            </span>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', gap: '8px', flex: 1, alignItems: 'center' }}>
                            <Time12Picker
                              value={dayData.startTime}
                              onChange={(val) => handleDayChange(day, 'startTime', val)}
                              idPrefix={`start-${day}`}
                            />
                            <span style={{ color: '#94A3B8', fontWeight: '800' }}>–</span>
                            <Time12Picker
                              value={dayData.endTime}
                              onChange={(val) => handleDayChange(day, 'endTime', val)}
                              idPrefix={`end-${day}`}
                            />
                          </div>
                        )}

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <span style={{ fontSize: '12px', fontWeight: '600', color: isOff ? '#991B1B' : '#64748B' }}>
                            {isOff ? 'Off Day' : 'Workday'}
                          </span>
                          <Toggle
                            checked={isOff}
                            onChange={(val) => handleDayChange(day, 'isOff', val)}
                            data-testid={`off-toggle-${day}`}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* General Settings */}
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))',
                gap: '12px',
                marginTop: '8px',
                padding: '14px',
                borderRadius: '12px',
                background: '#F8FAFC',
                border: '1px solid #E2E8F0',
              }}
            >
              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                  Salary Cycle Day
                </label>
                <select
                  value={salaryDay}
                  onChange={(e) => setSalaryDay(e.target.value)}
                  style={{ ...selectStyle, width: '100%', height: '38px' }}
                  data-testid="salary-day-select"
                >
                  {Array.from({ length: 28 }, (_, i) => i + 1).map((day) => (
                    <option key={day} value={day}>
                      Day {day} of month
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                  Late Grace (Mins)
                </label>
                <Input
                  type="number"
                  value={lateGraceMinutes}
                  onChange={(e) => setLateGraceMinutes(e.target.value)}
                  data-testid="late-grace-input"
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                  Min Work Hours
                </label>
                <Input
                  type="number"
                  step="0.5"
                  value={minWorkHours}
                  onChange={(e) => setMinWorkHours(e.target.value)}
                  data-testid="min-work-hours-input"
                />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
                <label style={{ display: 'block', marginBottom: '6px', fontSize: '12px', fontWeight: '700', color: '#475569' }}>
                  Allow WFH
                </label>
                <Toggle
                  checked={allowWFH}
                  onChange={setAllowWFH}
                  data-testid="allow-wfh-toggle"
                />
              </div>
            </div>

            {/* Footer Actions */}
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px', marginTop: '12px' }}>
              <Button variant="secondary" onClick={onClose} disabled={isSaving} data-testid="cancel-btn">
                Cancel
              </Button>
              <Button
                variant="primary"
                onClick={handleSave}
                disabled={isSaving || readOnly}
                title={readOnly ? 'Testing Mode: Modifications disabled' : undefined}
                data-testid="save-btn"
                style={readOnly ? { opacity: 0.65, cursor: 'not-allowed' } : undefined}
              >
                {readOnly ? 'Save (Locked in Test Mode)' : isSaving ? 'Saving...' : 'Save Schedule'}
              </Button>
            </div>

          </div>
        </Card>
      </div>
    </div>
  );
}
