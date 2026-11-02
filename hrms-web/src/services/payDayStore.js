// Closed days' attendance for payroll, in IndexedDB: 500 staff over a cycle does not fit in localStorage.
// Only ever a cache. Every failure answers "nothing stored", and the caller reads the server.
const NAME = 'ambrits_pay_days';

const open = () => new Promise((resolve, reject) => {
  const req = indexedDB.open(NAME, 1);
  req.onupgradeneeded = () => req.result.createObjectStore('days');
  req.onsuccess = () => resolve(req.result);
  req.onerror = () => reject(req.error);
});

const run = async (mode, action) => {
  try {
    const db = await open();
    return await new Promise((resolve, reject) => {
      const req = action(db.transaction('days', mode).objectStore('days'));
      req.onsuccess = () => { db.close(); resolve(req.result ?? null); };
      req.onerror = () => { db.close(); reject(req.error); };
    });
  } catch { return null; }
};

export const getPayDay = (dateKey) => run('readonly', (s) => s.get(dateKey));
export const putPayDay = (dateKey, copy) => run('readwrite', (s) => s.put(copy, dateKey));
export const deletePayDay = (dateKey) => run('readwrite', (s) => s.delete(dateKey));
const sorted = (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v);
/** Exact content of a record, or null for no record: a payroll row remembers this for each day it was worked out from. */
export const recordPrint = (rec) => (rec ? JSON.stringify(rec, sorted) : null);

export const clearPayDays = () => { try { indexedDB.deleteDatabase(NAME); } catch { /* cache only */ } };
