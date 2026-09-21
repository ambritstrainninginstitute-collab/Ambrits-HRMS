import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import AtsPipeline, { STAGES, stageOf } from './AtsPipeline';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import { initialJobDescriptions } from '../../mockData';

const fmtDate = (d) => {
  const v = d?.toDate ? d.toDate() : d; // Firestore Timestamp or ISO string
  return v ? new Date(v).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
};

const showAnswer = (q, v) => {
  if (Array.isArray(v)) return v.join(', ');
  if (typeof v === 'boolean') return v ? 'Yes' : 'No';
  // Polarity differs per question (counselor communication: 1 = Excellent), so say it.
  if (q?.type === 'scale') return `${v} / ${q.max}` + (q.lowLabel ? ` (1 = ${q.lowLabel}, ${q.max} = ${q.highLabel})` : '');
  return String(v);
};

// One careers-site application: answers grouped by the form's own sections,
// uploads opened on demand, stage set by HR.
function ApplicationModal({ candidate: c, onClose, onStageChange }) {
  const [set, setSet] = useState(null);
  useEffect(() => {
    let live = true;
    db.getScreeningSet(c.screeningSet).then((s) => live && setSet(s)).catch(() => {});
    return () => { live = false; };
  }, [c.screeningSet]);

  const answers = c.answers || {};
  const known = new Set((set?.sections || []).flatMap((s) => s.questions.map((q) => q.id)));
  const extra = Object.keys(answers).filter((k) => !known.has(k));
  const labelOf = (id) => set?.sections?.flatMap((s) => s.questions).find((q) => q.id === id)?.label || id;

  const openFile = async (path) => {
    try {
      window.open(await db.getCareersFileUrl(path), '_blank', 'noopener');
    } catch (err) {
      toast.error('Cannot Open File', err?.message || 'File not found');
    }
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} data-testid="application-modal">
        <div className="hrms-card-head-row">
          <div>
            <h3 className="hrms-card-title"><HrmsIcon name="user" size={16} /> {c.name}</h3>
            <p className="hrms-card-desc">
              {c.position} · {c.source || '—'} · Applied {fmtDate(c.submittedAt || c.createdAt)}
            </p>
            <p className="hrms-card-desc">{c.email || '—'} · {c.phone || '—'}</p>
          </div>
          <label>Stage
            <select className="hrms-stage-select" value={stageOf(c)} data-testid="stage-select"
              onChange={(e) => onStageChange(c.id, e.target.value)}>
              {[...STAGES.map((s) => s.key), 'Rejected'].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
        </div>

        {Object.keys(c.files || {}).length > 0 && (
          <div className="hrms-job-actions">
            {Object.entries(c.files).map(([id, path]) => (
              <button key={id} type="button" className="hrms-btn-sm btn-print" onClick={() => openFile(path)}>
                <HrmsIcon name="fileText" size={13} /> {labelOf(id)}
              </button>
            ))}
          </div>
        )}

        {(set?.sections || []).map((s) => {
          const rows = s.questions.filter((q) => answers[q.id] !== undefined && answers[q.id] !== '');
          if (!rows.length) return null;
          return (
            <div key={s.id} className="hrms-mt">
              <h4>{s.title}</h4>
              <table className="hrms-table"><tbody>
                {rows.map((q) => (
                  <tr key={q.id}><td>{q.label}</td><td><strong>{showAnswer(q, answers[q.id])}</strong></td></tr>
                ))}
              </tbody></table>
            </div>
          );
        })}
        {extra.length > 0 && (
          <div className="hrms-mt">
            <h4>{set ? 'Other answers' : 'Answers'}</h4>
            <table className="hrms-table"><tbody>
              {extra.map((k) => <tr key={k}><td>{k}</td><td><strong>{showAnswer(null, answers[k])}</strong></td></tr>)}
            </tbody></table>
          </div>
        )}
        {!Object.keys(answers).length && <p className="hrms-cell-muted">No screening answers on this record.</p>}

        <div className="hrms-job-actions hrms-mt">
          <button type="button" className="hrms-btn-sm btn-undo" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  );
}

