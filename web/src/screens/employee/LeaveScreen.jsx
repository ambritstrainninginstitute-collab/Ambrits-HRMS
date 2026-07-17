import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import LeaveService from '../../services/LeaveService';
import { toast } from '../../components/Toast';
import { LEAVE_REQUEST_STATUS } from '../../config/constants';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const STATUS_BADGE = {
  pending:  'badge-warning',
  approved: 'badge-success',
  rejected: 'badge-error',
};

export default function LeaveScreen() {
  const { profile } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading,  setLoading]  = useState(true);
  const [showForm, setShowForm] = useState(false);

  // Form state
  const [form,     setForm]    = useState({ startDate: '', endDate: '', type: 'annual', reason: '' });
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!profile?.id) return;
    const unsub = LeaveService.subscribeToMyRequests(profile.id, (data) => {
      setRequests(data);
      setLoading(false);
    });
    return unsub;
  }, [profile?.id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    setSubmitting(true);
    try {
      await LeaveService.submitRequest(profile.id, profile.name, form);
      toast.success('Leave request submitted successfully.');
      setShowForm(false);
      setForm({ startDate: '', endDate: '', type: 'annual', reason: '' });
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="page">
      <div className="page-header">
        <h1>Leave Requests</h1>
        <button className="btn btn-primary" onClick={() => setShowForm(true)} style={{ padding: '8px 16px', fontSize: 14 }}>
          + New
        </button>
      </div>

      <div className="page-scroll">
        {loading ? (
          <div style={{ padding: 40, textAlign: 'center' }}><span className="spinner spinner-dark" /></div>
        ) : requests.length === 0 ? (
          <div className="empty-state">
            <div className="icon">🌴</div>
            <div className="title">No leave requests</div>
            <div className="sub">Tap "New" to submit your first request.</div>
          </div>
        ) : (
          <div style={{ padding: '16px 16px 0' }}>
            {requests.map((req) => (
              <LeaveCard key={req.id} request={req} />
            ))}
          </div>
        )}
      </div>

      {/* New leave request modal */}
      {showForm && (
        <div className="modal-overlay" onClick={() => setShowForm(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 18, fontWeight: 800, marginBottom: 20 }}>New Leave Request</h3>
            <form onSubmit={handleSubmit}>
              <div className="input-group">
                <label className="input-label">Leave Type</label>
                <select
                  className="input"
                  value={form.type}
                  onChange={(e) => setForm({ ...form, type: e.target.value })}
                >
                  <option value="annual">Annual Leave</option>
                  <option value="sick">Sick Leave</option>
                  <option value="emergency">Emergency Leave</option>
                  <option value="unpaid">Unpaid Leave</option>
                </select>
              </div>
              <div className="input-group">
                <label className="input-label">Start Date *</label>
                <input className="input" type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} required />
              </div>
              <div className="input-group">
                <label className="input-label">End Date *</label>
                <input className="input" type="date" value={form.endDate} onChange={(e) => setForm({ ...form, endDate: e.target.value })} required />
              </div>
              <div className="input-group">
                <label className="input-label">Reason *</label>
                <textarea className="input" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Describe your reason..." required />
              </div>
              <button type="submit" className="btn btn-primary btn-lg btn-full" disabled={submitting}>
                {submitting ? <span className="spinner" /> : 'Submit Request'}
              </button>
              <button type="button" className="btn btn-ghost btn-full" style={{ marginTop: 10 }} onClick={() => setShowForm(false)}>
                Cancel
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function LeaveCard({ request }) {
  return (
    <div className="card" style={{ padding: 16, marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
        <div style={{ fontWeight: 700, textTransform: 'capitalize' }}>{request.type || 'Leave'}</div>
        <span className={`badge ${STATUS_BADGE[request.status] || 'badge-neutral'}`}>
          {request.status}
        </span>
      </div>
      <div style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
        {request.startDate} → {request.endDate}
      </div>
      {request.reason && (
        <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginTop: 6 }}>
          {request.reason}
        </div>
      )}
      {request.adminRemark && (
        <div style={{ marginTop: 8, background: 'var(--bg)', borderRadius: 8, padding: '8px 12px', fontSize: 13 }}>
          <strong>Admin:</strong> {request.adminRemark}
        </div>
      )}
    </div>
  );
}
