import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { computeWorkBreak, buildTimeline, fmtMins } from '../../services/AttendanceService';

const STATUS_BADGE = {
  present: { bg: '#ECFDF5', color: '#059669' },
  late:    { bg: '#FFFBEB', color: '#D97706' },
  absent:  { bg: '#FEF2F2', color: '#DC2626' },
};

export default function HistoryScreen() {
  const { profile } = useAuth();
  const [records,    setRecords]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [expandedId, setExpandedId] = useState(null);

  useEffect(() => {
    if (!profile?.id) return;
    AttendanceService.getHistory(profile.id, 90)
      .then((data) => { setRecords(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [profile?.id]);

  // Summary stats
  const stats = useMemo(() => {
    const withCheckIn  = records.filter((r) => r.checkInTimeMs || r.checkInTime);
    const present      = records.filter((r) => r.status === 'present').length;
    const late         = records.filter((r) => r.status === 'late').length;
    const onLeave      = records.filter((r) => r.status === 'on_leave').length;
    const total        = withCheckIn.length;
    const rate         = total > 0 ? Math.round((present + late) / total * 100) : 0;
    return { present, late, onLeave, rate, total };
  }, [records]);

  return (
    <div className="page">
      {/* Header */}
      <div style={{ background: 'var(--primary)', color: '#fff', padding: '20px 16px 16px' }}>
        <div style={{ fontSize: 14, opacity: 0.85 }}>Attendance</div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>History</div>
      </div>

      <div className="page-scroll">
        {/* Stats row */}
        {!loading && records.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, padding: '14px 16px 0' }}>
            <StatCard value={stats.present} label="Present"  color="#059669" />
            <StatCard value={stats.late}    label="Late"     color="#D97706" />
            <StatCard value={stats.onLeave} label="Leave"    color="#2563EB" />
            <StatCard
              value={`${stats.rate}%`}
              label="Rate"
              color={stats.rate >= 80 ? '#059669' : '#D97706'}
            />
          </div>
        )}

        {loading ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 40 }}>
            <span className="spinner spinner-dark" />
          </div>
        ) : records.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📅</div>
            <div className="title">No attendance records</div>
            <div className="sub">Your attendance history will appear here.</div>
          </div>
        ) : (
          <div style={{ padding: '12px 16px 0' }}>
            {records.map((rec) => (
              <RecordCard
                key={rec.id}
                record={rec}
                expanded={expandedId === rec.id}
                onToggle={() => setExpandedId(expandedId === rec.id ? null : rec.id)}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RecordCard({ record, expanded, onToggle }) {
  const checkIn  = record.checkInTimeMs  ? new Date(record.checkInTimeMs)  : (record.checkInTime?.toDate  ? record.checkInTime.toDate()  : record.checkInTime  ? new Date(record.checkInTime)  : null);
  const checkOut = record.checkOutTimeMs ? new Date(record.checkOutTimeMs) : (record.checkOutTime?.toDate ? record.checkOutTime.toDate() : record.checkOutTime ? new Date(record.checkOutTime) : null);

  let dateLabel = record.date;
  try { dateLabel = format(parseISO(record.date), 'EEEE, d MMMM yyyy'); } catch {}

  const { workMins, breakMins } = computeWorkBreak(record);
  const timeline = buildTimeline(record);

  const badge = STATUS_BADGE[record.status] || { bg: '#F1F5F9', color: '#94A3B8' };
  const statusText = record.status ? record.status.charAt(0).toUpperCase() + record.status.slice(1) : 'Unknown';

  return (
    <div className="card" style={{ marginBottom: 10, overflow: 'hidden' }}>
      {/* Collapsed header — always visible */}
      <div onClick={onToggle} style={{ padding: '14px 16px', cursor: 'pointer' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div style={{ fontWeight: 700, fontSize: 14 }}>{dateLabel}</div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: badge.bg, color: badge.color }}>
              {statusText}
            </span>
            <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>{expanded ? '▲' : '▼'}</span>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap' }}>
          <TimeCol label="Check In"  value={checkIn  ? checkIn.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} />
          <TimeCol label="Check Out" value={checkOut ? checkOut.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} />
          <TimeCol label="Worked"    value={checkOut ? fmtMins(workMins) : '—'} />
          {checkOut && breakMins > 0 && <TimeCol label="Break" value={fmtMins(breakMins)} />}
        </div>
      </div>

      {/* Expanded timeline */}
      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '14px 16px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: 1, marginBottom: 12, textTransform: 'uppercase' }}>
            Timeline
          </div>
          {timeline.length === 0 ? (
            <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>No timeline data available.</div>
          ) : (
            timeline.map((ev, idx) => (
              <div key={ev.key} style={{ display: 'flex', gap: 12 }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ width: 12, height: 12, borderRadius: '50%', background: ev.filled ? ev.color : 'transparent', border: `2px solid ${ev.color}`, marginTop: 3, flexShrink: 0 }} />
                  {idx < timeline.length - 1 && (
                    <div style={{ width: 2, flex: 1, background: 'var(--border)', minHeight: 18 }} />
                  )}
                </div>
                <div style={{ paddingBottom: 12 }}>
                  {ev.time && (
                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{ev.time}</div>
                  )}
                  <div style={{ fontSize: 13, fontWeight: 600, color: ev.color }}>{ev.label}</div>
                </div>
              </div>
            ))
          )}

          {/* Missed checkout notice */}
          {(record.missedCheckoutStatus === 'pending' || record.missedCheckoutStatus === 'pending_admin') && (
            <div style={{ marginTop: 8, padding: '8px 12px', background: '#FFFBEB', borderRadius: 8, fontSize: 13, color: '#D97706', fontWeight: 600 }}>
              ⚠️ Missed checkout — pending admin verification
            </div>
          )}
          {record.missedCheckoutStatus === 'approved' && (
            <div style={{ marginTop: 8, padding: '8px 12px', background: '#ECFDF5', borderRadius: 8, fontSize: 13, color: '#059669', fontWeight: 600 }}>
              ✅ Checkout verified by admin{record.adminRemark ? ` · "${record.adminRemark}"` : ''}
            </div>
          )}
          {record.closeReason === 'missed_checkout' && !record.missedCheckoutStatus && (
            <div style={{ marginTop: 8, padding: '8px 12px', background: '#FEF2F2', borderRadius: 8, fontSize: 13, color: '#DC2626', fontWeight: 600 }}>
              ⚠️ Checkout not recorded — auto-closed
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function TimeCol({ label, value }) {
  return (
    <div style={{ minWidth: 70 }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', marginBottom: 2, fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 15, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function StatCard({ value, label, color }) {
  return (
    <div className="card" style={{ padding: '10px 6px', textAlign: 'center' }}>
      <div style={{ fontSize: 18, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 2 }}>{label}</div>
    </div>
  );
}
