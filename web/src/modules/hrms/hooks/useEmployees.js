// web/src/modules/hrms/hooks/useEmployees.js
// Owns employee list state + mutations.
// P4: swap import to HrmsFirestoreAdapter

import { useState, useEffect, useCallback } from 'react';
import { db } from '../services/HrmsMockAdapter'; // P4: swap to HrmsFirestoreAdapter

export function useEmployees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.getEmployees().then(data => {
      setEmployees(data);
      setLoading(false);
    });
  }, []);

  const updateEmployee = useCallback((id, patch) => {
    setEmployees(prev => prev.map(e => e.id === id ? { ...e, ...patch } : e));
    db.updateEmployee(id, patch);
  }, []);

  // Convenience derived values used across tabs
  const activeEmployees  = employees.filter(e => e.status === 'Active');
  const onNoticeEmployee = employees.find(e => e.status === 'On Notice') ?? null;

  return { employees, loading, activeEmployees, onNoticeEmployee, updateEmployee };
}
