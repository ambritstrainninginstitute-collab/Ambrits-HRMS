import React from 'react';
import { isWalkIn, getRepeatApplicantSummary } from './candidateIntake';
import CandidateAvatar from './CandidateAvatar';
import { interviewPassed } from './CandidateCard';
import { when, fmt, agoLabel, isLatest } from './candidateCardUtils';
import './Bgv.css';

const BGV_WORDS = { requested: 'documents requested', returned: 'sent back', passed: 'passed', failed: 'failed' };

export const STAGES = [
  { key: 'Applied',    accent: 'grey' },
  { key: 'Screening',  accent: 'blue' },
  { key: 'Shortlisted',accent: 'blue' },
  { key: 'Interview',  accent: 'orange' },
  { key: 'Selected',   accent: 'orange' },
  { key: 'Offer',      accent: 'green' },
  { key: 'Joined',     accent: 'green' },
];

// Closed outcomes: the candidate leaves the board and lives in Past Candidates (Recruitment -> Past Candidates).
// "Previous Applicant" = applied on the old Google Form before HRMS; no outcome is claimed for them.
export const CLOSED = ['Rejected', 'No Response', 'Previous Applicant'];

// Older rows (Google Form era, demo data) carry these statuses. New moves store
// the stage key itself, so a stage survives a reload exactly as HR left it.
const LEGACY = { 'Interview Scheduled': 'Interview', Offered: 'Offer', Hired: 'Joined' };

export const stageOf = (c) => {
  const s = LEGACY[c.status] || c.status;
  return STAGES.some((st) => st.key === s) || CLOSED.includes(s) ? s : 'Applied';
};

/**
 * MODULE 10 (part 1) — Candidate pipeline per the document:
 * Applied → Screening → Shortlisted → Interview → Selected → Offer → Joined
 * Derived straight from the live candidates list; Rejected sits below the board.
 */
