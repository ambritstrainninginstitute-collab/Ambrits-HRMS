import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { doc, getDoc, collection, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';
import { firestore, storage } from '../../../../config/firebase';
import { liveQuestions } from './formRules';
import { themeOf } from './FormTheme';
import './ApplyPage.css';

const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

/**
 * Public, unauthenticated careers apply page — served at /apply/:jobId, no
 * login and no HRMS chrome, so it can run standalone (WhatsApp link) or
 * embedded in an <iframe> on the client's own website.
 *
 * Logic mirrors HRMS_Planning/careers/sample.html: that file stays as the
 * reference build for anyone who wants their own page instead of this one.
 * Posts its rendered height to the parent window so an embedding iframe can
 * auto-resize (see HRMS_Planning/careers/embed.js for the parent-side script).
 */
export default function ApplyPage() {
  const { jobId } = useParams();
  // ?preview=1 lets signed-in HR see a draft form; submit is hidden there.
  const preview = useSearchParams()[0].get('preview') === '1';
  const [job, setJob] = useState(undefined); // undefined = loading, null = not found
  const [set, setSet] = useState(null);
  const [answers, setAnswers] = useState({});
  const [files, setFiles] = useState({});
  const [fileErr, setFileErr] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [page, setPage] = useState(0); // one section per page, like the client's Google Form

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const snap = await getDoc(doc(firestore, 'hrms_job_postings', jobId));
        if (!live) return;
        if (!snap.exists()) { setJob(null); return; }
        const j = { id: snap.id, ...snap.data() };
        setJob(j);
        // A form owns its questions; older forms still point at a template.
        if (j.sections) {
          setSet({ title: j.formTitle || '', intro: j.intro || [], declaration: j.declaration || '', sections: j.sections });
        } else if (j.screeningSet) {
          const ss = await getDoc(doc(firestore, 'hrms_screening_sets', j.screeningSet));
          if (live) setSet(ss.exists() ? ss.data() : null);
        }
      } catch {
        if (live) setJob(null);
      }
    })();
    return () => { live = false; };
  }, [jobId]);

  // Tell an embedding iframe how tall the content is, so it never scrolls
  // inside a fixed-height box. Runs after every render.
  useEffect(() => {
    if (window.parent === window) return; // not embedded
    const post = () => window.parent.postMessage(
      { type: 'ambrits-careers-resize', height: document.documentElement.scrollHeight }, '*');
    post();
    const ro = new ResizeObserver(post);
    ro.observe(document.body);
    return () => ro.disconnect();
  });

  const setAnswer = (id, v) => setAnswers((p) => ({ ...p, [id]: v }));

  const onFile = (q, file) => {
    setFileErr((p) => ({ ...p, [q.id]: '' }));
    if (!file) { setFiles((p) => { const n = { ...p }; delete n[q.id]; return n; }); return; }
    if (file.size > MAX_FILE) { setFileErr((p) => ({ ...p, [q.id]: 'File is over 10 MB.' })); return; }
    if (!FILE_TYPES.includes(file.type)) { setFileErr((p) => ({ ...p, [q.id]: 'PDF, DOCX, JPG or PNG only.' })); return; }
    setFiles((p) => ({ ...p, [q.id]: file }));
  };

  const questions = useMemo(() => liveQuestions(set?.sections), [set]);
  const pages = useMemo(() => (set?.sections || [])
    .map((sec) => ({ ...sec, questions: sec.questions.filter((q) => !q.hidden) }))
    .filter((sec) => sec.questions.length), [set]);

  const isBlank = (q) => (q.type === 'file' ? !files[q.id]
    : answers[q.id] === undefined || answers[q.id] === '' || answers[q.id] === false
      || (Array.isArray(answers[q.id]) && !answers[q.id].length));
  // True when every required question in qs is answered; otherwise names the missing ones.
  const check = (qs) => {
    const missing = qs.filter((q) => q.required && isBlank(q));
    setError(missing.length ? `Please answer: ${missing.map((q) => q.label).join('; ')}` : '');
    return !missing.length;
  };
  const go = (n) => { setPage(n); window.scrollTo(0, 0); };
  const next = () => { if (check(pages[page].questions)) go(page + 1); };

  const submit = async (e) => {
    e.preventDefault();
    if (page < pages.length - 1) { next(); return; } // Enter on a middle page means Next
    if (!check(questions)) return;
    setSubmitting(true);
    try {
      const appRef = doc(collection(firestore, 'hrms_candidates'));
      const id = appRef.id;
      const uploads = {};
      for (const [qid, file] of Object.entries(files)) {
        const path = `careers_uploads/${id}/${qid}-${file.name.replace(/[^\w.-]/g, '_')}`;
        await uploadBytes(ref(storage, path), file, { contentType: file.type });
        uploads[qid] = { question: questions.find((q) => q.id === qid)?.label || qid, name: file.name, path, type: file.type, size: file.size };
      }
      // One application = 3 docs with the same id (see firestore.rules):
      // the ATS card, the answers with their question text, the file list.
      const at = serverTimestamp();
      const batch = writeBatch(firestore);
      batch.set(appRef, {
        name: String(answers.fullName || '').slice(0, 100),
        email: String(answers.email || '').slice(0, 200),
        phone: String(answers.mobile || answers.whatsapp || '').slice(0, 20),
        position: job.title,
        jobId,
        screeningSet: job.screeningSet || '',
        documents: Object.keys(uploads),
        status: 'Applied',
        source: 'Careers Site',
        submittedAt: at,
      });
      batch.set(doc(firestore, 'hrms_application_answers', id), {
        applicationId: id, jobId, submittedAt: at,
        responses: pages.flatMap((sec) => sec.questions
          .filter((q) => q.type !== 'file' && answers[q.id] !== undefined && answers[q.id] !== '')
          .map((q) => ({ questionId: q.id, section: sec.title || '', question: q.label, answer: answers[q.id] }))),
      });
      if (Object.keys(uploads).length) {
        batch.set(doc(firestore, 'hrms_application_files', id), { applicationId: id, jobId, submittedAt: at, files: uploads });
      }
      await batch.commit();
      setDone(true);
    } catch (err) {
      console.warn('[ApplyPage] submit failed:', err);
      setError('Could not submit your application. Please try again in a minute.');
    } finally {
      setSubmitting(false);
    }
  };

  const t = themeOf(job);
  const shell = (children) => (
    <div className="gf-page" style={{ '--accent': t.color, '--bg': t.background }}>
      <div className="gf-wrap">{children}</div>
      <p className="gf-foot">Powered by Ambrits HRMS</p>
    </div>
  );
  const notice = (text) => shell(<div className="gf-card gf-head"><p className="apply-center">{text}</p></div>);

  if (job === undefined) return notice('Loading…');
  // A closed form is unreadable to the public by rule (only open forms are),
  // so "closed" and "wrong link" look the same from here — say both.
  if (job === null) return notice('This form is no longer accepting applications, or the link is incorrect.');
  if (job.status !== 'published' && !preview) return notice('This role is no longer accepting applications.');
  if (!set) return notice('This role has no application form set up yet. Please contact HR.');

  const list = (title, items) => (Array.isArray(items) && items.length ? (
    <div className="gf-list"><strong>{title}</strong><ul>{items.map((x) => <li key={x}>{x}</li>)}</ul></div>
  ) : null);

  const header = (
    <>
      {t.bannerUrl && <img className="gf-banner" src={t.bannerUrl} alt="" />}
      <div className="gf-card gf-head">
        <div className="gf-head-top">
          {/* A banner that already carries the logo (the client's Google header image) needs no second logo. */}
          {(t.logoUrl || !t.bannerUrl) && <img className="gf-logo" src={t.logoUrl || '/logo.jpeg'} alt="Logo" />}
          <div>
            <h1>{job.title}</h1>
            {set.title && <p className="gf-sub">{set.title}</p>}
          </div>
        </div>
        <div className="gf-chips">
          {[job.department, job.location, job.employmentType, job.experience, job.salaryBand].filter(Boolean)
            .map((x) => <span key={x} className="gf-chip">{x}</span>)}
        </div>
        {page === 0 && (
          <>
            {job.description && <p>{job.description}</p>}
            {list('Responsibilities', job.responsibilities)}
            {list('Requirements', job.requirements)}
            {list('Benefits', job.benefits)}
            {(set.intro || []).map((p, i) => <p key={i} className="apply-intro">{p}</p>)}
          </>
        )}
        <p className="gf-req-note">* Indicates required question</p>
      </div>
    </>
  );

  if (done) {
    return shell(<>{header}<div className="gf-card"><h2>Thank you!</h2><p data-testid="apply-done">{t.thankYou}</p></div></>);
  }

  const pct = Math.round(((page + 1) / pages.length) * 100);
  return shell(
    <>
      {preview && job.status !== 'published' && <p className="gf-card apply-error">Preview — this form is not open yet, so submitting is disabled.</p>}
      {header}
      <div className="gf-progress" data-testid="apply-progress">
        <div className="gf-bar"><div style={{ width: `${pct}%` }} /></div>
        <span>Page {page + 1} of {pages.length}</span>
      </div>
      <form onSubmit={submit}>
        {pages[page] && (
          <div key={pages[page].id}>
            <div className="gf-card gf-section"><h2>{pages[page].title}</h2></div>
            {pages[page].questions.map((q) => (
              <div key={q.id} className="gf-card gf-q">
                <Question q={q} value={answers[q.id]} onChange={(v) => setAnswer(q.id, v)}
                  file={files[q.id]} onFile={(f) => onFile(q, f)} fileErr={fileErr[q.id]}
                  declaration={q.id === 'declaration' ? set.declaration : ''} />
              </div>
            ))}
          </div>
        )}
        {/* The counselor form states its declaration as plain text, not a tick box. */}
        {page === pages.length - 1 && set.declaration && !questions.some((q) => q.id === 'declaration') && (
          <div className="gf-card"><p className="apply-decl">{set.declaration}</p></div>
        )}
        {error && <p className="gf-card apply-error">{error}</p>}
        <div className="apply-nav">
          {page > 0 && <button type="button" className="gf-btn-text" onClick={() => { setError(''); go(page - 1); }}>{t.backLabel}</button>}
          {page < pages.length - 1
            // Distinct keys: without them React reuses one <button>, flips type="button" to "submit" during the click,
            // and the browser then submits the form on the very click that was meant to be "Next".
            ? <button key="next" type="button" className="gf-btn" onClick={next}>{t.nextLabel}</button>
            : <button key="submit" type="submit" className="gf-btn" disabled={submitting || job.status !== 'published'}>{submitting ? 'Submitting…' : t.submitLabel}</button>}
        </div>
      </form>
    </>
  );
}

