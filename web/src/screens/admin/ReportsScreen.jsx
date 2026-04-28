/**
 * ReportsScreen — Admin screen
 * Date-wise attendance report with:
 *   - Date navigation (prev/next day)
 *   - Summary cards (Total, Present, Late, Avg Duration)
 *   - Filter bar (All / Present / Late)
 *   - Per-record: name, phone, department, job title, check-in/out, working/break time
 *   - Expandable timeline per record
 */

import React, { useState, useEffect, useMemo } from 'react';
import { format, subDays, addDays } from 'date-fns';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import AttendanceService, { computeWorkBreak, buildTimeline, fmtMins } from '../../services/AttendanceService';
import { COLLECTIONS } from '../../config/constants';

const FILTERS = [
  { key: 'all',     label: 'All' },
  { key: 'present', label: 'Present' },
  { key: 'late',    label: 'Late' },
];

function statusColor(s) { return { present: '#059669', late: '#D97706', absent: '#DC2626' }[s] ?? '#94A3B8'; }
function statusBg(s)    { return { present: '#ECFDF5', late: '#FFFBEB', absent: '#FEF2F2' }[s] ?? '#F1F5F9'; }

export default function ReportsScreen({ onBack }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [records,      setRecords]      = useState([]);
  const [employees,    setEmployees]    = useState({});
  const [loading,      setLoading]      = useState(false);
  const [filter,       setFilter]       = useState('all');
  const [expandedId,   setExpandedId]   = useState(null);

  // Load employee map once
  useEffect(() => {
    getDocs(collection(firestore, COLLECTIONS.USERS)).then((snap) => {
      const map = {};
      snap.forEach((d) => { map[d.id] = d.data(); });
      setEmployees(map);
    }).catch(() => {});
  }, []);

  // Load records when date changes
  useEffect(() => {
    const dateKey = format(selectedDate, 'yyyy-MM-dd');
    setLoading(true);
    setExpandedId(null);
    AttendanceService.getDateRecords(dateKey)
      .then(setRecords)
      .catch(() => setRecords([]))
      .finally(() => setLoading(false));
  }, [selectedDate]);

  const enriched = useMemo(() => {
    return records.map((r) => {
      const emp = employees[r.userId] || employees[r.employeeId] || {};
      return { ...r, empData: emp };
    });
  }, [records, employees]);

  const filtered = filter === 'all' ? enriched : enriched.filter((r) => r.status === filter);

  // Stats
  const total    = enriched.length;
  const present  = enriched.filter((r) => r.status === 'present').length;
  const late     = enriched.filter((r) => r.status === 'late').length;
  const avgMins  = useMemo(() => {
    const withWork = enriched.filter((r) => r.checkOutTimeMs || r.checkOutTime);
    if (withWork.length === 0) return 0;
    const sum = withWork.reduce((acc, r) => {
      const { totalMins } = computeWorkBreak(r);
      return acc + totalMins;
    }, 0);
    return Math.round(sum / withWork.length);
  }, [enriched]);

  const dateLabel = format(selectedDate, 'EEEE, d MMMM yyyy');
  const isToday   = format(selectedDate, 'yyyy-MM-dd') === format(new Date(), 'yyyy-MM-dd');

  return (
    <div className="page">
      {/* Header */}
      <div style={{ background: 'var(--primary)', color: '#fff', padding: '16px 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14 }}>
          {onBack && <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 0 }}>←</button>}
          <div style={{ fontSize: 18, fontWeight: 700 }}>Reports</div>
        </div>
        {/* Date nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,.15)', borderRadius: 12, padding: '8px 14px' }}>
          <button onClick={() => setSelectedDate(subDays(selectedDate, 1))}
            style={{ background: 'none', border: 'none', color: '#fff', fontSize: 20, cursor: 'pointer', padding: '0 6px' }}>‹</button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 15, fontWeight: 700 }}>{dateLabel}</div>
            {isToday && <div style={{ fontSize: 11, opacity: 0.8, marginTop: 2 }}>Today</div>}
          </div>
          <button onClick={() => setSelectedDate(addDays(selectedDate, 1))}
            style={{ background: 'none', border: 'none', color: '#fff', fontSize: 20, padding: '0 6px',
              opacity: isToday ? 0.3 : 1, cursor: isToday ? 'default' : 'pointer' }}
            disabled={isToday}>›</button>
        </div>
      </div>

      <div className="page-scroll">
        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, padding: '14px 16px 0' }}>
          <StatCard value={total}           label="Total"    color="#2563EB" />
          <StatCard value={present}         label="Present"  color="#059669" />
          <StatCard value={late}            label="Late"     color="#D97706" />
          <StatCard value={fmtMins(avgMins)} label="Avg Time" color="#7C3AED" />
        </div>

        {/* Filter bar */}
        <div style={{ display: 'flex', gap: 8, padding: '12px 16px 0', overflowX: 'auto' }}>
          {FILTERS.map((f) => (
            <button key={f.key} onClick={() => setFilter(f.key)}
              style={{
                padding: '6px 16px', borderRadius: 20, border: 'none', fontWeight: 600, fontSize: 13,
                background: filter === f.key ? 'var(--primary)' : 'var(--surface)',
                color: filter === f.key ? '#fff' : 'var(--text-secondary)',
                boxShadow: 'var(--shadow-sm)', cursor: 'pointer', whiteSpace: 'nowrap',
              }}>
              {f.label}
            </button>
          ))}
        </div>

        {/* Records */}
        <div style={{ padding: '10px 16px 0' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
          ) : filtered.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>📅</div>
              <div style={{ fontWeight: 600 }}>No records {filter !== 'all' ? `for "${filter}"` : 'for this date'}</div>
            </div>
          ) : (
            filtered.map((rec) => (
              <ReportCard
                key={rec.id}
                record={rec}
                expanded={expandedId === rec.id}
                onToggle={() => setExpandedId(expandedId === rec.id ? null : rec.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function ReportCard({ record, expanded, onToggle }) {
  const { workMins, breakMins } = computeWorkBreak(record);
  const timeline = buildTimeline(record);

  const checkIn  = record.checkInTimeMs  ? new Date(record.checkInTimeMs)  : (record.checkInTime?.toDate  ? record.checkInTime.toDate()  : record.checkInTime  ? new Date(record.checkInTime)  : null);
  const checkOut = record.checkOutTimeMs ? new Date(record.checkOutTimeMs) : (record.checkOutTime?.toDate ? record.checkOutTime.toDate() : record.checkOutTime ? new Date(record.checkOutTime) : null);

  const name    = record.empData?.name    || record.userName || '—';
  const phone   = record.empData?.phone   || '';
  const dept    = record.empData?.department || '';
  const job     = record.empData?.jobTitle   || '';

  return (
    <div className="card" style={{ marginBottom: 10, overflow: 'hidden' }}>
      <div onClick={onToggle} style={{ padding: '14px 16px', cursor: 'pointer' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
          <div style={{ flex: 1 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{name}</span>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: statusBg(record.status), color: statusColor(record.status) }}>
                {record.status ? record.status.charAt(0).toUpperCase() + record.status.slice(1) : '—'}
              </span>
            </div>
            {(dept || job) && (
              <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                {[job, dept].filter(Boolean).join(' · ')}
              </div>
            )}
          </div>
          <span style={{ fontSize: 14, color: 'var(--text-muted)' }}>{expanded ? '▲' : '▼'}</span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8 }}>
          <TimeBox label="Check In"    value={checkIn  ? checkIn.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} />
          <TimeBox label="Check Out"   value={checkOut ? checkOut.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'} />
          <TimeBox label="Worked"      value={checkOut ? fmtMins(workMins) : '—'} />
        </div>
        {checkOut && breakMins > 0 && (
          <div style={{ marginTop: 6, fontSize: 12, color: 'var(--text-muted)' }}>
            Break: {fmtMins(breakMins)} · Total: {fmtMins(workMins + breakMins)}
          </div>
        )}
      </div>

      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '14px 16px' }}>
          {phone && (
            <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 12 }}>
              📞 {phone}
            </div>
          )}
          {/* Timeline */}
          {timeline.map((ev, idx) => (
            <div key={ev.key} style={{ display: 'flex', gap: 12 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: ev.filled ? ev.color : 'transparent', border: `2px solid ${ev.color}`, marginTop: 3, flexShrink: 0 }} />
                {idx < timeline.length - 1 && <div style={{ width: 2, flex: 1, background: 'var(--border)', minHeight: 18 }} />}
              </div>
              <div style={{ paddingBottom: 12 }}>
                {ev.time && <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{ev.time}</div>}
                <div style={{ fontSize: 13, fontWeight: 600, color: ev.color }}>{ev.label}</div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function StatCard({ value, label, color }) {
  return (
    <div className="card" style={{ padding: '10px 6px', textAlign: 'center' }}>
      <div style={{ fontSize: 17, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 10, color: 'var(--text-secondary)', fontWeight: 600, marginTop: 2 }}>{label}</div>
    </div>
  );
}

function TimeBox({ label, value }) {
  return (
    <div style={{ background: 'var(--bg)', borderRadius: 8, padding: '6px 8px' }}>
      <div style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600, marginBottom: 2 }}>{label}</div>
      <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text)' }}>{value}</div>
    </div>
  );
}
