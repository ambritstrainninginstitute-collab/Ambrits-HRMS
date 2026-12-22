import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import AtsPipeline, { STAGES, CLOSED, stageOf } from './AtsPipeline';
import { isValidScore, interviewFollowUp } from './interviewSync';
import { buildOfferLetterRecord } from './offerLetterRecord';
import PipelineList from './PipelineList';
import TalentPool from './TalentPool';
import AddCandidateModal from './AddCandidateModal';
import RejectCandidateModal from './RejectCandidateModal';
import AtsStagePasswordModal from './AtsStagePasswordModal';
import AtsInterviewScheduleModal from './AtsInterviewScheduleModal';
import AtsOfferModal from './AtsOfferModal';
import InterviewFeedbackModal from './InterviewFeedbackModal';
import AtsEmailTemplatesModal from './AtsEmailTemplatesModal';
import { sendAtsCandidateEmail, resolveCandidateEmail, initAtsSettingsSync } from '../../services/AtsEmailService';
import FailedMailBar from './FailedMailBar';
import BgvPanel from './BgvPanel';
import { offerBlocked } from './bgvRules';
import { MAIL_STAGES, mailArgsFromChoice, manualMailTemplate, savedStageTerms } from './mailChoiceRules';
import { collection, addDoc, serverTimestamp, onSnapshot, query, where } from 'firebase/firestore';
import { firestore, auth as fbAuth } from '../../../../config/firebase';
import CandidateAvatar from './CandidateAvatar';
import { interviewPassed } from './CandidateCard';
import { applicantsFor, driveLinks, isWalkIn, sourceCounts, getRepeatApplicantSummary } from './candidateIntake';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import { initialJobDescriptions } from '../../mockData';
import FormEditor from './FormEditor';
import FormTheme from './FormTheme';
import { blankSections, validateForm, liveQuestions } from './formRules';
import { addType, removeType, typeChoices } from './employmentTypes';
import { linkNameFor, cleanSlug, slugProblem, DEFAULT_BANNERS, publicOrigin } from './applyChecks';
import { useHrmsConfig } from '../../config/HrmsConfig';
import { gmailCompose } from '../../services/hrMailClient';
import { HRMS_DEFAULTS } from '../../config/hrmsDefaults';
import HrActivityPanel from './HrActivityPanel';
import { logAtsActivity } from './atsActivity';

const fmtDate = (d) => {
  const v = d?.toDate ? d.toDate() : d; // Firestore Timestamp or ISO string
  return v ? new Date(v).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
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
// wa.me needs a country code and digits only; applicants from the careers site
// type a bare 10-digit Indian mobile, so prefix 91 when that is what we got.
const waLink = (phone) => {
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 10) return null;
  return `https://wa.me/${digits.length === 10 ? `91${digits}` : digits}`;
};

const contactLinkStyle = { display: 'inline-flex', alignItems: 'center', gap: 4, color: '#004AAD', textDecoration: 'none' };

const actionIconStyle = (color) => ({
  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
  width: 38, height: 38, borderRadius: 9, marginLeft: 8,
  color, background: `${color}1A`, border: `1px solid ${color}40`,
  textDecoration: 'none', verticalAlign: 'middle',
});

// Click-to-reach actions beside a contact answer. Keyed on the locked question
// ids (formRules.LOCKED), which are stable across every form, so a renamed
// label never breaks the buttons.
function ContactActions({ questionId, value }) {
  const v = String(value ?? '').trim();
  if (!v) return null;

  if (questionId === 'email') {
    return (
      <a href={gmailCompose(v)} target="_blank" rel="noopener noreferrer" style={actionIconStyle('#004AAD')} title={`Email ${v}`} aria-label={`Email ${v}`}>
        <HrmsIcon name="mail" size={22} />
      </a>
    );
  }

  if (questionId === 'whatsapp' || questionId === 'mobile') {
    const wa = waLink(v);
    return (
      <>
        <a href={`tel:${v.replace(/[^\d+]/g, '')}`} style={actionIconStyle('#475569')} title={`Call ${v}`} aria-label={`Call ${v}`}>
          <HrmsIcon name="phone" size={20} />
        </a>
        {wa && (
          <a href={wa} target="_blank" rel="noopener noreferrer"
            style={actionIconStyle('#25D366')} title={`WhatsApp ${v}`} aria-label={`WhatsApp ${v}`}>
            <HrmsIcon name="whatsapp" size={24} />
          </a>
        )}
      </>
    );
  }

  return null;
}

// 1-5 star rating survives rejection — see Talent Pool tab. Saved as one
// explicit action (not per-click) so deciding between 3 and 5 stars doesn't
// spam Firestore writes.
function RatingControl({ candidate: c, onRatingChange }) {
  const [rating, setRating] = useState(c.rating || 0);
  const [note, setNote] = useState(c.ratingNote || '');
  useEffect(() => { setRating(c.rating || 0); setNote(c.ratingNote || ''); }, [c.id]);
  const dirty = rating !== (c.rating || 0) || note !== (c.ratingNote || '');

  return (
    <div className="hrms-mt" style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
      <span style={{ fontSize: 13, fontWeight: 600, color: '#475569' }}>Rating:</span>
      <div>
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => setRating(n === rating ? 0 : n)}
            title={`${n} star${n > 1 ? 's' : ''}`}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 20, color: n <= rating ? '#F59E0B' : '#CBD5E1', padding: '0 2px' }}
          >★</button>
        ))}
      </div>
      <input
        type="text"
        placeholder="Note — e.g. Excellent, but wants ₹5k more"
        value={note}
        onChange={(e) => setNote(e.target.value)}
        style={{ flex: 1, minWidth: 200, padding: '6px 10px', border: '1px solid #E2E8F0', borderRadius: 8, fontSize: 13 }}
      />
      {dirty && (
        <button type="button" className="hrms-btn-sm btn-pay" onClick={() => onRatingChange(c.id, rating, note)}>
          Save Rating
        </button>
      )}
    </div>
  );
}

