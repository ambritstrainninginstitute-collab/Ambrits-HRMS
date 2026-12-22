import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { STAGES, CLOSED, stageOf, NextStepButton, candidateMenu } from './AtsPipeline';
import RowMenu from './RowMenu';
import { isWalkIn, driveLinks, getRepeatApplicantSummary } from './candidateIntake';
import CandidateAvatar from './CandidateAvatar';
import { stars, when, fmt, appliedLabel, dial, monthLabel, isLatest } from './candidateCardUtils';

// Colour of the stage badge, reusing the kanban accent for the stage.
const STAGE_BADGE = { Applied: 'badge-draft', Screening: 'badge-review', Shortlisted: 'badge-review', Interview: 'badge-draft', Selected: 'badge-draft', Offer: 'badge-approved', Joined: 'badge-paid' };

/**
 * The live pipeline as a flat list (the "same type of list as Past Candidates", for people still being considered).
 * Everyone NOT in a closed outcome, newest application first, so a person who applied just now is at the top.
 * Search, date, job and source come from the shared filters above it; stage and rating are filtered here. Open the application,
 * call/WhatsApp, or move the stage: the same buttons as the board, so the two views stay in step.
 */
export default function PipelineList({ candidates = [], allCandidates = candidates, onOpen, onStageChange, onReject, onFeedback, saving }) {
  const [stage, setStage] = useState('');
  const [minRating, setMinRating] = useState(0);

  const active = useMemo(() => candidates.filter((c) => !CLOSED.includes(stageOf(c))), [candidates]);
  const count = (s) => active.filter((c) => stageOf(c) === s).length;
  const list = useMemo(() => active
    .filter((c) => !stage || stageOf(c) === stage)
    .filter((c) => (c.rating || 0) >= minRating)
    .sort((a, b) => (when(b)?.getTime() || 0) - (when(a)?.getTime() || 0)), [active, stage, minRating]);
  const perMonth = useMemo(() => list.reduce((m, c) => { const k = monthLabel(when(c)); m[k] = (m[k] || 0) + 1; return m; }, {}), [list]);
  const titles = { advanceTitle: 'Advance to next stage', backTitle: 'Move to previous stage' };

  return (
    <div className="hrms-card" data-testid="pipeline-list">
      <div className="ats-filters">
        <select className="hrms-stage-select" value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage">
          <option value="">All stages ({active.length})</option>
          {STAGES.map((s) => <option key={s.key} value={s.key}>{s.key} ({count(s.key)})</option>)}
        </select>
        <select className="hrms-stage-select" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))} aria-label="Rating">
          <option value={0}>All ratings</option>
          <option value={3}>3+ stars</option>
          <option value={4}>4+ stars</option>
          <option value={5}>5 stars only</option>
        </select>
      </div>

      {list.length === 0 && <div className="hrms-kanban-empty ats-empty">No applicant matches this filter.</div>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((c, i) => {
          const s = stageOf(c);
          const num = dial(c.phone);
          const repeatSummary = getRepeatApplicantSummary(c, allCandidates);
          const month = monthLabel(when(c));
          return (
            <React.Fragment key={c.id}>
            {(i === 0 || month !== monthLabel(when(list[i - 1]))) && (
              <h4 data-testid="pipeline-month" style={{ margin: i === 0 ? '4px 0 0' : '14px 0 0', fontSize: 13, color: '#475569' }}>{month} · {perMonth[month]}</h4>
            )}
            <div className="hrms-ats-card" data-testid={`pipeline-row-${c.id}`} style={{ width: '100%', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="hrms-ats-who">
                  <CandidateAvatar candidate={c} />
                  <button type="button" className="hrms-ats-card-name" onClick={() => onOpen?.(c)} title="Open application">
                    <strong style={{ fontSize: 14 }}>{c.name}</strong>{isLatest(c) && <span className="hrms-latest-tag">LATEST</span>}
                  </button>
                </span>
                <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  {isWalkIn(c) && <span className="hrms-source-badge">Walk-in</span>}
                  <span className={`hrms-badge ${STAGE_BADGE[s] || 'badge-draft'}`}>{s}</span>
                  <RowMenu label={c.name} disabled={saving?.has(c.id)} items={candidateMenu(c, { onStageChange, onReject, onFeedback, ...titles, advanceTestId: `advance-${c.id}` })} />
                </span>
              </div>

              {/* Repeat Applicant Badge */}
              {repeatSummary && (
                <div
                  className="hrms-repeat-applicant-banner"
                  style={{
                    background: '#FEF3C7',
                    border: '1px solid #FCD34D',
                    borderRadius: 6,
                    padding: '4px 10px',
                    margin: '4px 0 2px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 6,
                    fontSize: 11.5,
                    color: '#92400E',
                    fontWeight: 600,
                    width: 'fit-content',
                    maxWidth: '100%',
                  }}
                  title={repeatSummary.fullNotice}
                >
                  <HrmsIcon name="alertTriangle" size={13} />
                  <span>
                    <strong>Repeat Applicant ({repeatSummary.totalApplications} Applications):</strong> {repeatSummary.shortNotice}
                  </span>
                </div>
              )}

              <div className="hrms-ats-card-pos" style={{ fontSize: 12 }}>
                {c.position}{c.department ? ` · ${c.department}` : ''} · <span className={`hrms-date-chip${isLatest(c) ? ' is-latest' : ''}`}>{appliedLabel(c)} · {fmt(when(c))}</span>
              </div>
              {c.rating > 0 && <div style={{ color: '#F59E0B', fontSize: 14 }}>{stars(c.rating)}</div>}
              <div className="hrms-ats-card-meta">
                <span>{c.email || '—'}</span>
                <span>{c.phone || '—'}</span>
              </div>
              <div className="hrms-ats-card-actions" style={{ gap: 6, justifyContent: 'flex-start', flexWrap: 'wrap' }}>
                {num && <a className="hrms-btn-sm btn-undo" href={`tel:+${num}`}>Call</a>}
                {num && <a className="hrms-btn-sm btn-undo" href={`https://wa.me/${num}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
                {driveLinks(c).map((l) => (
                  <a key={l.url} className="hrms-btn-sm btn-print" href={l.url} target="_blank" rel="noopener noreferrer"
                    title="Opens in Google Drive (sign in with the Ambrits Google account)">{l.label}</a>
                ))}
                <NextStepButton candidate={c} onStageChange={onStageChange} onOpen={onOpen} onFeedback={onFeedback} disabled={saving?.has(c.id)} advanceTitle={titles.advanceTitle} testId={`advance-${c.id}`} />
              </div>
            </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
