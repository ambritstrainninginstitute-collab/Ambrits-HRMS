import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import LeaveService from '../../services/LeaveService';
import { toast } from '../../components/Toast';
import { format, parseISO } from 'date-fns';
import { firestore } from '../../config/firebase';
import { doc, getDoc } from 'firebase/firestore';

import Card from '../../components/atoms/Card';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import Avatar from '../../components/atoms/Avatar';
import Spinner from '../../components/atoms/Spinner';

import './RequestsScreen.css';

const FILTER_OPTIONS = [
  { key: 'pending',  label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
  { key: 'all',      label: 'All' },
];

const ALERT_FILTER_OPTIONS = [
  { key: 'all',          label: 'All' },
  { key: 'late_arrival', label: 'Late Arrival' },
  { key: 'check_in',     label: 'Check In' },
  { key: 'check_out',    label: 'Check Out' },
  { key: 'leave_request',label: 'Requests' },
  { key: 'early_exit',   label: 'Early Exit' },
  { key: 'others',       label: 'Others' },
];

export default function RequestsScreen() {
  const navigate = useNavigate();

  const [segment,     setSegment]     = useState('alerts'); // 'alerts' | 'requests'
  const [requests,    setRequests]    = useState([]);
  const [alerts,      setAlerts]      = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [filter,      setFilter]      = useState('pending');
  const [expandedId,  setExpandedId]  = useState(null);
  const [editingId,   setEditingId]   = useState(null);
  const [remarks,     setRemarks]     = useState({}); // { [id]: string }
  const [resolvingId, setResolvingId] = useState(null);
  const [dismissingId,setDismissingId]= useState(null);
  const [alertFilter, setAlertFilter] = useState('all');

  useEffect(() => {
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 300);

    const unsubReq = LeaveService.subscribeToAllRequests(data => {
      clearTimeout(timer);
      setRequests(data || []);
      setLoading(false);
    });

    const unsubAlerts = LeaveService.subscribeUnreadAlerts(data => {
      clearTimeout(timer);
      setAlerts(data || []);
      setLoading(false);
    });

    LeaveService.cleanOldAlerts();

    return () => {
      clearTimeout(timer);
      unsubReq();
      unsubAlerts();
    };
  }, []);

  const filteredRequests = useMemo(() => {
    return requests.filter(r =>
      filter === 'all' ? true : r.status === filter
    );
  }, [requests, filter]);

  const filteredAlerts = useMemo(() => {
    return alerts.filter(a => {
      if (alertFilter === 'all') return true;
      if (alertFilter === 'others') {
        return ['checkout_reminder', 'client_visit', 'absent', 'missed_checkout_reason'].includes(a.type);
      }
      if (alertFilter === 'early_exit') return a.type === 'early_checkout';
      return a.type === alertFilter;
    });
  }, [alerts, alertFilter]);

  const pendingCount = useMemo(() => {
    return requests.filter(r => r.status === 'pending').length;
  }, [requests]);

  const handleResolve = async (requestId, status) => {
    const remark = (remarks[requestId] ?? '').trim();
    if (status === 'rejected' && !remark) {
      setExpandedId(requestId);
      toast.error('Please provide a reason before rejecting this leave request.');
      return;
    }
    setResolvingId(requestId + status);
    try {
      await LeaveService.resolveRequest(requestId, status, remark);
      setExpandedId(null);
      setEditingId(null);
      toast.success(`Leave request ${status}.`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to resolve request.');
    } finally {
      setResolvingId(null);
    }
  };

  const handleDismissAlert = async (alertId) => {
    setDismissingId(alertId);
    try {
      await LeaveService.dismissAlert(alertId);
    } catch (err) {
      console.warn('dismissAlert:', err);
      toast.error('Failed to dismiss alert.');
    } finally {
      setDismissingId(null);
    }
  };

  const handleDismissAll = async () => {
    if (window.confirm('Permanently delete all alerts?')) {
      try {
        await LeaveService.dismissAllAlerts();
        toast.success('All alerts permanently deleted.');
      } catch (err) {
        console.error(err);
        toast.error('Failed to delete alerts.');
      }
    }
  };

  const handleAlertPress = async (item) => {
    if (item.type === 'leave_request') {
      setSegment('requests');
      setFilter('pending');
    } else if (item.userId || item.employeeId) {
      try {
        const targetId = item.userId || item.employeeId;
        const snap = await getDoc(doc(firestore, 'users', targetId));
        const empData = snap.exists() ? { id: snap.id, ...snap.data() } : { id: targetId, name: item.employeeName };
        navigate('/employee-detail', { state: { employee: empData, initialDate: item.date } });
      } catch (e) {
        navigate('/employee-detail', { state: { employee: { id: item.userId || item.employeeId, name: item.employeeName }, initialDate: item.date } });
      }
    }
  };

  const formatDateStr = (d) => {
    if (!d) return '—';
    try {
      if (typeof d === 'string') return format(parseISO(d), 'dd-MM-yyyy');
      if (d.toDate) return format(d.toDate(), 'dd-MM-yyyy');
      return format(new Date(d), 'dd-MM-yyyy');
    } catch (e) {
      return String(d);
    }
  };

  const formatTimeStr = (d) => {
    if (!d) return '';
    try {
      if (typeof d === 'string') return format(parseISO(d), 'hh:mm a');
      if (d.toDate) return format(d.toDate(), 'hh:mm a');
      return format(new Date(d), 'hh:mm a');
    } catch (e) {
      return '';
    }
  };

  const alertIcon = (type) => ({
    check_in:               '✅',
    check_out:              '🏁',
    leave_request:          '📋',
    checkout_reminder:      '⏰',
    late_arrival:           '🕐',
    early_checkout:         '🚪',
    client_visit:           '🏢',
    absent:                 '❌',
    missed_checkout_reason: '⚠️',
    forgot_checkout:        '⚠️',
  }[type] ?? '🔔');

  const alertTitle = (type) => ({
    check_in:               'Employee Checked In',
    check_out:              'Employee Checked Out',
    leave_request:          'New Leave Request',
    checkout_reminder:      'Overtime — No Checkout',
    late_arrival:           'Late Arrival',
    early_checkout:         'Early Checkout',
    client_visit:           'Employee on Client Visit',
    absent:                 'Employee Absent',
    missed_checkout_reason: 'Missed Checkout Reason Submitted',
    forgot_checkout:        'Forgot to Check Out',
  }[type] ?? 'Alert');


  return (
    <div className="admin-req-page">
      {/* ── Header ── */}
      <div className="admin-req-header">
        <div className="header-titles">
          <h2>Notifications</h2>
          <span className="subtitle">Leave requests & alerts</span>
        </div>
        {segment === 'alerts' && alerts.length > 0 && (
          <button data-testid="dismiss-all-btn" className="dismiss-all-btn" onClick={handleDismissAll}>
            Dismiss all
          </button>
        )}
      </div>

      {/* ── Segment control (Alerts vs Leave Requests) ── */}
      <div className="admin-req-segments">
        <button
          data-testid="alerts-tab-btn"
          className={`segment-btn ${segment === 'alerts' ? 'active' : ''}`}
          onClick={() => setSegment('alerts')}
          aria-pressed={segment === 'alerts'}
        >
          Alerts
          {alerts.length > 0 && <span className="segment-badge">{alerts.length}</span>}
        </button>
        <button
          data-testid="leave-requests-tab-btn"
          className={`segment-btn ${segment === 'requests' ? 'active' : ''}`}
          onClick={() => setSegment('requests')}
          aria-pressed={segment === 'requests'}
        >
          Leave Requests
          {pendingCount > 0 && <span className="segment-badge pending">{pendingCount}</span>}
        </button>
      </div>

      {/* ── Segment Content ── */}
      {segment === 'alerts' ? (
        <div className="segment-content">
          {/* Alert filter pills */}
          <div className="filter-scroll-bar">
            {ALERT_FILTER_OPTIONS.map(f => {
              const count = f.key === 'all'
                ? alerts.length
                : alerts.filter(a => {
                    if (f.key === 'others') {
                      return ['checkout_reminder', 'client_visit', 'absent', 'missed_checkout_reason'].includes(a.type);
                    }
                    if (f.key === 'early_exit') return a.type === 'early_checkout';
                    return a.type === f.key;
                  }).length;

              if (count === 0 && f.key !== 'all') return null;

              return (
                <button
                  key={f.key}
                  data-testid={`alert-filter-${f.key}`}
                  className={`filter-pill ${alertFilter === f.key ? 'active' : ''}`}
                  onClick={() => setAlertFilter(f.key)}
                >
                  {f.label} {count > 0 ? `(${count})` : ''}
                </button>
              );
            })}
          </div>

          {/* Alerts List */}
          {loading ? (
            <div className="loading-center"><Spinner /></div>
          ) : alerts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔔</div>
              <div className="empty-title">No unread alerts</div>
              <div className="empty-desc">Overtime reminders and system notifications will appear here.</div>
            </div>
          ) : filteredAlerts.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">🔍</div>
              <div className="empty-title">No matching alerts</div>
              <div className="empty-desc">Try selecting a different filter.</div>
            </div>
          ) : (
            <div className="alerts-list">
              {filteredAlerts.map(item => (
                <div
                  key={item.id}
                  data-testid="alert-card"
                  className="alert-card alert-item"
                  onClick={() => handleAlertPress(item)}
                >
                  <div className="alert-icon-box">
                    <span>{alertIcon(item.type)}</span>
                  </div>
                  <div className="alert-body">
                    <div className="alert-title">{alertTitle(item.type)}</div>
                    <div className="alert-msg">{item.message}</div>
                    <div className="alert-time">
                      {formatTimeStr(item.createdAt)} {item.date ? `· ${formatDateStr(item.date)}` : ''}
                    </div>
                  </div>
                  <button
                    data-testid="alert-dismiss-btn"
                    className="alert-dismiss-btn"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDismissAlert(item.id);
                    }}
                    disabled={dismissingId === item.id}
                  >
                    {dismissingId === item.id ? <Spinner size="sm" /> : 'Dismiss'}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="segment-content">
          {/* Leave Request filter pills */}
          <div className="filter-scroll-bar">
            {FILTER_OPTIONS.map(f => {
              const count = f.key === 'all'
                ? requests.length
                : requests.filter(r => r.status === f.key).length;

              return (
                <button
                  key={f.key}
                  data-testid={`request-filter-${f.key}`}
                  className={`filter-pill ${filter === f.key ? 'active' : ''}`}
                  onClick={() => setFilter(f.key)}
                >
                  {f.label} {count > 0 ? `(${count})` : ''}
                </button>
              );
            })}
          </div>

          {/* Leave Requests List */}
          {loading ? (
            <div className="loading-center"><Spinner /></div>
          ) : filteredRequests.length === 0 ? (
            <div className="empty-state">
              <div className="empty-icon">📋</div>
              <div className="empty-title">No {filter === 'all' ? '' : filter} requests</div>
              <div className="empty-desc">
                {filter === 'pending'
                  ? 'All leave requests have been reviewed.'
                  : 'Leave requests will appear here when employees submit them.'}
              </div>
            </div>
          ) : (
            <div className="requests-list">
              {filteredRequests.map(item => {
                const isPending   = item.status === 'pending';
                const isEditing   = editingId === item.id;
                const showActions = isPending || isEditing;
                const isExpanded  = showActions || expandedId === item.id;
                const remark      = remarks[item.id] ?? '';

                const dateText = item.startDate
                  ? `${formatDateStr(item.startDate)}${item.endDate && item.endDate !== item.startDate ? ` - ${formatDateStr(item.endDate)}` : ''}`
                  : formatDateStr(item.date);

                const statusVariant = {
                  pending:  'warning',
                  approved: 'success',
                  rejected: 'error',
                }[item.status] || 'neutral';

                return (
                  <Card key={item.id} data-testid="request-card" className="request-card leave-request-item">
                    <div className={`card-side-bar ${item.status}`} />
                    <div className="card-inner">
                      {/* Header */}
                      <div className="req-card-header">
                        <div className="emp-info">
                          <button
                            data-testid="request-employee-name"
                            className="emp-name-btn employee-name"
                            onClick={async () => {
                              try {
                                const snap = await getDoc(doc(firestore, 'users', item.employeeId || item.userId));
                                const empData = snap.exists() ? { id: snap.id, ...snap.data() } : { id: item.employeeId || item.userId, name: item.employeeName || item.userName };
                                navigate('/employee-detail', { state: { employee: empData } });
                              } catch (e) {
                                navigate('/employee-detail', { state: { employee: { id: item.employeeId || item.userId, name: item.employeeName || item.userName } } });
                              }
                            }}
                          >
                            {item.employeeName || item.userName || '—'}
                          </button>
                          <div data-testid="request-details" className="req-sub-info leave-details">
                            <span className="req-date">{dateText}</span>
                            {item.leaveType && <span className="type-badge">{item.leaveType}</span>}
                          </div>
                        </div>

                        <div className="status-col">
                          <Badge variant={statusVariant} style={{ textTransform: 'uppercase' }}>
                            {item.status}
                          </Badge>
                          {!isPending && !isEditing && (
                            <button
                              className="change-decision-btn"
                              onClick={() => {
                                setEditingId(item.id);
                                setExpandedId(item.id);
                                setRemarks(prev => ({ ...prev, [item.id]: item.adminRemark || '' }));
                              }}
                            >
                              Change Decision
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Reason */}
                      <div className="reason-box">
                        <div className="box-label">REASON</div>
                        <div className="box-text">{item.reason}</div>
                      </div>

                      {/* Admin Remark display */}
                      {!isPending && item.adminRemark && !isEditing ? (
                        <div className={`remark-display-box ${item.status}`}>
                          <div className="box-label">ADMIN REMARK</div>
                          <div className="remark-text">"{item.adminRemark}"</div>
                        </div>
                      ) : !isPending && !isEditing ? (
                        <div className="no-remark-text">No remark added.</div>
                      ) : null}

                      {/* Actions Area (Pending or Editing) */}
                      {showActions && (
                        <div className="actions-area">
                          <div className="remark-input-header">
                            <span className="label">
                              Admin Remark {!remark.trim() && <span className="req-hint">(Required for rejection)</span>}
                            </span>
                            {isEditing && (
                              <button
                                className="cancel-edit-btn"
                                onClick={() => {
                                  setEditingId(null);
                                  setExpandedId(null);
                                }}
                              >
                                Cancel
                              </button>
                            )}
                          </div>

                          {isExpanded && (
                            <textarea
                              data-testid="admin-remark-input"
                              className="remark-textarea admin-remark"
                              placeholder="Enter reason for approval or rejection..."
                              value={remark}
                              onChange={e => setRemarks(prev => ({ ...prev, [item.id]: e.target.value }))}
                              rows={3}
                            />
                          )}

                          <div className="action-buttons-row">
                            <Button
                              data-testid="reject-btn"
                              variant="outline"
                              fullWidth
                              onClick={() => handleResolve(item.id, 'rejected')}
                              disabled={!!resolvingId}
                              isLoading={resolvingId === item.id + 'rejected'}
                              style={{ color: 'var(--error)', borderColor: 'var(--error)' }}
                            >
                              ✕ Reject
                            </Button>
                            <Button
                              data-testid="approve-btn"
                              variant="primary"
                              fullWidth
                              onClick={() => handleResolve(item.id, 'approved')}
                              disabled={!!resolvingId}
                              isLoading={resolvingId === item.id + 'approved'}
                              style={{ background: 'var(--success)', borderColor: 'var(--success)' }}
                            >
                              ✓ Approve
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
