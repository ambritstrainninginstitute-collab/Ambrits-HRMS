// web/src/modules/hrms/hooks/useCandidates.js
// Owns ATS candidate pipeline state.
// P4: swap import to HrmsFirestoreAdapter

import { useState, useEffect, useCallback } from 'react';
import { db } from '../services/HrmsMockAdapter'; // P4: swap to HrmsFirestoreAdapter

export function useCandidates() {
  const [candidates, setCandidates] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    db.getCandidates().then(data => {
      setCandidates(data);
      setLoading(false);
    });
  }, []);

  const updateStage = useCallback((id, newStage) => {
    setCandidates(prev =>
      prev.map(c => c.id === id ? { ...c, status: newStage } : c)
    );
    db.updateCandidateStage(id, newStage);
  }, []);

  return { candidates, loading, updateStage };
}
