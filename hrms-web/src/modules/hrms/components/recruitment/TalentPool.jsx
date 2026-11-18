import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { CLOSED, stageOf } from './AtsPipeline';
import { isWalkIn, driveLinks, getRepeatApplicantSummary } from './candidateIntake';
import CandidateAvatar from './CandidateAvatar';
import { stars, when, fmt, dial } from './candidateCardUtils';
import { db } from '../../services/HrmsDataAdapter';

const OUTCOME_LABEL = { Rejected: 'Rejected', 'No Response': 'No response', 'Previous Applicant': 'Previous applicant' };
const OLD_FORM = 'Old Google Form';

/**
 * Past Candidates: everyone who applied and left the pipeline — Rejected, or No Response (never replied / did not turn up).
 * A strong candidate turned down over salary today may be exactly who to call when a better role or budget opens.
 * Search, filter by outcome / position / rating; call or WhatsApp straight from the card; Reopen puts them back on the board.
 * Walk-ins who were turned down or never replied are added here directly (onAdd) and sit beside the form applicants.
 */
export default function TalentPool({ candidates = [], onOpen, onStageChange, onAdd, onEditRejection, initialOutcome = '' }) {
  const [outcome, setOutcome] = useState(initialOutcome);
  const [minRating, setMinRating] = useState(0);
  const [position, setPosition] = useState('');
  const [q, setQ] = useState('');
  const [pro, setPro] = useState({}); // id -> prospective, shown at once; the saved flag arrives with the next list load
  const isPro = (c) => pro[c.id] ?? Boolean(c.prospective);
  const togglePro = (c) => {
    const v = !isPro(c);
    setPro((p) => ({ ...p, [c.id]: v }));
    db.updateCandidate(c.id, { prospective: v }).catch(() => setPro((p) => ({ ...p, [c.id]: !v })));
  };

  const past = useMemo(() => candidates.filter((c) => CLOSED.includes(stageOf(c))), [candidates]);
  const positions = useMemo(() => [...new Set(past.map((c) => c.position).filter(Boolean))], [past]);
  const count = (o) => past.filter((c) => stageOf(c) === o).length;

  const candidateTime = (c) => {
    if (c.rejectedAt) {
      const v = c.rejectedAt?.toDate ? c.rejectedAt.toDate() : c.rejectedAt;
      const t = new Date(v).getTime();
      if (!isNaN(t)) return t;
    }
    return when(c)?.getTime() || 0;
  };

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return past
      .filter((c) => !outcome || (outcome === 'Prospective' ? isPro(c) : stageOf(c) === outcome))
      .filter((c) => (c.rating || 0) >= minRating)
      .filter((c) => !position || c.position === position)
      .filter((c) => !s || [c.name, c.email, c.phone, c.position].some((v) => String(v || '').toLowerCase().includes(s)))
      .sort((a, b) => candidateTime(b) - candidateTime(a));
  }, [past, outcome, minRating, position, q, pro]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="hrms-card" data-testid="past-candidates">
      <div className="hrms-card-head-row">
        <div>
          <h3 className="hrms-card-title"><HrmsIcon name="lifecycle" size={16} /> Past Candidates — {past.length} applied before and left the pipeline</h3>
          <p className="hrms-card-desc">
            Rejected ({count('Rejected')}) and No response ({count('No Response')})
            {count('Previous Applicant') > 0 && `, Previous applicants from the old Google Form (${count('Previous Applicant')})`}.
            Freshly rejected and updated candidates appear at the very top.
          </p>
        </div>
        {onAdd && (
          <button type="button" className="hrms-btn-sm btn-pay" data-testid="add-past-candidate" onClick={onAdd}>
            <HrmsIcon name="plus" size={14} /> Add Past Candidate
          </button>
        )}
      </div>

      <div style={{ display: 'flex', gap: 10, margin: '10px 0', flexWrap: 'wrap' }}>
        <input className="hrms-stage-select" type="search" placeholder="Search name, phone, email, role" value={q}
          onChange={(e) => setQ(e.target.value)} aria-label="Search past candidates" style={{ minWidth: 220 }} />
        <select className="hrms-stage-select" value={outcome} onChange={(e) => setOutcome(e.target.value)} aria-label="Outcome">
          <option value="">All outcomes</option>
          <option value="Prospective">Prospective only</option>
          <option value="Rejected">Rejected only</option>
          <option value="No Response">No response only</option>
          <option value="Previous Applicant">Previous applicants only</option>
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
          {past.length === 0 ? 'No past candidates yet. Rejected and no-response applicants will show here, and walk-ins you add as past candidates.' : 'No past candidates match this filter.'}
        </div>
      )}

      <div className="hrms-ats-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {list.map((c) => {
          const o = stageOf(c);
          const num = dial(c.phone);
          const repeatSummary = getRepeatApplicantSummary(c, candidates);
          return (
            <div key={c.id} className="hrms-ats-card" data-testid={`talent-pool-${c.id}`} style={{ width: '100%', boxSizing: 'border-box' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="hrms-ats-who">
                  <CandidateAvatar candidate={c} />
                  <button type="button" className="hrms-ats-card-name" onClick={() => onOpen?.(c)} title="Open application">
                    <strong style={{ fontSize: 14 }}>{c.name}</strong>
                  </button>
                </span>
                <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center', flexWrap: 'wrap' }}>
                  {isPro(c) && <span className="hrms-badge badge-success" data-testid={`prospective-${c.id}`}>★ Prospective</span>}
                  {isWalkIn(c) && <span className="hrms-source-badge">Walk-in</span>}
                  {c.source === OLD_FORM && <span className="hrms-source-badge">Old form</span>}
                  <span className={`hrms-badge ${o === 'Rejected' ? 'badge-danger' : 'badge-draft'}`}>{OUTCOME_LABEL[o] || o}</span>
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
                {c.position}{c.department ? ` · ${c.department}` : ''} · {isWalkIn(c) ? 'Walked in' : 'Applied'} {fmt(when(c))}
              </div>

              {/* Prominent, Responsive Rejection Reason Box */}
              {(o === 'Rejected' || c.rejectionReason) && (
                <div
                  className="hrms-rejection-callout"
                  style={{
                    background: '#FEF2F2',
                    border: '1px solid #FECACA',
                    borderLeft: '4px solid #DC2626',
                    borderRadius: 8,
                    padding: '10px 14px',
                    margin: '6px 0',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 4,
                    wordBreak: 'break-word',
                    overflowWrap: 'anywhere',
                    whiteSpace: 'pre-wrap',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
                    <span style={{ fontWeight: 700, fontSize: 12, color: '#991B1B', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                      <HrmsIcon name="alertCircle" size={14} /> Reason for Rejection
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                      {c.rejectedAt && (
                        <span style={{ fontSize: 11, color: '#94A3B8' }}>
                          Recorded {fmt(c.rejectedAt)}
                        </span>
                      )}
                      {onEditRejection && (
                        <button
                          type="button"
                          onClick={() => onEditRejection(c)}
                          style={{
                            background: 'none',
                            border: 'none',
                            color: '#B91C1C',
                            fontSize: 11,
                            fontWeight: 600,
                            cursor: 'pointer',
                            padding: 0,
                            textDecoration: 'underline',
                          }}
                        >
                          {c.rejectionReason ? 'Edit reason' : '+ Add reason'}
                        </button>
                      )}
                    </span>
                  </div>
                  <div style={{ fontSize: 13, lineHeight: '1.55', color: c.rejectionReason ? '#1E293B' : '#64748B', fontStyle: c.rejectionReason ? 'normal' : 'italic' }}>
                    {c.rejectionReason || 'No specific reason documented at time of rejection.'}
                  </div>
                </div>
              )}

              {c.rating > 0 && <div style={{ color: '#F59E0B', fontSize: 14 }}>{stars(c.rating)}</div>}
              {c.ratingNote && <div className="hrms-cell-muted" style={{ fontSize: 12 }}>{c.ratingNote}</div>}
              {c.expectedSalary > 0 && <div className="hrms-cell-muted" style={{ fontSize: 12 }}>Expects ₹{Number(c.expectedSalary).toLocaleString('en-IN')} / month</div>}
              {c.notes && <div className="hrms-cell-muted" style={{ fontSize: 12 }}>{c.notes}</div>}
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
                <button type="button" className="hrms-btn-sm btn-undo" data-testid={`prospect-btn-${c.id}`} onClick={() => togglePro(c)}
                  title="A good candidate worth calling when a role opens">{isPro(c) ? '★ Prospective' : '☆ Mark prospective'}</button>
                <button type="button" className="hrms-btn-sm btn-pay" data-testid={`reopen-${c.id}`}
                  onClick={() => onStageChange?.(c.id, 'Applied', { rejectionReason: '', rejectedAt: null })} title="Put this candidate back on the hiring board as Applied">Reopen</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
