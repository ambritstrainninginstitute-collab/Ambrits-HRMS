import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { getTodayKey } from '../../services/AttendanceService';
import LeaveService from '../../services/LeaveService';
import { toast } from '../../components/Toast';
import { WORK_STATUS } from '../../config/constants';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const STATUS_COLORS = {
  working:      { bg: '#ECFDF5', color: '#059669', dot: '#059669' },
  overtime:     { bg: '#F5F3FF', color: '#7C3AED', dot: '#7C3AED' },
  on_break:     { bg: '#FFFBEB', color: '#D97706', dot: '#D97706' },
  client_visit: { bg: '#FEF2F2', color: '#DC2626', dot: '#DC2626' },
  on_leave:     { bg: '#F0F9FF', color: '#0284C7', dot: '#0284C7' },
  offline:      { bg: '#F1F5F9', color: '#64748B', dot: '#94A3B8' },
};

const QUICK_STATUSES = [
  { key: WORK_STATUS.WORKING,      label: 'Working',      emoji: '💼' },
  { key: WORK_STATUS.ON_BREAK,     label: 'On Break',     emoji: '☕' },
  { key: WORK_STATUS.CLIENT_VISIT, label: 'Client Visit', emoji: '🏢' },
  { key: WORK_STATUS.OVERTIME,     label: 'Overtime',     emoji: '🌙' },
];

const LEAVE_TYPES = [
  { key: 'annual',    label: 'Annual Leave' },
  { key: 'sick',      label: 'Sick Leave' },
  { key: 'emergency', label: 'Emergency Leave' },
  { key: 'unpaid',    label: 'Unpaid Leave' },
];

function pad2(n) { return String(n).padStart(2, '0'); }
function fmtH(h, m) {
  const period = h >= 12 ? 'PM' : 'AM';
  const h12    = h % 12 || 12;
  return `${h12}:${pad2(m)} ${period}`;
}
function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c; // in meters
}


