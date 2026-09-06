import React, { useMemo } from 'react';
import { initialCandidates } from '../../mockData';
import CandidateCard from './CandidateCard';

// The 4 hiring stages rendered as Kanban columns (grey / blue / orange / green).
const STAGES = [
  { key: 'Applied', label: 'APPLIED', accent: 'grey' },
  { key: 'Shortlisted', label: 'SHORTLISTED', accent: 'blue' },
  { key: 'Interview Scheduled', label: 'INTERVIEW', accent: 'orange' },
  { key: 'Offered', label: 'OFFERED', accent: 'green' },
];

/**
 * File 6: KanbanBoard
 * Candidates organized in 4 vertical columns by hiring stage.
 *
 * Props:
 *   candidates    = array of candidate objects (falls back to mockData.initialCandidates)
 *   onStageChange = function(candidateId, newStage)
 */
export default function KanbanBoard({ candidates, onStageChange }) {
  const allCandidates =
    candidates && candidates.length ? candidates : initialCandidates;

  const candidatesByStage = useMemo(() => {
    const grouped = {};
    STAGES.forEach((stage) => {
      grouped[stage.key] = [];
    });
    allCandidates.forEach((candidate) => {
      if (grouped[candidate.status]) {
        grouped[candidate.status].push(candidate);
      }
      // Candidates in closed states (Hired / Rejected) are intentionally not
      // shown on the active pipeline board.
    });
    return grouped;
  }, [allCandidates]);

  return (
    <div className="hrms-kanban-board">
      {STAGES.map((stage) => (
        <div
          key={stage.key}
          className={`hrms-kanban-column kanban-${stage.accent}`}
        >
          <div className="hrms-kanban-header">
            <span className="hrms-kanban-title">{stage.label}</span>
            <span className="hrms-kanban-count">
              {candidatesByStage[stage.key].length}
            </span>
          </div>

          <div className="hrms-kanban-cards">
            {candidatesByStage[stage.key].length === 0 && (
              <div className="hrms-kanban-empty">No candidates yet</div>
            )}
            {candidatesByStage[stage.key].map((candidate) => (
              <CandidateCard
                key={candidate.id}
                candidate={candidate}
                onStageChange={onStageChange}
              />
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
