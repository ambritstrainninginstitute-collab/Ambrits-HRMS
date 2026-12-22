import React, { useEffect, useState } from 'react';
import { fetchActivity, summarize, arrivals, dayKey } from './atsActivity';

const COLS = [['view', 'Applications seen'], ['shortlisted', 'Shortlisted'], ['stage', 'Screening / interview'], ['selected', 'Selected'], ['offer', 'Offer / joined'],
  ['reject', 'Rejected'], ['no_response', 'No reply'], ['back', 'Moved back'], ['walkin', 'Walk-ins added'], ['rating', 'Rated']];
const LABEL = { view: 'opened', stage: 'moved', shortlisted: 'shortlisted', selected: 'selected', offer: 'moved', reject: 'rejected', no_response: 'marked no reply', back: 'moved back', walkin: 'added walk-in', rating: 'rated' };
const clock = (ms) => (ms ? new Date(ms).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—');
const ms = (r) => r.at?.toMillis?.() || 0;

/** Super admin only: what each HR login did in hiring on a chosen day. */
export default function HrActivityPanel({ candidates = [] }) {
  const [day, setDay] = useState(dayKey());
  const [rows, setRows] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [who, setWho] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true; // a slow answer for the previous day must not replace the new one
    setRows(null); setError(''); setWho('');
    fetchActivity(day).then((r) => live && setRows(r)).catch((e) => live && setError(e?.message || 'Unknown error'));
    return () => { live = false; };
  }, [day, tick]);

  const people = summarize(rows || []);
  const all = summarize((rows || []).map((r) => ({ ...r, uid: 'all' })))[0]; // everyone together, still unique applicants
  const came = arrivals(candidates, rows || [], day);
  const log = (rows || []).filter((r) => !who || r.uid === who).sort((a, b) => ms(b) - ms(a));

  return (
    <div className="hrms-card" data-testid="hr-activity">
      <div className="hrms-card-head-row">
        <div>
          <h3 className="hrms-card-title">HR Activity</h3>
          <p className="hrms-card-desc">What each HR login did in hiring on this day. Numbers are applicants, each counted once. "Seen" means HR opened the application.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <input type="date" className="hrms-stage-select" value={day} max={dayKey()} onChange={(e) => e.target.value && setDay(e.target.value)} aria-label="Day" />
          <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setTick((t) => t + 1)}>Refresh</button>
        </div>
      </div>
      {error ? <p role="alert" style={{ color: '#B91C1C' }}>Could not load HR activity: {error}</p>
        : rows === null ? <p className="hrms-cell-muted">Loading…</p> : (
          <>
            <p data-testid="hr-arrivals"><strong>{came.total}</strong> new application{came.total === 1 ? '' : 's'} arrived this day, <strong>{came.opened}</strong> opened by HR the same day.</p>
            <div className="hr-act-tiles">
              {COLS.map(([k, l]) => <div key={k} className="hr-act-tile" data-testid={`hr-total-${k}`}><b>{all?.[k] || 0}</b><span>{l}</span></div>)}
            </div>
            {people.length === 0 ? <p className="hrms-cell-muted">No HR activity recorded on this day.</p> : (
              <div style={{ overflowX: 'auto' }}>
                <table className="hrms-table hr-act-table">
                  <thead><tr><th>HR</th>{COLS.map(([k, l]) => <th key={k}>{l}</th>)}<th>Last active</th></tr></thead>
                  <tbody>
                    {people.map((s) => (
                      <tr key={s.uid} style={{ background: who === s.uid ? '#EEF2FF' : undefined }}>
                        <td><button type="button" className="hr-act-name" aria-pressed={who === s.uid} onClick={() => setWho(who === s.uid ? '' : s.uid)} title="Show only this person's actions"><strong>{s.name}</strong></button></td>
                        {COLS.map(([k]) => <td key={k}>{s[k]}</td>)}
                        <td>{clock(s.last)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
            {log.length > 0 && (
              <>
                <h4 style={{ margin: '18px 0 8px' }}>Timeline · {who ? people.find((s) => s.uid === who)?.name : 'everyone'}</h4>
                <ul className="hr-act-log">
                  {log.map((r) => (
                    <li key={r.id}><span className="hr-act-time">{clock(ms(r))}</span> {r.name} {LABEL[r.action] || r.action} <strong>{r.candidateName || r.candidateId}</strong>
                      {r.from && r.to ? ` (${r.from} → ${r.to})` : r.action === 'rating' ? ` ${r.to}★` : ''}{r.position && <span className="hrms-cell-muted"> · {r.position}</span>}</li>
                  ))}
                </ul>
              </>
            )}
          </>
        )}
    </div>
  );
}
