import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import { toast } from '../../components/Toast';
import { WORK_STATUS } from '../../config/constants';

const STATUS_COLORS = {
  working:      { bg: '#ECFDF5', color: '#059669', dot: '#059669' },
  overtime:     { bg: '#F5F3FF', color: '#7C3AED', dot: '#7C3AED' },
  on_break:     { bg: '#FFFBEB', color: '#D97706', dot: '#D97706' },
  client_visit: { bg: '#FEF2F2', color: '#DC2626', dot: '#DC2626' },
  on_leave:     { bg: '#F0F9FF', color: '#0284C7', dot: '#0284C7' },
  offline:      { bg: '#F1F5F9', color: '#64748B', dot: '#94A3B8' },
};

const QUICK_STATUSES = [
  { key: WORK_STATUS.WORKING,      label: 'Working',       emoji: '💼' },
  { key: WORK_STATUS.ON_BREAK,     label: 'On Break',      emoji: '☕' },
  { key: WORK_STATUS.CLIENT_VISIT, label: 'Client Visit',  emoji: '🏢' },
  { key: WORK_STATUS.OVERTIME,     label: 'Overtime',      emoji: '🌙' },
];

export default function EmployeeDashboard() {
  const { profile } = useAuth();
  const [record,   setRecord]   = useState(null);
  const [loading,  setLoading]  = useState(true);
  const [actionLd, setActionLd] = useState(false);
  const [now,      setNow]      = useState(new Date());

  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!profile?.id) return;
    const unsub = AttendanceService.subscribeToTodayRecord(profile.id, (rec) => {
      setRecord(rec);
      setLoading(false);
    });
    return unsub;
  }, [profile?.id]);

  const handleCheckIn = async () => {
    setActionLd(true);
    try {
      await AttendanceService.checkIn(profile.id, profile.name);
      toast.success(`Welcome ${profile.name}! Attendance marked.`);
    } catch (err) {
      toast.error(err.message);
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
      toast.error(err.message);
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

  const checkedIn  = !!record?.checkInTimeMs;
  const checkedOut = !!record?.checkOutTimeMs;
  const workStatus = record?.workStatus || WORK_STATUS.OFFLINE;
  const statusInfo = STATUS_COLORS[workStatus] || STATUS_COLORS.offline;

  // Elapsed time
  let elapsed = '';
  if (checkedIn && !checkedOut) {
    const ms  = now.getTime() - record.checkInTimeMs;
    const hrs = Math.floor(ms / 3600000);
    const min = Math.floor((ms % 3600000) / 60000);
    const sec = Math.floor((ms % 60000) / 1000);
    elapsed = `${String(hrs).padStart(2, '0')}:${String(min).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
  }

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
          <div style={s.time}>{format(now, 'HH:mm')}</div>
        </div>
      </div>

      <div className="page-scroll" style={{ padding: '16px 16px 0' }}>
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
                    <div style={s.timeValue}>
                      {format(new Date(record.checkInTimeMs), 'HH:mm')}
                    </div>
                  </div>
                  {checkedOut ? (
                    <div style={s.timeCol}>
                      <div style={s.timeLabel}>Checked Out</div>
                      <div style={s.timeValue}>
                        {format(new Date(record.checkOutTimeMs), 'HH:mm')}
                      </div>
                    </div>
                  ) : (
                    <div style={s.timeCol}>
                      <div style={s.timeLabel}>Duration</div>
                      <div style={{ ...s.timeValue, fontVariantNumeric: 'tabular-nums' }}>{elapsed}</div>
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
                <button
                  className="btn btn-success btn-lg btn-full"
                  onClick={handleCheckIn}
                  disabled={actionLd}
                  style={{ marginTop: 16 }}
                >
                  {actionLd ? <span className="spinner" /> : '✅ Check In'}
                </button>
              ) : !checkedOut ? (
                <button
                  className="btn btn-error btn-lg btn-full"
                  onClick={handleCheckOut}
                  disabled={actionLd}
                  style={{ marginTop: 16 }}
                >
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
                <button
                  key={st.key}
                  onClick={() => handleStatusChange(st.key)}
                  style={{
                    ...s.statusBtn,
                    ...(workStatus === st.key ? s.statusBtnActive : {}),
                  }}
                >
                  <span>{st.emoji}</span>
                  <span style={{ fontSize: 12, fontWeight: 600 }}>{st.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Info block */}
        <div className="card" style={{ padding: 16, marginBottom: 16 }}>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 10, fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase' }}>
            Employee Details
          </div>
          <InfoRow label="Employee ID" value={profile?.employeeId || '—'} />
          <InfoRow label="Department"  value={profile?.department  || '—'} />
          <InfoRow label="Job Title"   value={profile?.jobTitle    || '—'} />
        </div>
      </div>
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
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: '20px 16px 14px',
    background: 'var(--primary)',
    color: '#fff',
  },
  greeting: { fontSize: 14, opacity: 0.85 },
  name:     { fontSize: 22, fontWeight: 800, marginTop: 2 },
  date:     { fontSize: 13, opacity: 0.85 },
  time:     { fontSize: 22, fontWeight: 700 },
  statusDot: { width: 10, height: 10, borderRadius: '50%' },
  timeRow:   { display: 'flex', gap: 16, flexWrap: 'wrap' },
  timeCol:   { flex: 1, minWidth: 80 },
  timeLabel: { fontSize: 12, color: 'var(--text-muted)', marginBottom: 2 },
  timeValue: { fontSize: 20, fontWeight: 700 },
  statusGrid: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 },
  statusBtn: {
    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4,
    padding: '12px 8px',
    background: 'var(--bg)',
    border: '1.5px solid var(--border)',
    borderRadius: 12,
    cursor: 'pointer',
    fontSize: 18,
    WebkitTapHighlightColor: 'transparent',
  },
  statusBtnActive: {
    background: 'var(--primary-light)',
    borderColor: 'var(--primary)',
  },
  doneBox: {
    display: 'flex', gap: 10, alignItems: 'center', justifyContent: 'center',
    background: 'var(--success-light)',
    borderRadius: 12, padding: '14px 16px', marginTop: 16,
    fontWeight: 600, color: 'var(--success)',
  },
};
