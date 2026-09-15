// web/src/modules/hrms/services/HrmsHolidayService.js
// Dynamic Holiday Management Service (Client Dynamic Calendar)
// Provides dynamic adding, deleting, listing, and calendar-wide holiday resolution.

import { initialHolidays } from '../mockData';
import { firestore } from '../../../config/firebase';
import { doc, getDoc, setDoc } from 'firebase/firestore';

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
    if (/^\d{4}-\d{2}-\d{2}/.test(d)) return d.slice(0, 10);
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

export const saveDynamicHolidays = (holidays) => {
  if (typeof window === 'undefined') return;
  try {
    const json = JSON.stringify(holidays);
    localStorage.setItem(STORAGE_KEY, json);
    sessionStorage.setItem(STORAGE_KEY, json);
    window.dispatchEvent(new CustomEvent(EVENT_NAME, { detail: holidays }));

    if (firestore) {
      const docRef = doc(firestore, 'hrms_settings', 'holidays');
      setDoc(docRef, { list: holidays, updatedAt: new Date().toISOString() }, { merge: true })
        .catch((e) => console.warn('[HrmsHolidayService] Cloud write notice:', e));
    }
  } catch (err) {
    console.warn('[HrmsHolidayService] Failed to save holidays:', err);
  }
};

export const addDynamicHoliday = ({ date, name }) => {
  const cleanDate = normalizeDateKey(date);
  const cleanName = (name || '').trim();
  if (!cleanDate || !cleanName) return null;

  const current = getDynamicHolidays();
  // Replace existing holiday on same date or append
  const filtered = current.filter(h => normalizeDateKey(h.date) !== cleanDate);
  const newHoliday = {
    id: `HOL-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: cleanDate,
    name: cleanName,
    addedAt: new Date().toISOString(),
  };

  const updated = [...filtered, newHoliday].sort((a, b) => a.date.localeCompare(b.date));
  saveDynamicHolidays(updated);
  return newHoliday;
};

export const deleteDynamicHoliday = (idOrDate) => {
  const current = getDynamicHolidays();
  const cleanKey = normalizeDateKey(idOrDate);
  const updated = current.filter(h => h.id !== idOrDate && normalizeDateKey(h.date) !== cleanKey && h.date !== idOrDate);
  saveDynamicHolidays(updated);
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

export const isDynamicHoliday = (dateInput) => {
  const key = normalizeDateKey(dateInput);
  if (!key) return false;
  const list = getDynamicHolidays();
  return list.some(h => normalizeDateKey(h.date) === key);
};

export const getDynamicHolidayDetails = (dateInput) => {
  const key = normalizeDateKey(dateInput);
  if (!key) return null;
  const list = getDynamicHolidays();
  return list.find(h => normalizeDateKey(h.date) === key) || null;
};
