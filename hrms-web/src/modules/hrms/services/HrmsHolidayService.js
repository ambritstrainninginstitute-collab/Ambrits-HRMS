// web/src/modules/hrms/services/HrmsHolidayService.js
// Dynamic Holiday Management Service (Client Dynamic Calendar)
// Provides dynamic adding, deleting, listing, and calendar-wide holiday resolution.

import { initialHolidays } from '../mockData';
import { firestore } from '../../../config/firebase';
import { doc, getDoc, runTransaction } from 'firebase/firestore';

const STORAGE_KEY = 'ambrits_hrms_holidays';
const EVENT_NAME = 'ambrits_holidays_updated';

// Background cloud sync from Firestore hrms_settings/holidays
if (typeof window !== 'undefined' && firestore) {
  try {
    const docRef = doc(firestore, 'hrms_settings', 'holidays');
    getDoc(docRef).then((snap) => {
      if (snap.exists() && Array.isArray(snap.data()?.list)) {
        const cloudList = snap.data().list;
        const rawLocal = localStorage.getItem(STORAGE_KEY);
        if (!rawLocal || JSON.stringify(cloudList) !== rawLocal) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(cloudList));
          sessionStorage.setItem(STORAGE_KEY, JSON.stringify(cloudList));
          window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: cloudList }));
        }
      }
    }).catch((e) => console.warn('[HrmsHolidayService] Cloud read notice:', e));
  } catch (err) {
    // Non-critical fallback
  }
}

/**
 * Normalizes any date format (Date object, ISO string, YYYY-MM-DD, Firestore timestamp) to 'YYYY-MM-DD'
 */
export const normalizeDateKey = (d) => {
  if (!d) return '';
  if (typeof d === 'string') {
    if (/^\d{4}-\d{2}-\d{2}$/.test(d)) return d;
    // A full timestamp ("2026-10-01T20:00:00.000Z" is 2 Oct in India) goes through the local calendar, not cut at 10 characters.
    const parsed = new Date(d);
    if (!isNaN(parsed.getTime())) {
      const year = parsed.getFullYear();
      const month = String(parsed.getMonth() + 1).padStart(2, '0');
      const day = String(parsed.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    }
    return d.slice(0, 10);
  }
  if (d instanceof Date && !isNaN(d.getTime())) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  if (typeof d === 'object' && d.toDate && typeof d.toDate === 'function') {
    const dateObj = d.toDate();
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return '';
};

export const getDynamicHolidays = () => {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(STORAGE_KEY) || sessionStorage.getItem(STORAGE_KEY);
    if (raw !== null) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed;
    }
  } catch (err) {
    console.warn('[HrmsHolidayService] Failed to read holidays:', err);
  }
  // Client organization has no fixed gazette holidays by default
  return [];
};

const writeLocal = (holidays) => {
  try {
    const json = JSON.stringify(holidays);
    localStorage.setItem(STORAGE_KEY, json);
    sessionStorage.setItem(STORAGE_KEY, json);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: holidays }));
  } catch (err) {
    console.warn('[HrmsHolidayService] Failed to save holidays:', err);
  }
};

// Applies one edit (add / delete / replace) to the CLOUD list inside a transaction. The old code wrote this browser's whole
// list over the cloud copy, so two admins saving at the same moment, or one with a stale page, silently erased the other's
// holiday. Now each edit is applied to whatever the cloud holds at that instant, and this browser then shows the merged result.
// Resolves true once the cloud has it, false when the write failed (this browser alone has it), so the screen never says
// "saved" for a holiday nobody else will see.
const applyToCloud = (edit) => {
  if (!firestore) return Promise.resolve(true);
  const ref = doc(firestore, 'hrms_settings', 'holidays');
  return runTransaction(firestore, async (tx) => {
    const snap = await tx.get(ref);
    // First ever save: start from this browser's list so holidays kept only locally are not dropped
    const current = snap.exists() && Array.isArray(snap.data()?.list) ? snap.data().list : getDynamicHolidays();
    const next = edit(current);
    tx.set(ref, { list: next, updatedAt: new Date().toISOString() }, { merge: true });
    return next;
  }).then((next) => { writeLocal(next); return true; })
    .catch((e) => { console.warn('[HrmsHolidayService] Cloud write notice:', e); return false; });
};

// Replaces the whole list (used by "clear" and "load gazette template", where overwriting is the intent)
const saveDynamicHolidays = (holidays) => {
  if (typeof window === 'undefined') return;
  writeLocal(holidays);
  applyToCloud(() => holidays);
};

export const addDynamicHoliday = ({ date, name, employeeIds }) => {
  const cleanDate = normalizeDateKey(date);
  const cleanName = (name || '').trim();
  if (!cleanDate || !cleanName) return null;

  // Replace a holiday on the same date for the same people (same employee set); a company holiday and a custom one coexist
  const newHoliday = {
    id: `HOL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: cleanDate,
    name: cleanName,
    addedAt: new Date().toISOString(),
    ...(employeeIds?.length ? { employeeIds } : {}), // none = the whole company
  };
  const sameWho = (h) => [...(h.employeeIds || [])].sort().join(',') === [...(employeeIds || [])].sort().join(',');
  const add = (list) => [...list.filter((h) => !(normalizeDateKey(h.date) === cleanDate && sameWho(h))), newHoliday].sort((a, b) => a.date.localeCompare(b.date));
  writeLocal(add(getDynamicHolidays()));
  return { ...newHoliday, saved: applyToCloud(add) };
};

export const deleteDynamicHoliday = (idOrDate) => {
  const cleanKey = normalizeDateKey(idOrDate);
  const remove = (list) => list.filter((h) => h.id !== idOrDate && normalizeDateKey(h.date) !== cleanKey && h.date !== idOrDate);
  const updated = remove(getDynamicHolidays());
  writeLocal(updated);
  applyToCloud(remove);
  return updated;
};

export const clearAllHolidays = () => {
  saveDynamicHolidays([]);
  return [];
};

export const loadGazetteTemplates = () => {
  saveDynamicHolidays(initialHolidays);
  return initialHolidays;
};

// A holiday with employeeIds is a day off for those people only. Asking without an employee answers for the whole company.
// ponytail: one holiday per date per employee set; two different custom groups on one date coexist, deleting by date removes all of them.
export const holidayAppliesTo = (h, employeeId) => !h?.employeeIds?.length || h.employeeIds.includes(employeeId);

export const isDynamicHoliday = (dateInput, employeeId) => Boolean(getDynamicHolidayDetails(dateInput, employeeId));

export function getDynamicHolidayDetails(dateInput, employeeId) {
  const key = normalizeDateKey(dateInput);
  if (!key) return null;
  const list = getDynamicHolidays();
  return list.find(h => normalizeDateKey(h.date) === key && holidayAppliesTo(h, employeeId)) || null;
}
