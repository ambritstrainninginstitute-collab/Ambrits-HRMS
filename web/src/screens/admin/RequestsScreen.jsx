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
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' }) + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true });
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
  const [editingId,    setEditingId]    = useState(null); // id of request being re-edited
  const [alertFilter,  setAlertFilter]  = useState('all'); // 'all' | 'check_in' | 'early_exit' | 'others'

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
    const remark = (remarks[requestId] ?? '').trim();
    if (status === 'rejected' && !remark) {
      toast.error('Please provide a reason for rejection.');
      setExpandedId(requestId); // Ensure remark field is visible/highlighted
      return;
    }
    setResolvingId(requestId + status);
    try {
      await LeaveService.resolveRequest(requestId, status, remark);
      setExpandedId(null);
      setEditingId(null);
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
    <div className="page" style={{ background: 'var(--primary)' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
          <div>
            <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 600, letterSpacing: 0.5 }}>ADMINISTRATION</div>
            <div style={{ fontSize: 22, fontWeight: 800 }}>Requests & Alerts</div>
          </div>
          {segment === 'alerts' && alerts.length > 0 && (
            <button onClick={handleDismissAll}
              style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 12, color: '#fff', fontSize: 12, fontWeight: 700, padding: '8px 16px', cursor: 'pointer' }}>
              Dismiss All
            </button>
          )}
        </div>

        {/* Segment control */}
        <div style={{ display: 'flex', background: 'rgba(255,255,255,0.15)', borderRadius: 14, padding: 4, boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)' }}>
          {[
            { key: 'alerts',   label: `Alerts${alerts.length > 0 ? ` (${alerts.length})` : ''}` },
            { key: 'requests', label: `Leave Requests${pendingCount > 0 ? ` (${pendingCount})` : ''}` },
          ].map((seg) => (
            <button key={seg.key} onClick={() => setSegment(seg.key)}
              style={{
                flex: 1, padding: '10px 0', border: 'none', borderRadius: 10, cursor: 'pointer',
                background: segment === seg.key ? '#fff' : 'transparent',
                color: segment === seg.key ? 'var(--primary)' : 'rgba(255,255,255,0.85)',
                fontWeight: 800, fontSize: 13, transition: 'all 0.2s ease'
              }}>
              {seg.label}
            </button>
          ))}
        </div>
      </div>

      <div className="page-scroll" style={{ 
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)',
        paddingTop: 10,
        minHeight: 'calc(100vh - 180px)'
      }}>
        {/* ── ALERTS TAB ── */}
        {segment === 'alerts' && (
          <div style={{ padding: '14px 16px 0' }}>
            {/* Alert category filter */}
            <div style={{ display: 'flex', gap: 8, marginBottom: 12, overflowX: 'auto' }}>
              {[
                { key: 'all',        label: 'All' },
                { key: 'check_in',   label: 'Check In' },
                { key: 'early_exit', label: 'Early Exit' },
                { key: 'others',     label: 'Others' },
              ].map((f) => (
                <button key={f.key} onClick={() => setAlertFilter(f.key)}
                  style={{
                    padding: '6px 14px', borderRadius: 18, border: 'none', whiteSpace: 'nowrap',
                    background: alertFilter === f.key ? 'var(--primary)' : 'var(--bg)',
                    color: alertFilter === f.key ? '#fff' : 'var(--text-secondary)',
                    fontSize: 12, fontWeight: 700, cursor: 'pointer',
                    boxShadow: alertFilter === f.key ? '0 3px 10px rgba(0,74,173,0.2)' : 'none'
                  }}>
                  {f.label}
                </button>
              ))}
            </div>

            {(() => {
              const filteredAlerts = alerts.filter((a) => {
                if (alertFilter === 'all') return true;
                if (alertFilter === 'check_in') return a.type === 'check_in' || a.type === 'check_out';
                if (alertFilter === 'early_exit') return a.type === 'early_checkout' || a.type === 'checkout_reminder';
                return !['check_in', 'check_out', 'early_checkout', 'checkout_reminder'].includes(a.type);
              });
              return filteredAlerts.length === 0 ? (
                <div className="empty-state">
                  <div className="icon">🔔</div>
                  <div className="title">No {alertFilter === 'all' ? 'unread' : alertFilter.replace('_', ' ')} alerts</div>
                  <div className="sub">All clear!</div>
                </div>
              ) : (
                filteredAlerts.map((alert) => (
                  <AlertCard
                    key={alert.id}
                    alert={alert}
                    dismissing={dismissingId === alert.id}
                    onDismiss={() => handleDismiss(alert.id)}
                  />
                ))
              );
            })()}
          </div>
        )}

        {/* ── LEAVE REQUESTS TAB ── */}
        {segment === 'requests' && (
          <>
            {/* Filter pills */}
            <div style={{ display: 'flex', gap: 8, padding: '24px 16px 12px', overflowX: 'auto' }}>
              {FILTER_OPTIONS.map((f) => {
                const count = f.key === 'all' ? requests.length : requests.filter((r) => r.status === f.key).length;
                return (
                  <button key={f.key} onClick={() => setFilter(f.key)}
                    style={{
                      padding: '8px 18px', borderRadius: 24, border: 'none', fontWeight: 700, fontSize: 13,
                      background: filter === f.key ? 'var(--primary)' : 'var(--bg)',
                      color: filter === f.key ? '#fff' : 'var(--text-secondary)',
                      boxShadow: filter === f.key ? '0 4px 12px rgba(0,74,173,0.2)' : 'none', 
                      cursor: 'pointer', whiteSpace: 'nowrap',
                    }}>
                    {f.label} {count > 0 && <span style={{ opacity: 0.8, fontSize: 11 }}>{count}</span>}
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
                    expanded={expandedId === req.id || editingId === req.id}
                    isEditing={editingId === req.id}
                    onSetEditing={(v) => {
                      setEditingId(v ? req.id : null);
                      if (v) setRemarks((p) => ({ ...p, [req.id]: req.adminRemark || '' }));
                    }}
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

function RequestCard({ req, expanded, isEditing, onSetEditing, remark, onRemark, onToggle, onApprove, onReject, resolving, onViewEmployee }) {
  const isPending = req.status === 'pending';
  const showActions = isPending || isEditing;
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
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 99, background: badgeBg, color: badgeColor, whiteSpace: 'nowrap' }}>
              {req.status ? req.status.charAt(0).toUpperCase() + req.status.slice(1) : '—'}
            </span>
            {!isPending && !isEditing && (
              <button onClick={() => onSetEditing(true)}
                style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: 10, fontWeight: 700, cursor: 'pointer', padding: '2px 0', textDecoration: 'underline' }}>
                Change Decision
              </button>
            )}
          </div>
        </div>

        {/* Reason */}
        {req.reason && (
          <div style={{ fontSize: 13, color: 'var(--text)', background: 'var(--bg)', borderRadius: 8, padding: '8px 10px', marginBottom: showActions ? 12 : 0 }}>
            "{req.reason}"
          </div>
        )}

        {/* Admin remark on resolved (only if not currently editing) */}
        {!isPending && req.adminRemark && !isEditing && (
          <div style={{ fontSize: 12, color: 'var(--text-secondary)', marginTop: 4 }}>
            Admin note: <em>"{req.adminRemark}"</em>
          </div>
        )}

        {/* Inline actions for pending OR editing */}
        {showActions && (
          <>
            {/* Remark (Mandatory for rejection) */}
            <div style={{ marginBottom: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 }}>
                <label style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-secondary)' }}>
                  Admin Remark {remark === '' && <span style={{ color: '#DC2626' }}>(Required for rejection)</span>}
                </label>
                {isEditing && (
                  <button onClick={() => onSetEditing(false)}
                    style={{ background: 'none', border: 'none', color: 'var(--text-muted)', fontSize: 10, fontWeight: 700, cursor: 'pointer' }}>
                    Cancel
                  </button>
                )}
              </div>
              <textarea
                className="input"
                value={remark}
                onChange={(e) => onRemark(e.target.value)}
                placeholder="Enter reason for approval or rejection..."
                rows={2}
                style={{ resize: 'none', fontSize: 13, borderColor: (resolving && !remark) ? '#DC2626' : 'var(--border)' }}
                onClick={(e) => e.stopPropagation()}
              />
            </div>

            {/* Approve / Reject */}
            <div style={{ display: 'flex', gap: 10 }}>
              <button
                onClick={onReject}
                disabled={!!resolving}
                style={{ flex: 1, padding: '10px 0', background: '#FEF2F2', color: '#DC2626', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: req.status === 'rejected' && isEditing ? 0.5 : 1 }}>
                {resolving === req.id + 'rejected' ? <span className="spinner" style={{ width: 14, height: 14 }} /> : (req.status === 'rejected' ? 'Already Rejected' : '✕ Reject')}
              </button>
              <button
                onClick={onApprove}
                disabled={!!resolving}
                style={{ flex: 1, padding: '10px 0', background: '#059669', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, cursor: 'pointer', opacity: req.status === 'approved' && isEditing ? 0.5 : 1 }}>
                {resolving === req.id + 'approved' ? <span className="spinner" /> : (req.status === 'approved' ? 'Already Approved' : '✓ Approve')}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
