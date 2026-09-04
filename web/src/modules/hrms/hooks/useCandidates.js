// web/src/modules/hrms/hooks/useCandidates.js
// Owns ATS recruitment pipeline & funnel intelligence.

import { useState, useEffect, useCallback, useMemo } from 'react';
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

  const funnel = useMemo(() => {
    const counts = {
      Applied: 0,
      Shortlisted: 0,
      'Interview Scheduled': 0,
      Offered: 0,
      Hired: 0,
      Rejected: 0
    };
    const sources = {};

    candidates.forEach(c => {
      if (counts[c.status] !== undefined) counts[c.status]++;
      const src = c.source || 'Direct';
      sources[src] = (sources[src] || 0) + 1;
    });

    const total = candidates.length || 1;
    const conversionRate = Math.round(((counts.Hired + counts.Offered) / total) * 100);

    return { counts, sources, conversionRate };
  }, [candidates]);

  return { candidates, loading, updateStage, funnel };
}
