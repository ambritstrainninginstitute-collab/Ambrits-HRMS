// web/src/modules/hrms/hooks/useDashboard.js
// Aggregates high-level metrics for the executive dashboard.

import { useState, useMemo } from 'react';
import { initialDashboardMetrics } from '../mockData';
import { useEmployees } from './useEmployees';
import { useCandidates } from './useCandidates';
import { usePayroll } from './usePayroll';

export function useDashboard() {
  const { employees } = useEmployees();
  const { candidates } = useCandidates();
  const { totals } = usePayroll();
  const [metrics] = useState(initialDashboardMetrics);

  const departmentCounts = useMemo(() => {
    const map = {};
    employees.forEach(e => {
      const dept = e.department || 'General';
      map[dept] = (map[dept] || 0) + 1;
    });
    return Object.entries(map).map(([name, count]) => ({ name, count }));
  }, [employees]);

  const kpis = useMemo(() => ({
    totalEmployees: employees.length || metrics.totalEmployees,
    presentToday: metrics.presentToday,
    onLeave: metrics.onLeave,
    absent: metrics.absent,
    pendingApprovals: totals.pendingCount || metrics.pendingApprovals,
    openPositions: candidates.filter(c => c.status !== 'Hired').length || metrics.openPositions,
    monthlyGrossPayroll: totals.totalGross
  }), [employees, candidates, totals, metrics]);

  return {
    kpis,
    departmentCounts,
    recentActivities: metrics.recentActivities,
    upcomingEvents: metrics.upcomingEvents
  };
}
