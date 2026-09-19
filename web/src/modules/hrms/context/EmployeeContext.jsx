import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';
import { db } from '../services/HrmsDataAdapter';

const EmployeeContext = createContext({ employees: [], loading: true });

export function EmployeeProvider({ children }) {
  const [employees, setEmployees] = useState(() => {
    try {
      const cached = JSON.parse(sessionStorage.getItem('ambrits_employees_cache') || '[]');
      return Array.isArray(cached) && cached.length > 0 ? cached : [];
    } catch { return []; }
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const refresh = async () => {
      try {
        const merged = await db.getEmployees();
        if (!active) return;
        setEmployees(merged || []);
        setLoading(false);
        try { sessionStorage.setItem('ambrits_employees_cache', JSON.stringify(merged || [])); } catch {}
      } catch (err) {
        console.warn('[EmployeeContext] getEmployees failed:', err.message);
        if (active) setLoading(false);
      }
    };

    refresh();

    // hrms_employees changes (overrides/new hires) trigger a re-merge against
    // users + AIMS via getEmployees(), so the list never drops real people
    // whose canonical record lives only in `users`.
    const unsub = onSnapshot(
      collection(firestore, 'hrms_employees'),
      () => refresh(),
      // Expected for non-admins (they may not list the collection). Don't
      // touch `loading` here: this error arrives before refresh() resolves,
      // and flipping it early flashed "Profile not set up yet" on ESS.
      err => console.warn('[EmployeeContext]', err.message),
    );
    return () => { active = false; unsub(); };
  }, []);

  return (
    <EmployeeContext.Provider value={{ employees, loading }}>
      {children}
    </EmployeeContext.Provider>
  );
}

export const useEmployees = () => useContext(EmployeeContext);
