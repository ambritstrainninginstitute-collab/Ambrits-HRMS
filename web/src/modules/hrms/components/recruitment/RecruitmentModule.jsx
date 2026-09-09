import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import AtsPipeline from './AtsPipeline';
import {
  initialCandidates,
  initialOpenPositions,
  initialJobDescriptions,
  initialInterviews,
} from '../../mockData';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }) : '—';

/**
 * MODULE 10 — Recruitment / ATS
 * Requirement → Job Opening → Applications → Screening → Interview →
 * Selection → Offer → Joining. Combines job openings + descriptions,
 * interview scheduling/feedback and the 7-stage candidate pipeline.
 */
export default function RecruitmentModule({ candidates = [], openPositions = [], onStageChange }) {
  const [activeJd, setActiveJd] = useState(null);
  const [interviews, setInterviews] = useState([]);
  const [scheduleForm, setScheduleForm] = useState({
    candidateId: '', round: 'Round 1 — Screening Call', date: '', time: '10:00', mode: 'On-site', interviewer: 'Habiba Sultana',
  });

  const scheduled = useMemo(() => {
    const pending = interviews.filter((i) => i.status === 'Scheduled');
    if (!scheduleForm.candidateId || !scheduleForm.date) return pending;
    const cand = candidates.find((c) => c.id === scheduleForm.candidateId);
    return [
      ...pending,
      {
        id: 'INT-NEW',
        candidateId: scheduleForm.candidateId,
        candidateName: cand ? cand.name : scheduleForm.candidateId,
        position: cand ? cand.position : '—',
        round: scheduleForm.round,
        date: scheduleForm.date,
        time: scheduleForm.time,
        mode: scheduleForm.mode,
        interviewer: scheduleForm.interviewer,
        status: 'Scheduled',
        feedback: null,
        score: null,
      },
    ];
  }, [interviews, scheduleForm, candidates]);

  const addInterview = (e) => {
    e.preventDefault();
    if (!scheduleForm.candidateId || !scheduleForm.date) return;
    const cand = candidates.find((c) => c.id === scheduleForm.candidateId);
    setInterviews((prev) => [
      ...prev,
      {
        id: `INT-${prev.length + 10}`,
        candidateId: scheduleForm.candidateId,
        candidateName: cand ? cand.name : scheduleForm.candidateId,
        position: cand ? cand.position : '—',
        round: scheduleForm.round,
        date: scheduleForm.date,
        time: scheduleForm.time,
        mode: scheduleForm.mode,
        interviewer: scheduleForm.interviewer,
        status: 'Scheduled',
        feedback: null,
        score: null,
      },
    ]);
    setScheduleForm({ ...scheduleForm, candidateId: '', date: '' });
  };

  const recordFeedback = (id, score, feedback) => {
    setInterviews((prev) =>
      prev.map((i) => (i.id === id ? { ...i, status: 'Completed', score, feedback } : i)),
    );
  };

  return (
    <div className="hrms-mod-stack">
      {/* ── Job openings — rich cards like the reference layout ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="briefcase" size={16} /> Job Openings</h3>
        <p className="hrms-card-desc">Requirement → Job Opening. Click a role to view Responsibilities, Requirements &amp; Benefits.</p>
        <div className="hrms-job-list">
          {openPositions.length === 0 && (
            <div className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '20px' }}>
              No open positions.
            </div>
          )}
          {openPositions.map((job) => {
            const jd = initialJobDescriptions[job.title];
            const expanded = activeJd === job.title;
            const applicants = candidates.filter((c) => c.position === job.title);
            if (!jd) {
              return (
                <div key={job.id} className="hrms-job-item">
                  <div className="hrms-job-head">
                    <div>
                      <div className="hrms-job-title">{job.title}</div>
                      <div className="hrms-job-meta">
                        <span className="hrms-dept-pill">{job.department}</span>
                        <span>{job.openings} opening{job.openings !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                    <span className="hrms-badge badge-draft">JD pending</span>
                  </div>
                </div>
              );
            }
            return (
              <div key={job.id} className={`hrms-job-item ${expanded ? 'expanded' : ''}`}>
                <button
                  type="button"
                  className="hrms-job-toggle"
                  onClick={() => setActiveJd(expanded ? null : job.title)}
                  aria-expanded={expanded}
                >
                  <div className="hrms-job-head">
                    <div className="hrms-job-head-left">
                      <div className="hrms-job-title">
                        {job.title}
                        <span className={`hrms-badge ${jd.priority === 'High Priority' ? 'badge-danger' : 'badge-paid'}`}>
                          {jd.priority || 'Active'}
                        </span>
                      </div>
                      <div className="hrms-job-meta">
                        <span><HrmsIcon name="building" size={12} /> {jd.department}</span>
                        <span><HrmsIcon name="mapPin" size={12} /> {jd.location}</span>
                        <span><HrmsIcon name="clock" size={12} /> {jd.employmentType}</span>
                        <span><HrmsIcon name="banknote" size={12} /> {jd.salaryBand}</span>
                        <span><HrmsIcon name="calendar" size={12} /> Posted {fmtDate(jd.postedDate)}</span>
                      </div>
                      <p className="hrms-job-desc">{jd.description}</p>
                      <div className="hrms-job-stats">
                        <span><HrmsIcon name="users" size={12} /> {job.applicants || applicants.length} applicants</span>
                        <span><HrmsIcon name="user" size={12} /> Hiring: {jd.hiringManager}</span>
                        <span><HrmsIcon name="shieldCheck" size={12} /> 0/{jd.openings} filled</span>
                      </div>
                    </div>
                    <span className="hrms-job-chevron"><HrmsIcon name={expanded ? 'chevronDown' : 'chevronRight'} size={16} /></span>
                  </div>
                </button>

                {expanded && (
                  <div className="hrms-job-detail">
                    <div className="hrms-job-cols">
                      <div className="hrms-job-col">
                        <h4 className="hrms-job-col-title col-resp">
                          <HrmsIcon name="clipboard" size={14} /> Responsibilities
                        </h4>
                        <ul className="hrms-job-ul ul-resp">
                          {jd.responsibilities.map((r) => <li key={r}>{r}</li>)}
                        </ul>
                      </div>
                      <div className="hrms-job-col">
                        <h4 className="hrms-job-col-title col-req">
                          <HrmsIcon name="shieldCheck" size={14} /> Requirements
                        </h4>
                        <ul className="hrms-job-ul ul-req">
                          {jd.requirements.map((r) => <li key={r}>{r}</li>)}
                        </ul>
                      </div>
                      <div className="hrms-job-col">
                        <h4 className="hrms-job-col-title col-ben">
                          <HrmsIcon name="wallet" size={14} /> Benefits
                        </h4>
                        <ul className="hrms-job-ul ul-ben">
                          {jd.benefits.map((b) => <li key={b}>{b}</li>)}
                        </ul>
                      </div>
                    </div>

                    {/* Applicant chips for this opening */}
                    <div className="hrms-job-applicants">
                      <h4>Applicants ({applicants.length})</h4>
                      <div className="hrms-job-applicant-chips">
                        {applicants.map((c) => (
                          <span key={c.id} className="hrms-applicant-chip">
                            <span className="hrms-applicant-avatar">
                              {c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                            </span>
                            {c.name}
                            <span className={`hrms-badge ${c.status === 'Rejected' ? 'badge-danger' : c.status === 'Hired' ? 'badge-paid' : 'badge-draft'}`}>
                              {c.status === 'Interview Scheduled' ? 'Interview' : c.status}
                            </span>
                          </span>
                        ))}
                        {applicants.length === 0 && (
                          <span className="hrms-cell-muted">No applicants yet</span>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Interview scheduling ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="calendar" size={16} /> Interview Scheduling &amp; Feedback</h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr><th>Candidate</th><th>Round</th><th>When</th><th>Mode</th><th>Interviewer</th><th>Score</th><th>Feedback / Action</th></tr>
            </thead>
            <tbody>
              {scheduled.map((i) => (
                <tr key={`${i.id}-${i.date}`}>
                  <td><strong>{i.candidateName}</strong><br /><small className="hrms-sub-email">{i.position}</small></td>
                  <td>{i.round}</td>
                  <td>{fmtDate(i.date)} · {i.time}</td>
                  <td>{i.mode}</td>
                  <td>{i.interviewer}</td>
                  <td>{i.score != null ? `${i.score} ★` : '—'}</td>
                  <td>
                    {i.status === 'Scheduled' ? (
                      <div className="hrms-btn-group">
                        <button
                          type="button"
                          className="hrms-btn-sm btn-pay"
                          onClick={() => recordFeedback(i.id, 5, 'Passed round — Recommended')}
                          title="Record interview pass"
                        >
                          ✓ Pass
                        </button>
                        <button
                          type="button"
                          className="hrms-btn-sm btn-undo"
                          onClick={() => recordFeedback(i.id, 2, 'Failed round')}
                          title="Record interview fail"
                        >
                          ✕ Fail
                        </button>
                      </div>
                    ) : (
                      <span className="hrms-cell-muted">{i.feedback}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form className="hrms-apply-form hrms-mt" onSubmit={addInterview}>
          <select className="hrms-stage-select" value={scheduleForm.candidateId}
            onChange={(e) => setScheduleForm({ ...scheduleForm, candidateId: e.target.value })}>
            <option value="">Candidate…</option>
            {candidates.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <select className="hrms-stage-select" value={scheduleForm.round}
            onChange={(e) => setScheduleForm({ ...scheduleForm, round: e.target.value })}>
            {['Round 1 — Screening Call', 'Round 1 — Teaching Demo', 'Round 2 — Panel', 'Final — Director'].map((r) => <option key={r} value={r}>{r}</option>)}
          </select>
          <input type="date" className="hrms-cell-input" value={scheduleForm.date}
            onChange={(e) => setScheduleForm({ ...scheduleForm, date: e.target.value })} />
          <input type="time" className="hrms-cell-input" value={scheduleForm.time}
            onChange={(e) => setScheduleForm({ ...scheduleForm, time: e.target.value })} />
          <select className="hrms-stage-select" value={scheduleForm.mode}
            onChange={(e) => setScheduleForm({ ...scheduleForm, mode: e.target.value })}>
            {['On-site', 'Video Call', 'Phone'].map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <button type="submit" className="hrms-btn-sm btn-pay hrms-submit-btn">Schedule Interview</button>
        </form>
      </div>

      {/* ── 7-stage pipeline board ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="lifecycle" size={16} /> Candidate Pipeline — Applied → Joined</h3>
        <p className="hrms-card-desc">
          Advance (→) or move back (←) candidates through the seven hiring
          stages. Offered/Hired legacy states are shown as Offer/Joined.
        </p>
        <div className="hrms-ats-scroll">
          <AtsPipeline candidates={candidates} onStageChange={onStageChange} />
        </div>
      </div>
    </div>
  );
}