function ApplicationModal({ candidate: c, allCandidates = [], form, onClose, onStageChange, onRatingChange, onDelete, onEditRejection }) {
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
  const [editingEmail, setEditingEmail] = useState(false);
  const [emailVal, setEmailVal] = useState(c.email || '');
  const [savingEmail, setSavingEmail] = useState(false);
  const [sendingStageMail, setSendingStageMail] = useState(false);

  const handleSaveEmail = async () => {
    const clean = emailVal.trim().toLowerCase();
    if (clean && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean)) {
      toast.error('Invalid Email', 'Please enter a valid email address.');
      return;
    }
    setSavingEmail(true);
    try {
      await db.updateCandidate(c.id, { email: clean });
      c.email = clean;
      setEditingEmail(false);
      toast.success('Email Saved', `Updated candidate email to ${clean || 'none'}`);
    } catch (err) {
      toast.error('Update Failed', err?.message || 'Could not update email');
    } finally {
      setSavingEmail(false);
    }
  };

  const handleSendCurrentStageEmail = async () => {
    const targetEmail = c.email || emailVal.trim();
    if (!targetEmail) {
      toast.error('No Email Address', 'Please add and save an email for this candidate first.');
      return;
    }
    const currentStage = stageOf(c);
    const tplKey = manualMailTemplate(currentStage, isWalkIn(c));
    if (!window.confirm(`Send "${currentStage}" email to ${c.name} (${targetEmail})?`)) return;
    setSendingStageMail(true);
    try {
      const res = await sendAtsCandidateEmail({ candidate: { ...c, email: targetEmail }, stageKey: tplKey, extraData: savedStageTerms(c) });
      if (res?.sent) {
        toast.success('Email Sent', `Stage notification sent to ${targetEmail}`);
      } else if (res?.skipped) {
        toast.info('Email Skipped', res?.reason);
      } else {
        toast.error('Email Failed', res?.error || res?.reason || 'Could not dispatch email');
      }
    } catch (err) {
      toast.error('Email Error', err.message);
    } finally {
      setSendingStageMail(false);
    }
  };
  useEffect(() => {
    let live = true;
    db.getApplicationDetails(c.id).then((d) => live && setDetails(d)).catch(() => {});
    return () => { live = false; };
  }, [c.id]);
  const answers = details?.answers || c.answers || {};
  const files = details?.files || c.files || {};
  const known = new Set((set?.sections || []).flatMap((s) => s.questions.map((q) => q.id)));
  const extra = Object.keys(answers).filter((k) => !known.has(k));
  // Admin button text: the form's question ("Add the updated CV") reads like an instruction, so name the file instead.
  const labelOf = (id) => {
    const q = set?.sections?.flatMap((s) => s.questions).find((x) => x.id === id)?.label || id;
    if (/\b(cv|resume|résumé)\b/i.test(q)) return 'View CV';
    if (/photo|picture|image/i.test(q)) return 'View photo';
    if (/certificate/i.test(q)) return 'View certificate';
    return `View ${q}`;
  };

  const openFile = async (path) => {
    try {
      window.open(await db.getCareersFileUrl(path), '_blank', 'noopener');
    } catch (err) {
      toast.error('Cannot Open File', err?.message || 'File not found');
    }
  };

  return (
    <div className="hrms-modal-overlay" onClick={onClose}>
      <div className="hrms-modal-content hrms-cand-modal" onClick={(e) => e.stopPropagation()} data-testid="application-modal" style={{ maxWidth: 720, padding: 24, overflow: 'hidden auto' }}>
        <div className="hrms-card-head-row">
          <div className="hrms-cand-head">
            {/* The candidate's face (the client hires partly on appearance); click it for the full photo. */}
            <CandidateAvatar candidate={c} size={72} />
            <div>
            <h3 className="hrms-card-title"><HrmsIcon name="user" size={16} /> {c.name}</h3>
            <p className="hrms-card-desc">
              {c.position} · {c.source || '—'} · {isWalkIn(c) ? 'Walked in' : 'Applied'} {fmtDate(c.submittedAt || c.createdAt)}
            </p>
            <p className="hrms-card-desc" style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
              {editingEmail ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <input
                    type="email"
                    value={emailVal}
                    onChange={(e) => setEmailVal(e.target.value)}
                    placeholder="Enter Gmail / email"
                    style={{ padding: '3px 8px', fontSize: 12, borderRadius: 6, border: '1px solid #CBD5E1', minWidth: 200 }}
                  />
                  <button
                    type="button"
                    className="hrms-btn-sm btn-pay"
                    style={{ padding: '3px 8px', fontSize: 11 }}
                    disabled={savingEmail}
                    onClick={handleSaveEmail}
                  >
                    {savingEmail ? 'Saving…' : 'Save'}
                  </button>
                  <button
                    type="button"
                    className="hrms-btn-sm btn-undo"
                    style={{ padding: '3px 8px', fontSize: 11 }}
                    onClick={() => { setEditingEmail(false); setEmailVal(c.email || ''); }}
                  >
                    Cancel
                  </button>
                </span>
              ) : (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  {c.email ? (
                    <a href={gmailCompose(c.email)} target="_blank" rel="noopener noreferrer" style={contactLinkStyle} title={`Email ${c.email}`}>
                      <HrmsIcon name="mail" size={14} /> {c.email}
                    </a>
                  ) : (
                    <span style={{ fontSize: 12, color: '#94A3B8', fontStyle: 'italic' }}>No email added</span>
                  )}
                  <button
                    type="button"
                    className="hrms-btn-sm btn-undo"
                    style={{ padding: '2px 6px', fontSize: 11, borderRadius: 4 }}
                    title="Add or change candidate email"
                    onClick={() => setEditingEmail(true)}
                  >
                    {c.email ? 'Edit' : '+ Add Email'}
                  </button>
                  {c.email && (
                    <button
                      type="button"
                      className="hrms-btn-sm btn-undo"
                      style={{ padding: '2px 8px', fontSize: 11, borderColor: '#6366F1', color: '#4F46E5', background: '#EEF2FF', borderRadius: 4 }}
                      disabled={sendingStageMail}
                      title={`Send email for current stage: ${stageOf(c)}`}
                      onClick={handleSendCurrentStageEmail}
                    >
                      {sendingStageMail ? 'Sending…' : '✉️ Send Stage Email'}
                    </button>
                  )}
                </span>
              )}
              <span className="hrms-cand-dot" style={{ color: '#CBD5E1' }}>·</span>
              {c.phone ? (
                <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                  <a href={`tel:${String(c.phone).replace(/\s/g, '')}`} style={contactLinkStyle} title={`Call ${c.phone}`}>
                    <HrmsIcon name="phone" size={14} /> {c.phone}
                  </a>
                  {waLink(c.phone) && (
                    <a href={waLink(c.phone)} target="_blank" rel="noopener noreferrer"
                      style={{ ...contactLinkStyle, color: '#25D366' }} title={`WhatsApp ${c.phone}`}>
                      <HrmsIcon name="whatsapp" size={15} />
                    </a>
                  )}
                </span>
              ) : '—'}
            </p>
            </div>
          </div>
          <label>Stage
            <select className="hrms-stage-select" value={stageOf(c)} data-testid="stage-select"
              onChange={(e) => onStageChange(c.id, e.target.value)}>
              {[...STAGES.map((s) => s.key), ...CLOSED].map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </label>
          {onDelete && (
            <button type="button" className="hrms-btn-sm" data-testid="delete-candidate" title="Remove this application and its files for good"
              style={{ alignSelf: 'flex-end', color: '#b91c1c', border: '1px solid #b91c1c', background: '#fff' }}
              onClick={async () => {
                if (!window.confirm(`Delete ${c.name} permanently?\n\nTheir application, answers and uploaded files are removed from the system. This cannot be undone.`)) return;
                if (await onDelete(c.id)) onClose();
              }}>
              Delete permanently
            </button>
          )}
        </div>

        {/* Repeat Applicant History Banner */}
        {(() => {
          const repeatSummary = getRepeatApplicantSummary(c, allCandidates);
          if (!repeatSummary) return null;
          return (
            <div
              style={{
                background: '#FEF3C7',
                border: '1px solid #FCD34D',
                borderLeft: '4px solid #D97706',
                borderRadius: 8,
                padding: '12px 14px',
                margin: '12px 0',
                color: '#92400E',
              }}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, fontSize: 13, marginBottom: 4 }}>
                <HrmsIcon name="alertTriangle" size={15} /> Repeat Applicant Detected ({repeatSummary.totalApplications} Applications on File)
              </div>
              <div style={{ fontSize: 12.5, lineHeight: 1.5 }}>
                {repeatSummary.fullNotice}
              </div>
              <ul style={{ margin: '6px 0 0', paddingLeft: 18, fontSize: 12 }}>
                {repeatSummary.history.map((prev) => (
                  <li key={prev.id}>
                    <strong>{prev.position || 'Unknown Role'}</strong> applied on {fmtDate(prev.submittedAt || prev.createdAt || prev.walkInDate)} · Status: <strong>{prev.status || prev.stage || 'Applied'}</strong>
                    {prev.rejectionReason ? ` · Rejection Reason: "${prev.rejectionReason}"` : ''}
                  </li>
                ))}
              </ul>
            </div>
          );
        })()}

        {/* Rejection Assessment Callout */}
        {(stageOf(c) === 'Rejected' || c.rejectionReason) && (
          <div
            style={{
              background: '#FEF2F2',
              border: '1px solid #FECACA',
              borderLeft: '4px solid #DC2626',
              borderRadius: 8,
              padding: '12px 14px',
              margin: '12px 0',
              display: 'flex',
              flexDirection: 'column',
              gap: 4,
              wordBreak: 'break-word',
              whiteSpace: 'pre-wrap',
            }}
          >
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 6 }}>
              <span style={{ fontWeight: 700, fontSize: 12.5, color: '#991B1B', display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <HrmsIcon name="alertCircle" size={14} /> Reason for Rejection
              </span>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
                {c.rejectedAt && (
                  <span style={{ fontSize: 11, color: '#94A3B8' }}>
                    Recorded {fmtDate(c.rejectedAt)}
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
                      fontSize: 11.5,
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
              {c.rejectionReason || 'No specific rejection reason recorded.'}
            </div>
          </div>
        )}

        <RatingControl candidate={c} onRatingChange={onRatingChange} />

        {Object.keys(files).length > 0 && (
          <div className="hrms-job-actions">
            {Object.entries(files).map(([id, path]) => (
              <button key={id} type="button" className="hrms-btn-sm btn-print" onClick={() => openFile(path)}>
                <HrmsIcon name="fileText" size={13} /> {labelOf(id)}
              </button>
            ))}
          </div>
        )}

        {(c.bgvStatus || ['Shortlisted', 'Interview', 'Selected'].includes(stageOf(c))) && <BgvPanel candidate={c} />}

        {/* Applicants imported from the old Google Form: their photo, CV and certificates are private Drive links. */}
        {driveLinks(c).length > 0 && (
          <div className="hrms-job-actions" data-testid="drive-links">
            {driveLinks(c).map((l) => (
              <a key={l.url} className="hrms-btn-sm btn-print" href={l.url} target="_blank" rel="noopener noreferrer">
                <HrmsIcon name="fileText" size={13} /> {l.label}
              </a>
            ))}
            <span className="hrms-cell-muted" style={{ fontSize: 12 }}>Opens in Google Drive. Sign in with the Ambrits Google account.</span>
          </div>
        )}

        {/* A walk-in has no form answers; what HR typed in at the desk is shown instead. */}
        {isWalkIn(c) && (
          <div className="hrms-mt" data-testid="walkin-details">
            <h4>Walk-in details</h4>
            <table className="hrms-table"><tbody>
              <tr><td>Walked in</td><td><strong>{c.walkInDate ? fmtDate(`${c.walkInDate}T12:00:00`) : fmtDate(c.submittedAt || c.createdAt)}</strong></td></tr>
              {c.experienceYears != null && <tr><td>Experience</td><td><strong>{c.experienceYears} years</strong></td></tr>}
              {c.expectedSalary > 0 && <tr><td>Expected salary</td><td><strong>₹{Number(c.expectedSalary).toLocaleString('en-IN')} / month</strong></td></tr>}
              {c.notes && <tr><td>Notes</td><td><strong>{c.notes}</strong></td></tr>}
              {c.addedBy && <tr><td>Added by</td><td><strong>{c.addedBy}</strong></td></tr>}
            </tbody></table>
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
                  <tr key={q.id}>
                    <td>{q.label}{q.hidden ? ' (retired)' : ''}</td>
                    <td>
                      <strong>{showAnswer(q, answers[q.id])}</strong>
                      <ContactActions questionId={q.id} value={answers[q.id]} />
                    </td>
                  </tr>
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
        {!Object.keys(answers).length && !isWalkIn(c) && <p className="hrms-cell-muted">No screening answers on this record.</p>}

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
const FORM_META_FIELDS = ['id', 'slug', 'status', 'publishedAt', 'createdAt', 'updatedAt', 'applicants'];

// Self-hosted apply page — /apply/<vacancyId>, no login, embeddable in an
// iframe on the client's own website. HR pastes the link or embed code into
// the website's own admin (see docs/planning/careers/EMBED_GUIDE.md);
// nothing here depends on the other developer.
// Links HR copies for the public use the company address and the short name when the form has one
// (https://hrms.ambrits.com/apply/trainer). On a developer machine the local address is kept.
const applyLinkFor = (job) => `${publicOrigin()}/apply/${linkNameFor(job)}`;
const embedCodeFor = (job) =>
  `<iframe class="ambrits-careers-embed" src="${applyLinkFor(job)}" style="width:100%;border:0;min-height:600px" title="Apply"></iframe>`;

// The form keeps the three list fields as textareas, one item per line —
// the careers site wants arrays, so split on save and join when editing.
const linesToArray = (s) => String(s || '').split('\n').map(x => x.trim()).filter(Boolean);
const arrayToLines = (a) => (Array.isArray(a) ? a.join('\n') : (a || ''));

export default function RecruitmentModule({ candidates = [], openPositions = [], onStageChange, onRatingChange, onAddCandidate, onDeleteCandidate, canHire = true, canSetSharedSettings = true, isSuperAdmin = false }) {
  const [activeJd, setActiveJd] = useState(null);
  const [openId, setOpenId] = useState(null); // application modal, read live from candidates
  useEffect(() => { if (openId && !isSuperAdmin) logAtsActivity('view', candidates.find((c) => c.id === openId) || { id: openId }); }, [openId]); // eslint-disable-line react-hooks/exhaustive-deps
  const [poolPreset, setPoolPreset] = useState(''); // '' | 'Prospective': the Past Candidates list opens pre-filtered
  const [pipelineView, setPipelineView] = useState('pipeline'); // 'pipeline' | 'talentPool' (the Past Candidates tab)
  const [addMode, setAddMode] = useState(null); // null | 'pipeline' | 'past': the walk-in popup, opened from either tab
  const [source, setSource] = useState(''); // '' | 'online' | 'walkin': narrows the board and Past Candidates
  const openCand = candidates.find((c) => c.id === openId);
  // Candidates whose BGV documents are waiting for HR (the candidate's submit can't touch their card, so watch the cases).
  const [bgvSubmitted, setBgvSubmitted] = useState(() => new Set());
  useEffect(() => onSnapshot(query(collection(firestore, 'hrms_bgv'), where('status', '==', 'submitted')),
    (snap) => setBgvSubmitted(new Set(snap.docs.map((d) => d.data().candidateId))), () => {}), []);
  const counts = useMemo(() => sourceCounts(candidates), [candidates]);
  const shown = useMemo(() => (source ? candidates.filter((c) => isWalkIn(c) === (source === 'walkin')) : candidates), [candidates, source]);
  // Hundreds of applicants a day: HR must be able to find one person on the board.
  const [boardQ, setBoardQ] = useState('');
  const boardShown = useMemo(() => {
    const k = boardQ.trim().toLowerCase();
    return k ? shown.filter((c) => [c.name, c.phone, c.email, c.position].some((s) => String(s || '').toLowerCase().includes(k))) : shown;
  }, [shown, boardQ]);

  const [rejectCandidate, setRejectCandidate] = useState(null);
  const [failedMails, setFailedMails] = useState({}); // key -> { candidate, stageKey, extraData }; cleared on success
  const noteMail = (args, res) => {
    const key = args.candidate.id + ':' + args.stageKey;
    const ok = res && (res.sent || res.skipped);
    setFailedMails((p) => { const n = { ...p }; if (ok) delete n[key]; else n[key] = args; return n; });
  };
  const resendMail = async (key) => {
    const args = failedMails[key];
    if (!args) return;
    let res;
    try { res = await sendAtsCandidateEmail(args); } catch (err) { res = { sent: false, error: err?.message }; }
    noteMail(args, res);
    if (res?.sent || res?.skipped) toast.success('Email Sent', 'Email sent to ' + (res.recipient || args.candidate.name));
    else toast.error('Email Failed', res?.error || res?.reason || 'Could not send');
  };
  useEffect(() => { initAtsSettingsSync(); }, []); // the import-time sync ran before sign-in and was refused
  const [pendingStageMove, setPendingStageMove] = useState(null); // { candidate, currentStage, targetStage, extraData }
  const [interviewCandidate, setInterviewCandidate] = useState(null); // { candidate, extraData }
  const [offerCandidate, setOfferCandidate] = useState(null); // { candidate, extraData }
  const [showTemplatesModal, setShowTemplatesModal] = useState(false);

  const { config, save: saveConfig } = useHrmsConfig();
  const handleRequestStageChange = (candId, newStage, extraData) => {
    const target = candidates.find((c) => c.id === candId);
    if (!target) { // writing an unknown id would create a nameless candidate
      toast.error('Candidate not found', 'Reload the page and try again.');
      return;
    }

    // Joined creates the employee and onboarding record (and moving back withdraws them): admin only, the rules refuse it for a hiring-only login.
    if (!canHire && (newStage === 'Joined' || stageOf(target) === 'Joined')) {
      toast.info('Admin only', 'Marking someone Joined creates their employee record: it needs the Employees or Onboarding section.');
      return;
    }

    if (newStage === 'Rejected') {
      setRejectCandidate(target);
      return;
    }

    const curStage = stageOf(target);
    if (curStage === newStage) return;

    // No offer before background verification passes (Settings -> Require Background Verification). The rules enforce it too.
    const idx = (k) => STAGES.findIndex((st) => st.key === k);
    if (offerBlocked({ required: config.lifecycleRules?.bgvRequired ?? true, fromIdx: idx(curStage), toIdx: idx(newStage), offerIdx: idx('Offer'), bgvStatus: target.bgvStatus })) {
      toast.error('Background verification first', target.bgvStatus
        ? `${target.name}'s BGV is "${target.bgvStatus}". Open the candidate and pass BGV before the offer.`
        : `Open ${target.name} and click "Request BGV documents". The offer unlocks once BGV passes.`);
      return;
    }

    // Prompt for password verification to prevent accidental stage movements
    setPendingStageMove({
      candidate: target,
      currentStage: curStage,
      targetStage: newStage,
      extraData,
    });
  };

  const handlePasswordVerified = async (mail) => {
    if (!pendingStageMove) return;
    const { candidate, targetStage, extraData } = pendingStageMove;
    setPendingStageMove(null);

    // If target is Interview, open the interview schedule popup
    if (targetStage === 'Interview') {
      const { prefill, ...rest } = extraData || {}; // the form's values are for the popup, never saved on the candidate
      setInterviewCandidate({ candidate, extraData: rest, mail, prefill });
      return;
    }

    // If target is Offer, open the offer details popup
    if (targetStage === 'Offer') {
      setOfferCandidate({ candidate, extraData, mail });
      return;
    }

    // Plain-mail stages (Applied, Screening, Shortlisted, Selected): move first, then mail only if HR ticked it in the popup.
    // A refused write must not leave a mail behind: the handler reports false after rolling the screen back.
    if ((await onStageChange?.(candidate.id, targetStage, extraData)) === false) return;
    if (!MAIL_STAGES.includes(targetStage)) {
      toast.success('Stage Updated', `Moved ${candidate.name} to ${targetStage}`);
      return;
    }
    if (!mail?.send) {
      toast.success('Stage Updated', `Moved ${candidate.name} to ${targetStage} (no email sent)`);
      return;
    }
    const mailArgs = { candidate, stageKey: targetStage.toLowerCase(), extraData, ...mailArgsFromChoice(mail) };
    try {
      const mailRes = await sendAtsCandidateEmail(mailArgs);
      noteMail(mailArgs, mailRes);
      const targetEmail = mailRes.recipient || resolveCandidateEmail(candidate);
      if (mailRes.duplicate) toast.info(`Moved to ${targetStage}`, `${candidate.name} moved. The same email already went to ${targetEmail} this session, so it was not sent again.`);
      else if (mailRes.sent) toast.success(`Moved to ${targetStage}`, `${candidate.name} moved and emailed at ${targetEmail}`);
      else if (mailRes.skipped) toast.info(`Moved to ${targetStage}`, `${candidate.name} moved (${mailRes.reason})`);
      else toast.error(`${targetStage} (Email Failed)`, `Moved ${candidate.name}, but the mail could not be sent: ${mailRes.error || mailRes.reason}`);
    } catch (err) {
      console.warn(`${targetStage} email failed:`, err);
      noteMail(mailArgs, null);
      toast.error(`${targetStage} (Email Failed)`, `Moved ${candidate.name}, but the email failed: ${err.message}`);
    }
  };

  const handleScheduleInterviewConfirm = async (interviewData) => {
    if (!interviewCandidate) return;
    const { candidate, extraData, mail } = interviewCandidate;
    setInterviewCandidate(null);

    const newInt = {
      candidateId: candidate.id,
      candidateName: candidate.name,
      position: candidate.position || '—',
      round: interviewData.interviewRound || 'Round 1 — Teaching Demo',
      date: interviewData.interviewDate,
      time: interviewData.interviewTime,
      mode: interviewData.interviewMode || 'On-site',
      interviewer: interviewData.interviewer || 'Rashad Ahmed (Owner & Director)',
      notes: interviewData.interviewNotes || '',
      status: 'Scheduled',
      feedback: null,
      score: null,
    };

    try {
      const created = await db.addInterview(newInt);
      setInterviews((prev) => [created, ...prev]);
    } catch (err) {
      console.warn('Failed to persist interview in DB:', err);
      toast.error('Interview not saved', err?.message || 'Could not save the interview. Nothing was changed; try again.');
      return;
    }

    const candidatePatch = {
      ...extraData,
      ...interviewData,
      ...(interviewData.recipientEmail ? { email: interviewData.recipientEmail } : {}),
    };

    if ((await onStageChange?.(candidate.id, 'Interview', candidatePatch)) === false) return;

    if (interviewData.sendEmail) {
      try {
        const mailArgs = { candidate: { ...candidate, ...(interviewData.recipientEmail ? { email: interviewData.recipientEmail } : {}) }, stageKey: 'interview', extraData: interviewData, ...mailArgsFromChoice(mail) };
        const mailRes = await sendAtsCandidateEmail(mailArgs);
        noteMail(mailArgs, mailRes);
        const targetEmail = mailRes.recipient || interviewData.recipientEmail || candidate.email;
        if (mailRes.sent) {
          toast.success('Interview Scheduled', `Moved ${candidate.name} to Interview and sent invitation to ${targetEmail}`);
        } else if (mailRes.skipped) {
          toast.warning('Interview Scheduled (Email Skipped)', `Moved ${candidate.name} to Interview (${mailRes.reason})`);
        } else {
          toast.error('Interview Scheduled (Email Failed)', `Moved ${candidate.name} to Interview, but mail could not be sent: ${mailRes.error || mailRes.reason}`);
        }
      } catch (err) {
        console.warn('Interview email failed:', err);
        noteMail({ candidate, stageKey: 'interview', extraData: interviewData }, null);
        toast.error('Interview Scheduled (Email Failed)', `Moved ${candidate.name} to Interview, but email error occurred: ${err.message}`);
      }
    } else {
      toast.info('Interview Scheduled', `Moved ${candidate.name} to Interview (email notification disabled)`);
    }
  };

  const handleOfferConfirm = async (offerData) => {
    if (!offerCandidate) return;
    const { candidate, extraData, mail } = offerCandidate;
    setOfferCandidate(null);

    const candidatePatch = {
      ...extraData,
      ...offerData,
      ...(offerData.recipientEmail ? { email: offerData.recipientEmail } : {}),
    };

    if ((await onStageChange?.(candidate.id, 'Offer', candidatePatch)) === false) return;

    // Email first, so the letter record below carries the true status (see offerLetterRecord.js).
    const by = fbAuth.currentUser?.email || 'HR Operations';
    let mailRes = null;
    let mailArgs = null;
    if (offerData.sendEmail) {
      try {
        mailArgs = { candidate: { ...candidate, ...(offerData.recipientEmail ? { email: offerData.recipientEmail } : {}) }, stageKey: 'offer', extraData: offerData, ...mailArgsFromChoice(mail) };
        mailRes = await sendAtsCandidateEmail(mailArgs);
      } catch (err) {
        console.warn('Offer email failed:', err);
        mailRes = { sent: false, error: err?.message };
      }
      if (mailArgs) noteMail(mailArgs, mailRes);
    }

    // Keep a copy in hrms_letters so the offer shows in the HR Letters gallery. A failure here must not hide the offer
    // that was already extended, but HR is told, because the gallery will be missing it.
    try {
      await addDoc(collection(firestore, 'hrms_letters'), { ...buildOfferLetterRecord({ candidate, offerData, mailRes, by }), createdAt: serverTimestamp() });
    } catch (err) {
      console.warn('[RecruitmentModule] Offer letter record not saved:', err?.message || err);
      toast.warning('Letter Not Filed', 'The offer went through, but its copy could not be saved to HR Letters.');
    }

    if (!offerData.sendEmail) {
      toast.info('Offer Extended', `Moved ${candidate.name} to Offer (email notification disabled)`);
    } else if (mailRes?.sent) {
      toast.success('Offer Extended', `Moved ${candidate.name} to Offer and dispatched email to ${mailRes.recipient || offerData.recipientEmail || candidate.email}`);
    } else if (mailRes?.skipped) {
      toast.warning('Offer Extended (Email Skipped)', `Moved ${candidate.name} to Offer (${mailRes.reason})`);
    } else {
      toast.error('Offer Extended (Email Failed)', `Moved ${candidate.name} to Offer, but mail could not be sent: ${mailRes?.error || mailRes?.reason || 'unknown error'}`);
    }
  };

  const handleConfirmRejection = async (reason, mail, prospective = false) => {
    if (!rejectCandidate) return;
    const rejected = rejectCandidate;
    // Editing the reason only: keep the candidate's stage (and original rejectedAt).
    if (rejectCandidate.editOnly) {
      onStageChange?.(rejectCandidate.id, stageOf(rejectCandidate), { rejectionReason: reason });
      setRejectCandidate(null);
      return;
    }
    setRejectCandidate(null);
    const saved = await onStageChange?.(rejected.id, 'Rejected', {
      rejectionReason: reason,
      rejectedAt: new Date().toISOString(),
      ...(prospective ? { prospective: true } : {}), // same write as the rejection
    });
    if (saved === false || !mail?.send) return; // refused write: the candidate is not rejected, so no mail
    // The mail gets the candidate and HR's chosen wording only. The internal reason is not passed anywhere near it.
    const mailArgs = { candidate: rejected, stageKey: 'rejected', ...mailArgsFromChoice(mail) };
    try {
      const mailRes = await sendAtsCandidateEmail(mailArgs);
      noteMail(mailArgs, mailRes);
      if (mailRes?.duplicate) toast.info('Rejection email not repeated', `${rejected.name} already got this email this session.`);
      else if (mailRes?.sent) toast.success('Rejection email sent', `${rejected.name} was informed at ${mailRes.recipient}`);
      else toast.error('Rejection Email Failed', `${rejected.name} is rejected, but the mail could not be sent: ${mailRes?.error || mailRes?.reason || 'unknown error'}`);
    } catch (err) {
      noteMail(mailArgs, null);
      toast.error('Rejection Email Failed', `${rejected.name} is rejected, but the email failed: ${err.message}`);
    }
  };

  // Walk-ins land in the same list as the form applicants, so every count and stage move below treats them alike.
  const saveWalkIn = async (payload) => {
    const created = await onAddCandidate(payload);
    const target = created || payload;
    if (payload.sendEmail && payload.email) {
      try {
        // Always the walk-in acknowledgment: a stage template (e.g. offer) needs data a walk-in does not have.
        const mailArgs = { candidate: target, stageKey: 'walkin' };
        const mailRes = await sendAtsCandidateEmail(mailArgs);
        noteMail(mailArgs, mailRes);
        if (mailRes?.sent) {
          toast.success('Candidate Added & Email Sent', `Added ${payload.name} and sent email to ${payload.email}`);
        } else if (mailRes?.skipped) {
          toast.info('Candidate Added', `Added ${payload.name} (${mailRes.reason})`);
        } else {
          toast.error('Email Failed', `Added ${payload.name}, but email failed: ${mailRes?.error || mailRes?.reason}`);
        }
      } catch (err) {
        console.warn('Walk-in email failed:', err);
        toast.error('Email Failed', `Added ${payload.name}, but email failed: ${err.message}`);
      }
    } else {
      toast.success('Candidate Added', `${payload.name} is ${CLOSED.includes(payload.status) ? 'in Past Candidates' : 'on the board'} as ${payload.status}`);
    }
  };
  const [jobForm, setJobForm] = useState(null); // null = closed, else the draft being edited
  const [savingJob, setSavingJob] = useState(false);
  const types = Array.isArray(config.employmentTypes) ? config.employmentTypes : HRMS_DEFAULTS.employmentTypes;
  const [newType, setNewType] = useState('');
  const addNewType = () => {
    const { list, value } = addType(types, newType);
    if (!value) return;
    if (list !== types) saveConfig({ employmentTypes: list });
    setJobForm((f) => ({ ...f, employmentType: value }));
    setNewType('');
  };
  const [interviews, setInterviews] = useState([]);
  const [isScheduling, setIsScheduling] = useState(false);
  const [feedbackModalInterview, setFeedbackModalInterview] = useState(null);
  const [interviewTab, setInterviewTab] = useState('scheduled'); // 'scheduled' | 'completed' | 'all'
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

  // The interview records go with the candidate (db.deleteCandidate): the table must not keep a row that no longer exists.
  const deleteCandidate = async (id) => {
    const ok = await onDeleteCandidate(id);
    if (ok) setInterviews((prev) => prev.filter((i) => i.candidateId !== id));
    return ok;
  };

  const scheduled = useMemo(() => {
    const pending = interviews.filter((i) => i.status === 'Scheduled');
    if (!scheduleForm.candidateId || !scheduleForm.date) return pending;
    const cand = candidates.find((c) => c.id === scheduleForm.candidateId);
    // Guard against duplicate ghost row if already in scheduled list
    const alreadyScheduled = pending.some(
      (i) => i.candidateId === scheduleForm.candidateId && i.round === scheduleForm.round
    );
    if (alreadyScheduled) return pending;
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
        interviewer: scheduleForm.interviewer || 'AL Hannan & Faculty Panel',
        status: 'Scheduled',
        feedback: null,
        score: null,
      },
    ];
  }, [interviews, scheduleForm, candidates]);

  const completedInterviews = useMemo(() => {
    return interviews.filter((i) => i.status === 'Completed');
  }, [interviews]);

  const displayedInterviews = useMemo(() => {
    if (interviewTab === 'completed') return completedInterviews;
    if (interviewTab === 'all') {
      return [...interviews].sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    }
    return scheduled;
  }, [interviewTab, scheduled, completedInterviews, interviews]);

  const addInterview = async (e) => {
    e.preventDefault();
    if (!scheduleForm.candidateId || !scheduleForm.date) {
      toast.warning('Candidate & Date Required', 'Please select a candidate and interview date.');
      return;
    }
    const cand = candidates.find((c) => c.id === scheduleForm.candidateId);
    const stageIdx = cand ? STAGES.findIndex((s) => s.key === stageOf(cand)) : -1;
    if (cand && stageIdx < 0) { // Rejected / past: it used to bring them back silently
      toast.warning('Candidate is closed', `Reopen ${cand.name} from Past Candidates before scheduling an interview.`);
      return;
    }
    if (cand && stageIdx < 3) { // not at Interview yet: password + tick box, then the interview popup saves the round and sends the invite
      handleRequestStageChange(cand.id, 'Interview', { prefill: { date: scheduleForm.date, interviewer: scheduleForm.interviewer } });
      setScheduleForm({ ...scheduleForm, candidateId: '', date: '' });
      return;
    }
    const newInt = {
      candidateId: scheduleForm.candidateId,
      candidateName: cand ? cand.name : scheduleForm.candidateId,
      position: cand ? cand.position : '—',
      round: scheduleForm.round,
      date: scheduleForm.date,
      time: scheduleForm.time,
      mode: scheduleForm.mode,
      interviewer: scheduleForm.interviewer || 'AL Hannan & Faculty Panel',
      status: 'Scheduled',
      feedback: null,
      score: null,
    };

    setIsScheduling(true);
    try {
      const created = await db.addInterview(newInt);
      setInterviews((prev) => [created, ...prev]);
      setScheduleForm({ ...scheduleForm, candidateId: '', date: '' });
      toast.success('Interview Scheduled', `Round set for ${newInt.candidateName}`);
    } catch (err) {
      console.warn('Failed to schedule interview:', err);
      toast.error('Scheduling Failed', err?.message || 'Could not save interview to database');
    } finally {
      setIsScheduling(false);
    }
  };

  // The evaluation modal awaits this and stays open showing the error if it throws, so HR can retry: save FIRST, and only
  // then touch the screen state, the candidate's rating and the pipeline. (It used to update the screen before saving and
  // swallow failures, so a refused write still looked saved and still moved the candidate.)
  const handleFeedbackConfirm = async ({ id, candidateId, candidateName, score, outcome, interviewer, feedback, advanceStage }) => {
    if (!id || id === 'INT-NEW') throw new Error('Schedule this interview first, then record its result.');
    if (!isValidScore(score)) throw new Error('Score must be a whole number from 1 to 10.');
    const patch = { status: 'Completed', score, outcome, interviewer, feedback, completedAt: new Date().toISOString() };

    await db.updateInterview(id, patch); // throws -> modal shows the message, nothing else changes
    setInterviews((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));
    toast.success('Feedback Saved', `${candidateName || 'Candidate'}: ${outcome} (${score}/10)`);

    const cand = candidates.find((c) => c.id === candidateId);
    const step = interviewFollowUp({ candidate: cand, outcome, advanceStage, score, feedback, interviewer });
    if (cand && step.stars) onRatingChange?.(candidateId, step.stars, cand.ratingNote || ''); // 1-5 stars, HR's own note kept
    if (step.action === 'advance') handleRequestStageChange(candidateId, step.target, step.extra);
    else if (step.action === 'reject') setRejectCandidate({ ...cand, rejectionReason: step.reason }); // mandatory-reason modal
    else if (step.note) toast.info('Stage Unchanged', step.note);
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
      slug: linkNameFor(job) === job.id ? '' : linkNameFor(job), // show the current short name so HR can edit it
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
    const slug = cleanSlug(jobForm.slug);
    const problems = validateForm({ title: jobForm.title, sections });
    const taken = slugProblem(slug, jobForm.id, openPositions);
    if (taken) problems.push(taken);
    if (problems.length) {
      toast.warning('Form Not Ready', problems.join(' '));
      return;
    }
    const payload = {
      ...jobForm,
      slug,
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
  const copyApplyLink = (job) => copyText(applyLinkFor(job), 'Apply Link Copied');
  const copyEmbedCode = (job) => copyText(embedCodeFor(job), 'Embed Code Copied');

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
      <FailedMailBar items={failedMails} onResend={resendMail} />
      {/* ── Job openings — rich cards like the reference layout ── */}
      <div className="hrms-card">
        <div className="hrms-card-head-row">
          <div>
            <h3 className="hrms-card-title"><HrmsIcon name="briefcase" size={16} /> Application Forms</h3>
            <p className="hrms-card-desc">One form per role. Open it, copy its link, paste the link on the Apply button of the job on the website.</p>
          </div>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <button type="button" className="hrms-btn-sm btn-undo" data-testid="add-walkin-top" onClick={() => setAddMode('pipeline')}>
              <HrmsIcon name="plus" size={14} /> Add Walk-in
            </button>
            <button type="button" className="hrms-btn-sm btn-pay" onClick={() => setJobForm({ ...blankJob(), employmentType: types[0] || '' })}>
              <HrmsIcon name="plus" size={14} /> New Form
            </button>
          </div>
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
            const applicants = applicantsFor(candidates, job);
            if (!jd) {
              return (
                <div key={job.id} className="hrms-job-item">
                  <div className="hrms-job-head">
                    <div>
                      <div className="hrms-job-title">{job.title}</div>
                      <div className="hrms-job-meta">
                        {job.department && <span className="hrms-dept-pill">{job.department}</span>}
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
                        <span data-testid={`job-applicants-${job.id}`}><HrmsIcon name="users" size={12} /> {applicants.length} applicants{applicants.some(isWalkIn) ? ` (${applicants.filter(isWalkIn).length} walk-in)` : ''}</span>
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
                    <a className="hrms-btn-sm btn-undo" href={`${window.location.origin}/apply/${linkNameFor(job)}?preview=1`} target="_blank" rel="noreferrer">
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

      {openCand && (
        <ApplicationModal
          candidate={openCand}
          allCandidates={candidates}
          form={openPositions.find((j) => j.id === openCand.jobId)}
          onClose={() => { const closing = openCand.id; setOpenId((cur) => (cur === closing ? null : cur)); }} // a delete finishes after its card has gone: it must not close the next popup HR opened
          onStageChange={handleRequestStageChange}
          onRatingChange={onRatingChange}
          onDelete={onDeleteCandidate && deleteCandidate}
          onEditRejection={(c) => setRejectCandidate({ ...c, editOnly: true })}
        />
      )}

      {rejectCandidate && (
        <RejectCandidateModal
          candidate={rejectCandidate}
          isOpen={Boolean(rejectCandidate)}
          onClose={() => setRejectCandidate(null)}
          onConfirm={handleConfirmRejection}
        />
      )}

      {addMode && (
        <AddCandidateModal mode={addMode} jobs={openPositions.filter((j) => j.id)} candidates={candidates}
          onSave={saveWalkIn} onClose={() => setAddMode(null)}
          onOpenExisting={(c) => { setAddMode(null); setOpenId(c.id); }} />
      )}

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
                  <label>Short link name
                    <input data-testid="form-slug" placeholder="e.g. trainer" value={jobForm.slug || ''}
                      onChange={(e) => setJobForm({ ...jobForm, slug: e.target.value })} onBlur={() => setJobForm({ ...jobForm, slug: cleanSlug(jobForm.slug) })} />
                    <small>Link: hrms.ambrits.com/apply/{cleanSlug(jobForm.slug) || (jobForm.id || 'form-id')}</small>
                  </label>
                  <label>Location
                    <input value={jobForm.location} onChange={(e) => setJobForm({ ...jobForm, location: e.target.value })} />
                  </label>
                  <div className="hrms-type-field" data-testid="employment-types">
                    <span className="hrms-type-label">Employment type</span>
                    <div className="hrms-type-chips" role="radiogroup" aria-label="Employment type">
                      {typeChoices(types, jobForm.employmentType).map((t) => {
                        const on = jobForm.employmentType === t;
                        return (
                          <span key={t} className={`hrms-type-chip${on ? ' on' : ''}`}>
                            <button type="button" role="radio" aria-checked={on} onClick={() => setJobForm({ ...jobForm, employmentType: t })}>{t}</button>
                            {!on && types.includes(t) && (
                              <button type="button" className="hrms-type-x" aria-label={`Remove ${t} from the list`} onClick={() => saveConfig({ employmentTypes: removeType(types, t) })}>×</button>
                            )}
                          </span>
                        );
                      })}
                    </div>
                    {canSetSharedSettings && <div className="hrms-type-add">
                      <input value={newType} maxLength={40} placeholder="Add your own, e.g. Weekend Batch" aria-label="New employment type"
                        onChange={(e) => setNewType(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addNewType(); } }} />
                      <button type="button" className="hrms-btn-sm btn-undo" disabled={!newType.trim()} onClick={addNewType}>Add</button>
                    </div>}
                  </div>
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
                <FormTheme theme={jobForm.theme || {}} builtInBanner={DEFAULT_BANNERS[jobForm.id] || ''} onChange={(update) => setJobForm((f) => ({ ...f, theme: update(f.theme || {}) }))} />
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

      {/* ── Interview scheduling & Dynamic Feedback ── */}
      <div className="hrms-card">
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10, marginBottom: 12 }}>
          <h3 className="hrms-card-title" style={{ margin: 0 }}>
            <HrmsIcon name="calendar" size={16} /> Interview Scheduling &amp; Feedback
          </h3>
          <div style={{ display: 'inline-flex', gap: 6 }}>
            <button
              type="button"
              className={`hrms-btn-sm ${interviewTab === 'scheduled' ? 'btn-pay' : 'btn-undo'}`}
              onClick={() => setInterviewTab('scheduled')}
            >
              Scheduled ({scheduled.length})
            </button>
            <button
              type="button"
              className={`hrms-btn-sm ${interviewTab === 'completed' ? 'btn-pay' : 'btn-undo'}`}
              onClick={() => setInterviewTab('completed')}
            >
              Completed ({completedInterviews.length})
            </button>
            <button
              type="button"
              className={`hrms-btn-sm ${interviewTab === 'all' ? 'btn-pay' : 'btn-undo'}`}
              onClick={() => setInterviewTab('all')}
            >
              All ({interviews.length})
            </button>
          </div>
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
              {displayedInterviews.length === 0 ? (
                <tr>
                  <td colSpan={7} style={{ textAlign: 'center', padding: '24px', color: '#64748B' }}>
                    {interviewTab === 'completed'
                      ? 'No completed interviews on record yet.'
                      : interviewTab === 'scheduled'
                      ? 'No pending interviews scheduled.'
                      : 'No interviews found.'}
                  </td>
                </tr>
              ) : (
                displayedInterviews.map((i) => {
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
                      <td>{fmtDate(i.date)} · {i.time}</td>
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
                              onClick={() => setFeedbackModalInterview({ ...i, outcome: 'Pass', score: 8 })}
                              title="Evaluate and record Pass"
                              style={{ background: '#059669', borderColor: '#047857' }}
                            >
                              ✓ Pass
                            </button>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-undo"
                              onClick={() => setFeedbackModalInterview({ ...i, outcome: 'Fail', score: 3 })}
                              title="Evaluate and record Fail"
                              style={{ color: '#DC2626', borderColor: '#FECACA' }}
                            >
                              ✕ Fail
                            </button>
                            <button
                              type="button"
                              className="hrms-btn-sm btn-undo"
                              onClick={() => setFeedbackModalInterview(i)}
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
                              onClick={() => setFeedbackModalInterview(i)}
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
          <input type="date" className="hrms-cell-input" style={{ width: 'auto' }} value={scheduleForm.date}
            onChange={(e) => setScheduleForm({ ...scheduleForm, date: e.target.value })} />
          <input type="time" className="hrms-cell-input" style={{ width: 'auto' }} value={scheduleForm.time}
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

      {/* ── 7-stage pipeline board / Talent Pool ── */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12, flexWrap: 'wrap', alignItems: 'center' }}>
        <button type="button" className={`hrms-btn-sm ${pipelineView === 'pipeline' ? 'btn-pay' : 'btn-undo'}`} onClick={() => setPipelineView('pipeline')}>Pipeline</button>
        <button type="button" className={`hrms-btn-sm ${pipelineView === 'talentPool' ? 'btn-pay' : 'btn-undo'}`} onClick={() => { setPoolPreset(''); setPipelineView('talentPool'); }}>Past Candidates</button>
        {isSuperAdmin && <button type="button" data-testid="hr-activity-tab" className={`hrms-btn-sm ${pipelineView === 'hrActivity' ? 'btn-pay' : 'btn-undo'}`} onClick={() => setPipelineView('hrActivity')}>HR Activity</button>}
        <button type="button" data-testid="prospective-tab" className="hrms-btn-sm btn-undo" onClick={() => { setPoolPreset('Prospective'); setPipelineView('talentPool'); }}>★ Prospective candidates ({candidates.filter((c) => c.prospective).length})</button>
        <button
          type="button"
          className="hrms-btn-sm btn-undo"
          onClick={() => setShowTemplatesModal(true)}
          style={{ display: 'inline-flex', alignItems: 'center', gap: 6, borderColor: '#6366F1', color: '#4F46E5', background: '#EEF2FF', fontWeight: 600 }}
          title="Configure dynamic stage emails & authorization password"
        >
          <HrmsIcon name="mail" size={14} /> ATS Email Templates &amp; Password
        </button>
        {/* Form applicants and walk-ins are one list; this only narrows it. The counts add up to the total. */}
        {pipelineView === 'pipeline' && (
          <input className="hrms-stage-select" type="search" data-testid="board-search" placeholder="Search name, phone, email, role" aria-label="Search the board"
            value={boardQ} onChange={(e) => setBoardQ(e.target.value)} style={{ marginLeft: 'auto', minWidth: 220 }} />
        )}
        <select className="hrms-stage-select" aria-label="Source" value={source} onChange={(e) => setSource(e.target.value)} style={{ marginLeft: pipelineView === 'pipeline' ? 0 : 'auto' }}>
          <option value="">All sources ({counts.total})</option>
          <option value="online">Online forms ({counts.online})</option>
          <option value="walkin">Walk-ins ({counts.walkIn})</option>
        </select>
      </div>
      {pipelineView === 'hrActivity' ? <HrActivityPanel candidates={candidates} /> : pipelineView === 'pipeline' ? (
        <>
          <div className="hrms-card">
            <div className="hrms-card-head-row">
              <div>
                <h3 className="hrms-card-title"><HrmsIcon name="lifecycle" size={16} /> Candidate Pipeline — Applied → Joined</h3>
                <p className="hrms-card-desc">
                  Advance (→) or move back (←) candidates through the seven hiring
                  stages. Offered/Hired legacy states are shown as Offer/Joined.
                  Walk-ins you add sit on the same board as the form applicants.
                </p>
              </div>
              <button type="button" className="hrms-btn-sm btn-pay" data-testid="add-walkin" onClick={() => setAddMode('pipeline')}>
                <HrmsIcon name="plus" size={14} /> Add Walk-in
              </button>
            </div>
            <div className="hrms-ats-scroll">
              <AtsPipeline
                candidates={boardShown}
                bgvSubmitted={bgvSubmitted}
                onStageChange={handleRequestStageChange}
                onReject={(c) => handleRequestStageChange(c.id, 'Rejected')}
                onOpen={(c) => setOpenId(c.id)}
              />
            </div>
          </div>
          {/* The same applicants as a flat list, right below the board — no extra click. */}
          <PipelineList
            candidates={boardShown}
            onStageChange={handleRequestStageChange}
            onReject={(c) => handleRequestStageChange(c.id, 'Rejected')}
            onOpen={(c) => setOpenId(c.id)}
          />
        </>
      ) : (
        <TalentPool
          key={poolPreset}
          initialOutcome={poolPreset}
          candidates={shown}
          onOpen={(c) => setOpenId(c.id)}
          onStageChange={handleRequestStageChange}
          onAdd={() => setAddMode('past')}
          onEditRejection={(c) => setRejectCandidate({ ...c, editOnly: true })}
        />
      )}
      {/* ── ATS Password Protection Modal ── */}
      {pendingStageMove && (
        <AtsStagePasswordModal
          isOpen={Boolean(pendingStageMove)}
          candidate={pendingStageMove.candidate}
          currentStage={pendingStageMove.currentStage}
          targetStage={pendingStageMove.targetStage}
          onClose={() => setPendingStageMove(null)}
          onSuccess={handlePasswordVerified}
        />
      )}

      {/* ── ATS Interview Scheduling & Invitation Modal ── */}
      {interviewCandidate && (
        <AtsInterviewScheduleModal
          isOpen={Boolean(interviewCandidate)}
          candidate={interviewCandidate.candidate}
          initialSendEmail={interviewCandidate.mail ? interviewCandidate.mail.send : true}
          prefill={interviewCandidate.prefill}
          onClose={() => setInterviewCandidate(null)}
          onConfirm={handleScheduleInterviewConfirm}
        />
      )}

      {/* ── ATS Offer Details & Terms Modal ── */}
      {offerCandidate && (
        <AtsOfferModal
          isOpen={Boolean(offerCandidate)}
          candidate={offerCandidate.candidate}
          initialSendEmail={offerCandidate.mail ? offerCandidate.mail.send : true}
          onClose={() => setOfferCandidate(null)}
          onConfirm={handleOfferConfirm}
        />
      )}

      {/* ── ATS Email Templates & Security Configuration Modal ── */}
      {showTemplatesModal && (
        <AtsEmailTemplatesModal
          canSetPassword={canHire}
          isOpen={showTemplatesModal}
          onClose={() => setShowTemplatesModal(false)}
        />
      )}

      {/* ── ATS Interview Feedback & Dynamic Scoring Modal ── */}
      {feedbackModalInterview && (
        <InterviewFeedbackModal
          isOpen={Boolean(feedbackModalInterview)}
          interview={feedbackModalInterview}
          onClose={() => setFeedbackModalInterview(null)}
          onConfirm={handleFeedbackConfirm}
        />
      )}
    </div>
  );
}
