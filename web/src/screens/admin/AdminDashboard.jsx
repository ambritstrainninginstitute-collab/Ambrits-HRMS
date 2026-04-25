import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import LeaveService from '../../services/LeaveService';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, WORK_STATUS } from '../../config/constants';
import { toast } from '../../components/Toast';

const WORK_STATUS_INFO = {
  working:      { label: 'Working',      color: '#059669', bg: '#ECFDF5', dot: '#059669' },
  on_break:     { label: 'On Break',     color: '#D97706', bg: '#FFFBEB', dot: '#D97706' },
  overtime:     { label: 'Overtime',     color: '#7C3AED', bg: '#F5F3FF', dot: '#7C3AED' },
  client_visit: { label: 'Client Visit', color: '#DC2626', bg: '#FEF2F2', dot: '#DC2626' },
  on_leave:     { label: 'On Leave',     color: '#0284C7', bg: '#F0F9FF', dot: '#0284C7' },
  offline:      { label: 'Left',         color: '#64748B', bg: '#F1F5F9', dot: '#94A3B8' },
};

const FILTERS = [
  { key: 'all',          label: 'All' },
  { key: 'working',      label: 'Working' },
  { key: 'on_break',     label: 'On Break' },
  { key: 'client_visit', label: 'Client Visit' },
  { key: 'on_leave',     label: 'On Leave' },
  { key: 'overtime',     label: 'Overtime' },
  { key: 'offline',      label: 'Left' },
];

