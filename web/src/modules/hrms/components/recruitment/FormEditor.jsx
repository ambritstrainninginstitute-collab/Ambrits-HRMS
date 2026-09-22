import React from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { QUESTION_TYPES, newQuestion, newSection, isLocked } from './formRules';

// Question editor for an application form. Controlled: `sections` in,
// `onChange(sections)` out. `hasApplications` switches Delete to Hide, so
// answers already given keep their question (they are keyed by its id).
const move = (arr, i, d) => {
  const j = i + d;
  if (j < 0 || j >= arr.length) return arr;
  const next = [...arr];
  [next[i], next[j]] = [next[j], next[i]];
  return next;
};

const upArrow = { transform: 'rotate(180deg)' };

export default function FormEditor({ sections, onChange, hasApplications }) {
  const setSection = (si, patch) => onChange(sections.map((s, i) => (i === si ? { ...s, ...patch } : s)));
  const setQ = (si, qi, patch) =>
    setSection(si, { questions: sections[si].questions.map((q, i) => (i === qi ? { ...q, ...patch } : q)) });
  const removeQ = (si, qi) => setSection(si, { questions: sections[si].questions.filter((_, i) => i !== qi) });

  return (
    <div className="hrms-mod-stack" data-testid="form-editor">
      {sections.map((s, si) => (
        <fieldset key={s.id} className="hrms-card hrms-form-section-card">
          <div className="hrms-job-actions hrms-section-head">
            <span className="hrms-section-num">{si + 1}</span>
            <input className="hrms-cell-input hrms-section-title-input" style={{ flex: 1, fontWeight: 700 }} value={s.title}
              aria-label="Section title" onChange={(e) => setSection(si, { title: e.target.value })} />
            <button type="button" className="hrms-icon-btn" title="Move section up" onClick={() => onChange(move(sections, si, -1))}>
              <HrmsIcon name="chevronDown" size={14} style={upArrow} />
            </button>
            <button type="button" className="hrms-icon-btn" title="Move section down" onClick={() => onChange(move(sections, si, 1))}>
              <HrmsIcon name="chevronDown" size={14} />
            </button>
            {!s.questions.some(isLocked) && (!hasApplications || !s.questions.length) && (
              <button type="button" className="hrms-icon-btn hrms-icon-btn-danger" title="Remove section"
                onClick={() => onChange(sections.filter((_, i) => i !== si))}>
                <HrmsIcon name="trash" size={14} />
              </button>
            )}
          </div>

          {s.questions.map((q, qi) => (
            <div key={q.id} className="hrms-job-actions hrms-question-row" data-testid={`q-${q.id}`}
              style={{ alignItems: 'flex-start', opacity: q.hidden ? 0.5 : 1 }}>
              <div style={{ flex: 1, display: 'grid', gap: 6 }}>
                <input className="hrms-cell-input" placeholder="Question text" value={q.label} aria-label="Question text"
                  onChange={(e) => setQ(si, qi, { label: e.target.value })} />
                <div className="hrms-job-actions">
                  <select className="hrms-stage-select" value={q.type} disabled={isLocked(q)} aria-label="Question type"
                    onChange={(e) => setQ(si, qi, { ...newQuestion(e.target.value), id: q.id, label: q.label, required: q.required })}>
                    {Object.entries(QUESTION_TYPES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
                  </select>
                  <label style={{ fontSize: 12 }}>
                    <input type="checkbox" checked={!!q.required} disabled={isLocked(q)}
                      onChange={(e) => setQ(si, qi, { required: e.target.checked })} /> Required
                  </label>
                  {(q.type === 'choice' || q.type === 'multi') && (
                    <label style={{ fontSize: 12 }}>
                      <input type="checkbox" checked={!!q.allowOther} onChange={(e) => setQ(si, qi, { allowOther: e.target.checked })} /> Allow "Other"
                    </label>
                  )}
                  {q.hidden && <span className="hrms-badge badge-draft">Hidden</span>}
                </div>
                {(q.type === 'choice' || q.type === 'multi') && (
                  <textarea className="hrms-cell-input" rows={3} placeholder="Options — one per line" aria-label="Options"
                    value={(q.options || []).join('\n')}
                    onChange={(e) => setQ(si, qi, { options: e.target.value.split('\n') })}
                    onBlur={(e) => setQ(si, qi, { options: e.target.value.split('\n').map((o) => o.trim()).filter(Boolean) })} />
                )}
                {q.type === 'scale' && (
                  <div className="hrms-job-actions">
                    <input className="hrms-cell-input" placeholder="Label for 1" value={q.lowLabel || ''} onChange={(e) => setQ(si, qi, { lowLabel: e.target.value })} />
                    <input className="hrms-cell-input" placeholder="Label for 5" value={q.highLabel || ''} onChange={(e) => setQ(si, qi, { highLabel: e.target.value })} />
                  </div>
                )}
              </div>
              <button type="button" className="hrms-icon-btn" title="Move up"
                onClick={() => setSection(si, { questions: move(s.questions, qi, -1) })}>
                <HrmsIcon name="chevronDown" size={13} style={upArrow} />
              </button>
              <button type="button" className="hrms-icon-btn" title="Move down"
                onClick={() => setSection(si, { questions: move(s.questions, qi, 1) })}>
                <HrmsIcon name="chevronDown" size={13} />
              </button>
              {!isLocked(q) && (hasApplications
                ? <button type="button" className="hrms-btn-sm btn-print" onClick={() => setQ(si, qi, { hidden: !q.hidden })}>{q.hidden ? 'Show' : 'Hide'}</button>
                : <button type="button" className="hrms-icon-btn hrms-icon-btn-danger" title="Delete question" onClick={() => removeQ(si, qi)}>
                    <HrmsIcon name="trash" size={13} />
                  </button>)}
            </div>
          ))}

          <button type="button" className="hrms-btn-sm btn-pay hrms-mt"
            onClick={() => setSection(si, { questions: [...s.questions, newQuestion()] })}>+ Question</button>
        </fieldset>
      ))}
      <button type="button" className="hrms-btn-sm btn-undo" onClick={() => onChange([...sections, newSection()])}>+ Section</button>
    </div>
  );
}
