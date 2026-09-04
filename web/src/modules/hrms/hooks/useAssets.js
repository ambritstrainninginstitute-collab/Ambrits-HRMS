// web/src/modules/hrms/hooks/useAssets.js
// Owns institute asset inventory state.
// P4: swap import to HrmsFirestoreAdapter

import { useState, useEffect, useCallback } from 'react';
import { db } from '../services/HrmsMockAdapter'; // P4: swap to HrmsFirestoreAdapter

export function useAssets() {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.getAssets().then(data => {
      setAssets(data);
      setLoading(false);
    });
  }, []);

  const updateAsset = useCallback((id, patch) => {
    setAssets(prev => prev.map(a => a.id === id ? { ...a, ...patch } : a));
    db.updateAsset(id, patch);
  }, []);

  return { assets, loading, updateAsset };
}
