import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { STAGES, CLOSED, stageOf } from './AtsPipeline';
import { isWalkIn, driveLinks, getRepeatApplicantSummary } from './candidateIntake';
import CandidateAvatar from './CandidateAvatar';
import { stars, when, fmt, agoLabel, dial, PERIODS, inPeriod, monthLabel, isLatest } from './candidateCardUtils';

// Colour of the stage badge, reusing the kanban accent for the stage.
const STAGE_BADGE = { Applied: 'badge-draft', Screening: 'badge-review', Shortlisted: 'badge-review', Interview: 'badge-draft', Selected: 'badge-draft', Offer: 'badge-approved', Joined: 'badge-paid' };

/**
 * The live pipeline as a flat list (the "same type of list as Past Candidates", for people still being considered).
 * Everyone NOT in a closed outcome, newest application first, so a person who applied just now is at the top.
 * Search, filter by stage / position / rating; open the application, call/WhatsApp, or move the stage from here —
 * the same moves as the board, so the two views stay in step.
 */
export default function PipelineList({ candidates = [], onOpen, onStageChange, onReject }) {
  const [stage, setStage] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [position, setPosition] = useState('');
  const [q, setQ] = useState('');
  const [period, setPeriod] = useState('30'); // the current round; older applicants are one choice away

  const active = useMemo(() => candidates.filter((c) => !CLOSED.includes(stageOf(c))), [candidates]);
  const inRound = useMemo(() => active.filter((c) => inPeriod(c, period)), [active, period]);
  const positions = useMemo(() => [...new Set(active.map((c) => c.position).filter(Boolean))], [active]);
  const count = (s) => inRound.filter((c) => stageOf(c) === s).length;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return inRound
      .filter((c) => !stage || stageOf(c) === stage)
      .filter((c) => (c.rating || 0) >= minRating)
      .filter((c) => !position || c.position === position)
      .filter((c) => !s || [c.name, c.email, c.phone, c.position].some((v) => String(v || '').toLowerCase().includes(s)))
      .sort((a, b) => (when(b)?.getTime() || 0) - (when(a)?.getTime() || 0));
  }, [inRound, stage, minRating, position, q]);
  const perMonth = useMemo(() => list.reduce((m, c) => { const k = monthLabel(when(c)); m[k] = (m[k] || 0) + 1; return m; }, {}), [list]);

  const move = (c, dir) => {
    const idx = STAGES.findIndex((s) => s.key === stageOf(c));
    onStageChange?.(c.id, STAGES[Math.min(STAGES.length - 1, Math.max(0, idx + dir))].key);
  };

  return (
    <div className="hrms-card" data-testid="pipeline-list">
      <h3 className="hrms-card-title"><HrmsIcon name="lifecycle" size={16} /> Applicants — {active.length} in the pipeline</h3>
      <p className="hrms-card-desc">
        Everyone still being considered, newest application first. {STAGES.map((s) => `${s.key} (${count(s.key)})`).join(', ')}.
        Open an application, call or WhatsApp, or move the stage — the same moves as the board.
      </p>

      <div style={{ display: 'flex', gap: 10, margin: '10px 0', flexWrap: 'wrap' }}>
        <input className="hrms-stage-select" type="search" placeholder="Search name, phone, email, role" value={q}
          onChange={(e) => setQ(e.target.value)} aria-label="Search applicants" data-testid="pipeline-list-search" style={{ minWidth: 220 }} />
        <select className="hrms-stage-select" value={period} onChange={(e) => setPeriod(e.target.value)} aria-label="Applied" data-testid="pipeline-period">
          {PERIODS.map(([k, label]) => <option key={k} value={k}>{label} ({active.filter((c) => inPeriod(c, k)).length})</option>)}
        </select>
        <select className="hrms-stage-select" value={stage} onChange={(e) => setStage(e.target.value)} aria-label="Stage">
          <option value="">All stages</option>
          {STAGES.map((s) => <option key={s.key} value={s.key}>{s.key} ({count(s.key)})</option>)}
        </select>
        <select className="hrms-stage-select" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))} aria-label="Rating">
          <option value={0}>All ratings</option>
          <option value={3}>3+ stars</option>
          <option value={4}>4+ stars</option>
          <option value={5}>5 stars only</option>
        </select>
        <select className="hrms-stage-select" value={position} onChange={(e) => setPosition(e.target.value)} aria-label="Position">
          <option value="">All positions</option>
          {positions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {list.length === 0 && (
        <div className="hrms-kanban-empty" style={{ textAlign: 'center', padding: 40 }}>
          {active.length === 0 ? 'No one in the pipeline yet. Form applicants and walk-ins show here as they apply.'
            : inRound.length === 0 ? `Nobody applied in this period. ${active.length} applicant(s) are in "Earlier" or "All time".` : 'No applicant matches this filter.'}
        </div>
      )}

      <div className="hrms-ats-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((c, i) => {
          const s = stageOf(c);
          const idx = STAGES.findIndex((st) => st.key === s);
          const num = dial(c.phone);
          const repeatSummary = getRepeatApplicantSummary(c, candidates);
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
                {c.position}{c.department ? ` · ${c.department}` : ''} · {isWalkIn(c) ? 'Walked in' : 'Applied'} <span className={`hrms-date-chip${isLatest(c) ? ' is-latest' : ''}`}>{agoLabel(when(c))} · {fmt(when(c))}</span>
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
                <button type="button" className="hrms-btn-sm btn-undo" disabled={idx <= 0}
                  onClick={() => move(c, -1)} title="Move to previous stage">← Back</button>
                <button type="button" className="hrms-btn-sm btn-pay" disabled={idx >= STAGES.length - 1}
                  data-testid={`advance-${c.id}`} onClick={() => move(c, 1)} title="Advance to next stage">Advance →</button>
                <button type="button" className="hrms-btn-sm btn-print"
                  onClick={() => (onReject ? onReject(c) : onStageChange?.(c.id, 'Rejected'))} title="Reject candidate">Reject</button>
              </div>
            </div>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
