import React, { useState, useEffect, useMemo } from 'react';
import { useAuth } from '../../context/AuthContext';
import LeaveService from '../../services/LeaveService';
import { toast } from '../../components/Toast';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

import Card from '../../components/atoms/Card';
import Badge from '../../components/atoms/Badge';
import Button from '../../components/atoms/Button';
import Input from '../../components/atoms/Input';
import Toggle from '../../components/atoms/Toggle';
import Spinner from '../../components/atoms/Spinner';

import './LeaveScreen.css';

const LEAVE_TYPES = [
  { value: 'casual', label: 'Casual Leave' },
  { value: 'sick', label: 'Sick Leave' },
  { value: 'earned', label: 'Earned Leave' }
];

export default function LeaveScreen() {
  const { profile } = useAuth();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    leaveType: 'casual',
    startDate: '',
    endDate: '',
    halfDay: false,
    halfDayPeriod: 'AM',
    reason: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [filter, setFilter] = useState('all'); // all, pending, approved, rejected

  useEffect(() => {
    if (!profile?.id) return;
    const unsub = LeaveService.subscribeToMyRequests(profile.id, (data) => {
      setRequests(data);
      setLoading(false);
    });
    return unsub;
  }, [profile?.id]);

  const calculateDays = (start, end, halfDay) => {
    if (!start || !end) return 0;
    // Parse as local dates to avoid UTC timezone shift
    const [sy, sm, sd] = start.split('-').map(Number);
    const [ey, em, ed] = end.split('-').map(Number);
    const s = new Date(sy, sm - 1, sd);
    const e = new Date(ey, em - 1, ed);
    if (isNaN(s.getTime()) || isNaN(e.getTime()) || s > e) return 0;

    let days = 0;
    let curr = new Date(s);
    while (curr <= e) {
      if (curr.getDay() !== 0) { // Exclude Sunday
        days++;
      }
      curr.setDate(curr.getDate() + 1);
    }
    
    if (days > 0 && halfDay) {
      return days - 0.5;
    }
    return days;
  };

  const totalDays = useMemo(() => {
    return calculateDays(form.startDate, form.endDate, form.halfDay);
  }, [form.startDate, form.endDate, form.halfDay]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!form.startDate || !form.endDate || !form.reason.trim()) {
      toast.error('Please fill in all required fields.');
      return;
    }
    if (totalDays <= 0) {
      toast.error('Invalid date range or 0 days selected.');
      return;
    }
    
    setSubmitting(true);
    try {
      const payload = { ...form, totalDays };
      await LeaveService.submitRequest(profile.id, profile.name, payload);
      toast.success('Leave request submitted.');
      setShowForm(false);
      setForm({
        leaveType: 'casual',
        startDate: '',
        endDate: '',
        halfDay: false,
        halfDayPeriod: 'AM',
        reason: ''
      });
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const filteredRequests = useMemo(() => {
    if (filter === 'all') return requests;
    return requests.filter(r => r.status === filter);
  }, [requests, filter]);

  return (
    <div className="emp-leave-screen" data-testid="leave-screen">
      <div className="emp-leave-actions">
        <Button data-testid="new-leave-request-btn" variant="primary" onClick={() => setShowForm(true)}>+ New Leave Request</Button>
      </div>

      <div className="emp-leave-filters" data-testid="leave-filters">
        {['all', 'pending', 'approved', 'rejected'].map(f => (
          <Button 
            key={f} 
            data-testid={`leave-filter-${f}-btn`}
            variant={filter === f ? 'primary' : 'ghost'}
            size="sm"
            onClick={() => setFilter(f)}
            style={{ textTransform: 'capitalize', borderRadius: 'var(--radius-full)' }}
          >
            {f}
          </Button>
        ))}
      </div>

      <div className="emp-leave-list" data-testid="leave-list">
        {loading ? (
          <div className="emp-leave-loading" data-testid="leave-loading"><Spinner /></div>
        ) : filteredRequests.length === 0 ? (
          <div className="emp-leave-empty" data-testid="leave-empty">
            <div className="icon">🌴</div>
            <div className="title">No leave requests</div>
            <div className="sub">You have no {filter !== 'all' ? filter : ''} leave requests.</div>
          </div>
        ) : (
          filteredRequests.map(req => (
            <LeaveCard key={req.id} request={req} />
          ))
        )}
      </div>

      {showForm && (
        <div className="emp-leave-modal-overlay" data-testid="leave-modal-overlay" onClick={() => setShowForm(false)}>
          <Card className="emp-leave-modal" data-testid="leave-modal" onClick={(e) => e.stopPropagation()}>
            <h2 className="modal-title">New Leave Request</h2>
            
            <form onSubmit={handleSubmit} className="leave-form" data-testid="leave-form">
              <div className="form-group">
                <label>Leave Type</label>
                <select 
                  className="leave-input"
                  data-testid="leave-type-select"
                  value={form.leaveType}
                  onChange={(e) => setForm({...form, leaveType: e.target.value})}
                >
                  {LEAVE_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div className="form-row">
                <Input 
                  data-testid="leave-start-date-input"
                  type="date" 
                  label="Start Date" 
                  value={form.startDate} 
                  onChange={(e) => setForm({...form, startDate: e.target.value})}
                  required
                />
                <Input 
                  data-testid="leave-end-date-input"
                  type="date" 
                  label="End Date" 
                  value={form.endDate} 
                  onChange={(e) => setForm({...form, endDate: e.target.value})}
                  required
                />
              </div>
              
              <div className="form-group half-day-group">
                <Toggle 
                  data-testid="leave-half-day-toggle"
                  label="Half Day Request"
                  isOn={form.halfDay} 
                  onToggle={(e) => setForm({...form, halfDay: e.target.checked})} 
                />
                {form.halfDay && (
                  <select 
                    className="leave-input half-day-select"
                    data-testid="leave-half-day-period-select"
                    value={form.halfDayPeriod}
                    onChange={(e) => setForm({...form, halfDayPeriod: e.target.value})}
                  >
                    <option value="AM">AM (Morning)</option>
                    <option value="PM">PM (Afternoon)</option>
                  </select>
                )}
              </div>
              
              <div className="form-group total-days-group" data-testid="leave-total-days">
                <p>Total Leave Days: <strong>{totalDays}</strong></p>
              </div>

              <div className="form-group">
                <label>Reason</label>
                <textarea 
                  className="leave-input leave-textarea"
                  data-testid="leave-reason-input"
                  rows={3}
                  value={form.reason}
                  onChange={(e) => setForm({...form, reason: e.target.value})}
                  required
                  placeholder="Why are you requesting leave?"
                />
              </div>

              <div className="form-actions">
                <Button data-testid="leave-cancel-btn" variant="ghost" type="button" onClick={() => setShowForm(false)} fullWidth>Cancel</Button>
                <Button data-testid="leave-submit-btn" variant="primary" type="submit" isLoading={submitting} fullWidth>
                  Submit Request
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}

function LeaveCard({ request }) {
  const statusVariant = {
    pending: 'warning',
    approved: 'success',
    rejected: 'error'
  }[request.status] || 'neutral';

  const typeName = request.leaveType || request.type;

  return (
    <Card className="emp-leave-card" data-testid="leave-card">
      <div className="emp-leave-card-header">
        <div className="emp-leave-card-title">
          <Badge variant="neutral" style={{ textTransform: 'capitalize' }}>
            {typeName}
          </Badge>
          <span className="emp-leave-days">{request.totalDays || '?'} Days</span>
        </div>
        <Badge variant={statusVariant} style={{ textTransform: 'capitalize' }}>
          {request.status}
        </Badge>
      </div>
      
      <div className="emp-leave-card-dates">
        {request.startDate} &rarr; {request.endDate} 
        {request.halfDay && <span className="half-day-label"> ({request.halfDayPeriod} Half)</span>}
      </div>
      
      {request.reason && (
        <div className="emp-leave-card-reason">
          "{request.reason}"
        </div>
      )}
      
      {request.adminRemark && (
        <div className="emp-leave-card-remark">
          <strong>Admin Note:</strong> {request.adminRemark}
        </div>
      )}
    </Card>
  );
}
