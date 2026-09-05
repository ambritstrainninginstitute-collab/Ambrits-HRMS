// web/src/modules/hrms/hooks/useDashboard.js
// Aggregates high-level metrics for the executive dashboard linked to live data.

import { useState, useMemo, useEffect } from 'react';
import { initialDashboardMetrics } from '../mockData';
import { useEmployees } from './useEmployees';
import { useCandidates } from './useCandidates';
import { usePayroll } from './usePayroll';
import { getDataSourceMode } from '../services/HrmsDataAdapter';
import AttendanceService, { getTodayKey } from '../../../services/AttendanceService';

export function useDashboard() {
  const { employees } = useEmployees();
  const { candidates } = useCandidates();
  const { totals } = usePayroll();
  const [metrics] = useState(initialDashboardMetrics);
  const [liveAttendance, setLiveAttendance] = useState({
    present: null,
    onLeave: null,
    absent: null,
  });

  // Real-time listener for today's live biometric/web attendance (active only in live mode)
  useEffect(() => {
    if (getDataSourceMode() === 'mock') return;
    try {
      const todayKey = getTodayKey();
      const unsub = AttendanceService.subscribeToDate(todayKey, (records) => {
        if (records && Array.isArray(records)) {
          const present = records.filter(r => r.status === 'present' || r.status === 'late').length;
          const onLeave = records.filter(r => r.status === 'on_leave' || (r.workStatus || '').toLowerCase() === 'on_leave').length;
          setLiveAttendance({
            present,
            onLeave,
            absent: Math.max(0, (employees.length || 0) - present - onLeave),
          });
        }
      });
      return () => {
        if (typeof unsub === 'function') unsub();
      };
    } catch (e) {
      console.warn('[useDashboard] Live attendance listener warning:', e);
    }
  }, [employees.length]);

  const departmentCounts = useMemo(() => {
    const map = {};
    employees.forEach(e => {
      const dept = e.department || 'General';
      map[dept] = (map[dept] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [employees]);

  const kpis = useMemo(() => ({
    totalEmployees: employees.length,
    presentToday: liveAttendance.present !== null ? liveAttendance.present : metrics.presentToday,
    onLeave: liveAttendance.onLeave !== null ? liveAttendance.onLeave : metrics.onLeave,
    absent: liveAttendance.absent !== null ? liveAttendance.absent : metrics.absent,
    pendingApprovals: totals.pendingCount || 0,
    openPositions: candidates.filter(c => c.status !== 'Hired').length || metrics.openPositions,
    monthlyGrossPayroll: totals.totalGross
  }), [employees, candidates, totals, metrics, liveAttendance]);

  return {
    kpis,
    departmentCounts,
    recentActivities: metrics.recentActivities,
    upcomingEvents: metrics.upcomingEvents
  };
}

