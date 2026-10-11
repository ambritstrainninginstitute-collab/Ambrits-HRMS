import React from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { QUESTION_TYPES, newQuestion, newSection, isLocked } from './formRules';
import './FormEditor.css';

// Question editor for an application form. Controlled: `sections` in,
// `onChange(sections)` out. `hasApplications` switches Delete to Hide, so
// answers already given keep their question (they are keyed by its id).
// Styled to feel like Google Forms — same interaction model, restyled only.
const move = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

const upArrow = { transform: 'rotate(180deg)' };

// Live, editable preview matching what the applicant actually sees for each
// question type — the Google Forms model: pick the type, the field itself
// becomes the editor (radio/checkbox rows with inline add/remove), not a
// separate raw textarea the HR user has to imagine as a list.
function TypePreview({ q, onChange }) {
  const setOptions = (options) => onChange({ options });
  const updateOption = (i, val) => setOptions(q.options.map((o, oi) => (oi === i ? val : o)));
  const removeOption = (i) => setOptions(q.options.filter((_, oi) => oi !== i));
  const addOption = () => setOptions([...(q.options || []), '']);

  if (q.type === 'choice' || q.type === 'multi') {
    const isRadio = q.type === 'choice';
    return (
      <div className="gform-options-list">
        {(q.options || []).map((opt, i) => (
          <div className="gform-option-row" key={i}>
            <span className={isRadio ? 'gform-option-mark round' : 'gform-option-mark'} />
            <input className="gform-option-input" value={opt} placeholder={`Option ${i + 1}`}
              onChange={(e) => updateOption(i, e.target.value)} />
            <button type="button" className="gform-icon-btn" title="Remove option" onClick={() => removeOption(i)}>
              <HrmsIcon name="x" size={13} />
            </button>
          </div>
        ))}
        {q.allowOther && (
          <div className="gform-option-row">
            <span className={isRadio ? 'gform-option-mark round' : 'gform-option-mark'} />
            <span className="gform-option-other">Other…</span>
          </div>
        )}
        <button type="button" className="gform-add-option-btn" onClick={addOption}>
          <HrmsIcon name="plus" size={12} /> Add option
        </button>
      </div>
    );
  }
  if (q.type === 'paragraph') {
    return <textarea className="gform-preview-field paragraph" rows={3} placeholder="Long answer text" disabled />;
  }
  if (q.type === 'file') {
    return (
      <div className="gform-file-preview">
        <HrmsIcon name="fileText" size={16} />
        <span>Applicant adds a file here</span>
      </div>
    );
  }
  if (q.type === 'checkbox') {
    return (
      <label className="gform-option-row" style={{ marginTop: 2 }}>
        <span className="gform-option-mark" />
        <span className="gform-option-other">{q.label || 'Checkbox label'}</span>
      </label>
    );
  }
  // 'short' and anything else — single-line answer preview
  return <input className="gform-preview-field" placeholder="Short answer text" disabled />;
}

