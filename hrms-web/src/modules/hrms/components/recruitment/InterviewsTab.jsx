import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { interviewPassed } from './CandidateCard';
import { fmt } from './candidateCardUtils';

const ROUNDS = ['Round 1 — Screening Call', 'Round 1 — Teaching Demo', 'Round 2 — Panel', 'Final — Director'];

/** Hiring -> Interviews: the rounds that are booked, done, or both. Pass / Fail / Score… / Edit all open the evaluation popup. */
export default function InterviewsTab({ interviews = [], note, onSchedule, onFeedback }) {
  const [view, setView] = useState('scheduled'); // 'scheduled' | 'completed' | 'all'
  const lists = useMemo(() => ({
    scheduled: interviews.filter((i) => i.status === 'Scheduled'),
    completed: interviews.filter((i) => i.status === 'Completed'),
    all: [...interviews].sort((a, b) => (b.date || '').localeCompare(a.date || '')),
  }), [interviews]);
  const rows = lists[view];

  return (
    <>
      <div className="ats-head">
        <div>
          <h2>Interviews</h2>
          <p>Record a result here and the candidate moves with it.</p>
        </div>
        <button type="button" className="hrms-btn-sm btn-pay" onClick={onSchedule}><HrmsIcon name="plus" size={14} /> Schedule interview</button>
      </div>
      {note || (<>
        <div className="ats-switch" role="group" aria-label="Show interviews">
          {[['scheduled', 'Scheduled'], ['completed', 'Completed'], ['all', 'All']].map(([key, label]) => (
            <button key={key} type="button" aria-pressed={view === key} onClick={() => setView(key)}>{label} ({lists[key].length})</button>
          ))}
        </div>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Candidate</th>
                <th>Round</th>
                <th>When</th>
                <th>Mode</th>
                <th>Interviewer</th>
                <th>Score</th>
                <th>Outcome / Feedback / Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                    {view === 'completed'
                      ? 'No completed interviews on record yet.'
                      : view === 'scheduled'
                      ? 'No pending interviews scheduled.'
                      : 'No interviews found.'}
                  </td>
                </tr>
              ) : (
                rows.map((i) => {
                  const isCompleted = i.status === 'Completed';
                  const isPass = interviewPassed(i.outcome, i.score);
                  return (
                    <tr key={`${i.id}-${i.date}`}>
                      <td>
                        <strong>{i.candidateName}</strong>
                        <br />
                        <small className="hrms-sub-email">{i.position}</small>
                      </td>
                      <td>{i.round}</td>
                      <td>{fmt(i.date)} · {i.time}</td>
                      <td>{i.mode}</td>
                      <td>{i.interviewer}</td>
                      <td>
                        {i.score != null ? (
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              gap: 3,
                              fontWeight: 700,
                              fontSize: 12,
                              padding: '2px 8px',
                              borderRadius: 12,
                              background: isPass ? '#ECFDF5' : '#FEF2F2',
                              color: isPass ? '#065F46' : '#991B1B',
                              border: `1px solid ${isPass ? '#A7F3D0' : '#FECACA'}`,
                            }}
                          >
                            ★ {i.score}/10
                          </span>
                        ) : (
                          <span className="hrms-cell-muted">— Pending</span>
                        )}
                      </td>
                      <td>
                        {!isCompleted ? (
                          <div className="hrms-btn-group" style={{ display: 'inline-flex', gap: 6 }}>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-pay"
                              onClick={() => onFeedback({ ...i, outcome: 'Pass', score: 8 })}
                              title="Evaluate and record Pass"
                              style={{ background: '#059669', borderColor: '#047857' }}
                            >
                              ✓ Pass
                            </button>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-undo"
                              onClick={() => onFeedback({ ...i, outcome: 'Fail', score: 3 })}
                              title="Evaluate and record Fail"
                              style={{ color: '#DC2626', borderColor: '#FECACA' }}
                            >
                              ✕ Fail
                            </button>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-undo"
                              onClick={() => onFeedback(i)}
                              title="Open comprehensive interview evaluation"
                            >
                              Score…
                            </button>
                          </div>
                        ) : (
                          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                            <div>
                              <span
                                style={{
                                  display: 'inline-block',
                                  fontSize: 11,
                                  fontWeight: 700,
                                  padding: '1px 6px',
                                  borderRadius: 4,
                                  marginRight: 6,
                                  background: isPass ? '#D1FAE5' : '#FEE2E2',
                                  color: isPass ? '#065F46' : '#991B1B',
                                }}
                              >
                                {isPass ? '✓ Passed' : '✕ Failed'}
                              </span>
                              <span style={{ fontSize: 13, color: '#334155' }}>
                                {i.feedback || '—'}
                              </span>
                            </div>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-undo"
                              onClick={() => onFeedback(i)}
                              title="Edit score and feedback"
                              style={{ fontSize: 11, padding: '2px 8px' }}
                            >
                              Edit
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </>)}
    </>
  );
}

/** The "Schedule interview" popup: the form that used to sit under the table, with its labels. */
export function ScheduleInterviewPopup({ form, setForm, candidates, saving, onSubmit, onClose }) {
  const field = (key) => ({ value: form[key], onChange: (e) => setForm({ ...form, [key]: e.target.value }) });
  return (
    <div className="hrms-modal-overlay" onClick={onClose} onKeyDown={(e) => { if (e.key === 'Escape') onClose(); }}>
      <div className="hrms-modal-content" role="dialog" aria-modal="true" aria-labelledby="ats-schedule-title" data-testid="schedule-popup" style={{ maxWidth: 480, padding: 24 }} onClick={(e) => e.stopPropagation()}>
        <h3 id="ats-schedule-title" className="hrms-card-title"><HrmsIcon name="calendar" size={16} /> Schedule interview</h3>
        <form className="hrms-apply-form ats-schedule" onSubmit={onSubmit}>
          <label>Candidate
            <select autoFocus className="hrms-stage-select" {...field('candidateId')}>
              <option value="">Candidate…</option>
              {candidates.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </label>
          <label>Round
            <select className="hrms-stage-select" {...field('round')}>{ROUNDS.map((r) => <option key={r} value={r}>{r}</option>)}</select>
          </label>
          <div className="ats-two">
            <label>Date<input type="date" className="hrms-cell-input" {...field('date')} /></label>
            <label>Time<input type="time" className="hrms-cell-input" {...field('time')} /></label>
          </div>
          <label>Where
            <select className="hrms-stage-select" {...field('mode')}>{['On-site', 'Video Call', 'Phone'].map((o) => <option key={o} value={o}>{o}</option>)}</select>
          </label>
          <div className="ats-popup-foot">
            <button type="button" className="hrms-btn-sm btn-print" onClick={onClose}>Cancel</button>
            <button type="submit" disabled={saving} className="hrms-btn-sm btn-pay">{saving ? 'Scheduling...' : 'Schedule Interview'}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
