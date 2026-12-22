import React, { useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import RowMenu from './RowMenu';
import { stageOf } from './AtsPipeline';
import { applicantsFor, isWalkIn } from './candidateIntake';
import { fmt } from './candidateCardUtils';
import { liveQuestions } from './formRules';
import { initialJobDescriptions } from '../../mockData';

const STATUS = { published: ['Open — accepting', 'badge-paid'], closed: ['Closed', 'badge-danger'] };
const LISTS = [['responsibilities', 'Responsibilities', 'resp', 'clipboard'], ['requirements', 'Requirements', 'req', 'shieldCheck'], ['benefits', 'Benefits', 'ben', 'wallet']];

/** Hiring -> Job forms: one line per application form. Click a line for its details and applicants; everything else is in ⋯. */
export default function JobFormsTab({ jobs = [], candidates = [], templateLabels, note, onNew, onEdit, onStatus, onCopyLink, onCopyEmbed, onDuplicate, previewLink, onOpenCandidate }) {
  const [openJob, setOpenJob] = useState(null);
  const [busy, setBusy] = useState(null); // the form being saved: its buttons wait
  const run = async (job, fn) => { setBusy(job.id); try { await fn(); } finally { setBusy(null); } };

  return (
    <>
      <div className="ats-head">
        <div>
          <h2>Job forms</h2>
          <p>Copy a form link and paste it on the website&apos;s Apply button.</p>
        </div>
        <button type="button" className="hrms-btn-sm btn-pay" onClick={onNew}><HrmsIcon name="plus" size={14} /> New form</button>
      </div>
      {note || (
        <div className="hrms-job-list">
          {jobs.length === 0 && <div className="hrms-kanban-empty ats-empty">No application forms yet. Press New form to make one.</div>}
          {jobs.map((job) => {
            // A saved vacancy carries its own description. The title-keyed map only still covers demo rows seeded before postings were real.
            const jd = job.description ? job : (initialJobDescriptions[job.title] || job);
            const key = job.id || job.title;
            const expanded = openJob === key;
            const applicants = applicantsFor(candidates, job);
            const walkIns = applicants.filter(isWalkIn).length;
            const [status, badge] = STATUS[job.status] || ['Draft', 'badge-draft'];
            const live = job.status === 'published';
            const facts = [
              ['mapPin', jd.location], ['banknote', jd.salaryBand], ['user', jd.hiringManager && `Hiring: ${jd.hiringManager}`],
              ['clipboard', job.sections ? `${liveQuestions(job.sections).length} questions` : (templateLabels[job.screeningSet] || 'No questions yet')],
              ['calendar', `Posted ${fmt(jd.postedDate)}`], ['alertTriangle', jd.priority === 'High Priority' && jd.priority],
            ].filter(([, text]) => text);
            return (
              <div key={key} className={`hrms-job-item ${expanded ? 'expanded' : ''}`}>
                <div className="ats-job-row">
                  <button type="button" className="hrms-job-toggle" onClick={() => setOpenJob(expanded ? null : key)} aria-expanded={expanded}>
                    <span className="hrms-job-chevron"><HrmsIcon name={expanded ? 'chevronDown' : 'chevronRight'} size={16} /></span>
                    <span className="ats-job-name"><strong>{job.title}</strong><small>{[jd.department, jd.employmentType].filter(Boolean).join(' · ')}</small></span>
                    <span data-testid={`job-applicants-${job.id}`}>{applicants.length} applicants{walkIns ? ` (${walkIns} walk-in)` : ''}</span>
                    <span>{applicants.filter((c) => stageOf(c) === 'Joined').length}/{jd.openings || 1} filled</span>
                  </button>
                  <span className={`hrms-badge ${badge}`}>{status}</span>
                  {job.id && (
                    <>
                      {live
                        ? <button type="button" className="hrms-btn-sm ats-next" onClick={() => onCopyLink(job)}>Copy form link</button>
                        : <button type="button" className="hrms-btn-sm ats-next" disabled={busy === job.id} onClick={() => run(job, () => onStatus(job, 'published'))}>{busy === job.id ? 'Saving…' : 'Open form'}</button>}
                      <RowMenu label={job.title} disabled={busy === job.id} items={[
                        { label: 'Edit', onClick: () => onEdit(job) },
                        { label: 'Preview', href: previewLink(job) },
                        { label: 'Duplicate', onClick: () => run(job, () => onDuplicate(job)) },
                        live && { label: 'Copy embed code', onClick: () => onCopyEmbed(job) },
                        live && { label: 'Close form', danger: true, onClick: () => run(job, () => onStatus(job, 'closed')) },
                      ]} />
                    </>
                  )}
                </div>

                {expanded && (
                  <div className="hrms-job-detail">
                    <div className="hrms-job-meta">{facts.map(([icon, text]) => <span key={icon}><HrmsIcon name={icon} size={12} /> {text}</span>)}</div>
                    {jd.description && <p className="hrms-job-desc">{jd.description}</p>}
                    <div className="hrms-job-cols hrms-mt">
                      {LISTS.filter(([k]) => Array.isArray(jd[k]) && jd[k].length > 0).map(([k, title, tone, icon]) => (
                        <div key={k} className="hrms-job-col">
                          <h4 className={`hrms-job-col-title col-${tone}`}><HrmsIcon name={icon} size={14} /> {title}</h4>
                          <ul className={`hrms-job-ul ul-${tone}`}>{jd[k].map((line) => <li key={line}>{line}</li>)}</ul>
                        </div>
                      ))}
                    </div>
                    <div className="hrms-job-applicants">
                      <h4>Applicants ({applicants.length})</h4>
                      <div className="hrms-job-applicant-chips">
                        {applicants.map((c) => (
                          <button type="button" key={c.id} className="hrms-applicant-chip" onClick={() => onOpenCandidate(c.id)}>
                            <span className="hrms-applicant-avatar">{String(c.name || '?').split(' ').map((w) => w[0]).slice(0, 2).join('')}</span>
                            {c.name}
                            <span className={`hrms-badge ${stageOf(c) === 'Rejected' ? 'badge-danger' : stageOf(c) === 'Joined' ? 'badge-paid' : 'badge-draft'}`}>{stageOf(c)}</span>
                          </button>
                        ))}
                        {applicants.length === 0 && <span className="hrms-cell-muted">No applicants yet</span>}
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
