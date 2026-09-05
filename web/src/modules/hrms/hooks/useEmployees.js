// web/src/modules/hrms/hooks/useEmployees.js
// Owns employee list state + mutations.
// P4: swap import to HrmsFirestoreAdapter

import { useState, useEffect, useCallback } from 'react';
import { db } from '../services/HrmsDataAdapter';

export function useEmployees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.getEmployees().then(data => {
      setEmployees(data);
      setLoading(false);
    });
  }, []);

  const addEmployee = useCallback((empData) => {
    const newEmp = {
      id: `emp-${Date.now()}`,
      employeeId: empData.employeeId || `AMB-${String(employees.length + 1).padStart(2, '0')}`,
      status: 'Active',
      leaveBalance: { casual: 6, sick: 6, unpaid: 0 },
      assignedAssets: [],
      performanceScore: 100,
      ...empData,
    };
    setEmployees(prev => [newEmp, ...prev]);
    db.addEmployee(newEmp);
    return newEmp;
  }, [employees.length]);

  const updateEmployee = useCallback((id, patch) => {
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, ...patch } : e));
    db.updateEmployee(id, patch);
  }, []);

  const blacklistEmployee = useCallback((id, reason = 'Disciplinary Action / Absconded') => {
    updateEmployee(id, {
      status: 'Blacklisted',
      isBlacklisted: true,
      blacklistReason: reason,
    });
  }, [updateEmployee]);

  const applyLeave = useCallback((id, { leaveType = 'casual', days = 1, isSandwich = false }) => {
    let unpaidDaysResult = 0;
    setEmployees(prev => prev.map(e => {
      if (e.id !== id && e.employeeId !== id) return e;
      const currentBal = e.leaveBalance?.[leaveType] || 0;
      const approvedPaidDays = Math.min(currentBal, days);
      const unpaidDays = Math.max(0, days - approvedPaidDays);
      unpaidDaysResult = unpaidDays;

      return {
        ...e,
        leaveBalance: {
          ...e.leaveBalance,
          [leaveType]: Math.max(0, currentBal - approvedPaidDays),
          unpaid: (e.leaveBalance?.unpaid || 0) + unpaidDays,
        },
        sandwichFlagged: isSandwich,
      };
    }));
    return unpaidDaysResult;
  }, []);

  // Convenience derived values used across tabs
  const activeEmployees  = employees.filter(e => e.status === 'Active');
  const onNoticeEmployee = employees.find(e => e.status === 'Notice Period' || e.status === 'On Notice') ?? null;
  const blacklistedEmployees = employees.filter(e => e.status === 'Blacklisted' || e.isBlacklisted);

  return {
    employees,
    loading,
    activeEmployees,
    onNoticeEmployee,
    blacklistedEmployees,
    addEmployee,
    updateEmployee,
    blacklistEmployee,
    applyLeave,
  };
}
