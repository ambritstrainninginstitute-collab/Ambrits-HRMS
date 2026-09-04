import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { computeWorkBreak, buildTimeline, fmtMins } from '../../services/AttendanceService';
import DayCard from '../../components/DayCard';
import EmployeeHeader from '../../components/EmployeeHeader';
import AttendanceCalendar from '../../components/AttendanceCalendar';
import { exportAttendanceWorkbook } from '../../utils/attendanceExcelExport';
import './HistoryScreen.css';

const HARDWARE_START_DATE = '2026-07-27';

function getTs(v) {
  if (!v) return null;
  if (typeof v === 'number') return new Date(v);
  if (v?.toDate) return v.toDate();
  return new Date(v);
}

export default function HistoryScreen() {
  const { profile } = useAuth();
  const [allRecords, setAllRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [exporting, setExporting] = useState(false);

  // Fetch 120-day history (collectionGroup, employee-specific, fast)
  useEffect(() => {
    if (!profile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    let isMounted = true;
    AttendanceService.getEmployeeHistory(profile, 120)
      .then(data => {
        if (isMounted) {
          setAllRecords(data || []);
          setLoading(false);
        }
      })
      .catch((err) => {
        console.error('HistoryScreen fetch error:', err);
        if (isMounted) setLoading(false);
      });
    return () => { isMounted = false; };
  }, [profile]);

  const validRecords = useMemo(() => {
    return allRecords.filter(r => (r.date || '') >= HARDWARE_START_DATE);
  }, [allRecords]);

  const records = useMemo(() =>
    [...validRecords].sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')),
  [validRecords]);

  const stats = useMemo(() => {
    let present = 0, late = 0, absent = 0, leaves = 0;
    records.forEach(r => {
      if (r.status === 'present') present++;
      else if (r.status === 'late') late++;
      else if (r.status === 'absent') absent++;
      else if (r.status === 'leave' || r.status === 'on_leave' || r._type === 'leave') leaves++;
    });
    const totalCheckins = present + late;
    const totalWorkingDays = totalCheckins + absent;
    const rate = totalWorkingDays > 0 ? Math.round((totalCheckins / totalWorkingDays) * 100) : 0;
    return { present, late, absent, leaves, rate, totalCheckins, totalWorkingDays };
  }, [records]);

  const handleExportExcel = async () => {
    if (exporting || !profile) return;
    setExporting(true);
    try {
      const singleEmpStat = [{
        emp: profile,
        stats: {
          present: stats.present,
          late: stats.late,
          absent: stats.absent,
          leave: stats.leaves,
          totalWorkingDays: stats.totalWorkingDays,
          attendanceRate: stats.rate,
          avgWorkHours: '6.5',
          totalLateMinutes: 0,
        },
        records: records,
      }];

      const start = new Date(HARDWARE_START_DATE);
      const end = new Date();

      await exportAttendanceWorkbook({
        employeeStats: singleEmpStat,
        startDate: start,
        endDate: end,
        dateRangeType: 'custom',
        selectedEmployeeId: profile.id || profile.employeeId,
      });
    } catch (err) {
      console.error(err);
      alert(err.message || 'Failed to export attendance report.');
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="history-page">
      <EmployeeHeader />

      <div className="history-container" data-testid="history-container">
        {/* Title & Export Row */}
        <div className="history-title-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <h1 className="history-title">My Attendance</h1>
            <span className="history-subtitle">From 27 Jul 2026 to Today · tap a day to see timeline</span>
          </div>
          <button
            className="btn-export-excel"
            onClick={handleExportExcel}
            disabled={exporting}
            style={{
              padding: '8px 16px',
              backgroundColor: '#0F172A',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: 8,
              fontWeight: 600,
              fontSize: 13,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: 6,
              opacity: exporting ? 0.7 : 1,
            }}
          >
            {exporting ? 'Exporting...' : '📥 Export .xlsx'}
          </button>
        </div>

        {/* Stats Pills — Android Style */}
        <div className="history-stats-row" data-testid="history-stats-row">
          <div className="stat-pill green" data-testid="stat-pill-present">
            <span className="stat-pill-val">{stats.present}</span>
            <span className="stat-pill-lbl">PRESENT</span>
          </div>
          <div className="stat-pill orange" data-testid="stat-pill-late">
            <span className="stat-pill-val">{stats.late}</span>
            <span className="stat-pill-lbl">LATE</span>
          </div>
          <div className="stat-pill red" data-testid="stat-pill-absent">
            <span className="stat-pill-val">{stats.absent}</span>
            <span className="stat-pill-lbl">ABSENT</span>
          </div>
          <div className="stat-pill blue" data-testid="stat-pill-leave">
            <span className="stat-pill-val">{stats.leaves}</span>
            <span className="stat-pill-lbl">LEAVE</span>
          </div>
          <div className="stat-pill teal" data-testid="stat-pill-rate">
            <span className="stat-pill-val">{stats.rate}%</span>
            <span className="stat-pill-lbl">RATE</span>
          </div>
        </div>

        {/* Monthly Attendance Calendar */}
        <AttendanceCalendar records={records} employee={profile} showAdminActions={false} />

        {/* Records List */}
        <div className="history-list" data-testid="history-list">
          {loading ? (
            <div className="history-loading">Loading...</div>
          ) : records.length === 0 ? (
            <div className="history-empty">
              <div style={{ fontSize: 40, marginBottom: 8 }}>📋</div>
              <div style={{ fontWeight: 700, fontSize: 15 }}>No records found</div>
              <div style={{ fontSize: 13, color: '#94A3B8', marginTop: 4 }}>Attendance history will appear here</div>
            </div>
          ) : (
            records.map(rec => {
              const uniqueKey = rec.date ? `${rec.date}_${rec.id || ''}` : (rec.id || rec.date);
              return (
                <DayCard
                  key={uniqueKey}
                  record={rec}
                  expanded={expandedId === uniqueKey}
                  onToggle={() => setExpandedId(expandedId === uniqueKey ? null : uniqueKey)}
                  showAdminActions={false}
                />
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
