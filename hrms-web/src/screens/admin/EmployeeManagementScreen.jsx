import React, { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { useNavigate } from 'react-router-dom';
import { firestore } from '../../config/firebase';
import { COLLECTIONS, ROLES } from '../../config/constants';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../components/Toast';
import AttendanceService, { getTodayKey } from '../../services/AttendanceService';

import ScheduleEditor from '../../components/organisms/ScheduleEditor';
import './EmployeeManagementScreen.css';

const STATUS_FILTERS = [
  { key: 'all', label: 'All' },
  { key: 'working', label: 'Working' },
  { key: 'on_break', label: 'On Break' },
  { key: 'client_visit', label: 'Client Visit' },
  { key: 'on_leave', label: 'On Leave' },
  { key: 'offline', label: 'Offline' },
  { key: 'wfh', label: 'WFH Access' }
];

export default function EmployeeManagementScreen() {
  const { adminCreateUser } = useAuth();
  const navigate = useNavigate();

  const [employees, setEmployees] = useState(() => {
    try {
      const cached = sessionStorage.getItem('ambrits_employees_cache');
      return cached ? JSON.parse(cached) : [];
    } catch { return []; }
  });
  const [loading, setLoading] = useState(() => {
    try {
      const cached = sessionStorage.getItem('ambrits_employees_cache');
      return cached && JSON.parse(cached).length > 0 ? false : true;
    } catch { return true; }
  });
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [todayAttendance, setTodayAttendance] = useState(() => {
    const cached = AttendanceService.getCachedRecords(getTodayKey()) || [];
    const map = {};
    cached.forEach(r => {
      if (r.employeeId) map[r.employeeId] = r;
      if (r.userId) map[r.userId] = r;
      if (r.hikvisionId) map[String(r.hikvisionId)] = r;
      if (r.id) map[r.id] = r;
    });
    return map;
  });

  const [scheduleModalOpen, setScheduleModalOpen] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState(null);

  // Load employees list (instant cache-first render)
  useEffect(() => {
    const unsub = onSnapshot(collection(firestore, COLLECTIONS.USERS), (snap) => {
      const rawList = snap.docs
        .map(doc => ({ id: doc.id, ...doc.data() }))
        .filter(emp => (emp.role || 'employee').toLowerCase() !== 'admin');

      // Deduplicate by employeeId / email so multiple Auth UIDs for same employee never create duplicate UI cards
      const uniqueMap = new Map();
      rawList.forEach(emp => {
        const key = emp.employeeId || emp.email || emp.id;
        if (!uniqueMap.has(key)) {
          uniqueMap.set(key, emp);
        }
      });

      const list = Array.from(uniqueMap.values());
      list.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
      try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(list)); } catch {}
      setEmployees(list);
      setLoading(false);
    }, (err) => {
      console.error(err);
      toast.error('Failed to load employees.');
      setLoading(false);
    });
    return () => unsub();
  }, []);

  // Real-time listener for today's attendance status to show online/offline status dots
  useEffect(() => {
    const dateKey = getTodayKey();
    const unsub = AttendanceService.subscribeToDate(dateKey, (records) => {
      const map = {};
      records.forEach(r => {
        if (r.employeeId) map[r.employeeId] = r;
        if (r.userId) map[r.userId] = r;
        if (r.hikvisionId) map[String(r.hikvisionId)] = r;
        if (r.id) map[r.id] = r;
      });
      setTodayAttendance(map);
    });
    return unsub;
  }, []);

  // Filter logic matching mobile status criteria
  const filteredEmployees = useMemo(() => {
    return employees.filter(emp => {
      // 1. Search filter
      const s = search.toLowerCase();
      const matchesSearch = (
        (emp.name || '').toLowerCase().includes(s) ||
        (emp.employeeId || '').toLowerCase().includes(s) ||
        (emp.department || '').toLowerCase().includes(s) ||
        (emp.hikvisionId || '').toLowerCase().includes(s)
      );

      if (!matchesSearch) return false;

      // 2. Status filter
      if (statusFilter === 'all') return true;
      const todayRec = todayAttendance[emp.id];

      if (statusFilter === 'working') {
        return todayRec && !todayRec.checkOutTimeMs && (todayRec.workStatus === 'working' || !todayRec.workStatus);
      }
      if (statusFilter === 'on_break') {
        return todayRec && !todayRec.checkOutTimeMs && (todayRec.workStatus === 'on_break' || todayRec.workStatus === 'break');
      }
      if (statusFilter === 'client_visit') {
        return todayRec && !todayRec.checkOutTimeMs && todayRec.workStatus === 'client_visit';
      }
      if (statusFilter === 'on_leave') {
        return todayRec && todayRec.workStatus === 'on_leave';
      }
      if (statusFilter === 'offline') {
        return !todayRec || !!todayRec.checkOutTimeMs || todayRec.workStatus === 'offline';
      }
      if (statusFilter === 'wfh') {
        return !!emp.allowWFH;
      }

      return true;
    });
  }, [employees, search, statusFilter, todayAttendance]);

  const handleSetSchedule = (emp) => {
    setSelectedEmployee(emp);
    setScheduleModalOpen(true);
  };

  const handleViewDetail = (emp) => {
    navigate('/employee-detail', { state: { employee: emp } });
  };

  // Status summaries for stats row
  const stats = useMemo(() => {
    const total = employees.length;
    let working = 0;
    let breaks = 0;
    let offline = 0;

    employees.forEach(e => {
      const r = todayAttendance[e.id];
      if (!r || r.checkOutTimeMs) offline++;
      else if (r.workStatus === 'on_break' || r.workStatus === 'break') breaks++;
      else working++;
    });

    return { total, working, breaks, offline };
  }, [employees, todayAttendance]);

  return (
    <div className="mobile-employees-screen">
      {/* Header */}
      <div className="mobile-app-header">
        <div>
          <div className="header-brand-top">Team</div>
          <div className="header-brand-bottom">Management</div>
        </div>
        <div className="header-date-badge">Total: {stats.total}</div>
      </div>

      <div className="employees-scroll-content">
        {/* Stats Row */}
        <div className="employees-stats-row" data-testid="employees-stats-row">
          <div className="stat-card" data-testid="stat-card-total">
            <span className="stat-num">{stats.total}</span>
            <span className="stat-lbl">TOTAL</span>
          </div>
          <div className="stat-card working" data-testid="stat-card-working">
            <span className="stat-num">{stats.working}</span>
            <span className="stat-lbl">WORKING</span>
          </div>
          <div className="stat-card break" data-testid="stat-card-break">
            <span className="stat-num">{stats.breaks}</span>
            <span className="stat-lbl">BREAK</span>
          </div>
          <div className="stat-card offline" data-testid="stat-card-offline">
            <span className="stat-num">{stats.offline}</span>
            <span className="stat-lbl">OFFLINE</span>
          </div>
        </div>

        {/* Search Input */}
        <div className="search-wrap">
          <input
            type="text"
            placeholder="Search employees..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="search-input"
            data-testid="employee-search-input"
          />
        </div>

        {/* Filter chips bar */}
        <div className="filter-scroll-bar" data-testid="filter-chips-bar">
          {STATUS_FILTERS.map(f => (
            <button
              key={f.key}
              className={`filter-chip-btn ${statusFilter === f.key ? 'active' : ''}`}
              onClick={() => setStatusFilter(f.key)}
              data-testid={`filter-chip-${f.key}`}
            >
              {f.label}
            </button>
          ))}
        </div>

        {/* Employees list feed */}
        <div className="employees-list-feed employee-list" data-testid="employee-list">
          {loading ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#7A7A82' }}>Loading employees...</div>
          ) : filteredEmployees.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: '#7A7A82' }}>No employees found</div>
          ) : (
            filteredEmployees.map(emp => {
              const todayRec = todayAttendance[emp.id];
              const isOnline = todayRec && !todayRec.checkOutTimeMs;
              const workStatus = todayRec?.workStatus || 'offline';
              
              let statusColor = '#94A3B8';
              let statusLabel = 'Offline';
              if (isOnline) {
                if (workStatus === 'on_break' || workStatus === 'break') {
                  statusColor = '#D97706';
                  statusLabel = 'On Break';
                } else if (workStatus === 'client_visit') {
                  statusColor = '#6845CC';
                  statusLabel = 'Field Visit';
                } else {
                  statusColor = '#2BA974';
                  statusLabel = 'Working';
                }
              }

              return (
                <div key={emp.id} className="employee-feed-card employee-card" data-testid="employee-card" onClick={() => handleViewDetail(emp)}>
                  <div className="card-top">
                    <div className="initials-avatar" style={{ background: '#2563EB' }}>
                      {(emp.name || '?').substring(0, 2).toUpperCase()}
                    </div>
                    <div className="emp-names">
                      <div className="emp-main-name employee-name" data-testid="employee-name">{emp.name}</div>
                      <div className="emp-job">{emp.jobTitle || 'Team Member'} · {emp.department || 'Office'}</div>
                    </div>
                    <div className="emp-status-box status-indicator" data-testid="status-indicator" style={{ background: statusColor + '15', color: statusColor }}>
                      <span className="dot-indicator" style={{ background: statusColor }} />
                      {statusLabel}
                    </div>
                  </div>

                  <div className="card-body-details">
                    <div className="detail-col">
                      <span className="detail-lbl">EMP ID</span>
                      <span className="detail-val">{emp.employeeId || '—'}</span>
                    </div>
                    <div className="detail-col">
                      <span className="detail-lbl">HIKVISION ID</span>
                      <span className="detail-val">{emp.hikvisionId || '—'}</span>
                    </div>
                    <div className="detail-col">
                      <span className="detail-lbl">WFH PERMISSION</span>
                      <span className="detail-val">{emp.allowWFH ? 'Granted' : 'Revoked'}</span>
                    </div>
                  </div>

                  <div className="card-footer-buttons">
                    <button
                      className="footer-action-btn schedule"
                      data-testid="schedule-editor-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleSetSchedule(emp);
                      }}
                    >
                      📅 Shift Rules
                    </button>
                    <button
                      className="footer-action-btn view"
                      data-testid="view-history-btn"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleViewDetail(emp);
                      }}
                    >
                      📈 History Details
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {selectedEmployee && (
        <ScheduleEditor
          employee={selectedEmployee}
          isOpen={scheduleModalOpen}
          onClose={() => {
            setScheduleModalOpen(false);
            setSelectedEmployee(null);
          }}
          onSave={() => {
            toast.success("Schedule custom rules saved!");
          }}
        />
      )}
    </div>
  );
}
