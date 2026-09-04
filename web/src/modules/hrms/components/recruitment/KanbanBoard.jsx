import React from 'react';
import CandidateCard from './CandidateCard';

/**
 * KanbanBoard — 4-column recruitment pipeline board.
 * 
 * Columns: Applied (grey) | Shortlisted (blue) | Interview (orange) | Offered (green)
 * 
 * Props:
 *   candidates = array of candidate objects from mockData.js
 *   onStageChange = function(candidateId, newStage)
 * 
 * TODO (Naymeen): Build 4-column layout. Filter candidates by status into columns.
 *                 See guide Section 4, File 6.
 */
const STAGES = [
  { key: 'Applied', label: 'APPLIED', color: '#94a3b8' },
  { key: 'Shortlisted', label: 'SHORTLISTED', color: '#2563eb' },
  { key: 'Interview Scheduled', label: 'INTERVIEW', color: '#d97706' },
  { key: 'Offered', label: 'OFFERED / HIRED', color: '#16a34a' },
];

export default function KanbanBoard({ candidates, onStageChange }) {
  return (
    <div className="hrms-kanban-board">
      {/* TODO: Map STAGES to create 4 columns */}
      {/* Each column: header with label + colored background */}
      {/* Filter candidates: candidates.filter(c => c.status === stage.key) */}
      {/* Render CandidateCard for each candidate in the column */}
      <p style={{ color: '#94a3b8', textAlign: 'center', padding: '40px' }}>
        🚧 KanbanBoard — Build 4-column pipeline (see guide Section 4, File 6)
      </p>
    </div>
  );
}
