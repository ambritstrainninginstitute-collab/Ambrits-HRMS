import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { doc, getDoc, getDocs, query, where, limit, collection, serverTimestamp, writeBatch } from 'firebase/firestore';
import { ref, uploadBytes } from 'firebase/storage';
import { firestore, storage } from '../../../../config/firebase';
import { liveQuestions } from './formRules';
import { themeOf, DEFAULT_THEME } from './FormTheme';
import { contactProblem, sourceTag, resolveJobId, DEFAULT_BANNERS } from './applyChecks';
import './ApplyPage.css';

// Section badge icon, picked from the section title (looks only, never saved).
const ICONS = {
  person: <><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4.4 3.6-7 8-7s8 2.6 8 7" /></>,
  cap: <><path d="M2 9l10-5 10 5-10 5z" /><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5" /></>,
  doc: <><path d="M7 3h7l5 5v13H7z" /><path d="M14 3v5h5" /></>,
  list: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 9h6M9 13h6M9 17h3" /></>,
  cam: <><path d="M4 8h3l2-3h6l2 3h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></>,
  tick: <path d="m5 12.5 4.5 4.5L19 7.5" />,
};
const Ico = ({ n, size = 26, sw = 1.9 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw}
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>
);
const iconFor = (title = '') => (/document|upload|file|cv|resume/i.test(title) ? 'doc'
  : /teach|experience|educat|qualif|skill|work/i.test(title) ? 'cap'
    : /about|personal|contact|you/i.test(title) ? 'person' : 'list');

// Shown under any upload question that asks for a photo or video of the applicant (works for forms HR builds later too).
const MEDIA_QUESTION = /photo|picture|selfie|video|image/i;
const MEDIA_PRIVACY = 'Your photo or video is used only by Ambrits Training Hub for this hiring process. It is kept confidential and is not shared with anyone else.';

// A pale theme colour cannot carry white text: switch to dark ink and a dark banner (best-contrast crossover at luminance 0.215).
const isLight = (hex) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.215;
};

// With no internet the file upload would retry for 10 minutes and the page would sit on "Submitting…". Give up after 45 seconds
// (or the test's own limit) so the applicant gets a message and can press Submit again.
storage.maxUploadRetryTime = Number(typeof window !== 'undefined' && window.__applyUploadRetryMs) || 45000;
storage.maxOperationRetryTime = 30000;

const MAX_FILE = 10 * 1024 * 1024;
const FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/png',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];

// The form behind a link: its doc id, else a short link name HR set (`slug`). Each step may be refused by the
// rules (signed-out visitors only see published forms), so a refusal just moves on. The last step, without the
// published filter, only works for signed-in HR previewing a draft.
const findForm = async (param) => {
  const forms = collection(firestore, 'hrms_job_postings');
  const tries = [
    () => getDoc(doc(forms, param)).then((s) => (s.exists() ? s : null)),
    () => getDocs(query(forms, where('slug', '==', param), where('status', '==', 'published'), limit(1))).then((q) => q.docs[0] || null),
    () => getDocs(query(forms, where('slug', '==', param), limit(1))).then((q) => q.docs[0] || null),
  ];
  for (const t of tries) {
    const hit = await t().catch(() => null);
    if (hit) return hit;
  }
  return null;
};

/**
 * Public, unauthenticated careers apply page — served at /apply/:jobId, no
 * login and no HRMS chrome, so it can run standalone (WhatsApp link) or
 * embedded in an <iframe> on the client's own website.
 *
 * Logic mirrors docs/planning/careers/sample.html: that file stays as the
 * reference build for anyone who wants their own page instead of this one.
 * Posts its rendered height to the parent window so an embedding iframe can
 * auto-resize (see docs/planning/careers/embed.js for the parent-side script).
 */
