import React, { useState } from 'react';
import { isWalkIn, getRepeatApplicantSummary } from './candidateIntake';
import CandidateAvatar from './CandidateAvatar';
import { InterviewChip } from './CandidateCard';
import RowMenu from './RowMenu';
import { when, fmt, appliedLabel, isLatest } from './candidateCardUtils';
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

// The one visible button on a card. Interview asks for feedback and Joined opens the application; the rest move one stage on.
const NEXT_STEP = {
  Applied: 'Start screening', Screening: 'Shortlist', Shortlisted: 'Schedule interview', Interview: 'Add feedback',
  Selected: 'Make offer', Offer: 'Mark joined', Joined: 'View',
};
const stageBeside = (c, dir) => STAGES[Math.min(STAGES.length - 1, Math.max(0, STAGES.findIndex((s) => s.key === stageOf(c)) + dir))].key;

export function NextStepButton({ candidate: c, onStageChange, onOpen, onFeedback, disabled, advanceTitle = 'Advance candidate to next stage', testId }) {
  const stage = stageOf(c);
  const advances = stage !== 'Interview' && stage !== 'Joined';
  const act = { Interview: () => onFeedback?.(c), Joined: () => onOpen?.(c) }[stage] || (() => onStageChange?.(c.id, stageBeside(c, 1)));
  return (
    <button type="button" className="hrms-btn-sm ats-next" disabled={disabled} onClick={act} data-testid={advances ? testId : undefined}
      title={advances ? advanceTitle : stage === 'Interview' ? 'Add interview feedback' : 'View application'}>{disabled ? 'Saving…' : NEXT_STEP[stage]}</button>
  );
}

// Everything else a card can do. The same calls as before, so the password, BGV and permission checks still apply.
export const candidateMenu = (c, { onStageChange, onReject, onFeedback, advanceTitle = 'Advance candidate to next stage', backTitle = 'Move candidate to previous stage', advanceTestId }) => [
  stageOf(c) === 'Interview' && { label: 'Move to Selected', title: advanceTitle, testId: advanceTestId, onClick: () => onStageChange?.(c.id, 'Selected') },
  { label: 'Move back', title: backTitle, disabled: stageOf(c) === STAGES[0].key, onClick: () => onStageChange?.(c.id, stageBeside(c, -1)) },
  { label: 'No reply', title: 'Mark as no response (did not reply or turn up)', onClick: () => onStageChange?.(c.id, 'No Response') },
  onFeedback && ['Applied', 'Screening', 'Shortlisted'].includes(stageOf(c)) && { label: 'Record direct interview', title: 'Interviewed on the spot, without booking first', onClick: () => onFeedback(c) },
  { label: 'Reject', title: 'Reject candidate', danger: true, onClick: () => (onReject ? onReject(c) : onStageChange?.(c.id, 'Rejected')) },
];

const NONE_SAVING = new Set();

/**
 * MODULE 10 (part 1) — Candidate pipeline per the document:
 * Applied → Screening → Shortlisted → Interview → Selected → Offer → Joined
 * Derived straight from the live candidates list; Rejected sits below the board.
 * `allCandidates` is the unfiltered list, so a filter never changes who counts as a repeat applicant.
 * On a phone the stage chips pick the one column that shows (CSS).
 */
export default function AtsPipeline({ candidates = [], allCandidates = candidates, onStageChange, onOpen, onReject, onFeedback, bgvSubmitted, saving = NONE_SAVING }) {
  const [phoneStage, setPhoneStage] = useState(STAGES[0].key);
  const rejected = candidates.filter((c) => stageOf(c) === 'Rejected');
  const noResponse = candidates.filter((c) => stageOf(c) === 'No Response');

  return (
    <>
      <div className="ats-stage-chips" role="group" aria-label="Stage">
        {STAGES.map((s) => (
          <button key={s.key} type="button" aria-pressed={phoneStage === s.key} onClick={() => setPhoneStage(s.key)}>
            {s.key} {candidates.filter((c) => stageOf(c) === s.key).length}
          </button>
        ))}
      </div>
      <div className="hrms-ats-scroll" role="region" aria-label="Candidate board" tabIndex={0}>
      <div className="hrms-ats-board">
        {STAGES.map((stage) => {
          const cards = candidates.filter((c) => stageOf(c) === stage.key).sort((a, b) => (when(b)?.getTime() || 0) - (when(a)?.getTime() || 0));
          return (
            <div key={stage.key} className={`hrms-kanban-column kanban-${stage.accent}${phoneStage === stage.key ? ' is-phone' : ''}`} data-testid={`stage-${stage.key}`}>
              <div className="hrms-kanban-header">
                <span className="hrms-kanban-title">{stage.key}</span>
                <span className="hrms-kanban-count">{cards.length}</span>
              </div>
              <div className="hrms-kanban-cards">
                {cards.length === 0 && <div className="hrms-kanban-empty">No one here</div>}
                {cards.map((c) => {
                  const repeatSummary = getRepeatApplicantSummary(c, allCandidates);
                  const latest = isLatest(c);
                  const bgv = bgvSubmitted?.has(c.id) ? 'submitted' : c.bgvStatus;
                  return (
                    <div key={c.id} className="hrms-ats-card" data-testid={`candidate-${c.id}`}>
                      <div className="ats-card-top">
                        <span className="hrms-ats-who">
                          <CandidateAvatar candidate={c} size={32} />
                          <button type="button" className="hrms-ats-card-name" onClick={() => onOpen?.(c)} title="Open application"><strong>{c.name}</strong></button>
                        </span>
                        <RowMenu label={c.name} disabled={saving.has(c.id)} items={candidateMenu(c, { onStageChange, onReject, onFeedback })} />
                      </div>
                      <div className="hrms-ats-card-pos">{c.position}</div>
                      <div className="ats-chips">
                        <span className={`hrms-date-chip${latest ? ' is-latest' : ''}`} title={`Applied ${fmt(when(c))}`}>{appliedLabel(c)}</span>
                        {latest && <span className="hrms-latest-tag">LATEST</span>}
                        {repeatSummary && <span className="ats-repeat-chip" title={repeatSummary.shortNotice}>⚠️ Repeat ({repeatSummary.totalApplications}x)</span>}
                        {bgv && <span className={`bgv-chip ${bgv}`} data-testid={`bgv-chip-${c.id}`}>BGV: {bgv === 'submitted' ? 'review now' : BGV_WORDS[bgv] || bgv}</span>}
                        <InterviewChip candidate={c} />
                      </div>
                      <div className="hrms-ats-card-meta">
                        {isWalkIn(c) ? <span className="hrms-source-badge">Walk-in</span> : <span>{c.source || '—'}</span>}
                        <span>{fmt(when(c))}</span>
                      </div>
                      <NextStepButton candidate={c} onStageChange={onStageChange} onOpen={onOpen} onFeedback={onFeedback} disabled={saving.has(c.id)} />
                    </div>
                  );
                })}
              </div>
            </div>
          );
        })}
      </div>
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
