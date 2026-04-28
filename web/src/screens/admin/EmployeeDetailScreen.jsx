/**
 * EmployeeDetailScreen — Admin view of a specific employee's attendance history.
 *
 * Props: { employee: { id, name, email, jobTitle, department, phone, role }, onBack }
 *
 * - Expandable day cards with full timeline
 * - Work/break hours breakdown
 * - Missed checkout status
 */

import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { doc, getDoc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { computeWorkBreak, buildTimeline, fmtMins } from '../../services/AttendanceService';
import { toast } from '../../components/Toast';

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const WORK_STATUS_INFO = {
  working:      { label: 'Working',      color: '#059669', bg: '#ECFDF5' },
  on_break:     { label: 'On Break',     color: '#D97706', bg: '#FFFBEB' },
  overtime:     { label: 'Overtime',     color: '#7C3AED', bg: '#F5F3FF' },
  client_visit: { label: 'Client Visit', color: '#DC2626', bg: '#FEF2F2' },
  on_leave:     { label: 'On Leave',     color: '#2563EB', bg: '#EFF6FF' },
  offline:      { label: 'Offline',      color: '#64748B', bg: '#F1F5F9' },
};

function statusColor(s) { return { present: '#059669', late: '#D97706', absent: '#DC2626' }[s] ?? '#94A3B8'; }
function statusBg(s)    { return { present: '#ECFDF5', late: '#FFFBEB', absent: '#FEF2F2' }[s] ?? '#F1F5F9'; }
function statusLabel(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Unknown'; }

export default function EmployeeDetailScreen({ employee, onBack }) {
  const { profile: adminProfile } = useAuth();
  const [records,    setRecords]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [globalSettings, setGlobalSettings] = useState({ startHour: 9, startMinute: 0, endHour: 18, endMinute: 0, lateGraceMinutes: 15, minWorkHours: 8 });

  // Missed checkout verification modal
  const [verifyModal,  setVerifyModal]  = useState(null); // record being verified
  const [adminRemark,  setAdminRemark]  = useState('');
  const [verifying,    setVerifying]    = useState(false);

  useEffect(() => {
    AttendanceService.getOfficeSettings().then(setGlobalSettings).catch(() => {});
  }, []);

  useEffect(() => {
    if (!employee?.id) return;
    AttendanceService.getEmployeeHistory(employee.id, 90)
      .then((data) => { setRecords(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [employee?.id]);

  const stats = useMemo(() => {
    const present  = records.filter((r) => r.status === 'present').length;
    const late     = records.filter((r) => r.status === 'late').length;
    const onLeave  = records.filter((r) => r.status === 'on_leave').length;
    const total    = records.filter((r) => r.checkInTimeMs || r.checkInTime).length;
    const rate     = total > 0 ? Math.round((present + late) / total * 100) : 0;
    return { present, late, onLeave, rate };
  }, [records]);

  const handleVerify = async (action) => {
    if (!verifyModal) return;
    setVerifying(true);
    try {
      const ref = doc(firestore, 'attendance', verifyModal.id);
      await updateDoc(ref, {
        missedCheckoutStatus: action === 'approve' ? 'approved' : 'corrected',
        missedCheckoutAction: action,
        adminRemark:          adminRemark || null,
        verifiedAt:           serverTimestamp(),
        verifiedBy:           adminProfile?.id,
      });
      toast.success(action === 'approve' ? 'Checkout time approved.' : 'Checkout time corrected.');
      setVerifyModal(null);
      setAdminRemark('');
      // Refresh records
      AttendanceService.getEmployeeHistory(employee.id, 90).then(setRecords).catch(() => {});
    } catch (err) {
      toast.error(err.message || 'Verification failed.');
    } finally {
      setVerifying(false);
    }
  };

  const initials = (employee?.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  const bgColor  = avatarColor(employee?.name || '');

  return (
    <div className="page">
      {/* Header */}
      <div style={{ background: 'var(--primary)', color: '#fff', padding: '16px 16px 20px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 0 }}>←</button>
          <div style={{ fontSize: 17, fontWeight: 700 }}>Employee Details</div>
        </div>
        {/* Employee profile card */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div style={{ width: 56, height: 56, borderRadius: '50%', background: bgColor, border: '3px solid rgba(255,255,255,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20, fontWeight: 800, color: '#fff', flexShrink: 0 }}>
            {initials}
          </div>
          <div>
            <div style={{ fontSize: 18, fontWeight: 700 }}>{employee?.name}</div>
            <div style={{ fontSize: 13, opacity: 0.85 }}>{employee?.jobTitle || employee?.department || employee?.email}</div>
            {employee?.department && employee?.jobTitle && (
              <div style={{ fontSize: 12, opacity: 0.7 }}>{employee.department}</div>
            )}
          </div>
        </div>
      </div>

      <div className="page-scroll">
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, padding: '14px 16px 0' }}>
          <MiniStat value={stats.present} label="Present" color="#059669" />
          <MiniStat value={stats.late}    label="Late"    color="#D97706" />
          <MiniStat value={stats.onLeave} label="Leave"   color="#2563EB" />
          <MiniStat value={`${stats.rate}%`} label="Rate" color={stats.rate >= 80 ? '#059669' : '#D97706'} />
        </div>

        {/* Contact info */}
        {(employee?.phone || employee?.email) && (
          <div className="card" style={{ margin: '14px 16px 0', padding: 16, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {employee?.email && <InfoPair label="Email"  value={employee.email} />}
            {employee?.phone && <InfoPair label="Phone"  value={employee.phone} />}
            {employee?.department && <InfoPair label="Dept"  value={employee.department} />}
          </div>
        )}

        {/* Records */}
        <div style={{ padding: '14px 16px 0' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 32 }}><span className="spinner spinner-dark" /></div>
          ) : records.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>📅</div>
              No attendance records found.
            </div>
          ) : (
            records.map((rec) => (
              <DayCard
                key={rec.id}
                record={rec}
                expanded={expandedId === rec.id}
                onToggle={() => setExpandedId(expandedId === rec.id ? null : rec.id)}
                onVerify={() => { setVerifyModal(rec); setAdminRemark(''); }}
              />
            ))
          )}
        </div>
      </div>

      {/* Verify Modal */}
      {verifyModal && (
        <div className="modal-overlay modal-center" onClick={() => !verifying && setVerifyModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 8 }}>Verify Missed Checkout</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Employee: <strong>{employee?.name}</strong>
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Claimed checkout: <strong>
                {verifyModal.claimedCheckoutTime
                  ? new Date(verifyModal.claimedCheckoutTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                  : '—'}
              </strong>
              {verifyModal.missedCheckoutReason && (
                <span> · Reason: <em>{verifyModal.missedCheckoutReason}</em></span>
              )}
            </p>
            <div className="input-group">
              <label className="input-label">Admin Remark (optional)</label>
              <textarea
                className="input"
                value={adminRemark}
                onChange={(e) => setAdminRemark(e.target.value)}
                placeholder="Add a note..."
                rows={3}
                style={{ resize: 'none' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                onClick={() => handleVerify('reject')}
                disabled={verifying}
                style={{ flex: 1, padding: '11px 0', background: 'var(--error-light)', color: 'var(--error)', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>
                Correct Time
              </button>
              <button
                onClick={() => handleVerify('approve')}
                disabled={verifying}
                style={{ flex: 1, padding: '11px 0', background: 'var(--success)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>
                {verifying ? <span className="spinner" /> : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function DayCard({ record, expanded, onToggle, onVerify }) {
  const checkIn  = record.checkInTimeMs  ? new Date(record.checkInTimeMs)  : (record.checkInTime?.toDate  ? record.checkInTime.toDate()  : record.checkInTime  ? new Date(record.checkInTime)  : null);
  const checkOut = record.checkOutTimeMs ? new Date(record.checkOutTimeMs) : (record.checkOutTime?.toDate ? record.checkOutTime.toDate() : record.checkOutTime ? new Date(record.checkOutTime) : null);

  let dateLabel = record.date;
  try { dateLabel = format(parseISO(record.date), 'EEE, d MMM yyyy'); } catch {}

  const { workMins, breakMins } = computeWorkBreak(record);
  const timeline = buildTimeline(record);
  const hasMissed = record.missedCheckoutStatus === 'pending_admin' || record.missedCheckoutStatus === 'pending';

  return (
    <div className="card" style={{ marginBottom: 10, overflow: 'hidden' }}>
      <div onClick={onToggle} style={{ padding: '14px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>{dateLabel}</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: statusBg(record.status), color: statusColor(record.status) }}>
              {statusLabel(record.status)}
            </span>
            {hasMissed && (
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#FFFBEB', color: '#D97706' }}>
                ⚠️ Missed
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-secondary)' }}>
            <span>In: {checkIn ? checkIn.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</span>
            <span>Out: {checkOut ? checkOut.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</span>
          </div>
          {checkOut && (workMins > 0 || breakMins > 0) && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              Worked: {fmtMins(workMins)}{breakMins > 0 ? ` · Break: ${fmtMins(breakMins)}` : ''}
            </div>
          )}
        </div>
        <span style={{ fontSize: 16, color: 'var(--text-muted)', marginLeft: 8, marginTop: 2 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '14px 16px' }}>
          {/* Timeline */}
          {timeline.map((ev, idx) => (
            <div key={ev.key} style={{ display: 'flex', gap: 12, marginBottom: idx < timeline.length - 1 ? 0 : 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: ev.filled ? ev.color : 'transparent', border: `2px solid ${ev.color}`, marginTop: 3, flexShrink: 0 }} />
                {idx < timeline.length - 1 && <div style={{ width: 2, flex: 1, background: 'var(--border)', minHeight: 20 }} />}
              </div>
              <div style={{ paddingBottom: 12 }}>
                {ev.time && <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{ev.time}</div>}
                <div style={{ fontSize: 13, fontWeight: 600, color: ev.color }}>{ev.label}</div>
              </div>
            </div>
          ))}

          {/* Verify missed checkout button */}
          {hasMissed && (
            <button onClick={onVerify}
              style={{ marginTop: 8, width: '100%', padding: '10px 0', background: '#FFFBEB', color: '#D97706', border: '1.5px solid #FDE68A', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
              ⚠️ Verify Missed Checkout
            </button>
          )}
          {record.missedCheckoutStatus === 'approved' && (
            <div style={{ marginTop: 8, padding: '8px 12px', background: '#ECFDF5', borderRadius: 8, fontSize: 13, color: '#059669', fontWeight: 600 }}>
              ✅ Checkout time verified by admin{record.adminRemark ? ` · "${record.adminRemark}"` : ''}
            </div>
          )}
          {record.missedCheckoutStatus === 'corrected' && (
            <div style={{ marginTop: 8, padding: '8px 12px', background: '#FEF2F2', borderRadius: 8, fontSize: 13, color: '#DC2626', fontWeight: 600 }}>
              🔄 Checkout time corrected by admin{record.adminRemark ? ` · "${record.adminRemark}"` : ''}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MiniStat({ value, label, color }) {
  return (
    <div className="card" style={{ padding: '10px 8px', textAlign: 'center' }}>
      <div style={{ fontSize: 18, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</div>
    </div>
  );
}

function InfoPair({ label, value }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', wordBreak: 'break-all' }}>{value}</div>
    </div>
  );
}
