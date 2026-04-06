/**
 * RequestsScreen — Admin screen
 * Two segments:
 *   Alerts        — system alerts (check-in, check-out, late, absent, etc.)
 *   Leave Requests — approve/reject with optional remark
 */

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import LeaveService from '../../services/LeaveService';
import { toast } from '../../components/Toast';

const FILTER_OPTIONS = [
  { key: 'pending',  label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all',      label: 'All' },
];

const ALERT_ICONS = {
  check_in:               '✅',
  check_out:              '🏁',
  leave_request:          '📋',
  checkout_reminder:      '⏰',
  late_arrival:           '🕐',
  early_checkout:         '🚪',
  client_visit:           '🏢',
  absent:                 '❌',
  missed_checkout_reason: '⚠️',
};
const ALERT_ICON_BG = {
  check_in:               '#ECFDF5',
  check_out:              '#EFF6FF',
  leave_request:          '#EFF6FF',
  checkout_reminder:      '#FFFBEB',
  late_arrival:           '#FFFBEB',
  early_checkout:         '#FFFBEB',
  client_visit:           '#F0F9FF',
  absent:                 '#FEF2F2',
  missed_checkout_reason: '#FFFBEB',
};
const ALERT_TITLES = {
  check_in:               'Employee Checked In',
  check_out:              'Employee Checked Out',
  leave_request:          'New Leave Request',
  checkout_reminder:      'Overtime — No Checkout',
  late_arrival:           'Late Arrival',
  early_checkout:         'Early Checkout',
  client_visit:           'Employee on Client Visit',
  absent:                 'Employee Absent',
  missed_checkout_reason: 'Missed Checkout Reason Submitted',
};

function fmtDate(val) {
  if (!val) return '—';
  try {
    const d = val?.toDate ? val.toDate() : new Date(val?.seconds ? val.seconds * 1000 : val);
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch { return '—'; }
}

function fmtLeaveDate(val) {
  if (!val) return '—';
  try { return new Date(val).toLocaleDateString([], { weekday: 'short', month: 'short', day: 'numeric' }); } catch { return val; }
}

const STATUS_COLOR = { pending: '#D97706', approved: '#059669', rejected: '#DC2626' };
const STATUS_BG    = { pending: '#FFFBEB', approved: '#ECFDF5', rejected: '#FEF2F2' };

export default function RequestsScreen() {
  const navigate = useNavigate();
  const [segment,      setSegment]      = useState('alerts'); // 'alerts' | 'requests'
  const [requests,     setRequests]     = useState([]);
  const [alerts,       setAlerts]       = useState([]);
  const [loading,      setLoading]      = useState(true);
  const [filter,       setFilter]       = useState('pending');
  const [expandedId,   setExpandedId]   = useState(null);
  const [remarks,      setRemarks]      = useState({});    // { [id]: string }
  const [resolvingId,  setResolvingId]  = useState(null);
  const [dismissingId, setDismissingId] = useState(null);

  useEffect(() => {
    const u1 = LeaveService.subscribeAllRequests((data) => {
      setRequests(data);
      setLoading(false);
    });
    const u2 = LeaveService.subscribeUnreadAlerts((data) => setAlerts(data));
    return () => { u1(); u2(); };
  }, []);

  const filtered = requests.filter((r) => filter === 'all' ? true : r.status === filter);
  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const handleResolve = async (requestId, status) => {
    const remark = remarks[requestId] ?? '';
    setResolvingId(requestId + status);
    try {
      await LeaveService.resolveRequest(requestId, status, remark);
      setExpandedId(null);
      toast.success(`Request ${status}.`);
    } catch (err) {
      toast.error(err?.message || 'Could not update request.');
    } finally {
      setResolvingId(null);
    }
  };

  const handleDismiss = async (alertId) => {
    setDismissingId(alertId);
    try { await LeaveService.dismissAlert(alertId); }
    catch { toast.error('Failed to dismiss.'); }
    finally { setDismissingId(null); }
  };

  const handleDismissAll = async () => {
    if (!window.confirm('Mark all alerts as read?')) return;
    try { await LeaveService.dismissAllAlerts(); toast.success('All alerts dismissed.'); }
    catch { toast.error('Failed to dismiss all.'); }
  };

  const goToEmployee = (req) => {
    navigate('/employee-detail', {
      state: {
        employee: {
          id:   req.employeeId || req.userId,
          name: req.employeeName || req.userName || '—',
        },
      },
    });
  };

  return (
    <div className="page">
      {/* Header */}
      <div style={{ background: 'var(--primary)', color: '#fff', padding: '20px 16px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 14 }}>
          <div>
            <div style={{ fontSize: 14, opacity: 0.85 }}>Admin</div>
            <div style={{ fontSize: 20, fontWeight: 800 }}>Requests & Alerts</div>
          </div>
          {segment === 'alerts' && alerts.length > 0 && (
            <button onClick={handleDismissAll}
              style={{ background: 'rgba(255,255,255,.15)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 600, padding: '6px 12px', cursor: 'pointer' }}>
              Dismiss All
            </button>
          )}
        </div>

        {/* Segment control */}
        <div style={{ display: 'flex', background: 'rgba(255,255,255,.15)', borderRadius: 10, padding: 3 }}>
          {[
            { key: 'alerts',   label: `Alerts${alerts.length > 0 ? ` (${alerts.length})` : ''}` },
            { key: 'requests', label: `Leave Requests${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
          ].map((seg) => (
            <button key={seg.key} onClick={() => setSegment(seg.key)}
              style={{
                flex: 1, padding: '8px 0', border: 'none', borderRadius: 8, cursor: 'pointer',
                background: segment === seg.key ? '#fff' : 'transparent',
                color: segment === seg.key ? 'var(--primary)' : 'rgba(255,255,255,.85)',
                fontWeight: 700, fontSize: 13,
              }}>
              {seg.label}
            </button>
          ))}
        </div>
      </div>

      <div className="page-scroll">
        {/* ── ALERTS TAB ── */}
        {segment === 'alerts' && (
          <div style={{ padding: '14px 16px 0' }}>
            {alerts.length === 0 ? (
              <div className="empty-state">
                <div className="icon">🔔</div>
                <div className="title">No unread alerts</div>
                <div className="sub">All clear! Alerts will appear here.</div>
              </div>
            ) : (
              alerts.map((alert) => (
                <AlertCard
                  key={alert.id}
                  alert={alert}
                  dismissing={dismissingId === alert.id}
                  onDismiss={() => handleDismiss(alert.id)}
                />
              ))
            )}
          </div>
        )}

        {/* ── LEAVE REQUESTS TAB ── */}
        {segment === 'requests' && (
          <>
            {/* Filter pills */}
            <div style={{ display: 'flex', gap: 8, padding: '12px 16px 0', overflowX: 'auto' }}>
              {FILTER_OPTIONS.map((f) => {
                const count = f.key === 'all' ? requests.length : requests.filter((r) => r.status === f.key).length;
                return (
                  <button key={f.key} onClick={() => setFilter(f.key)}
                    style={{
                      padding: '6px 14px', borderRadius: 20, border: 'none', fontWeight: 600, fontSize: 13,
                      background: filter === f.key ? 'var(--primary)' : 'var(--surface)',
                      color: filter === f.key ? '#fff' : 'var(--text-secondary)',
                      boxShadow: 'var(--shadow-sm)', cursor: 'pointer', whiteSpace: 'nowrap',
                    }}>
                    {f.label} {count > 0 && <span style={{ opacity: 0.7 }}>({count})</span>}
                  </button>
                );
              })}
            </div>

            <div style={{ padding: '12px 16px 0' }}>
              {loading ? (
                <div style={{ textAlign: 'center', padding: 32 }}><span className="spinner spinner-dark" /></div>
              ) : filtered.length === 0 ? (
                <div className="empty-state">
                  <div className="icon">📋</div>
                  <div className="title">No {filter} requests</div>
                  <div className="sub">No leave requests match this filter.</div>
                </div>
              ) : (
                filtered.map((req) => (
                  <RequestCard
                    key={req.id}
                    req={req}
                    expanded={expandedId === req.id}
                    remark={remarks[req.id] ?? ''}
                    onRemark={(v) => setRemarks((p) => ({ ...p, [req.id]: v }))}
                    onToggle={() => setExpandedId(expandedId === req.id ? null : req.id)}
                    onApprove={() => handleResolve(req.id, 'approved')}
                    onReject={() => handleResolve(req.id, 'rejected')}
                    resolving={resolvingId}
                    onViewEmployee={() => goToEmployee(req)}
                  />
                ))
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AlertCard({ alert, onDismiss, dismissing }) {
  const icon   = ALERT_ICONS[alert.type]   ?? '🔔';
  const iconBg = ALERT_ICON_BG[alert.type] ?? '#FFFBEB';
  const title  = ALERT_TITLES[alert.type]  ?? 'Alert';

  return (
    <div className="card" style={{ padding: '14px 16px', marginBottom: 10, display: 'flex', alignItems: 'flex-start', gap: 12 }}>
      <div style={{ width: 40, height: 40, borderRadius: 12, background: iconBg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18, flexShrink: 0 }}>
        {icon}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{title}</div>
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>{alert.message || alert.employeeName}</div>
        <div style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{fmtDate(alert.createdAt)}</div>
      </div>
      <button onClick={onDismiss} disabled={dismissing}
        style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: 'var(--text-muted)', padding: '2px 4px', flexShrink: 0 }}>
        {dismissing ? <span className="spinner" style={{ width: 14, height: 14 }} /> : '✕'}
      </button>
    </div>
  );
}

function RequestCard({ req, expanded, remark, onRemark, onToggle, onApprove, onReject, resolving, onViewEmployee }) {
  const isPending = req.status === 'pending';
  const badgeColor = STATUS_COLOR[req.status] ?? '#94A3B8';
  const badgeBg    = STATUS_BG[req.status]    ?? '#F1F5F9';
  const dateStr    = req.date ? fmtLeaveDate(req.date) : (req.startDate ? `${fmtLeaveDate(req.startDate)}${req.endDate && req.endDate !== req.startDate ? ` — ${fmtLeaveDate(req.endDate)}` : ''}` : '—');

  return (
    <div className="card" style={{ marginBottom: 10, overflow: 'hidden', borderLeft: `4px solid ${badgeColor}` }}>
      <div style={{ padding: '14px 16px' }}>
        {/* Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <button onClick={onViewEmployee}
              style={{ background: 'none', border: 'none', color: 'var(--primary)', fontWeight: 700, fontSize: 15, cursor: 'pointer', padding: 0, textAlign: 'left' }}>
              {req.employeeName || req.userName || '—'}
            </button>
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 2 }}>
              {dateStr}
              {req.type && <span style={{ marginLeft: 6, fontSize: 11, fontWeight: 600, background: '#EFF6FF', color: '#2563EB', borderRadius: 6, padding: '1px 6px' }}>{req.type}</span>}
            </div>
          </div>
          <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: badgeBg, color: badgeColor, whiteSpace: 'nowrap' }}>
            {req.status ? req.status.charAt(0).toUpperCase() + req.status.slice(1) : '—'}
          </span>
        </div>

        {/* Reason */}
        {req.reason && (
          <div style={{ fontSize: 13, color: 'var(--text)', background: 'var(--bg)', borderRadius: 8, padding: '8px 10px', marginBottom: isPending ? 12 : 0 }}>
            "{req.reason}"
          </div>
        )}

        {/* Admin remark on resolved */}
        {!isPending && req.adminRemark && (
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            Admin note: <em>"{req.adminRemark}"</em>
          </div>
        )}

        {/* Inline actions for pending */}
        {isPending && (
          <>
            {/* Remark toggle */}
            {!expanded ? (
              <button onClick={onToggle}
                style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: 0, marginBottom: 10 }}>
                + Add remark (optional)
              </button>
            ) : (
              <div style={{ marginBottom: 10 }}>
                <textarea
                  className="input"
                  value={remark}
                  onChange={(e) => onRemark(e.target.value)}
                  placeholder="Admin remark (optional)..."
                  rows={2}
                  style={{ resize: 'none', fontSize: 13 }}
                  onClick={(e) => e.stopPropagation()}
                />
                <button onClick={onToggle}
                  style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 12, fontWeight: 600, cursor: 'pointer', padding: '4px 0' }}>
                  Hide remark
                </button>
              </div>
            )}

            {/* Approve / Reject */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={onReject}
                disabled={!!resolving}
                style={{ flex: 1, padding: '10px 0', background: '#FEF2F2', color: '#DC2626', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                {resolving === req.id + 'rejected' ? <span className="spinner" style={{ width: 14, height: 14 }} /> : '✕ Reject'}
              </button>
              <button
                onClick={onApprove}
                disabled={!!resolving}
                style={{ flex: 1, padding: '10px 0', background: '#059669', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer' }}>
                {resolving === req.id + 'approved' ? <span className="spinner" /> : '✓ Approve'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
