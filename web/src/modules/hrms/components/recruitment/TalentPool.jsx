import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { CLOSED, stageOf } from './AtsPipeline';
import { isWalkIn, driveLinks } from './candidateIntake';
import CandidateAvatar from './CandidateAvatar';

const OUTCOME_LABEL = { Rejected: 'Rejected', 'No Response': 'No response', 'Previous Applicant': 'Previous applicant' };
const OLD_FORM = 'Old Google Form';
const stars = (n) => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));
const when = (c) => { const d = c.submittedAt || c.createdAt; const v = d?.toDate ? d.toDate() : d; return v ? new Date(v) : null; };
const fmt = (d) => (d ? d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const dial = (phone) => { const d = String(phone || '').replace(/\D/g, ''); return d.length === 10 ? `91${d}` : d; };

/**
 * Past Candidates: everyone who applied and left the pipeline — Rejected, or No Response (never replied / did not turn up).
 * A strong candidate turned down over salary today may be exactly who to call when a better role or budget opens.
 * Search, filter by outcome / position / rating; call or WhatsApp straight from the card; Reopen puts them back on the board.
 * Walk-ins who were turned down or never replied are added here directly (onAdd) and sit beside the form applicants.
 */
export default function TalentPool({ candidates = [], onOpen, onStageChange, onAdd }) {
  const [outcome, setOutcome] = useState('');
  const [minRating, setMinRating] = useState(0);
  const [position, setPosition] = useState('');
  const [q, setQ] = useState('');

  const past = useMemo(() => candidates.filter((c) => CLOSED.includes(stageOf(c))), [candidates]);
  const positions = useMemo(() => [...new Set(past.map((c) => c.position).filter(Boolean))], [past]);
  const count = (o) => past.filter((c) => stageOf(c) === o).length;

  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return past
      .filter((c) => !outcome || stageOf(c) === outcome)
      .filter((c) => (c.rating || 0) >= minRating)
      .filter((c) => !position || c.position === position)
      .filter((c) => !s || [c.name, c.email, c.phone, c.position].some((v) => String(v || '').toLowerCase().includes(s)))
      .sort((a, b) => (b.rating || 0) - (a.rating || 0) || (when(b)?.getTime() || 0) - (when(a)?.getTime() || 0));
  }, [past, outcome, minRating, position, q]);

  return (
    <div className="hrms-card" data-testid="past-candidates">
      <div className="hrms-card-head-row">
        <div>
          <h3 className="hrms-card-title"><HrmsIcon name="lifecycle" size={16} /> Past Candidates — {past.length} applied before and left the pipeline</h3>
          <p className="hrms-card-desc">
            Rejected ({count('Rejected')}) and No response ({count('No Response')})
            {count('Previous Applicant') > 0 && `, Previous applicants from the old Google Form (${count('Previous Applicant')})`}. Rated candidates come first, then the newest.
            Rate a candidate from their application card before or after rejecting them.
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

      <div className="hrms-ats-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((c) => {
          const o = stageOf(c);
          const num = dial(c.phone);
          return (
            <div key={c.id} className="hrms-ats-card" data-testid={`talent-pool-${c.id}`} style={{ width: '100%' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, flexWrap: 'wrap', alignItems: 'center' }}>
                <span className="hrms-ats-who">
                  <CandidateAvatar candidate={c} />
                  <button type="button" className="hrms-ats-card-name" onClick={() => onOpen?.(c)} title="Open application">
                    <strong>{c.name}</strong>
                  </button>
                </span>
                <span style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
                  {isWalkIn(c) && <span className="hrms-source-badge">Walk-in</span>}
                  {c.source === OLD_FORM && <span className="hrms-source-badge">Old form</span>}
                  <span className={`hrms-badge ${o === 'Rejected' ? 'badge-danger' : 'badge-draft'}`}>{OUTCOME_LABEL[o]}</span>
                </span>
              </div>
              <div className="hrms-ats-card-pos">{c.position}{c.department ? ` · ${c.department}` : ''} · {isWalkIn(c) ? 'Walked in' : 'Applied'} {fmt(when(c))}</div>
              <div style={{ color: '#F59E0B', fontSize: 14 }}>{stars(c.rating)}</div>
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
                <button type="button" className="hrms-btn-sm btn-pay" data-testid={`reopen-${c.id}`}
                  onClick={() => onStageChange?.(c.id, 'Applied')} title="Put this candidate back on the hiring board as Applied">Reopen</button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
