import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import AtsPipeline, { STAGES, stageOf } from './AtsPipeline';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import { initialJobDescriptions } from '../../mockData';
import FormEditor from './FormEditor';
import FormTheme from './FormTheme';
import { blankSections, validateForm, liveQuestions } from './formRules';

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
function ApplicationModal({ candidate: c, form, onClose, onStageChange }) {
  // A form that owns its questions answers directly; older forms and seeded
  // demo applications still point at a shared template.
  const [tpl, setTpl] = useState(null);
  useEffect(() => {
    if (form?.sections) return undefined;
    let live = true;
    db.getScreeningSet(c.screeningSet).then((s) => live && setTpl(s)).catch(() => {});
    return () => { live = false; };
  }, [c.screeningSet, form?.sections]);
  const set = form?.sections ? form : tpl;

  // Answers and files live in their own collections (same id as the card);
  // records made before that split still carry them inline.
  const [details, setDetails] = useState(null);
  useEffect(() => {
    let live = true;
    db.getApplicationDetails(c.id).then((d) => live && setDetails(d)).catch(() => {});
    return () => { live = false; };
  }, [c.id]);
  const answers = details?.answers || c.answers || {};
  const files = details?.files || c.files || {};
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
      <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} data-testid="application-modal" style={{ maxWidth: 720, padding: 24 }}>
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

        {Object.keys(files).length > 0 && (
          <div className="hrms-job-actions">
            {Object.entries(files).map(([id, path]) => (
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
                  <tr key={q.id}><td>{q.label}{q.hidden ? ' (retired)' : ''}</td><td><strong>{showAnswer(q, answers[q.id])}</strong></td></tr>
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
// An application form = one role. It owns its questions (`sections`), so
// editing one role's form never changes another's. `screeningSet` records the
// template it started from; the public create rule checks the application
// carries the same value.
const blankJob = () => ({
  title: '', department: '', location: 'Main Campus — Hyderabad', employmentType: 'Full-Time',
  openings: 1, experience: '', salaryBand: '', hiringManager: '', priority: 'Active',
  description: '', responsibilities: '', requirements: '', benefits: '', screeningSet: '',
  sections: blankSections(), intro: [], declaration: '',
  theme: { logoUrl: '/logo.png' }, // client logo from web/public; HR can replace or remove it
});

// Templates in hrms_screening_sets (seeded from scripts/screening_sets.cjs) —
// only used to start a new form, never edited through a form.
const SCREENING_SET_LABELS = {
  trainer: 'Trainer / Faculty',
  counselor: 'Counselor',
  admin: 'Admin Executive',
  admin_counselor: 'Admin / Counselor (combined)',
};
const FORM_META_FIELDS = ['id', 'status', 'publishedAt', 'createdAt', 'updatedAt', 'applicants'];

// Self-hosted apply page — /apply/<vacancyId>, no login, embeddable in an
// iframe on the client's own website. HR pastes the link or embed code into
// the website's own admin (see HRMS_Planning/careers/EMBED_GUIDE.md);
// nothing here depends on the other developer.
const applyLinkFor = (jobId) => `${window.location.origin}/apply/${jobId}`;
const embedCodeFor = (jobId) =>
  `<iframe class="ambrits-careers-embed" src="${applyLinkFor(jobId)}" style="width:100%;border:0;min-height:600px" title="Apply"></iframe>`;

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

  // Copy a template's questions into the form being edited — used for "Start
  // from" on a new form, and when opening an older form that still only
  // references a template (it gets its own copy on save).
  const loadTemplate = async (id) => {
    if (!id) {
      setJobForm((f) => ({ ...f, screeningSet: '', formTitle: '', sections: blankSections(), intro: [], declaration: '' }));
      return;
    }
    const t = await db.getScreeningSet(id).catch(() => null);
    if (!t) { toast.error('Template Missing', `Could not load the ${id} template.`); return; }
    setJobForm((f) => ({ ...f, screeningSet: id, formTitle: t.title || '', sections: t.sections || [], intro: t.intro || [], declaration: t.declaration || '' }));
  };

  const openEditor = (job) => {
    setJobForm({
      ...blankJob(), ...job,
      responsibilities: arrayToLines(job.responsibilities),
      requirements: arrayToLines(job.requirements),
      benefits: arrayToLines(job.benefits),
      sections: job.sections || [],
    });
    if (!job.sections) loadTemplate(job.screeningSet);
  };

  const duplicateForm = async (job) => {
    const copy = { ...job, title: `${job.title} (copy)` };
    FORM_META_FIELDS.forEach((k) => delete copy[k]);
    try {
      await db.addJobPosting(copy); // lands as a draft with its own id → its own link
      toast.success('Form Duplicated', `${copy.title} saved as a draft.`);
    } catch (err) {
      toast.error('Duplicate Failed', err?.message || 'Could not copy the form');
    }
  };

  const saveJob = async (e) => {
    e.preventDefault();
    const sections = (jobForm.sections || []).map((s) => ({
      ...s,
      questions: s.questions.map((q) => (q.options ? { ...q, options: q.options.map((o) => o.trim()).filter(Boolean) } : q)),
    }));
    const problems = validateForm({ title: jobForm.title, sections });
    if (problems.length) {
      toast.warning('Form Not Ready', problems.join(' '));
      return;
    }
    const payload = {
      ...jobForm,
      sections,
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
        toast.success('Form Updated', jobForm.title);
      } else {
        await db.addJobPosting({ ...payload, postedDate: new Date().toISOString().split('T')[0] });
        toast.success('Form Created', `${jobForm.title} saved as a draft.`);
      }
      setJobForm(null);
    } catch (err) {
      console.warn('Failed to save job posting:', err);
      toast.error('Save Failed', err?.message || 'Could not save the vacancy');
    } finally {
      setSavingJob(false);
    }
  };

  const copyText = async (text, successTitle) => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(successTitle, text.length > 80 ? text.slice(0, 80) + '…' : text);
    } catch {
      toast.error('Copy Failed', text);
    }
  };
  const copyApplyLink = (job) => copyText(applyLinkFor(job.id), 'Apply Link Copied');
  const copyEmbedCode = (job) => copyText(embedCodeFor(job.id), 'Embed Code Copied');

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
            <h3 className="hrms-card-title"><HrmsIcon name="briefcase" size={16} /> Application Forms</h3>
            <p className="hrms-card-desc">One form per role. Open it, copy its link, paste the link on the Apply button of the job on the website.</p>
          </div>
          <button type="button" className="hrms-btn-sm btn-pay" onClick={() => setJobForm(blankJob())}>
            <HrmsIcon name="plus" size={14} /> New Form
          </button>
        </div>
        <div className="hrms-job-list">
          {openPositions.length === 0 && (
            <div className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '20px' }}>
              No application forms yet.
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
                          {job.status === 'published' ? 'Open — accepting' : job.status === 'closed' ? 'Closed' : 'Draft'}
                        </span>
                      </div>
                      <div className="hrms-job-meta">
                        <span><HrmsIcon name="building" size={12} /> {jd.department}</span>
                        <span><HrmsIcon name="mapPin" size={12} /> {jd.location}</span>
                        <span><HrmsIcon name="clock" size={12} /> {jd.employmentType}</span>
                        <span><HrmsIcon name="clipboard" size={12} /> {job.sections ? `${liveQuestions(job.sections).length} questions` : (SCREENING_SET_LABELS[job.screeningSet] || 'No questions yet')}</span>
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
                      onClick={() => openEditor(job)}>
                      <HrmsIcon name="edit" size={13} /> Edit
                    </button>
                    {job.status !== 'published' && (
                      <button type="button" className="hrms-btn-sm btn-pay" onClick={() => setJobStatus(job, 'published')}>
                        <HrmsIcon name="check" size={13} /> Open form
                      </button>
                    )}
                    {job.status === 'published' && (
                      <button type="button" className="hrms-btn-sm btn-undo" onClick={() => copyApplyLink(job)}>
                        <HrmsIcon name="clipboard" size={13} /> Copy form link
                      </button>
                    )}
                    {job.status === 'published' && (
                      <button type="button" className="hrms-btn-sm btn-undo" onClick={() => copyEmbedCode(job)}>
                        <HrmsIcon name="clipboard" size={13} /> Copy embed code
                      </button>
                    )}
                    {job.status === 'published' && (
                      <button type="button" className="hrms-btn-sm btn-print" onClick={() => setJobStatus(job, 'closed')}>
                        <HrmsIcon name="x" size={13} /> Close form
                      </button>
                    )}
                    <a className="hrms-btn-sm btn-undo" href={`${applyLinkFor(job.id)}?preview=1`} target="_blank" rel="noreferrer">
                      <HrmsIcon name="eye" size={13} /> Preview
                    </a>
                    <button type="button" className="hrms-btn-sm btn-undo" onClick={() => duplicateForm(job)}>
                      <HrmsIcon name="plus" size={13} /> Duplicate
                    </button>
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

      {openCand && <ApplicationModal candidate={openCand} form={openPositions.find((j) => j.id === openCand.jobId)} onClose={() => setOpenId(null)} onStageChange={onStageChange} />}

      {/* ── New / edit vacancy ── */}
      {jobForm && (
        <div className="hrms-modal-overlay" onClick={() => setJobForm(null)}>
          <div className="hrms-modal-content hrms-job-form-modal" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 780, padding: 0 }}>
            <div className="hrms-job-form-head">
              <div className="hrms-job-form-head-icon"><HrmsIcon name="briefcase" size={18} /></div>
              <div>
                <h3>{jobForm.id ? 'Edit Application Form' : 'New Application Form'}</h3>
                <p>One form per role — HR fills the details, applicants see a clean public page.</p>
              </div>
              <button type="button" className="hrms-job-form-close" aria-label="Close" onClick={() => setJobForm(null)}>
                <HrmsIcon name="x" size={16} />
              </button>
            </div>
            <form onSubmit={saveJob} className="hrms-mod-stack hrms-job-form">
              <section className="hrms-job-form-block">
                <h4 className="hrms-job-form-block-title"><HrmsIcon name="clipboard" size={14} /> Basics</h4>
                <div className="hrms-grid-4">
                  <label>Role / form title*
                    <input value={jobForm.title} onChange={(e) => setJobForm({ ...jobForm, title: e.target.value })} />
                  </label>
                  <label>Department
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
                  {!jobForm.id && (
                    <label>Start from
                      <select value={jobForm.screeningSet} onChange={(e) => loadTemplate(e.target.value)}>
                        <option value="">Blank form</option>
                        {Object.entries(SCREENING_SET_LABELS).map(([id, label]) => <option key={id} value={id}>{label} template</option>)}
                      </select>
                    </label>
                  )}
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
              </section>

              <section className="hrms-job-form-block">
                <h4 className="hrms-job-form-block-title"><HrmsIcon name="fileText" size={14} /> Description</h4>
                <label>Role summary shown at the top of the form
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
              </section>

              <section className="hrms-job-form-block">
                <h4 className="hrms-job-form-block-title"><HrmsIcon name="edit" size={14} /> Look &amp; feel</h4>
                <FormTheme theme={jobForm.theme || {}} onChange={(update) => setJobForm((f) => ({ ...f, theme: update(f.theme || {}) }))} />
              </section>

              <section className="hrms-job-form-block">
                <h4 className="hrms-job-form-block-title"><HrmsIcon name="layers" size={14} /> Questions</h4>
                <FormEditor sections={jobForm.sections || []}
                  onChange={(sections) => setJobForm((f) => ({ ...f, sections }))}
                  hasApplications={!!jobForm.id && candidates.some((c) => c.jobId === jobForm.id)} />
              </section>

              <div className="hrms-job-form-actions">
                <button type="submit" className="hrms-btn-sm btn-pay" disabled={savingJob}>
                  {savingJob ? 'Saving…' : jobForm.id ? 'Save changes' : 'Create as draft'}
                </button>
                <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setJobForm(null)}>Cancel</button>
              </div>
              <p className="hrms-cell-muted">
                A new form is saved as a draft. Its link accepts applications only after you press Open form.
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
