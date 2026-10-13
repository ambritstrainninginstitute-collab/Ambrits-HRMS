import React, { useRef, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { isEmail } from '../../services/hrMailClient';

const CHIPS = [['{name}', 'Name'], ['{letter}', 'Letter type'], ['{company}', 'Company']];

// One dialog, two jobs: send one letter by email (mode 'send'), or edit a letter type's email template (mode 'template').
// Subject and message keep their {name} {letter} {company} placeholders; HR Letters fills them in at send time.
// Layout (HrmsPortal.css .hrms-mail-*): blue header, scrolling body, footer pinned so Send is always on screen;
// a full-screen sheet on phones.
export default function LetterEmailDialog({ mode, title, initialTo = '', attachment = '', template, onSave, onSend, onClose }) {
  const send = mode === 'send';
  const [to, setTo] = useState(initialTo);
  const [subject, setSubject] = useState(template.subject);
  const [body, setBody] = useState(template.body);
  const [busy, setBusy] = useState(''); // 'save' | 'send'
  const bodyRef = useRef(null);
  const filled = subject.trim() && body.trim();
  const badTo = to.trim() && !isEmail(to);
  const run = async (what, fn) => { setBusy(what); try { await fn(); } finally { setBusy(''); } };

  // Chip: put the placeholder where the cursor is in the message.
  const insert = (token) => {
    const el = bodyRef.current;
    const at = el ? el.selectionStart : body.length;
    const end = el ? el.selectionEnd : body.length;
    setBody(body.slice(0, at) + token + body.slice(end));
    requestAnimationFrame(() => { if (el) { el.focus(); el.setSelectionRange(at + token.length, at + token.length); } });
  };

  return (
    <div className="hrms-modal-overlay hrms-mail-overlay" onClick={busy ? undefined : onClose}>
      <div className="hrms-job-form-modal hrms-mail-dialog" role="dialog" aria-modal="true" aria-label={title}
        data-testid="letter-email-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="hrms-job-form-head hrms-mail-head">
          <div className="hrms-job-form-head-icon"><HrmsIcon name="mail" size={18} /></div>
          <div className="hrms-mail-head-text">
            <h3>{title}</h3>
            <p>{send ? 'Sends from hr@ambrits.com' : 'Used for every email of this letter type'}</p>
          </div>
          <button type="button" className="hrms-job-form-close hrms-mail-close" aria-label="Close" disabled={!!busy} onClick={onClose}>
            <HrmsIcon name="x" size={16} />
          </button>
        </div>

        <div className="hrms-mail-body">
          {send && (
            <label className="hrms-mail-field">
              <span>To</span>
              <input type="email" inputMode="email" autoComplete="email" data-testid="letter-email-to" placeholder="name@example.com"
                className={badTo ? 'is-invalid' : ''} aria-invalid={badTo ? 'true' : 'false'}
                value={to} autoFocus={!initialTo} onChange={(e) => setTo(e.target.value)} />
              {badTo && <small className="hrms-mail-error">Enter a full email address, like name@example.com.</small>}
            </label>
          )}
          <label className="hrms-mail-field">
            <span>Subject</span>
            <input data-testid="letter-email-subject" maxLength={200} value={subject} onChange={(e) => setSubject(e.target.value)} />
          </label>
          <label className="hrms-mail-field">
            <span>Message</span>
            <textarea ref={bodyRef} data-testid="letter-email-body" rows={7} maxLength={5000}
              value={body} onChange={(e) => setBody(e.target.value)} />
          </label>
          <div className="hrms-mail-chips">
            <span className="hrms-mail-chips-label">Insert</span>
            {CHIPS.map(([token, label]) => (
              <button key={token} type="button" className="hrms-mail-chip" title={`Insert ${token}`}
                onMouseDown={(e) => e.preventDefault()} onClick={() => insert(token)}>{label}</button>
            ))}
          </div>
          <p className="hrms-mail-hint">Name, letter type and company are filled in for each person when the email goes out.</p>
          {send && attachment && (
            <div className="hrms-mail-attach" data-testid="letter-email-attachment">
              <span className="hrms-mail-attach-icon"><HrmsIcon name="fileText" size={18} /></span>
              <span className="hrms-mail-attach-name">{attachment}</span>
              <span className="hrms-mail-attach-tag">PDF attached</span>
            </div>
          )}
        </div>

        <div className="hrms-mail-actions">
          <button type="button" className="hrms-mail-btn is-secondary" data-testid="letter-email-save" disabled={!!busy || !filled}
            onClick={() => run('save', () => onSave(subject, body))}>
            {busy === 'save' ? 'Saving…' : send ? 'Save as default' : 'Save template'}
          </button>
          {send && (
            <button type="button" className="hrms-mail-btn is-primary" data-testid="letter-email-send" disabled={!!busy || !filled || !isEmail(to)}
              onClick={() => run('send', () => onSend({ to: to.trim(), subject, body }))}>
              <HrmsIcon name="mail" size={16} /> {busy === 'send' ? 'Sending…' : 'Send email'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