export default function EmployeeDashboard() {
  const { profile } = useAuth();
  const [record,     setRecord]     = useState(null);
  const [loading,    setLoading]    = useState(true);
  const [actionLd,   setActionLd]   = useState(false);
  const [now,        setNow]        = useState(new Date());
  const [officeSettings, setOfficeSettings] = useState({ startHour: 9, startMinute: 0, endHour: 18, endMinute: 0, lateGraceMinutes: 15 });
  const [checkInType, setCheckInType]       = useState('office');

  // Today's leave request
  const [todayLeave, setTodayLeave] = useState(null);

  // Leave modal
  const [leaveOpen,     setLeaveOpen]     = useState(false);
  const [leaveReason,   setLeaveReason]   = useState('');
  const [leaveType,     setLeaveType]     = useState('annual');
  const [leaveSaving,   setLeaveSaving]   = useState(false);

  // Tick every second
  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  // Office settings
  useEffect(() => {
    AttendanceService.getOfficeSettings().then(setOfficeSettings).catch(() => {});
  }, []);

  // Today's attendance record
  useEffect(() => {
    if (!profile?.id) return;
    const unsub = AttendanceService.subscribeToTodayRecord(profile.id, (rec) => {
      setRecord(rec);
      setLoading(false);
    });
    return unsub;
  }, [profile?.id]);

  // Today's leave request
  useEffect(() => {
    if (!profile?.id) return;
    const unsub = LeaveService.subscribeEmployeeDateRequest(profile.id, getTodayKey(), setTodayLeave);
    return unsub;
  }, [profile?.id]);

  const handleCheckIn = async () => {
    setActionLd(true);
    try {
      const customFields = {};

      if (checkInType === 'client_visit') {
        customFields.workStatus = WORK_STATUS.CLIENT_VISIT;
        customFields.isVirtual = true;
        customFields.isClientVisit = true;
      } else {
        // Office check-in type: verify IP and GPS
        if (officeSettings.enableIpVerification) {
          let clientIp = "";
          try {
            const res = await fetch('https://api.ipify.org?format=json');
            const data = await res.json();
            clientIp = data.ip;
          } catch (err) {
            throw new Error("Could not verify your network connection. Please connect to the office Wi-Fi.");
          }
          
          const allowedIps = (officeSettings.officeIp || "").split(',').map(ip => ip.trim());
          if (!allowedIps.includes(clientIp)) {
            throw new Error(`IP Verification failed. Connected via: ${clientIp || 'unknown'}. Please connect to the office Wi-Fi network.`);
          }
        }

        if (officeSettings.enableGpsVerification) {
          const getCoords = () => new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              (pos) => resolve(pos.coords),
              (err) => reject(new Error("Please enable location access in your browser to check in.")),
              { enableHighAccuracy: true, timeout: 10000 }
            );
          });
          
          const coords = await getCoords();
          const dist = calculateDistance(
            coords.latitude,
            coords.longitude,
            parseFloat(officeSettings.officeLatitude || 0),
            parseFloat(officeSettings.officeLongitude || 0)
          );
          
          const allowedRadius = parseFloat(officeSettings.allowedRadius || 50);
          if (dist > allowedRadius) {
            throw new Error(`You are outside the office range. Distance: ${Math.round(dist)}m. Limit: ${allowedRadius}m.`);
          }
        }
      }

      await AttendanceService.checkIn(profile.id, profile.name, {
        startHour:   officeSettings.startHour,
        startMinute: officeSettings.startMinute,
        gracePeriod: officeSettings.lateGraceMinutes,
      }, customFields);
      toast.success(`Welcome ${profile.name}! Attendance marked.`);
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setActionLd(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLd(true);
    try {
      const result = await AttendanceService.checkOut(profile.id);
      toast.success(`Goodbye ${profile.name}! Worked ${result.totalHours} hrs today.`);
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setActionLd(false);
    }
  };

  const handleStatusChange = async (statusKey) => {
    if (!record) return;
    try {
      await AttendanceService.updateWorkStatus(record.id, statusKey);
    } catch {
      toast.error('Failed to update status.');
    }
  };

  const handleLeaveSubmit = async (e) => {
    e.preventDefault();
    if (!leaveReason.trim()) { toast.error('Please enter a reason.'); return; }
    setLeaveSaving(true);
    try {
      await LeaveService.submitRequest(profile.id, profile.name, {
        date:   getTodayKey(),
        reason: leaveReason.trim(),
        type:   leaveType,
      });
      toast.success('Leave request submitted.');
      setLeaveOpen(false);
      setLeaveReason('');
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setLeaveSaving(false);
    }
  };

  const checkedIn  = !!record?.checkInTimeMs;
  const checkedOut = !!record?.checkOutTimeMs;
  const workStatus = record?.workStatus || WORK_STATUS.OFFLINE;
  const statusInfo = STATUS_COLORS[workStatus] || STATUS_COLORS.offline;

  // Elapsed time (HH:MM:SS)
  let elapsed = '';
  if (checkedIn && !checkedOut) {
    const ms  = now.getTime() - record.checkInTimeMs;
    const hrs = Math.floor(ms / 3600000);
    const min = Math.floor((ms % 3600000) / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    elapsed = `${pad2(hrs)}:${pad2(min)}:${pad2(sec)}`;
  }

  // Office hours display
  const lateAfterH = officeSettings.startHour;
  const lateAfterM = officeSettings.startMinute + (officeSettings.lateGraceMinutes || 15);
  const lateAfterHAdj = lateAfterH + Math.floor(lateAfterM / 60);
  const lateAfterMAdj = lateAfterM % 60;

  return (
    <div className="page">
      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={s.greeting}>Good {getGreeting()}, 👋</div>
          <div style={s.name}>{profile?.name}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={s.date}>{format(now, 'EEE, d MMM')}</div>
          <div style={s.time}>{format(now, 'hh:mm a')}</div>
        </div>
      </div>

      <div className="page-scroll" style={{ padding: '16px 16px 0' }}>

        {/* Office Hours Info */}
        <div style={s.officeCard}>
          <span style={{ fontSize: 14 }}>🏢</span>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)' }}>
              Office Hours: {fmtH(officeSettings.startHour, officeSettings.startMinute)} — {fmtH(officeSettings.endHour, officeSettings.endMinute)}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              Late after {fmtH(lateAfterHAdj, lateAfterMAdj)} · Min {officeSettings.minWorkHours || 8}h work
            </div>
          </div>
        </div>

        {/* Today's leave status */}
        {todayLeave && (
          <div style={{ ...s.leaveBanner, background: todayLeave.status === 'approved' ? 'var(--success-light)' : todayLeave.status === 'rejected' ? 'var(--error-light)' : 'var(--warning-light)' }}>
            <span style={{ fontSize: 16 }}>
              {todayLeave.status === 'approved' ? '✅' : todayLeave.status === 'rejected' ? '❌' : '⏳'}
            </span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: todayLeave.status === 'approved' ? 'var(--success)' : todayLeave.status === 'rejected' ? 'var(--error)' : 'var(--warning)' }}>
                Leave {todayLeave.status === 'approved' ? 'Approved' : todayLeave.status === 'rejected' ? 'Not Approved' : 'Pending Approval'}
              </div>
              {todayLeave.adminRemark && (
                <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>Admin: "{todayLeave.adminRemark}"</div>
              )}
            </div>
          </div>
        )}

        {/* Device Mismatch Banner */}
        {record?.deviceMismatch && (
          <div style={s.mismatchBanner}>
            <span style={{ fontSize: 16 }}>⚠️</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--warning)' }}>
                Device Mismatch Flagged
              </div>
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                Your check-in was recorded from an unauthorized device. Please ask your administrator to authorize this device.
              </div>
            </div>
          </div>
        )}

        {/* Status Card */}
        <div className="card" style={{ padding: 20, marginBottom: 16 }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 24 }}>
              <span className="spinner spinner-dark" />
            </div>
          ) : (
            <>
              {/* Status badge */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
                <div style={{ ...s.statusDot, background: statusInfo.dot }} />
                <span style={{ fontWeight: 600, color: statusInfo.color }}>
                  {workStatusLabel(workStatus)}
                </span>
                {record?.status && (
                  <span
                    className={`badge ${record.status === 'late' ? 'badge-warning' : 'badge-success'}`}
                    style={{ marginLeft: 'auto' }}
                  >
                    {record.status === 'late' ? 'Late' : 'On Time'}
                  </span>
                )}
              </div>

              {/* Check-in / out times */}
              {checkedIn && (
                <div style={s.timeRow}>
                  <div style={s.timeCol}>
                    <div style={s.timeLabel}>Checked In</div>
                    <div style={s.timeValue}>{format(new Date(record.checkInTimeMs), 'hh:mm a')}</div>
                  </div>
                  {checkedOut ? (
                    <div style={s.timeCol}>
                      <div style={s.timeLabel}>Checked Out</div>
                      <div style={s.timeValue}>{format(new Date(record.checkOutTimeMs), 'hh:mm a')}</div>
                    </div>
                  ) : (
                    <div style={s.timeCol}>
                      <div style={s.timeLabel}>Duration</div>
                      <div style={{ ...s.timeValue, fontVariantNumeric: 'tabular-nums', fontSize: 18 }}>{elapsed}</div>
                    </div>
                  )}
                  {checkedOut && (
                    <div style={s.timeCol}>
                      <div style={s.timeLabel}>Total Hours</div>
                      <div style={s.timeValue}>{record.totalHours}h</div>
                    </div>
                  )}
                </div>
              )}

              {/* Action button */}
              {!checkedIn ? (
                <>
                  <div style={{ display: 'flex', gap: 8, marginBottom: 12, marginTop: 12 }}>
                    <button 
                      onClick={() => setCheckInType('office')}
                      type="button"
                      style={{
                        flex: 1,
                        padding: '10px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        background: checkInType === 'office' ? 'var(--primary)' : '#fff',
                        color: checkInType === 'office' ? '#fff' : 'var(--text)'
                      }}
                    >
                      🏢 Office
                    </button>
                    <button 
                      onClick={() => setCheckInType('client_visit')}
                      type="button"
                      style={{
                        flex: 1,
                        padding: '10px',
                        borderRadius: '10px',
                        border: '1px solid var(--border)',
                        fontSize: '13px',
                        fontWeight: '700',
                        cursor: 'pointer',
                        background: checkInType === 'client_visit' ? '#DC2626' : '#fff',
                        color: checkInType === 'client_visit' ? '#fff' : 'var(--text)'
                      }}
                    >
                      🚗 Client Visit
                    </button>
                  </div>
                  <button className="btn btn-success btn-lg btn-full" onClick={handleCheckIn}
                    disabled={actionLd}>
                    {actionLd ? <span className="spinner" /> : '✅ Check In'}
                  </button>
                </>
              ) : !checkedOut ? (
                <button className="btn btn-error btn-lg btn-full" onClick={handleCheckOut}
                  disabled={actionLd} style={{ marginTop: 16 }}>
                  {actionLd ? <span className="spinner" /> : '🏁 Check Out'}
                </button>
              ) : (
                <div style={s.doneBox}>
                  <span style={{ fontSize: 20 }}>🎉</span>
                  <span>Day complete! See you tomorrow.</span>
                </div>
              )}
            </>
          )}
        </div>

        {/* Quick status buttons (only when checked in & not checked out) */}
        {checkedIn && !checkedOut && (
          <div className="card" style={{ padding: '16px 20px', marginBottom: 16 }}>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 12 }}>
              Update Status
            </div>
            <div style={s.statusGrid}>
              {QUICK_STATUSES.map((st) => (
                <button key={st.key} onClick={() => handleStatusChange(st.key)}
                  style={{ ...s.statusBtn, ...(workStatus === st.key ? s.statusBtnActive : {}) }}>
                  <span>{st.emoji}</span>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{st.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Leave Request Card */}
        {!todayLeave && (
          <div className="card" style={{ padding: 16, marginBottom: 16 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <div style={{ fontWeight: 700, fontSize: 15 }}>🌴 Request Leave</div>
                <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>For today or upcoming dates</div>
              </div>
              <button onClick={() => setLeaveOpen(true)}
                style={{ background: 'var(--primary-light)', color: 'var(--primary)', border: 'none', borderRadius: 8, padding: '8px 14px', fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                Request
              </button>
            </div>
          </div>
        )}

        {/* Employee Details */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase' }}>
            Employee Details
          </div>
          <InfoRow label="Employee ID" value={profile?.employeeId || profile?.id?.slice(0, 8).toUpperCase() || '—'} />
          <InfoRow label="Department"  value={profile?.department  || '—'} />
          <InfoRow label="Job Title"   value={profile?.jobTitle    || '—'} />
          {profile?.phone && <InfoRow label="Phone" value={profile.phone} />}
        </div>
      </div>

      {/* Leave Request Modal */}
      {leaveOpen && (
        <div className="modal-overlay modal-center" onClick={() => setLeaveOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <div style={{ textAlign: 'center', marginBottom: 16 }}>
              <div style={{ width: 56, height: 56, borderRadius: '50%', background: 'var(--success-light)', display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, marginBottom: 8 }}>🌴</div>
              <h3 style={{ fontSize: 18, fontWeight: 800 }}>Request Leave</h3>
              <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 4 }}>Submit a leave request for approval</p>
            </div>

            <form onSubmit={handleLeaveSubmit}>
              <div className="input-group">
                <label className="input-label">Leave Type</label>
                <select className="input" value={leaveType} onChange={(e) => setLeaveType(e.target.value)}>
                  {LEAVE_TYPES.map((t) => (
                    <option key={t.key} value={t.key}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div className="input-group">
                <label className="input-label">Reason *</label>
                <textarea
                  className="input"
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Briefly describe the reason for your leave..."
                  rows={3}
                  style={{ resize: 'none' }}
                />
              </div>

              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={leaveSaving}>
                {leaveSaving ? <span className="spinner" /> : 'Submit Request'}
              </button>
              <button type="button" className="btn btn-ghost btn-full" style={{ marginTop: 10 }}
                onClick={() => setLeaveOpen(false)}>
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoRow({ label, value }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
      <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>{label}</span>
      <span style={{ fontSize: 13, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  return 'Evening';
}

function workStatusLabel(s) {
  const map = {
    working:      'Working',
    on_break:     'On Break',
    overtime:     'Overtime',
    client_visit: 'Client Visit',
    on_leave:     'On Leave',
    offline:      'Not Checked In',
  };
  return map[s] || s;
}

const s = {
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: '20px 16px 14px',
    background: 'var(--primary)', color: '#fff',
  },
  greeting: { fontSize: 14, opacity: 0.85 },
  name:     { fontSize: 22, fontWeight: 800, marginTop: 2 },
  date:     { fontSize: 13, opacity: 0.85 },
  time:     { fontSize: 22, fontWeight: 700 },
  officeCard: {
    display: 'flex', gap: 10, alignItems: 'flex-start',
    background: 'var(--info-light)', borderRadius: 12,
    padding: '12px 14px', marginBottom: 12,
  },
  leaveBanner: {
    display: 'flex', gap: 10, alignItems: 'flex-start',
    borderRadius: 12, padding: '12px 14px', marginBottom: 12,
  },
  mismatchBanner: {
    display: 'flex', gap: 10, alignItems: 'flex-start',
    background: 'var(--warning-light)', borderRadius: 12,
    padding: '12px 14px', marginBottom: 12,
  },
  statusDot: { width: 10, height: 10, borderRadius: '50%' },
  timeRow:   { display: 'flex', gap: 16, flexWrap: 'wrap' },
  timeCol:   { flex: 1, minWidth: 80 },
  timeLabel: { fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 },
  timeValue: { fontSize: 20, fontWeight: 700 },
  statusGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  statusBtn: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
    padding: '12px 8px',
    background: 'var(--bg)', border: '1.5px solid var(--border)',
    borderRadius: 12, cursor: 'pointer', fontSize: 18,
    WebkitTapHighlightColor: 'transparent',
  },
  statusBtnActive: { background: 'var(--primary-light)', borderColor: 'var(--primary)' },
  doneBox: {
    display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center',
    background: 'var(--success-light)', borderRadius: 12,
    padding: '14px 16px', marginTop: 16,
    fontWeight: 600, color: 'var(--success)',
  },
};