export default function AdminDashboard() {
  const { profile, logout } = useAuth();
  const navigate = useNavigate();

  const [records,       setRecords]       = useState([]);
  const [employees,     setEmployees]     = useState({});
  const [totalEmp,      setTotalEmp]      = useState(0);
  const [loading,       setLoading]       = useState(true);
  const [filter,        setFilter]        = useState('all');
  const [now,           setNow]           = useState(new Date());
  const [requestBadge,  setRequestBadge]  = useState(0);

  // Tick every minute for time display
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  // Request badge (pending leaves + unread alerts)
  useEffect(() => {
    let pending = 0, unread = 0;
    const update = () => setRequestBadge(pending + unread);
    const u1 = LeaveService.subscribePendingCount((n) => { pending = n; update(); });
    const u2 = LeaveService.subscribeUnreadAlertsCount((n) => { unread  = n; update(); });
    return () => { u1(); u2(); };
  }, []);

  // Employee map
  useEffect(() => {
    const q = collection(firestore, COLLECTIONS.USERS);
    getDocs(q).then((snap) => {
      const map = {};
      snap.forEach((d) => { map[d.id] = d.data(); });
      setEmployees(map);
    });
    // Real-time total employee count
    const unsub = onSnapshot(
      query(collection(firestore, COLLECTIONS.USERS), where('role', '==', 'employee')),
      (snap) => setTotalEmp(snap.size),
    );
    return unsub;
  }, []);

  // Real-time today's attendance
  useEffect(() => {
    const unsub = AttendanceService.subscribeToTodayAll((recs) => {
      setRecords(recs);
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = filter === 'all' ? records : records.filter((r) => r.workStatus === filter);

  // Stats
  const present    = records.filter((r) => r.status !== 'absent').length;
  const late       = records.filter((r) => r.status === 'late').length;
  const checkedOut = records.filter((r) => r.checkOutTimeMs).length;
  const rate       = totalEmp > 0 ? Math.round((present / totalEmp) * 100) : 0;

  const goToEmployee = (rec) => {
    const emp = employees[rec.userId] || employees[rec.employeeId] || {};
    navigate('/employee-detail', {
      state: {
        employee: {
          id:         rec.userId || rec.employeeId,
          name:       rec.userName || emp.name || '—',
          email:      emp.email      || '',
          phone:      emp.phone      || '',
          jobTitle:   emp.jobTitle   || '',
          department: emp.department || '',
          role:       emp.role       || 'employee',
        },
      },
    });
  };

  return (
    <div className="page">
      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={{ fontSize: 14, opacity: 0.85 }}>Admin Dashboard</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{profile?.name}</div>
        </div>
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontSize: 13, opacity: 0.85 }}>{format(now, 'EEE, d MMM')}</div>
            <button onClick={logout}
              style={{ background: 'rgba(255,255,255,.15)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 600, padding: '4px 10px', cursor: 'pointer', marginTop: 4 }}>
              Sign Out
            </button>
          </div>
          {/* Notification bell */}
          <div style={{ position: 'relative' }} onClick={() => navigate('/requests')}>
            <button style={{ background: 'rgba(255,255,255,.15)', border: 'none', borderRadius: 10, color: '#fff', fontSize: 20, width: 38, height: 38, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              🔔
            </button>
            {requestBadge > 0 && (
              <div style={{ position: 'absolute', top: -4, right: -4, background: '#DC2626', color: '#fff', borderRadius: '50%', width: 18, height: 18, fontSize: 10, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', border: '2px solid var(--primary)' }}>
                {requestBadge > 9 ? '9+' : requestBadge}
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="page-scroll">
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '16px 16px 0' }}>
          <StatCard value={`${present}/${totalEmp}`} label="Present Today"  color="#059669" />
          <StatCard value={`${rate}%`}               label="Attendance Rate" color="#2563EB" />
          <StatCard value={late}                     label="Late Arrivals"  color="#D97706" />
          <StatCard value={checkedOut}               label="Checked Out"    color="#7C3AED" />
        </div>

        {/* Attendance rate bar */}
        <div className="card" style={{ margin: '12px 16px 0', padding: '14px 16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
            <span style={{ fontSize: 13, fontWeight: 600 }}>Today's Attendance</span>
            <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--primary)' }}>{rate}%</span>
          </div>
          <div style={{ height: 8, background: 'var(--bg)', borderRadius: 99, overflow: 'hidden' }}>
            <div style={{ height: '100%', width: `${rate}%`, background: 'var(--primary)', borderRadius: 99, transition: 'width .6s ease' }} />
          </div>
        </div>

        {/* Filter bar */}
        <div style={{ display: 'flex', gap: 8, padding: '14px 16px 0', overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              style={{
                padding: '6px 14px', borderRadius: 20, border: 'none', fontWeight: 600, fontSize: 13,
                background: filter === f.key ? 'var(--primary)' : 'var(--surface)',
                color: filter === f.key ? '#fff' : 'var(--text-secondary)',
                boxShadow: 'var(--shadow-sm)', cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Records list */}
        <div style={{ padding: '12px 16px 0' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 32 }}><span className="spinner spinner-dark" /></div>
          ) : filtered.length === 0 ? (
            <div className="empty-state">
              <div className="icon">📋</div>
              <div className="title">No records</div>
              <div className="sub">{filter !== 'all' ? 'Try a different filter.' : 'No attendance records for today.'}</div>
            </div>
          ) : (
            filtered.map((rec) => (
              <AttendanceRow
                key={rec.id}
                record={rec}
                empData={employees[rec.userId] || employees[rec.employeeId] || {}}
                onClick={() => goToEmployee(rec)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function AttendanceRow({ record, empData, onClick }) {
  const info     = WORK_STATUS_INFO[record.workStatus] || WORK_STATUS_INFO.offline;
  const checkIn  = record.checkInTimeMs  ? format(new Date(record.checkInTimeMs),  'HH:mm') : '—';
  const checkOut = record.checkOutTimeMs ? format(new Date(record.checkOutTimeMs), 'HH:mm') : record.checkInTimeMs ? 'Active' : '—';
  const name     = record.userName || empData?.name || '—';
  const initials = name.split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="card" onClick={onClick}
      style={{ padding: 14, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer' }}>
      <div className="avatar">{initials}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {name}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>
          {empData?.jobTitle ? `${empData.jobTitle} · ` : ''}{empData?.department || ''}
        </div>
        <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 1 }}>
          In: {checkIn} · Out: {checkOut}
        </div>
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
        <span style={{ fontSize: 11, fontWeight: 600, color: info.color, background: info.bg, borderRadius: 99, padding: '2px 8px' }}>
          {info.label}
        </span>
        {record.status === 'late' && (
          <span className="badge badge-warning" style={{ fontSize: 10, padding: '2px 6px' }}>Late</span>
        )}
        <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>›</span>
      </div>
    </div>
  );
}

function StatCard({ value, label, color }) {
  return (
    <div className="stat-card">
      <div className="stat-value" style={{ color }}>{value}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

const s = {
  header: {
    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
    padding: '20px 16px 14px',
    background: 'var(--primary)', color: '#fff',
  },
};
