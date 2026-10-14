import React, { createContext, useContext, useEffect, useState } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';
import { db } from '../services/HrmsDataAdapter';

const EmployeeContext = createContext({ employees: [], loading: true });

export function EmployeeProvider({ children, watchUsers = false }) {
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

    // The schedule editor (Shift rules, Attendance) and the WFH switch write users/{uid}, which the listener above never
    // sees, so the staff list kept the old grace / hours / WFH until a reload. Admins re-merge when one of those values
    // changes (this tab, another tab, the Attendance app), not on every users write: each punch touches users/ too.
    // Employees may not list users, so they do not ask.
    let unsubUsers = () => {};
    if (watchUsers) {
      let lastSig = null;
      unsubUsers = onSnapshot(
        collection(firestore, 'users'),
        (snap) => {
          const sig = snap.docs.map((d) => `${d.id}|${d.get('allowWFH')}|${JSON.stringify(d.get('workSchedule') ?? null)}`).join('\n');
          if (lastSig !== null && sig !== lastSig) refresh();
          lastSig = sig;
        },
        err => console.warn('[EmployeeContext] users:', err.message),
      );
    }
    return () => { active = false; unsub(); unsubUsers(); };
  }, [watchUsers]);

  return (
    <EmployeeContext.Provider value={{ employees, loading }}>
      {children}
    </EmployeeContext.Provider>
  );
}

export const useEmployees = () => useContext(EmployeeContext);