function Question({ q, value, onChange, file, onFile, fileErr, declaration }) {
  const star = q.required ? <span className="gf-star"> *</span> : null;
  switch (q.type) {
    case 'short':
      return <label>{q.label}{star}<input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} /></label>;
    case 'paragraph':
      return <label>{q.label}{star}<textarea rows={3} value={value || ''} onChange={(e) => onChange(e.target.value)} /></label>;
    case 'choice':
      return (
        <div className="apply-field">
          <label className="apply-field-label">{q.label}{star}</label>
          {q.options.map((o) => (
            <label key={o} className="apply-opt">
              <input type="radio" name={q.id} checked={value === o} onChange={() => onChange(o)} /> {o}
            </label>
          ))}
          {q.allowOther && (
            <label className="apply-opt">Other:
              <input type="text" value={value && !q.options.includes(value) ? value : ''} onChange={(e) => onChange(e.target.value)} />
            </label>
          )}
        </div>
      );
    case 'multi': {
      const arr = Array.isArray(value) ? value : [];
      const picked = arr.filter((x) => q.options.includes(x));
      const other = arr.find((x) => !q.options.includes(x)) || '';
      const toggle = (o) => onChange(arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o]);
      return (
        <div className="apply-field">
          <label className="apply-field-label">{q.label}{star}</label>
          {q.options.map((o) => (
            <label key={o} className="apply-opt">
              <input type="checkbox" checked={arr.includes(o)} onChange={() => toggle(o)} /> {o}
            </label>
          ))}
          {/* Other text is kept as one more array item, never split on commas or slashes. */}
          {q.allowOther && (
            <label className="apply-opt">Other:
              <input type="text" value={other} onChange={(e) => onChange([...picked, e.target.value].filter(Boolean))} />
            </label>
          )}
        </div>
      );
    }
    case 'scale': {
      const nums = Array.from({ length: q.max - q.min + 1 }, (_, i) => q.min + i);
      return (
        <div className="apply-field">
          <label className="apply-field-label">{q.label}{star}</label>
          <div className="apply-scale">
            <span>{q.lowLabel}</span>
            {nums.map((n) => (
              <label key={n} className="apply-scale-opt">
                <input type="radio" name={q.id} checked={value === n} onChange={() => onChange(n)} />{n}
              </label>
            ))}
            <span>{q.highLabel}</span>
          </div>
        </div>
      );
    }
    case 'file':
      return (
        <label>{q.label}{star}
          <input type="file" accept=".pdf,.docx,.jpg,.jpeg,.png" onChange={(e) => onFile(e.target.files[0])} />
          {file && <span className="apply-file-ok">✓ {file.name}</span>}
          {fileErr && <span className="apply-error">{fileErr}</span>}
        </label>
      );
    case 'checkbox':
      return (
        <label className="apply-opt">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} /> {q.label}{star}
          {declaration && <small className="apply-decl">{declaration}</small>}
        </label>
      );
    default:
      return null;
  }
}
