import React from 'react';
import { format, parseISO } from 'date-fns';
import { computeWorkBreak, buildTimeline, fmtMins } from '../services/AttendanceService';

function statusColor(s) { return { present: '#059669', late: '#D97706', absent: '#DC2626', sunday: '#475569', holiday: '#475569' }[s] ?? '#94A3B8'; }
function statusBg(s)    { return { present: '#ECFDF5', late: '#FFFBEB', absent: '#FEF2F2', sunday: '#F1F5F9', holiday: '#F1F5F9' }[s] ?? '#F1F5F9'; }
function statusLabel(s, lateMinutes, record) { 
  if (s === 'sunday') return 'OFF DAY (Sunday)';
  if (s === 'holiday') return 'Holiday';
  let mins = lateMinutes;
  if ((!mins || mins <= 0) && record && (s === 'late' || (record.status || '').toLowerCase() === 'late')) {
    const cit = getTs(record.checkInTimeMs ?? record.checkInTime);
    if (cit && !isNaN(cit.getTime())) {
      const punchMins = cit.getHours() * 60 + cit.getMinutes();
      mins = Math.max(0, punchMins - 9 * 60); // standard 9 AM fallback
    }
  }
  if (s === 'late' || (mins && mins > 0)) {
    return mins && mins > 0 ? `Late (+${fmtMins(mins)})` : 'Late';
  }
  return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Unknown'; 
}



function getTs(v) {
  if (!v) return null;
  if (typeof v === 'number') return new Date(v);
  if (v?.toDate) return v.toDate();
  return new Date(v);
}

export default function DayCard({ record, expanded, onToggle, onVerify, onCorrect, onForce, onConvertToLeave, showAdminActions = true, allowedActions = ['correct', 'verify', 'force', 'convert'] }) {
  // which admin buttons to offer; the default is all of them, so the Attendance app is unchanged
  const can = (a) => allowedActions.includes(a);

  const checkIn  = getTs(record.checkInTimeMs  ?? record.checkInTime);
  const checkOut = getTs(record.checkOutTimeMs ?? record.checkOutTime);
  let dateLabel = record.date;
  try { dateLabel = format(parseISO(record.date), 'EEEE, dd-MM-yyyy'); } catch {}

  const { workMins, breakMins } = computeWorkBreak(record);
  const timeline   = buildTimeline(record);
  const hasMissed  = record.missedCheckoutStatus === 'pending_admin' || record.missedCheckoutStatus === 'pending';
  const isActive   = !checkOut && record.workStatus !== 'offline';

  return (
    <div data-testid="day-card" className="day-card card" style={{ marginBottom: 10, overflow: 'hidden', borderRadius: 14 }}>
      <div data-testid="day-card-header" onClick={onToggle} style={{ padding: '14px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>{dateLabel}</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: statusBg(record.status), color: statusColor(record.status) }}>
              {statusLabel(record.status, record.lateMinutes, record)}
            </span>
            {(record.isWFH || record.workStatus === 'wfh' || record.locationType === 'wfh') && (
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#EFF6FF', color: '#2563EB' }}>🏠 WFH</span>
            )}
            {hasMissed && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#FFFBEB', color: '#D97706' }}>⚠️ Missed</span>}
            {isActive   && <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#ECFDF5', color: '#059669' }}>🟢 Active</span>}
          </div>
          <div data-testid="day-check-in-out" style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-secondary)' }}>
            <span className="check-in-time" data-testid="check-in-time">In: {checkIn  ? format(checkIn,  'hh:mm a') : '—'}</span>
            <span className="check-out-time" data-testid="check-out-time">Out: {checkOut ? format(checkOut, 'hh:mm a') : '—'}</span>
          </div>
          {checkOut && (workMins > 0 || breakMins > 0) && (
            <div className="net-duration" data-testid="net-duration" style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              Worked: {fmtMins(workMins)}{breakMins > 0 ? ` · Break: ` : ''}
              {breakMins > 0 && <span className="break-duration" data-testid="break-duration">{fmtMins(breakMins)}</span>}
            </div>
          )}
        </div>
        <span style={{ fontSize: 14, color: 'var(--text-muted)', marginLeft: 8, marginTop: 2 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div data-testid="details-section" className="details-section day-details" style={{ borderTop: '1px solid var(--border)', padding: '14px 16px' }}>
          {timeline.map((ev, idx) => (
            <div key={ev.key} style={{ display: 'flex', gap: 12, marginBottom: 0 }}>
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

          {showAdminActions && (
            <div style={{ display: 'flex', gap: 8, marginTop: 12, flexWrap: 'wrap' }}>
              <button data-testid="correct-btn" onClick={e => { e.stopPropagation(); onCorrect?.(); }}
                style={{ flex: 1, minWidth: 120, padding: '8px 0', background: 'var(--bg)', border: '1.5px solid var(--border)', borderRadius: 8, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', cursor: 'pointer' }}>
                Correct
              </button>
              {can('verify') && hasMissed && (
                <button data-testid="verify-missed-checkout-btn" onClick={e => { e.stopPropagation(); onVerify?.(); }}
                  style={{ flex: 1.5, minWidth: 140, padding: '8px 0', background: '#FFFBEB', color: '#D97706', border: '1.5px solid #FDE68A', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                  Verify Missed Checkout
                </button>
              )}
              {can('force') && isActive && (
                <button data-testid="force-checkout-btn" onClick={e => { e.stopPropagation(); onForce?.(); }}
                  style={{ flex: 1, minWidth: 120, padding: '8px 0', background: '#FEF2F2', color: '#DC2626', border: '1.5px solid #FCA5A5', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                  Force Checkout
                </button>
              )}
              {can('convert') && record.status === 'absent' && (
                <button data-testid="convert-to-leave-btn" onClick={e => { e.stopPropagation(); onConvertToLeave?.(); }}
                  style={{ flex: 1.5, minWidth: 140, padding: '8px 0', background: '#DBEAFE', color: '#1D4ED8', border: '1.5px solid #93C5FD', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                  🏖️ Convert to Leave
                </button>
              )}
            </div>
          )}


          {record.correctionReason && (
            <div style={{ marginTop: 10, padding: '8px 12px', background: '#EFF6FF', borderRadius: 8, fontSize: 12, color: '#004AAD', fontWeight: 600 }}>
              Corrected: "{record.correctionReason}"
            </div>
          )}
          {record.missedCheckoutStatus === 'approved' && (
            <div style={{ marginTop: 10, padding: '8px 12px', background: '#F2FBEF', borderRadius: 8, fontSize: 12, color: '#059669', fontWeight: 600 }}>
              Verified by admin{record.adminRemark ? ` · "${record.adminRemark}"` : ''}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