export default function AtsPipeline({ candidates = [], onStageChange, onOpen, onReject, bgvSubmitted }) {
  const move = (c, dir) => {
    const idx = STAGES.findIndex((s) => s.key === stageOf(c));
    onStageChange?.(c.id, STAGES[Math.min(STAGES.length - 1, Math.max(0, idx + dir))].key);
  };
  const rejected = candidates.filter((c) => stageOf(c) === 'Rejected');
  const noResponse = candidates.filter((c) => stageOf(c) === 'No Response');

  return (
    <>
      <div className="hrms-ats-board">
        {candidates.length === 0 && (
          <div className="hrms-kanban-empty" style={{ width: '100%', textAlign: 'center', padding: '40px' }}>
            No candidates in pipeline
          </div>
        )}
        {STAGES.map((stage, si) => {
          const cards = candidates.filter((c) => stageOf(c) === stage.key).sort((a, b) => (when(b)?.getTime() || 0) - (when(a)?.getTime() || 0));
          return (
            <div key={stage.key} className={`hrms-kanban-column kanban-${stage.accent}`} data-testid={`stage-${stage.key}`}>
              <div className="hrms-kanban-header">
                <span className="hrms-kanban-title">{stage.key.toUpperCase()}</span>
                <span className="hrms-kanban-count">{cards.length}</span>
              </div>
              <div className="hrms-kanban-cards">
                {cards.length === 0 && <div className="hrms-kanban-empty">—</div>}
                {cards.map((c) => {
                  const repeatSummary = getRepeatApplicantSummary(c, candidates);
                  return (
                    <div key={c.id} className="hrms-ats-card" data-testid={`candidate-${c.id}`}>
                      <span className="hrms-ats-who">
                        <CandidateAvatar candidate={c} />
                        <button type="button" className="hrms-ats-card-name" onClick={() => onOpen?.(c)} title="Open application">
                          <strong>{c.name}</strong>{isLatest(c) && <span className="hrms-latest-tag">LATEST</span>}
                        </button>
                      </span>
                      {repeatSummary && (
                        <div
                          style={{
                            background: '#FEF3C7',
                            color: '#92400E',
                            border: '1px solid #FCD34D',
                            borderRadius: 4,
                            fontSize: 10,
                            padding: '2px 5px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 3,
                            marginTop: 1,
                            width: 'fit-content',
                          }}
                          title={repeatSummary.shortNotice}
                        >
                          <span>⚠️ Repeat ({repeatSummary.totalApplications}x)</span>
                        </div>
                      )}
                      <div className="hrms-ats-card-pos">{c.position}</div>
                      <span className={`hrms-date-chip${isLatest(c) ? ' is-latest' : ''}`} title="Date applied">{agoLabel(when(c))} · {fmt(when(c))}</span>
                      {(bgvSubmitted?.has(c.id) || c.bgvStatus) && (
                        <span className={`bgv-chip ${bgvSubmitted?.has(c.id) ? 'submitted' : c.bgvStatus}`} data-testid={`bgv-chip-${c.id}`}>BGV: {bgvSubmitted?.has(c.id) ? 'review now' : BGV_WORDS[c.bgvStatus] || c.bgvStatus}</span>
                      )}
                      {(c.interviewScore != null || c.rating != null) && (
                        <div
                          style={{
                            background: interviewPassed(c.interviewResult, c.interviewScore, c.rating) ? '#ECFDF5' : '#FEF2F2',
                            color: interviewPassed(c.interviewResult, c.interviewScore, c.rating) ? '#065F46' : '#991B1B',
                            border: `1px solid ${interviewPassed(c.interviewResult, c.interviewScore, c.rating) ? '#A7F3D0' : '#FECACA'}`,
                            borderRadius: 4,
                            fontSize: 10,
                            padding: '2px 6px',
                            fontWeight: 600,
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 4,
                            marginTop: 2,
                            width: 'fit-content',
                          }}
                          title={c.interviewFeedback || c.ratingNote || `Interview Rating: ${c.interviewScore || c.rating}/10`}
                        >
                          <span>★ {c.interviewScore != null ? `${c.interviewScore}/10` : `${c.rating}★`}</span>
                          <span>·</span>
                          <span>{c.interviewResult || (interviewPassed(c.interviewResult, c.interviewScore, c.rating) ? 'Passed' : 'Failed')}</span>
                        </div>
                      )}
                      <div className="hrms-ats-card-meta">
                        {isWalkIn(c) ? <span className="hrms-source-badge">Walk-in</span> : <span>{c.source || '—'}</span>}
                      </div>
                      <div className="hrms-ats-card-actions">
                        <button type="button" className="hrms-btn-sm btn-undo" disabled={si === 0}
                          onClick={() => move(c, -1)} title="Move candidate to previous stage">←</button>
                        <button type="button" className="hrms-btn-sm btn-print"
                          onClick={() => (onReject ? onReject(c) : onStageChange?.(c.id, 'Rejected'))} title="Reject candidate">✕</button>
                        <button type="button" className="hrms-btn-sm btn-undo"
                          onClick={() => onStageChange?.(c.id, 'No Response')} title="Mark as no response (did not reply or turn up)">No reply</button>
                        <button type="button" className="hrms-btn-sm btn-pay" disabled={si === STAGES.length - 1}
                          onClick={() => move(c, 1)} title="Advance candidate to next stage">→</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
      {[['Rejected', rejected, 'rejected-list'], ['No response', noResponse, 'no-response-list']].map(([label, list, tid]) => list.length > 0 && (
        <p key={tid} className="hrms-cell-muted" data-testid={tid}>
          {label} ({list.length}):{' '}
          {list.map((c, i) => (
            <span key={c.id}>
              {i > 0 && ', '}
              <button type="button" className="hrms-btn-sm btn-undo" onClick={() => onOpen?.(c)}>{c.name}</button>
            </span>
          ))}
        </p>
      ))}
    </>
  );
}
