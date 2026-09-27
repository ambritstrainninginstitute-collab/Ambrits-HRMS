import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { stageOf } from './AtsPipeline';

const stars = (n) => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));

/**
 * Rejected candidates worth remembering — a strong candidate turned down over
 * salary today may be exactly who to call when a better role or budget opens.
 * Sorted by rating so the best unhired people surface first.
 */
export default function TalentPool({ candidates = [], onOpen }) {
  const [minRating, setMinRating] = useState(0);
  const [position, setPosition] = useState('');

  const rejected = useMemo(() => candidates.filter((c) => stageOf(c) === 'Rejected'), [candidates]);
  const positions = useMemo(() => [...new Set(rejected.map((c) => c.position).filter(Boolean))], [rejected]);

  const list = useMemo(() => rejected
    .filter((c) => (c.rating || 0) >= minRating)
    .filter((c) => !position || c.position === position)
    .sort((a, b) => (b.rating || 0) - (a.rating || 0)),
  [rejected, minRating, position]);

  return (
    <div className="hrms-card">
      <h3 className="hrms-card-title"><HrmsIcon name="lifecycle" size={16} /> Talent Pool — Rejected but worth a callback</h3>
      <p className="hrms-card-desc">
        Rated candidates from every past rejection, best first. Rate a candidate
        from their application card before or after rejecting them.
      </p>

      <div style={{ display: 'flex', gap: 10, margin: '10px 0', flexWrap: 'wrap' }}>
        <select className="hrms-stage-select" value={minRating} onChange={(e) => setMinRating(Number(e.target.value))}>
          <option value={0}>All ratings</option>
          <option value={3}>3+ stars</option>
          <option value={4}>4+ stars</option>
          <option value={5}>5 stars only</option>
        </select>
        <select className="hrms-stage-select" value={position} onChange={(e) => setPosition(e.target.value)}>
          <option value="">All positions</option>
          {positions.map((p) => <option key={p} value={p}>{p}</option>)}
        </select>
      </div>

      {list.length === 0 && (
        <div className="hrms-kanban-empty" style={{ textAlign: 'center', padding: 40 }}>
          No rejected candidates match this filter.
        </div>
      )}

      <div className="hrms-ats-scroll" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {list.map((c) => (
          <div key={c.id} className="hrms-ats-card" data-testid={`talent-pool-${c.id}`} style={{ width: '100%' }}>
            <button type="button" className="hrms-ats-card-name" onClick={() => onOpen?.(c)} title="Open application">
              <strong>{c.name}</strong>
            </button>
            <div className="hrms-ats-card-pos">{c.position}{c.department ? ` · ${c.department}` : ''}</div>
            <div style={{ color: '#F59E0B', fontSize: 14 }}>{stars(c.rating)}</div>
            {c.ratingNote && <div className="hrms-cell-muted" style={{ fontSize: 12 }}>{c.ratingNote}</div>}
            <div className="hrms-ats-card-meta">
              <span>{c.email || '—'}</span>
              <span>{c.phone || '—'}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