/**
 * MODULE 10 — Recruitment / ATS
 * Requirement → Job Opening → Applications → Screening → Interview →
 * Selection → Offer → Joining. Combines job openings + descriptions,
 * interview scheduling/feedback and the 7-stage candidate pipeline.
 */
const BLANK_JOB = {
  title: '', department: '', location: 'Main Campus — Hyderabad', employmentType: 'Full-Time',
  openings: 1, experience: '', salaryBand: '', hiringManager: '', priority: 'Active',
  description: '', responsibilities: '', requirements: '', benefits: '', screeningSet: '',
};

// Doc ids in hrms_screening_sets (seeded from scripts/screening_sets.cjs).
// ponytail: hardcoded pair; read the collection if the client adds a third form.
const SCREENING_SET_LABELS = { trainer: 'Trainer / Faculty', admin_counselor: 'Admin / Counselor' };

// Careers page base URL, e.g. https://ambrits.com/careers. The apply link is
// <base>?job=<vacancyId>; the careers page reads that id and loads the vacancy.
const CAREERS_URL = import.meta.env.VITE_CAREERS_URL || '';

// The form keeps the three list fields as textareas, one item per line —
// the careers site wants arrays, so split on save and join when editing.
const linesToArray = (s) => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const arrayToLines = (a) => (Array.isArray(a) ? a.join('\n') : (a || ''));

