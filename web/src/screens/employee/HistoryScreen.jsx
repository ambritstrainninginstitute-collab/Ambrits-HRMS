import React, { useState, useEffect } from 'react';
import { format, parseISO } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import AttendanceService from '../../services/AttendanceService';

const STATUS_BADGE = {
  present: 'badge-success',
  late:    'badge-warning',
  absent:  'badge-error',
};

export default function HistoryScreen() {
  const { profile } = useAuth();
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile?.id) return;
    AttendanceService.getHistory(profile.id, 60)
      .then((data) => { setRecords(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [profile?.id]);

  if (loading) {
    return (
      <div className="page">
        <Header />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span className="spinner spinner-dark" />
        </div>
      </div>
    );
  }

  return (
    <div className="page">
      <Header />
      <div className="page-scroll">
        {records.length === 0 ? (
          <div className="empty-state">
            <div className="icon">📅</div>
            <div className="title">No attendance records</div>
            <div className="sub">Your attendance history will appear here.</div>
          </div>
        ) : (
          <div style={{ padding: '16px 16px 0' }}>
            {records.map((rec) => (
              <RecordCard key={rec.id} record={rec} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function RecordCard({ record }) {
  const checkIn  = record.checkInTimeMs  ? format(new Date(record.checkInTimeMs),  'HH:mm') : '—';
  const checkOut = record.checkOutTimeMs ? format(new Date(record.checkOutTimeMs), 'HH:mm') : '—';
  let dateLabel = record.date;
  try { dateLabel = format(parseISO(record.date), 'EEEE, d MMMM yyyy'); } catch {}

  return (
    <div className="card" style={{ padding: 16, marginBottom: 12 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div style={{ fontWeight: 700, fontSize: 14 }}>{dateLabel}</div>
        <span className={`badge ${STATUS_BADGE[record.status] || 'badge-neutral'}`}>
          {record.status ? record.status.charAt(0).toUpperCase() + record.status.slice(1) : 'Unknown'}
        </span>
      </div>
      <div style={{ display: 'flex', gap: 24 }}>
        <TimeCol label="Check In"  value={checkIn} />
        <TimeCol label="Check Out" value={checkOut} />
        <TimeCol label="Total"     value={record.totalHours ? `${record.totalHours}h` : '—'} />
      </div>
    </div>
  );
}

function TimeCol({ label, value }) {
  return (
    <div>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 16, fontWeight: 700 }}>{value}</div>
    </div>
  );
}

function Header() {
  return (
    <div className="page-header">
      <h1>Attendance History</h1>
    </div>
  );
}
