import React, { useState, useEffect } from 'react';
import LeaveService from '../../services/LeaveService';
import { toast } from '../../components/Toast';
import { LEAVE_REQUEST_STATUS } from '../../config/constants';

const TABS = [
  { key: 'pending',  label: 'Pending' },
  { key: 'approved', label: 'Approved' },
  { key: 'rejected', label: 'Rejected' },
];

const STATUS_BADGE = {
  pending:  'badge-warning',
  approved: 'badge-success',
  rejected: 'badge-error',
};

export default function RequestsScreen() {
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [tab,      setTab]      = useState('pending');
  const [selected, setSelected] = useState(null);   // for action modal
  const [remark,   setRemark]   = useState('');
  const [actLd,    setActLd]    = useState(false);

  useEffect(() => {
    const unsub = LeaveService.subscribeToAllRequests((data) => {
      setRequests(data);
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = requests.filter((r) => r.status === tab);

  const handleAction = async (status) => {
    if (!selected) return;
    setActLd(true);
    try {
      await LeaveService.updateStatus(selected.id, status, remark);
      toast.success(`Request ${status}.`);
      setSelected(null);
      setRemark('');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setActLd(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Requests</h1>
        <span style={{ background: 'var(--error-light)', color: 'var(--error)', borderRadius: 99, padding: '2px 8px', fontSize: 13, fontWeight: 700 }}>
          {requests.filter((r) => r.status === 'pending').length} pending
        </span>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid var(--border)', padding: '0 16px' }}>
        {TABS.map((t) => (
          <button
            key={t.key}
            onClick={() => setTab(t.key)}
            style={{
              flex: 1, padding: '12px 8px', background: 'none', border: 'none',
              borderBottom: tab === t.key ? '2.5px solid var(--primary)' : '2.5px solid transparent',
              color: tab === t.key ? 'var(--primary)' : 'var(--text-secondary)',
              fontWeight: 600, fontSize: 14, cursor: 'pointer',
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="page-scroll">
        {loading ? (
          <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
        ) : filtered.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📋</div>
            <div className="title">No {tab} requests</div>
          </div>
        ) : (
          <div style={{ padding: '16px 16px 0' }}>
            {filtered.map((req) => (
              <RequestCard
                key={req.id}
                request={req}
                onAction={tab === 'pending' ? () => { setSelected(req); setRemark(''); } : null}
              />
            ))}
          </div>
        )}
      </div>

      {/* Action modal */}
      {selected && (
        <div className="modal-overlay" onClick={() => setSelected(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 4 }}>Review Request</h3>
            <p style={{ fontSize: 14, color: 'var(--text-secondary)', marginBottom: 16 }}>
              <strong>{selected.userName}</strong> — {selected.type} leave<br />
              {selected.startDate} to {selected.endDate}
            </p>
            {selected.reason && (
              <div style={{ background: 'var(--bg)', borderRadius: 10, padding: '10px 14px', fontSize: 13, marginBottom: 16 }}>
                {selected.reason}
              </div>
            )}
            <div className="input-group">
              <label className="input-label">Remark (optional)</label>
              <textarea className="input" value={remark} onChange={(e) => setRemark(e.target.value)} placeholder="Add a note for the employee…" />
            </div>
            <div style={{ display: 'flex', gap: 10 }}>
              <button className="btn btn-error btn-full" onClick={() => handleAction('rejected')} disabled={actLd}>
                {actLd ? <span className="spinner" /> : '✗ Reject'}
              </button>
              <button className="btn btn-success btn-full" onClick={() => handleAction('approved')} disabled={actLd}>
                {actLd ? <span className="spinner" /> : '✓ Approve'}
              </button>
            </div>
            <button className="btn btn-ghost btn-full" style={{ marginTop: 10 }} onClick={() => setSelected(null)}>
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function RequestCard({ request, onAction }) {
  return (
    <div className="card" style={{ padding: 16, marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
        <div>
          <div style={{ fontWeight: 700, fontSize: 15 }}>{request.userName}</div>
          <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1, textTransform: 'capitalize' }}>
            {request.type} leave
          </div>
        </div>
        <span className={`badge ${STATUS_BADGE[request.status] || 'badge-neutral'}`}>
          {request.status}
        </span>
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        📅 {request.startDate} → {request.endDate}
      </div>
      {request.reason && (
        <div style={{ fontSize: 13, marginTop: 6, color: 'var(--text-secondary)' }}>{request.reason}</div>
      )}
      {request.adminRemark && (
        <div style={{ fontSize: 12, marginTop: 8, color: 'var(--text-muted)', fontStyle: 'italic' }}>
          Admin: {request.adminRemark}
        </div>
      )}
      {onAction && (
        <button className="btn btn-outline btn-full" onClick={onAction} style={{ marginTop: 12, fontSize: 14 }}>
          Review →
        </button>
      )}
    </div>
  );
}