export default function ApplyPage() {
  const jobId = resolveJobId(useParams().jobId); // /apply/trainer -> the Trainer form's real id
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
  // Safe retries on a weak phone network: one application id per visit, files stored once, one submit at a time.
  const idRef = useRef(null);
  const uploadedRef = useRef({}); // question id -> { key, meta } of files already stored on an earlier try
  const inFlight = useRef(false);
  const timedOut = useRef(false); // an earlier try could not be confirmed (slow or no internet)
  const [trap, setTrap] = useState(''); // hidden field only bots fill

  useEffect(() => {
    let live = true;
    (async () => {
      try {
        const snap = await findForm(jobId);
        if (!live) return;
        if (!snap) { setJob(null); return; }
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

  // Figtree is allowed by the page CSP (fonts.googleapis/gstatic); offline falls back to system-ui.
  useEffect(() => {
    if (document.getElementById('gf-font')) return;
    const l = Object.assign(document.createElement('link'), { id: 'gf-font', rel: 'stylesheet',
      href: 'https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&display=swap' });
    document.head.appendChild(l);
  }, []);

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
      || (typeof answers[q.id] === 'string' && answers[q.id].trim() === '')
      || (Array.isArray(answers[q.id]) && !answers[q.id].length));
  // True when every required question in qs is answered; otherwise names the missing ones.
  const check = (qs) => {
    const missing = qs.filter((q) => q.required && isBlank(q));
    const bad = missing.length ? '' : contactProblem(qs, answers);
    setError(missing.length ? `Please answer: ${missing.map((q) => q.label).join('; ')}` : bad);
    return !missing.length && !bad;
  };
  const go = (n) => { setPage(n); window.scrollTo(0, 0); };
  const next = () => { if (check(pages[page].questions)) go(page + 1); };

  const submit = async (e) => {
    e.preventDefault();
    if (page < pages.length - 1) { next(); return; } // Enter on a middle page means Next
    if (inFlight.current) return; // a second tap while the first is still working
    if (!check(questions)) return;
    if (trap) { setDone(true); return; } // a bot filled the hidden field: look like success, store nothing
    inFlight.current = true;
    setSubmitting(true);
    try {
      if (!idRef.current) idRef.current = doc(collection(firestore, 'hrms_candidates'));
      const appRef = idRef.current;
      const id = appRef.id;
      const uploads = {};
      for (const [qid, file] of Object.entries(files)) {
        const key = `${file.name}|${file.size}|${file.lastModified}`;
        const prev = uploadedRef.current[qid];
        if (prev && prev.key === key) { uploads[qid] = prev.meta; continue; } // already stored on an earlier try
        // The unique part keeps a changed file from clashing with an earlier upload (applicants may create files, never overwrite).
        const path = `careers_uploads/${id}/${qid}-${Date.now().toString(36)}-${file.name.replace(/[^\w.-]/g, '_')}`;
        await uploadBytes(ref(storage, path), file, { contentType: file.type });
        const meta = { question: questions.find((q) => q.id === qid)?.label || qid, name: file.name, path, type: file.type, size: file.size };
        uploadedRef.current[qid] = { key, meta };
        uploads[qid] = meta;
      }
      const tag = sourceTag(window.location.search);
      // One application = 3 docs with the same id (see firestore.rules):
      // the ATS card, the answers with their question text, the file list.
      const at = serverTimestamp();
      const batch = writeBatch(firestore);
      batch.set(appRef, {
        name: String(answers.fullName || '').slice(0, 100),
        email: String(answers.email || '').slice(0, 200),
        phone: String(answers.mobile || answers.whatsapp || '').slice(0, 20),
        position: job.title,
        jobId: job.id,
        screeningSet: job.screeningSet || '',
        documents: Object.keys(uploads),
        status: 'Applied',
        source: 'Careers Site',
        submittedAt: at,
      });
      batch.set(doc(firestore, 'hrms_application_answers', id), {
        applicationId: id, jobId: job.id, submittedAt: at,
        responses: [
          ...pages.flatMap((sec) => sec.questions
            .filter((q) => q.type !== 'file' && answers[q.id] !== undefined && answers[q.id] !== '')
            .map((q) => ({ questionId: q.id, section: sec.title || '', question: q.label, answer: answers[q.id] }))),
          // Where the link was opened from (Meta ad, WhatsApp...). The card has no spare field, so it travels with the answers.
          ...(tag ? [{ questionId: '_source', section: '', question: 'Came from (link tag)', answer: tag }] : []),
        ].slice(0, 60),
      });
      if (Object.keys(uploads).length) {
        batch.set(doc(firestore, 'hrms_application_files', id), { applicationId: id, jobId: job.id, submittedAt: at, files: uploads });
      }
      // On a weak connection the write waits for the network instead of failing. Stop waiting after a while and say so;
      // the same application id is reused, so pressing Submit again can never make a second application.
      let timer;
      const limit = Number(window.__applyCommitTimeoutMs) || 45000;
      const slow = new Promise((_, reject) => { timer = setTimeout(() => reject(Object.assign(new Error('slow'), { code: 'app/slow' })), limit); });
      try { await Promise.race([batch.commit(), slow]); } finally { clearTimeout(timer); }
      setDone(true);
    } catch (err) {
      console.warn('[ApplyPage] submit failed:', err);
      if (err?.code === 'app/slow' || err?.code === 'storage/retry-limit-exceeded') {
        if (err.code === 'app/slow') timedOut.current = true; // the save itself may still arrive later
        setError('Your internet is slow, so we could not confirm your application yet. Keep this page open, check your connection and press Submit again. You will not be counted twice.');
      } else if (timedOut.current && err?.code === 'permission-denied') {
        setDone(true); // the earlier try went through after all: the database refuses a second copy of the same application
      } else {
        setError('Could not submit your application. Please try again in a minute.');
      }
    } finally {
      inFlight.current = false;
      setSubmitting(false);
    }
  };

  const t = themeOf(job);
  if (!t.bannerUrl) t.bannerUrl = DEFAULT_BANNERS[job?.id] || '';
  // Brand green is the CSS default; only a theme the HR changed overrides it.
  const custom = t.color !== DEFAULT_THEME.color;
  const light = custom && isLight(t.color);
  const vars = {
    ...(custom && { '--accent': t.color }),
    ...(light && { '--on': '#12261A', '--band': `linear-gradient(112deg, color-mix(in srgb, ${t.color} 30%, #000) 0%, color-mix(in srgb, ${t.color} 45%, #000) 58%, color-mix(in srgb, ${t.color} 60%, #000) 125%)` }),
    ...(t.background !== DEFAULT_THEME.background && { '--bg': t.background }),
  };
  const shell = (children, top) => (
    <div className="gf-page" style={vars} data-themed={custom ? '' : undefined}>
      {top}
      <div className="gf-wrap">{children}</div>
      <p className="gf-foot">Powered by Ambrits HRMS</p>
    </div>
  );
  const notice = (text) => shell(<div className="gf-card gf-notice"><p className="apply-center">{text}</p></div>);

  if (job === undefined) return notice('Loading…');
  // A closed form is unreadable to the public by rule (only open forms are),
  // so "closed" and "wrong link" look the same from here — say both.
  if (job === null) return notice('This form is no longer accepting applications, or the link is incorrect.');
  if (job.status !== 'published' && !preview) return notice('This role is no longer accepting applications.');
  if (!set) return notice('This role has no application form set up yet. Please contact HR.');

  const list = (title, items) => (Array.isArray(items) && items.length ? (
    <div className="gf-list"><strong>{title}</strong><ul>{items.map((x) => <li key={x}>{x}</li>)}</ul></div>
  ) : null);

  const band = (
    <>
      {preview && job.status !== 'published' && <p className="gf-preview apply-error">Preview — this form is not open yet, so submitting is disabled.</p>}
      <header className={`gf-band gf-head${t.bannerUrl ? ' gf-has-banner' : ''}`}>
        {/* Shown whole as a card on the green ribbon: never cropped or written over, since it can carry its own text. */}
        {t.bannerUrl && <img className="gf-banner" src={t.bannerUrl} alt="" />}
        <div className="gf-band-in">
          <div className="gf-who">
            {/* A banner that already carries the logo (the client's Google header image) needs no second logo. */}
            {(t.logoUrl || !t.bannerUrl) && <span className="gf-chipmark"><img className="gf-logo" src={t.logoUrl || '/ambrits_mark.png'} alt="Logo" /></span>}
            <div><b>Ambrits Training Hub</b>{job.location && <span>{job.location}</span>}</div>
          </div>
          <h1>{job.title}</h1>
          {set.title && <p className="gf-sub">{set.title}</p>}
          <div className="gf-chips">
            {[job.department, job.employmentType, job.experience, job.salaryBand].filter(Boolean)
              .map((x) => <span key={x} className="gf-chip">{x}</span>)}
          </div>
        </div>
      </header>
    </>
  );

  if (done) {
    return shell(
      <main className="gf-main gf-done">
        <span className="gf-tick"><Ico n="tick" size={38} sw={2.4} /></span>
        <h2>Thank you!</h2>
        <p data-testid="apply-done">{t.thankYou}</p>
      </main>, band);
  }

  const cur = pages[page];
  const nq = cur ? cur.questions.length : 0;
  return shell(
    <main className="gf-main">
      <div className="gf-progress" data-testid="apply-progress">
        <ol className={`gf-steps${pages.length > 4 ? ' gf-steps--many' : ''}`}>
          {pages.map((p, i) => (
            <li key={p.id} className={i === page ? 'on' : i < page ? 'dn' : ''} aria-current={i === page ? 'step' : undefined}>
              <i>{i + 1}</i><span>{p.title}</span>
            </li>
          ))}
        </ol>
        <span className="gf-pageof">Page {page + 1} of {pages.length}</span>
      </div>
      <form onSubmit={submit}>
        {/* Trap for form-filling bots: people never see or reach it. */}
        <div aria-hidden="true" style={{ position: 'absolute', left: '-9999px', width: 1, height: 1, overflow: 'hidden' }}>
          <input type="text" name="hp-field" tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </div>
        {page === 0 && (job.description || job.responsibilities?.length || job.requirements?.length || job.benefits?.length || set.intro?.length) ? (
          <div className="gf-about">
            {job.description && <p>{job.description}</p>}
            {list('Responsibilities', job.responsibilities)}
            {list('Requirements', job.requirements)}
            {list('Benefits', job.benefits)}
            {(set.intro || []).map((p, i) => <p key={i} className="apply-intro">{p}</p>)}
          </div>
        ) : null}
        {cur && (
          <section key={cur.id} className="gf-section">
            <div className="gf-shead">
              <span className="gf-badge"><Ico n={iconFor(cur.title)} /></span>
              <div><h2>{cur.title}</h2><p>{cur.description || `${nq} question${nq === 1 ? '' : 's'}`}</p></div>
            </div>
            <div className="gf-grid">
              {cur.questions.map((q) => (
                <div key={q.id} className={`gf-q gf-q--${q.type}`}>
                  <Question q={q} value={answers[q.id]} onChange={(v) => setAnswer(q.id, v)}
                    file={files[q.id]} onFile={(f) => onFile(q, f)} fileErr={fileErr[q.id]}
                    declaration={q.id === 'declaration' ? set.declaration : ''} />
                </div>
              ))}
            </div>
          </section>
        )}
        {/* The counselor form states its declaration as plain text, not a tick box. */}
        {page === pages.length - 1 && set.declaration && !questions.some((q) => q.id === 'declaration') && (
          <div className="gf-ok"><p className="apply-decl">{set.declaration}</p></div>
        )}
        {error && <p className="gf-error apply-error" role="alert">{error}</p>}
        <div className="apply-nav">
          {page > 0 && <button type="button" className="gf-btn-text" onClick={() => { setError(''); go(page - 1); }}>{t.backLabel}</button>}
          {page < pages.length - 1
            // Distinct keys: without them React reuses one <button>, flips type="button" to "submit" during the click,
            // and the browser then submits the form on the very click that was meant to be "Next".
            ? <button key="next" type="button" className="gf-btn" onClick={next}>{t.nextLabel}</button>
            : <button key="submit" type="submit" className="gf-btn" disabled={submitting || job.status !== 'published'}>{submitting ? 'Submitting…' : t.submitLabel}</button>}
        </div>
      </form>
      <p className="gf-req-note">* Indicates required question</p>
    </main>, band);
}

function Question({ q, value, onChange, file, onFile, fileErr, declaration }) {
  const star = q.required ? <span className="gf-star"> *</span> : null;
  switch (q.type) {
    case 'short':
      return <label><span className="gf-lab">{q.label}{star}</span><input type="text" value={value || ''} onChange={(e) => onChange(e.target.value)} /></label>;
    case 'paragraph':
      return <label><span className="gf-lab">{q.label}{star}</span><textarea rows={3} value={value || ''} onChange={(e) => onChange(e.target.value)} /></label>;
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
            <label className="apply-opt apply-other">Other:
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
            <label className="apply-opt apply-other">Other:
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
            <div className="apply-scale-dots">
              {nums.map((n) => (
                <label key={n} className="apply-scale-opt">
                  <input type="radio" name={q.id} checked={value === n} onChange={() => onChange(n)} />{n}
                </label>
              ))}
            </div>
            {(q.lowLabel || q.highLabel) && <div className="apply-scale-ends"><span>{q.lowLabel}</span><span>{q.highLabel}</span></div>}
          </div>
        </div>
      );
    }
    case 'file': {
      const photo = /photo|picture|selfie/i.test(q.label);
      return (
        <label className={`apply-file${photo ? ' apply-file--photo' : ''}`}>
          <span className="apply-file-ico"><Ico n={photo ? 'person' : 'doc'} size={photo ? 52 : 26} sw={photo ? 1.5 : 1.9} />
            {photo && <span className="apply-file-cam"><Ico n="cam" size={18} sw={2} /></span>}</span>
          <span className="apply-file-t">{q.label}{star}
            <small>PDF, DOCX, JPG or PNG, up to 10 MB.</small>
            {file && <span className="apply-file-ok">✓ {file.name}</span>}
            {fileErr && <span className="apply-error">{fileErr}</span>}
          </span>
          {MEDIA_QUESTION.test(`${q.id} ${q.label}`) && <small className="apply-privacy" data-testid="media-privacy">{MEDIA_PRIVACY}</small>}
          <span className="apply-file-btn" aria-hidden="true">{file ? 'Change' : photo ? 'Add photo' : 'Add file'}</span>
          <input type="file" accept=".pdf,.docx,.jpg,.jpeg,.png" onChange={(e) => onFile(e.target.files[0])} />
        </label>
      );
    }
    case 'checkbox':
      return (
        <label className="apply-opt gf-ok">
          <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
          <span>{q.label}{star}{declaration && <small className="apply-decl">{declaration}</small>}</span>
        </label>
      );
    default:
      return null;
  }
}
