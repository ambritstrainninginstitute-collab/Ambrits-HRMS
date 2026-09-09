import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import {
  initialEmployees,
  LETTER_TEMPLATES,
} from '../../mockData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : '—';

const COMPANY = 'Ambrits IELTS & PTE Training Institute';

/**
 * MODULE 13 — HR Letters
 * Formal institute letters generator: Offer, Appointment, Increment,
 * Experience, Relieving, Salary Certificate. Print / download as styled PDF.
 */
export default function HRLetters({ employees = [], candidates = [] }) {
  const staff = useMemo(() => (employees && employees.length > 0 ? employees : []), [employees]);
  const [templateId, setTemplateId] = useState(LETTER_TEMPLATES[0].id);
  const [subjectId, setSubjectId] = useState(staff[0]?.employeeId || 'AMB-001'); // employee or candidate
  const [fields, setFields] = useState({});
  const [generated, setGenerated] = useState([]);
  const [preview, setPreview] = useState(null);

  const template = LETTER_TEMPLATES.find((t) => t.id === templateId);
  const people = useMemo(
    () => [
      ...staff.map((e) => ({ id: e.employeeId, name: `${e.name} (${e.employeeId})`, kind: 'Employee', emp: e })),
      ...(candidates || []).map((c) => ({ id: c.id, name: `${c.name} (Candidate)`, kind: 'Candidate', emp: null, cand: c })),
    ],
    [staff, candidates],
  );
  const person = people.find((p) => p.id === subjectId) || people[0];

  const prefill = (fieldName) => {
    const e = person && person.emp;
    if (!e) {
      const cand = (candidates || []).find((c) => c.id === subjectId) || (person && person.cand);
      if (fieldName === 'position') return cand ? cand.position : '—';
      if (fieldName === 'salary') return cand && cand.expectedSalary ? inr(cand.expectedSalary) : '—';
      if (fieldName === 'joiningDate') return 'a mutually agreed date';
      return '';
    }
    switch (fieldName) {
      case 'position': return e.designation;
      case 'newPosition': return 'Senior ' + e.designation;
      case 'salary': return inr(e.baseSalary);
      case 'newSalary': return inr(Math.round(e.baseSalary * 1.12));
      case 'oldSalary': return inr(e.baseSalary);
      case 'joiningDate': return fmtDate(e.joiningDate);
      case 'effectiveDate': return 'October 1, 2026';
      case 'lastWorkingDate': return e.expectedExitDate ? fmtDate(e.expectedExitDate) : fmtDate(new Date().toISOString());
      case 'probationMonths': return '3 (three)';
      case 'location': return e.workLocation;
      case 'purpose': return 'official record / submission to the concerned authority';
      default: return '';
    }
  };

  const fieldValue = (fieldName) =>
    fields[`${templateId}.${fieldName}`] ?? prefill(fieldName);

  const generate = () => {
    setPreview({
      template,
      person,
      values: Object.fromEntries(template.fields.map((f) => [f, fieldValue(f)])),
    });
    setGenerated((prev) => [
      {
        id: `LTR-${prev.length + 10}`,
        templateId: template.id,
        templateName: template.name,
        employeeId: person.kind === 'Employee' ? person.id : null,
        employeeName: person.name,
        generatedAt: new Date().toISOString().slice(0, 10),
        generatedBy: 'HR Desk',
        status: 'Downloaded',
      },
      ...prev,
    ]);
  };

  const letterBody = () => {
    if (!preview) return null;
    const { person: p, values = {}, template: t } = preview;
    if (!p || !t) return null;
    const pName = p.name || '';
    const salutation = p.kind === 'Employee'
      ? `Dear ${pName.split(' ')[0] || 'Team Member'},`
      : `Dear ${pName.replace(' (Candidate)', '').split(' ')[0] || 'Candidate'},`;
    const bodies = {
      'LT-OFF': (
        <>
          <p>We are pleased to offer you the position of <strong>{values.position}</strong> at {COMPANY}, {values.location}. Your annual compensation will be {values.salary}, with your tentative joining date being {values.joiningDate}.</p>
          <p>Please sign and return this letter to confirm your acceptance of the offer.</p>
        </>
      ),
      'LT-APT': (
        <>
          <p>This letter confirms your appointment as <strong>{values.position}</strong> at {COMPANY} with effect from {values.joiningDate}. Your probation period will be {values.probationMonths}, during which your remuneration will be {values.salary}.</p>
          <p>Welcome aboard.</p>
        </>
      ),
      'LT-PRO': (
        <>
          <p>We are delighted to promote you to <strong>{values.newPosition}</strong>, effective {values.effectiveDate}. Your revised compensation will be {values.newSalary}.</p>
          <p>Congratulations on your well-deserved promotion.</p>
        </>
      ),
      'LT-INC': (
        <>
          <p>Based on your performance review, your compensation is revised from {values.oldSalary} to <strong>{values.newSalary}</strong> per month, effective {values.effectiveDate}.</p>
          <p>Keep up the excellent work.</p>
        </>
      ),
      'LT-EXP': (
        <>
          <p>This is to certify that <strong>{p.kind === 'Employee' ? `${p.name}` : p.name.replace(' (Candidate)', '')}</strong> was associated with {COMPANY} in the capacity of <strong>{values.position}</strong>, and their association concluded on {values.lastWorkingDate}.</p>
          <p>We wish them success in future endeavors.</p>
        </>
      ),
      'LT-REL': (
        <>
          <p>This is to confirm that <strong>{p.name}</strong> has been relieved from the services of {COMPANY} effective {values.lastWorkingDate}, having served as <strong>{values.position}</strong>. All dues have been settled and clearance completed.</p>
        </>
      ),
      'LT-SAL': (
        <>
          <p>This is to certify that <strong>{p.name}</strong> is employed with {COMPANY} and draws a monthly salary of <strong>{values.salary}</strong>. This certificate is issued for {values.purpose}.</p>
        </>
      ),
      'LT-EMP': (
        <>
          <p>This is to certify that <strong>{p.name}</strong> is currently employed with {COMPANY} as <strong>{values.position}</strong>. This certificate is issued for {values.purpose} on the employee's request.</p>
        </>
      ),
    };
    return bodies[t.id] || <p>Letter content for {t.name}.</p>;
  };

  return (
    <div className="hrms-mod-stack">
      {/* ── Template picker ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="fileText" size={16} /> Letter Templates</h3>
        <div className="hrms-ltr-grid">
          {LETTER_TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`hrms-ltr-card ${templateId === t.id ? 'active' : ''}`}
              onClick={() => setTemplateId(t.id)}
            >
              <HrmsIcon name={t.icon} size={18} />
              <span>{t.name}</span>
            </button>
          ))}
        </div>

        {/* ── Subject + generate ── */}
        <div className="hrms-ltr-controls">
          <select className="hrms-stage-select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button type="button" className="hrms-btn-sm btn-pay" onClick={generate}>
            <HrmsIcon name="printer" size={13} /> Generate &amp; Preview
          </button>
        </div>

        {/* ── Editable fields ── */}
        {template && (
          <div className="hrms-form-2col hrms-mt">
            {template.fields.map((f) => (
              <label key={f}>
                {f.replace(/([A-Z])/g, ' $1').replace(/^./, (s) => s.toUpperCase())}
                <input
                  type="text"
                  className="hrms-cell-input"
                  value={fieldValue(f)}
                  onChange={(e) =>
                    setFields((prev) => ({ ...prev, [`${templateId}.${f}`]: e.target.value }))
                  }
                />
              </label>
            ))}
          </div>
        )}
      </div>

      {/* ── Letter preview ── */}
      {preview && (
        <div className="hrms-card">
          <h3 className="hrms-card-title">
            <HrmsIcon name="idCard" size={16} /> Letter Preview — {preview.template.name}
            <button type="button" className="hrms-btn-sm btn-print no-print" onClick={() => window.print()}>
              <HrmsIcon name="printer" size={13} /> Print / Download
            </button>
          </h3>
          <div className="hrms-letter-sheet">
            <div className="hrms-letter-head">
              <div className="hrms-letter-brand">{COMPANY.toUpperCase()}</div>
              <div className="hrms-letter-sub">Himayatnagar, Hyderabad 500029 • ambritstraininghub@gmail.com • +91 93919 93919</div>
            </div>
            <div className="hrms-letter-date">{fmtDate(new Date().toISOString())}</div>
            <div className="hrms-letter-to">
              <strong>{preview.person.name.replace(' (Candidate)', '')}</strong>
            </div>
            <div className="hrms-letter-subject">
              <strong>Subject: {preview.template.name}</strong>
            </div>
            {letterBody()}
            <div className="hrms-letter-sign">
              <div className="hrms-letter-sign-line">Authorized Signatory — HR</div>
              <div className="hrms-letter-sign-line">{COMPANY}</div>
            </div>
          </div>
        </div>
      )}

      {/* ── Generation log ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="clock" size={16} /> Generation Log</h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr><th>Letter</th><th>For</th><th>Generated</th><th>By</th><th>Status</th></tr>
            </thead>
            <tbody>
              {generated.length === 0 && (
                <tr>
                  <td colSpan="5" className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '20px' }}>
                    No letters generated yet.
                  </td>
                </tr>
              )}
              {generated.map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.templateName}</strong></td>
                  <td>{l.employeeName}</td>
                  <td>{fmtDate(l.generatedAt)}</td>
                  <td>{l.generatedBy}</td>
                  <td>
                    <span className={`hrms-badge ${l.status === 'Sent' ? 'badge-paid' : 'badge-draft'}`}>{l.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
