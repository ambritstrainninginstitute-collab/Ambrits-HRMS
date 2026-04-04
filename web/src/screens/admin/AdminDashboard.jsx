import React, { useState, useEffect } from 'react';
import { format } from 'date-fns';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, WORK_STATUS } from '../../config/constants';
import { toast } from '../../components/Toast';

const WORK_STATUS_INFO = {
  working:      { label: 'Working',      color: '#059669', bg: '#ECFDF5', dot: '#059669' },
  on_break:     { label: 'On Break',     color: '#D97706', bg: '#FFFBEB', dot: '#D97706' },
  overtime:     { label: 'Overtime',     color: '#7C3AED', bg: '#F5F3FF', dot: '#7C3AED' },
  client_visit: { label: 'Client Visit', color: '#DC2626', bg: '#FEF2F2', dot: '#DC2626' },
  on_leave:     { label: 'On Leave',     color: '#0284C7', bg: '#F0F9FF', dot: '#0284C7' },
  offline:      { label: 'Offline',      color: '#64748B', bg: '#F1F5F9', dot: '#94A3B8' },
};

const FILTERS = [
  { key: 'all',          label: 'All' },
  { key: 'working',      label: 'Working' },
  { key: 'on_break',     label: 'On Break' },
  { key: 'overtime',     label: 'Overtime' },
  { key: 'client_visit', label: 'Client Visit' },
  { key: 'on_leave',     label: 'On Leave' },
  { key: 'offline',      label: 'Left' },
];

export default function AdminDashboard() {
  const { profile, logout } = useAuth();
  const [records,   setRecords]   = useState([]);
  const [employees, setEmployees] = useState({});
  const [totalEmp,  setTotalEmp]  = useState(0);
  const [loading,   setLoading]   = useState(true);
  const [filter,    setFilter]    = useState('all');
  const [now,       setNow]       = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(t);
  }, []);

  // Load employee list for name mapping
  useEffect(() => {
    getDocs(collection(firestore, COLLECTIONS.USERS)).then((snap) => {
      const map = {};
      snap.forEach((d) => { map[d.id] = d.data(); });
      setEmployees(map);
      setTotalEmp(snap.size - 1); // exclude admin
    });
  }, []);

  // Real-time today's attendance
  useEffect(() => {
    const unsub = AttendanceService.subscribeToTodayAll((recs) => {
      setRecords(recs);
      setLoading(false);
    });
    return unsub;
  }, []);

  const filtered = filter === 'all'
    ? records
    : records.filter((r) => r.workStatus === filter);

  // Stats
  const present   = records.filter((r) => r.status !== 'absent').length;
  const late      = records.filter((r) => r.status === 'late').length;
  const checkedOut = records.filter((r) => r.checkOutTimeMs).length;
  const rate      = totalEmp > 0 ? Math.round((present / totalEmp) * 100) : 0;

  return (
    <div className="page">
      {/* Header */}
      <div style={s.header}>
        <div>
          <div style={{ fontSize: 14, opacity: 0.85 }}>Admin Dashboard</div>
          <div style={{ fontSize: 20, fontWeight: 800 }}>{profile?.name}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: 13, opacity: 0.85 }}>{format(now, 'EEE, d MMM')}</div>
          <button
            onClick={logout}
            style={{ background: 'rgba(255,255,255,.15)', border: 'none', borderRadius: 8, color: '#fff', fontSize: 12, fontWeight: 600, padding: '4px 10px', cursor: 'pointer', marginTop: 4 }}
          >
            Sign Out
          </button>
        </div>
      </div>

      <div className="page-scroll">
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '16px 16px 0' }}>
          <StatCard value={`${present}/${totalEmp}`} label="Present Today" color="#059669" />
          <StatCard value={`${rate}%`}               label="Attendance Rate" color="#2563EB" />
          <StatCard value={late}                     label="Late Arrivals" color="#D97706" />
          <StatCard value={checkedOut}               label="Checked Out" color="#7C3AED" />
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
        <div className="filter-bar" style={{ marginTop: 16 }}>
          {FILTERS.map((f) => (
            <button
              key={f.key}
              className={`filter-chip ${filter === f.key ? 'active' : ''}`}
              onClick={() => setFilter(f.key)}
            >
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
              <div className="sub">No employees match this filter.</div>
            </div>
          ) : (
            filtered.map((rec) => (
              <AttendanceRow key={rec.id} record={rec} />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function AttendanceRow({ record }) {
  const info     = WORK_STATUS_INFO[record.workStatus] || WORK_STATUS_INFO.offline;
  const checkIn  = record.checkInTimeMs  ? format(new Date(record.checkInTimeMs),  'HH:mm') : '—';
  const checkOut = record.checkOutTimeMs ? format(new Date(record.checkOutTimeMs), 'HH:mm') : record.checkInTimeMs ? 'Working…' : '—';
  const initials = (record.userName || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);

  return (
    <div className="card" style={{ padding: 14, marginBottom: 10, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div className="avatar">{initials}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 700, fontSize: 14, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
          {record.userName}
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
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    padding: '20px 16px 14px',
    background: 'var(--primary)',
    color: '#fff',
  },
};