export default function FormEditor({ sections, onChange, hasApplications }) {
  const setSection = (si, patch) => onChange(sections.map((s, i) => (i === si ? { ...s, ...patch } : s)));
  const setQ = (si, qi, patch) =>
    setSection(si, { questions: sections[si].questions.map((q, i) => (i === qi ? { ...q, ...patch } : q)) });
  const removeQ = (si, qi) => setSection(si, { questions: sections[si].questions.filter((_, i) => i !== qi) });

  return (
    <div className="hrms-mod-stack" data-testid="form-editor">
      {sections.map((s, si) => (
        <fieldset key={s.id} className="gform-section-card">
          <div className="gform-section-head">
            <span className="gform-section-num">{si + 1}</span>
            <input className="gform-section-title-input" value={s.title}
              aria-label="Section title" onChange={(e) => setSection(si, { title: e.target.value })} />
            <button type="button" className="gform-icon-btn" title="Move section up" onClick={() => onChange(move(sections, si, -1))}>
              <HrmsIcon name="chevronDown" size={15} style={upArrow} />
            </button>
            <button type="button" className="gform-icon-btn" title="Move section down" onClick={() => onChange(move(sections, si, 1))}>
              <HrmsIcon name="chevronDown" size={15} />
            </button>
            {!s.questions.some(isLocked) && (!hasApplications || !s.questions.length) && (
              <button type="button" className="gform-icon-btn danger" title="Remove section"
                onClick={() => onChange(sections.filter((_, i) => i !== si))}>
                <HrmsIcon name="trash" size={15} />
              </button>
            )}
          </div>

          {s.questions.map((q, qi) => (
            <div key={q.id} className="gform-q-card" data-testid={`q-${q.id}`} style={{ opacity: q.hidden ? 0.55 : 1 }}>
              <input className="gform-q-label-input" placeholder="Question text" value={q.label} aria-label="Question text"
                onChange={(e) => setQ(si, qi, { label: e.target.value })} />

              <TypePreview q={q} onChange={(patch) => setQ(si, qi, patch)} />
              {q.type === 'scale' && (
                <div className="hrms-job-actions" style={{ marginBottom: 10 }}>
                  <input className="hrms-cell-input" placeholder="Label for 1" value={q.lowLabel || ''} onChange={(e) => setQ(si, qi, { lowLabel: e.target.value })} />
                  <input className="hrms-cell-input" placeholder="Label for 5" value={q.highLabel || ''} onChange={(e) => setQ(si, qi, { highLabel: e.target.value })} />
                </div>
              )}

              <div className="gform-q-meta-row">
                <select className="gform-type-select" value={q.type} disabled={isLocked(q)} aria-label="Question type"
                  onChange={(e) => setQ(si, qi, { ...newQuestion(e.target.value), id: q.id, label: q.label, required: q.required })}>
                  {Object.entries(QUESTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                </select>
                <label className="gform-checkbox-label">
                  <input type="checkbox" checked={!!q.required} disabled={isLocked(q)}
                    onChange={(e) => setQ(si, qi, { required: e.target.checked })} /> Required
                </label>
                {(q.type === 'choice' || q.type === 'multi') && (
                  <label className="gform-checkbox-label">
                    <input type="checkbox" checked={!!q.allowOther} onChange={(e) => setQ(si, qi, { allowOther: e.target.checked })} /> Allow "Other"
                  </label>
                )}
                {q.hidden && <span className="hrms-badge badge-draft">Hidden</span>}

                <div className="gform-q-toolbar">
                  <button type="button" className="gform-icon-btn" title="Move up"
                    onClick={() => setSection(si, { questions: move(s.questions, qi, -1) })}>
                    <HrmsIcon name="chevronDown" size={14} style={upArrow} />
                  </button>
                  <button type="button" className="gform-icon-btn" title="Move down"
                    onClick={() => setSection(si, { questions: move(s.questions, qi, 1) })}>
                    <HrmsIcon name="chevronDown" size={14} />
                  </button>
                  {!isLocked(q) && (hasApplications
                    ? <button type="button" className="hrms-btn-sm btn-print" onClick={() => setQ(si, qi, { hidden: !q.hidden })}>{q.hidden ? 'Show' : 'Hide'}</button>
                    : <button type="button" className="gform-icon-btn danger" title="Delete question" onClick={() => removeQ(si, qi)}>
                        <HrmsIcon name="trash" size={14} />
                      </button>)}
                </div>
              </div>
            </div>
          ))}

          <button type="button" className="gform-add-q-btn"
            onClick={() => setSection(si, { questions: [...s.questions, newQuestion()] })}>
            <HrmsIcon name="plus" size={14} /> Add question
          </button>
        </fieldset>
      ))}
      <button type="button" className="gform-add-section-btn" onClick={() => onChange([...sections, newSection()])}>
        <HrmsIcon name="plus" size={15} /> Add section
      </button>
    </div>
  );
}
