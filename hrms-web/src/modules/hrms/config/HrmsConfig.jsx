// web/src/modules/hrms/config/HrmsConfig.js
// Dynamic config context — reads Firestore hrms_settings/config on mount.
// Merges overrides on top of HRMS_DEFAULTS. Falls back silently when offline.

import { createContext, useContext, useState, useEffect } from 'react';
import { doc, getDoc, setDoc, onSnapshot } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';
import { HRMS_DEFAULTS } from './hrmsDefaults';

const HrmsConfigContext = createContext({ config: HRMS_DEFAULTS, save: async () => {} });

export function HrmsConfigProvider({ children }) {
  const [config, setConfig] = useState(() => {
    if (typeof window !== 'undefined') {
      try {
        const cached = window.localStorage.getItem('HRMS_CONFIG_CACHE');
        if (cached) {
          return { ...HRMS_DEFAULTS, ...JSON.parse(cached) };
        }
      } catch (e) {
        console.warn('[HrmsConfig] Failed to parse cached config:', e);
      }
    }
    return HRMS_DEFAULTS;
  });

  useEffect(() => {
    let unsub = null;
    try {
      unsub = onSnapshot(doc(firestore, 'hrms_settings', 'config'), (snap) => {
        if (snap.exists()) {
          const merged = { ...HRMS_DEFAULTS, ...snap.data() };
          setConfig(merged);
          if (typeof window !== 'undefined') {
            try {
              window.localStorage.setItem('HRMS_CONFIG_CACHE', JSON.stringify(merged));
            } catch (_) {}
          }
        }
      }, (err) => {
        console.warn('[HrmsConfig] onSnapshot listener notice:', err);
      });
    } catch (e) {
      console.warn('[HrmsConfig] onSnapshot init error:', e);
    }
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  const save = async (patch) => {
    const next = { ...config, ...patch };
    setConfig(next);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.setItem('HRMS_CONFIG_CACHE', JSON.stringify(next));
      } catch (_) {}
    }
    try {
      // Write only what changed. Writing the whole in-memory config put stale copies of every other field back, e.g. an
      // old "Emergency Web Mode off" overwriting the switch HR had just turned on from the dashboard.
      await setDoc(doc(firestore, 'hrms_settings', 'config'), patch, { merge: true });
    } catch (e) {
      console.warn('[HrmsConfig] Firestore save error:', e);
    }
  };

  return (
    <HrmsConfigContext.Provider value={{ config, save }}>
      {children}
    </HrmsConfigContext.Provider>
  );
}

export const useHrmsConfig = () => useContext(HrmsConfigContext);
