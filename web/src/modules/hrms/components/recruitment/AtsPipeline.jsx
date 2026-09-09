import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';

const STAGES = [
  { key: 'Applied',    accent: 'grey' },
  { key: 'Screening',  accent: 'blue' },
  { key: 'Shortlisted',accent: 'blue' },
  { key: 'Interview',  accent: 'orange' },
  { key: 'Selected',   accent: 'orange' },
  { key: 'Offer',      accent: 'green' },
  { key: 'Joined',     accent: 'green' },
];

const MAP_LEGACY = {
  // Google-Form candidates arrive with legacy statuses; map them onto the
  // document's 7-stage pipeline for the board view.
  'Applied': 'Applied',
  'Shortlisted': 'Shortlisted',
  'Interview Scheduled': 'Interview',
  'Offered': 'Offer',
  'Hired': 'Joined',
  'Rejected': null,
};

/**
 * MODULE 10 (part 1) — Candidate pipeline per the document:
 * Applied → Screening → Shortlisted → Interview → Selected → Offer → Joined
 * A horizontally scrollable 7-column board driven from mockData candidates.
 */
export default function AtsPipeline({ candidates, onStageChange }) {
  const rows = candidates && candidates.length ? candidates : [];

  const [board, setBoard] = useState(() =>
    rows.map((c) => ({ ...c, pipelineStage: MAP_LEGACY[c.status] ?? 'Applied' })),
  );

  // Keep local board in sync if portal candidates change identity.
  const rowIds = rows.map((r) => r.id).join(',');
  useMemo(() => {
    setBoard(rows.map((c) => ({ ...c, pipelineStage: MAP_LEGACY[c.status] ?? 'Applied' })));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rowIds]);

  const move = (id, dir) => {
    setBoard((prev) => {
      const next = prev.map((c) => {
        if (c.id !== id) return c;
        const idx = STAGES.findIndex((s) => s.key === c.pipelineStage);
        const nIdx = Math.min(STAGES.length - 1, Math.max(0, idx + dir));
        const stage = STAGES[nIdx].key;
        if (onStageChange) {
          // Translate back to the legacy status vocabulary used by the portal.
          const legacy = { Applied: 'Applied', Screening: 'Applied', Shortlisted: 'Shortlisted', Interview: 'Interview Scheduled', Selected: 'Interview Scheduled', Offer: 'Offered', Joined: 'Hired' }[stage];
          onStageChange(id, legacy);
        }
        return { ...c, pipelineStage: stage };
      });
      return next;
    });
  };

  return (
    <div className="hrms-ats-board">
      {board.length === 0 && (
        <div className="hrms-kanban-empty" style={{ width: '100%', textAlign: 'center', padding: '40px' }}>
          No candidates in pipeline
        </div>
      )}
      {STAGES.map((stage, si) => {
        const cards = board.filter((c) => c.pipelineStage === stage.key);
        return (
          <div key={stage.key} className={`hrms-kanban-column kanban-${stage.accent}`}>
            <div className="hrms-kanban-header">
              <span className="hrms-kanban-title">{stage.key.toUpperCase()}</span>
              <span className="hrms-kanban-count">{cards.length}</span>
            </div>
            <div className="hrms-kanban-cards">
              {cards.length === 0 && <div className="hrms-kanban-empty">—</div>}
              {cards.map((c) => (
                <div key={c.id} className="hrms-ats-card">
                  <div className="hrms-ats-card-name"><strong>{c.name}</strong></div>
                  <div className="hrms-ats-card-pos">{c.position}</div>
                  <div className="hrms-ats-card-meta">
                    <span>{c.experienceYears}y exp</span>
                    <span>₹{Number(c.expectedSalary).toLocaleString('en-IN')}</span>
                  </div>
                  <div className="hrms-ats-card-actions">
                    <button
                      type="button"
                      className="hrms-btn-sm btn-undo"
                      disabled={si === 0}
                      onClick={() => move(c.id, -1)}
                      title="Move candidate to previous stage"
                    >←</button>
                    <button
                      type="button"
                      className="hrms-btn-sm btn-pay"
                      disabled={si === STAGES.length - 1}
                      onClick={() => move(c.id, 1)}
                      title="Advance candidate to next stage"
                    >→</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}
