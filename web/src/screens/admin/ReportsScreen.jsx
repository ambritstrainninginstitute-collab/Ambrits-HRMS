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
  { key: 'on-time', label: 'On Time' },
  { key: 'late',    label: 'Late' },
];

function statusColor(s) { return { present: '#059669', late: '#D97706', absent: '#DC2626' }[s] ?? '#94A3B8'; }
function statusBg(s)    { return { present: '#ECFDF5', late: '#FFFBEB', absent: '#FEF2F2' }[s] ?? '#F1F5F9'; }

export default function ReportsScreen({ onBack }) {
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [records,      setRecords]      = useState([]);
  const [employees,    setEmployees]    = useState({});
  const [loading,      setLoading]      = useState(false);
  const [search,      setSearch]      = useState('');
  const [filter,      setFilter]      = useState('all');
  const [deptFilter,  setDeptFilter]  = useState('All');
  const [expandedId,  setExpandedId]  = useState(null);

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

  // Dynamic departments from employee data
  const departments = useMemo(() => {
    const depts = new Set();
    enriched.forEach((r) => {
      const dept = r.empData?.department;
      if (dept) depts.add(dept);
    });
    return ['All', ...Array.from(depts).sort()];
  }, [enriched]);

  const filtered = enriched.filter((r) => {
    const s = search.toLowerCase();
    const nameMatch = !s || (r.empData?.name || r.userName || '').toLowerCase().includes(s);
    if (!nameMatch) return false;

    if (deptFilter !== 'All' && (r.empData?.department || '') !== deptFilter) return false;

    if (filter === 'all') return true;
    if (filter === 'on-time') return r.status === 'present';
    if (filter === 'late')    return r.status === 'late';
    return true;
  });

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
    <div className="page" style={{ background: 'var(--primary)' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            {onBack && <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 0 }}>←</button>}
            <div style={{ fontSize: 18, fontWeight: 800 }}>Reports</div>
          </div>
          <button
            onClick={() => AttendanceService.exportDailyReport(selectedDate, enriched)}
            style={{ 
              background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 12, 
              color: '#fff', fontSize: 12, fontWeight: 700, padding: '8px 16px', 
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 
            }}>
            📥 Export CSV
          </button>
        </div>
        {/* Date nav */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', background: 'rgba(255,255,255,.15)', borderRadius: 16, padding: '10px 18px', boxShadow: 'inset 0 2px 4px rgba(0,0,0,0.05)' }}>
          <button onClick={() => setSelectedDate(subDays(selectedDate, 1))}
            style={{ background: 'none', border: 'none', color: '#fff', fontSize: 24, cursor: 'pointer', padding: '0 8px' }}>‹</button>
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 16, fontWeight: 800 }}>{dateLabel}</div>
            {isToday && <div style={{ fontSize: 11, opacity: 0.85, fontWeight: 600, letterSpacing: 0.5 }}>TODAY</div>}
          </div>
          <button onClick={() => setSelectedDate(addDays(selectedDate, 1))}
            style={{ background: 'none', border: 'none', color: '#fff', fontSize: 24, padding: '0 8px',
              opacity: isToday ? 0.3 : 1, cursor: isToday ? 'default' : 'pointer' }}
            disabled={isToday}>›</button>
        </div>
      </div>

      <div className="page-scroll" style={{ 
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)'
      }}>
        {/* Summary cards */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 10, padding: '32px 16px 0' }}>
          <StatCard value={total}           label="Records"  color="var(--primary)" />
          <StatCard value={present}         label="Present"  color="#059669" />
          <StatCard value={late}            label="Late Today" color="#D97706" />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '10px 16px 0' }}>
          <StatCard value={Math.max(0, Object.keys(employees).filter(id=>employees[id].role==='employee').length - present - late)} label="Absent" color="#D9434F" />
          <StatCard value={fmtMins(avgMins)} label="Avg. Hours" color="#7C3AED" />
        </div>

        {/* Search Bar */}
        <div style={{ padding: '12px 16px 0' }}>
          <input
            className="input"
            placeholder="🔍  Search by employee name..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>


        {/* Filter bar */}
        <div style={{ display: 'flex', gap: 8, padding: '12px 16px 0', overflowX: 'auto', alignItems: 'center' }}>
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

        {/* Department filter */}
        {departments.length > 1 && (
          <div style={{ padding: '10px 16px 0' }}>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              style={{
                width: '100%', padding: '10px 14px', borderRadius: 12,
                border: '1.5px solid var(--border)', background: 'var(--surface)',
                fontSize: 13, fontWeight: 600, color: 'var(--text)',
                cursor: 'pointer', appearance: 'auto',
              }}
            >
              {departments.map((d) => (
                <option key={d} value={d}>{d === 'All' ? 'All Departments' : d}</option>
              ))}
            </select>
          </div>
        )}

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
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap', marginBottom: 4 }}>
              <span style={{ fontWeight: 700, fontSize: 15 }}>{name}</span>
              <span style={{ fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: statusBg(record.status), color: statusColor(record.status) }}>
                {record.status ? record.status.toUpperCase() : '—'}
              </span>
              {record.workStatus && record.workStatus !== 'offline' && (
                <span style={{ 
                  fontSize: 10, fontWeight: 700, padding: '2px 8px', borderRadius: 99, 
                  background: record.workStatus === 'working' ? '#ECFDF5' : record.workStatus === 'on_break' ? '#FFFBEB' : '#EFF6FF',
                  color: record.workStatus === 'working' ? '#059669' : record.workStatus === 'on_break' ? '#D97706' : '#004AAD'
                }}>
                  {record.workStatus.replace('_', ' ').toUpperCase()}
                </span>
              )}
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
          <TimeBox label="Check In"    value={checkIn  ? checkIn.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) : '—'} />
          <TimeBox label="Check Out"   value={checkOut ? checkOut.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit', hour12: true }) : '—'} />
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
