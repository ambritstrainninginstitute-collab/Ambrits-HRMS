// web/src/modules/hrms/config/HrmsConfig.js
// Dynamic config context — reads Firestore hrms_settings/config on mount.
// Merges overrides on top of HRMS_DEFAULTS. Falls back silently when offline.

import { createContext, useContext, useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from '../../../config/firebase';
import { HRMS_DEFAULTS } from './hrmsDefaults';

const HrmsConfigContext = createContext({ config: HRMS_DEFAULTS, save: async () => {} });

export function HrmsConfigProvider({ children }) {
  const [config, setConfig] = useState(HRMS_DEFAULTS);

  useEffect(() => {
    getDoc(doc(firestore, 'hrms_settings', 'config'))
      .then(snap => {
        if (snap.exists()) setConfig({ ...HRMS_DEFAULTS, ...snap.data() });
      })
      .catch(() => {}); // offline → use defaults silently
  }, []);

  const save = async (patch) => {
    const next = { ...config, ...patch };
    setConfig(next);
    await setDoc(doc(firestore, 'hrms_settings', 'config'), next, { merge: true });
  };

  return (
    <HrmsConfigContext.Provider value={{ config, save }}>
      {children}
    </HrmsConfigContext.Provider>
  );
}

export const useHrmsConfig = () => useContext(HrmsConfigContext);