export default function RecruitmentModule({ candidates = [], openPositions = [], onStageChange }) {
  const [activeJd, setActiveJd] = useState(null);
  const [openId, setOpenId] = useState(null); // application modal, read live from candidates
  const openCand = candidates.find((c) => c.id === openId);
  const [jobForm, setJobForm] = useState(null); // null = closed, else the draft being edited
  const [savingJob, setSavingJob] = useState(false);
  const [interviews, setInterviews] = useState([]);
  const [isScheduling, setIsScheduling] = useState(false);
  const [scheduleForm, setScheduleForm] = useState({
    candidateId: '', round: 'Round 1 — Screening Call', date: '', time: '10:00', mode: 'On-site', interviewer: '',
  });

  useEffect(() => {
    let active = true;
    db.getInterviews().then((data) => {
      if (active && data && data.length > 0) {
        setInterviews(data);
      }
    }).catch(err => console.warn('[RecruitmentModule] Read error:', err));
    return () => { active = false; };
  }, []);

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

  const addInterview = async (e) => {
    e.preventDefault();
    if (!scheduleForm.candidateId || !scheduleForm.date) {
      toast.warning('Candidate & Date Required', 'Please select a candidate and interview date.');
      return;
    }
    const cand = candidates.find((c) => c.id === scheduleForm.candidateId);
    const newInt = {
      candidateId: scheduleForm.candidateId,
      candidateName: cand ? cand.name : scheduleForm.candidateId,
      position: cand ? cand.position : '—',
      round: scheduleForm.round,
      date: scheduleForm.date,
      time: scheduleForm.time,
      mode: scheduleForm.mode,
      interviewer: scheduleForm.interviewer || 'Rashad Ahmed (Owner & Director)',
      status: 'Scheduled',
      feedback: null,
      score: null,
    };

    setIsScheduling(true);
    try {
      const created = await db.addInterview(newInt);
      setInterviews((prev) => [created, ...prev]);
      if (cand && STAGES.findIndex((s) => s.key === stageOf(cand)) < 3) onStageChange?.(cand.id, 'Interview');
      setScheduleForm({ ...scheduleForm, candidateId: '', date: '' });
      toast.success('Interview Scheduled', `Round set for ${newInt.candidateName}`);
    } catch (err) {
      console.warn('Failed to schedule interview:', err);
      toast.error('Scheduling Failed', err?.message || 'Could not save interview to database');
    } finally {
      setIsScheduling(false);
    }
  };

  const recordFeedback = async (id, score, feedback) => {
    const prevInterviews = [...interviews];
    const patch = { status: 'Completed', score, feedback };
    setInterviews((prev) =>
      prev.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    );
    try {
      await db.updateInterview(id, patch);
      toast.success('Feedback Saved', `Candidate score: ${score}/10`);
    } catch (err) {
      console.warn('Failed to update interview feedback:', err);
      setInterviews(prevInterviews);
      toast.error('Update Failed', err?.message || 'Could not persist interview score');
    }
  };

  const saveJob = async (e) => {
    e.preventDefault();
    if (!jobForm.screeningSet) {
      toast.warning('Screening Form Required', 'Pick which pre-screening form applicants fill.');
      return;
    }
    if (!jobForm.title.trim() || !jobForm.department.trim()) {
      toast.warning('Title & Department Required', 'A vacancy needs at least a title and a department.');
      return;
    }
    const payload = {
      ...jobForm,
      openings: Number(jobForm.openings) || 1,
      responsibilities: linesToArray(jobForm.responsibilities),
      requirements: linesToArray(jobForm.requirements),
      benefits: linesToArray(jobForm.benefits),
    };
    delete payload.id;
    setSavingJob(true);
    try {
      if (jobForm.id) {
        await db.updateJobPosting(jobForm.id, payload);
        toast.success('Vacancy Updated', jobForm.title);
      } else {
        await db.addJobPosting({ ...payload, postedDate: new Date().toISOString().split('T')[0] });
        toast.success('Vacancy Created', `${jobForm.title} saved as a draft.`);
      }
      setJobForm(null);
    } catch (err) {
      console.warn('Failed to save job posting:', err);
      toast.error('Save Failed', err?.message || 'Could not save the vacancy');
    } finally {
      setSavingJob(false);
    }
  };

  const copyApplyLink = async (job) => {
    if (!CAREERS_URL) {
      toast.warning('Careers Page Not Set', 'VITE_CAREERS_URL is empty — add the careers page address to web/.env.');
      return;
    }
    const link = `${CAREERS_URL}?job=${encodeURIComponent(job.id)}`;
    try {
      await navigator.clipboard.writeText(link);
      toast.success('Apply Link Copied', link);
    } catch {
      toast.error('Copy Failed', link);
    }
  };

  const setJobStatus = async (job, status) => {
    try {
      await db.updateJobPosting(job.id, { status });
      toast.success(status === 'published' ? 'Published' : 'Closed',
        status === 'published' ? `${job.title} is now live on the careers page.` : `${job.title} no longer accepts applications.`);
    } catch (err) {
      console.warn('Failed to change job status:', err);
      toast.error('Update Failed', err?.message || 'Could not change the vacancy status');
    }
  };

  return (
    <div className="hrms-mod-stack">
      {/* ── Job openings — rich cards like the reference layout ── */}
      <div className="hrms-card">
        <div className="hrms-card-head-row">
          <div>
            <h3 className="hrms-card-title"><HrmsIcon name="briefcase" size={16} /> Job Openings</h3>
            <p className="hrms-card-desc">Requirement → Job Opening. Click a role to view Responsibilities, Requirements &amp; Benefits.</p>
          </div>
          <button type="button" className="hrms-btn-sm btn-pay" onClick={() => setJobForm({ ...BLANK_JOB })}>
            <HrmsIcon name="plus" size={14} /> New Vacancy
          </button>
        </div>
        <div className="hrms-job-list">
          {openPositions.length === 0 && (
            <div className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '20px' }}>
              No open positions.
            </div>
          )}
          {openPositions.map((job) => {
            // A saved vacancy carries its own description. The title-keyed map
            // only still covers demo rows seeded before postings were real.
            const jd = job.description ? job : (initialJobDescriptions[job.title] || job);
            const expanded = activeJd === job.title;
            const applicants = candidates.filter((c) => (c.jobId ? c.jobId === job.id : c.position === job.title));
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
                        <span className={`hrms-badge ${job.status === 'published' ? 'badge-paid' : job.status === 'closed' ? 'badge-danger' : 'badge-draft'}`}>
                          {job.status === 'published' ? 'Live on careers page' : job.status === 'closed' ? 'Closed' : 'Draft'}
                        </span>
                      </div>
                      <div className="hrms-job-meta">
                        <span><HrmsIcon name="building" size={12} /> {jd.department}</span>
                        <span><HrmsIcon name="mapPin" size={12} /> {jd.location}</span>
                        <span><HrmsIcon name="clock" size={12} /> {jd.employmentType}</span>
                        <span><HrmsIcon name="clipboard" size={12} /> {SCREENING_SET_LABELS[job.screeningSet] || 'No screening form'}</span>
                        <span><HrmsIcon name="banknote" size={12} /> {jd.salaryBand}</span>
                        <span><HrmsIcon name="calendar" size={12} /> Posted {fmtDate(jd.postedDate)}</span>
                      </div>
                      <p className="hrms-job-desc">{jd.description}</p>
                      <div className="hrms-job-stats">
                        <span><HrmsIcon name="users" size={12} /> {job.applicants || applicants.length} applicants</span>
                        <span><HrmsIcon name="user" size={12} /> Hiring: {jd.hiringManager}</span>
                        <span><HrmsIcon name="shieldCheck" size={12} /> {applicants.filter((c) => stageOf(c) === 'Joined').length}/{jd.openings} filled</span>
                      </div>
                    </div>
                    <span className="hrms-job-chevron"><HrmsIcon name={expanded ? 'chevronDown' : 'chevronRight'} size={16} /></span>
                  </div>
                </button>

                {job.id && (
                  <div className="hrms-job-actions">
                    <button type="button" className="hrms-btn-sm btn-undo"
                      onClick={() => setJobForm({
                        ...BLANK_JOB, ...job,
                        responsibilities: arrayToLines(job.responsibilities),
                        requirements: arrayToLines(job.requirements),
                        benefits: arrayToLines(job.benefits),
                      })}>
                      <HrmsIcon name="edit" size={13} /> Edit
                    </button>
                    {job.status !== 'published' && (
                      <button type="button" className="hrms-btn-sm btn-pay" onClick={() => setJobStatus(job, 'published')}>
                        <HrmsIcon name="check" size={13} /> Publish
                      </button>
                    )}
                    {job.status === 'published' && (
                      <button type="button" className="hrms-btn-sm btn-undo" onClick={() => copyApplyLink(job)}>
                        <HrmsIcon name="clipboard" size={13} /> Copy apply link
                      </button>
                    )}
                    {job.status === 'published' && (
                      <button type="button" className="hrms-btn-sm btn-print" onClick={() => setJobStatus(job, 'closed')}>
                        <HrmsIcon name="x" size={13} /> Close
                      </button>
                    )}
                  </div>
                )}

                {expanded && (
                  <div className="hrms-job-detail">
                    <div className="hrms-job-cols">
                      <div className="hrms-job-col">
                        <h4 className="hrms-job-col-title col-resp">
                          <HrmsIcon name="clipboard" size={14} /> Responsibilities
                        </h4>
                        <ul className="hrms-job-ul ul-resp">
                          {(jd.responsibilities || []).map((r) => <li key={r}>{r}</li>)}
                        </ul>
                      </div>
                      <div className="hrms-job-col">
                        <h4 className="hrms-job-col-title col-req">
                          <HrmsIcon name="shieldCheck" size={14} /> Requirements
                        </h4>
                        <ul className="hrms-job-ul ul-req">
                          {(jd.requirements || []).map((r) => <li key={r}>{r}</li>)}
                        </ul>
                      </div>
                      <div className="hrms-job-col">
                        <h4 className="hrms-job-col-title col-ben">
                          <HrmsIcon name="wallet" size={14} /> Benefits
                        </h4>
                        <ul className="hrms-job-ul ul-ben">
                          {(jd.benefits || []).map((b) => <li key={b}>{b}</li>)}
                        </ul>
                      </div>
                    </div>

                    {/* Applicant chips for this opening */}
                    <div className="hrms-job-applicants">
                      <h4>Applicants ({applicants.length})</h4>
                      <div className="hrms-job-applicant-chips">
                        {applicants.map((c) => (
                          <button type="button" key={c.id} className="hrms-applicant-chip" onClick={() => setOpenId(c.id)}>
                            <span className="hrms-applicant-avatar">
                              {c.name.split(' ').map((w) => w[0]).slice(0, 2).join('')}
                            </span>
                            {c.name}
                            <span className={`hrms-badge ${stageOf(c) === 'Rejected' ? 'badge-danger' : stageOf(c) === 'Joined' ? 'badge-paid' : 'badge-draft'}`}>
                              {stageOf(c)}
                            </span>
                          </button>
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

      {openCand && <ApplicationModal candidate={openCand} onClose={() => setOpenId(null)} onStageChange={onStageChange} />}

      {/* ── New / edit vacancy ── */}
      {jobForm && (
        <div className="hrms-modal-overlay" onClick={() => setJobForm(null)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()}>
            <h3 className="hrms-card-title">
              <HrmsIcon name="briefcase" size={16} /> {jobForm.id ? 'Edit Vacancy' : 'New Vacancy'}
            </h3>
            <form onSubmit={saveJob} className="hrms-mod-stack">
              <div className="hrms-grid-4">
                <label>Job title*
                  <input value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} />
                </label>
                <label>Department*
                  <input value={jobForm.department} onChange={(e) => setJobForm({ ...jobForm, department: e.target.value })} />
                </label>
                <label>Location
                  <input value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} />
                </label>
                <label>Employment type
                  <select value={jobForm.employmentType} onChange={(e) => setJobForm({ ...jobForm, employmentType: e.target.value })}>
                    <option>Full-Time</option><option>Part-Time</option><option>Contract</option><option>Internship</option>
                  </select>
                </label>
                <label>Screening form
                  <select value={jobForm.screeningSet} onChange={(e) => setJobForm({ ...jobForm, screeningSet: e.target.value })}>
                    <option value="">— Select —</option>
                    {Object.entries(SCREENING_SET_LABELS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
                  </select>
                </label>
                <label>Openings
                  <input type="number" min="1" value={jobForm.openings} onChange={(e) => setJobForm({ ...jobForm, openings: e.target.value })} />
                </label>
                <label>Experience
                  <input placeholder="2-4 Years" value={jobForm.experience} onChange={(e) => setJobForm({ ...jobForm, experience: e.target.value })} />
                </label>
                <label>Salary band
                  <input placeholder="₹45,000 – ₹55,000 / month" value={jobForm.salaryBand} onChange={(e) => setJobForm({ ...jobForm, salaryBand: e.target.value })} />
                </label>
                <label>Hiring manager
                  <input value={jobForm.hiringManager} onChange={(e) => setJobForm({ ...jobForm, hiringManager: e.target.value })} />
                </label>
              </div>
              <label>Summary shown on the careers page
                <textarea rows={3} value={jobForm.description} onChange={(e) => setJobForm({ ...jobForm, description: e.target.value })} />
              </label>
              <label>Responsibilities — one per line
                <textarea rows={4} value={jobForm.responsibilities} onChange={(e) => setJobForm({ ...jobForm, responsibilities: e.target.value })} />
              </label>
              <label>Requirements — one per line
                <textarea rows={4} value={jobForm.requirements} onChange={(e) => setJobForm({ ...jobForm, requirements: e.target.value })} />
              </label>
              <label>Benefits — one per line
                <textarea rows={3} value={jobForm.benefits} onChange={(e) => setJobForm({ ...jobForm, benefits: e.target.value })} />
              </label>
              <div className="hrms-job-actions">
                <button type="submit" className="hrms-btn-sm btn-pay" disabled={savingJob}>
                  {savingJob ? 'Saving…' : jobForm.id ? 'Save changes' : 'Create as draft'}
                </button>
                <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setJobForm(null)}>Cancel</button>
              </div>
              <p className="hrms-cell-muted">
                A new vacancy is saved as a draft. It appears on the careers page only after you press Publish.
              </p>
            </form>
          </div>
        </div>
      )}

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
          <button
            type="submit"
            disabled={isScheduling}
            className="hrms-btn-sm btn-pay hrms-submit-btn"
            style={{ opacity: isScheduling ? 0.7 : 1, cursor: isScheduling ? 'not-allowed' : 'pointer' }}
          >
            {isScheduling ? 'Scheduling...' : 'Schedule Interview'}
          </button>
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
          <AtsPipeline candidates={candidates} onStageChange={onStageChange} onOpen={(c) => setOpenId(c.id)} />
        </div>
      </div>
    </div>
  );
}
