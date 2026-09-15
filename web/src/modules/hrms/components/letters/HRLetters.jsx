import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import {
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

  useEffect(() => {
    const unsubscribe = db.subscribeToLetters((data) => setGenerated(data || []));
    return () => unsubscribe && unsubscribe();
  }, []);

  const template = LETTER_TEMPLATES.find((t) => t.id === templateId);
  const people = useMemo(
    () => [
      ...staff.map((e) => ({ id: e.employeeId, name: `${e.name} (${e.employeeId})`, kind: 'Employee', emp: e })),
      ...(candidates || []).map((c) => ({ id: c.id, name: `${c.name} (Candidate)`, kind: 'Candidate', emp: null, cand: c })),
    ],
    [staff, candidates],
  );

  React.useEffect(() => {
    if ((!subjectId || !people.some((p) => p.id === subjectId)) && people.length > 0) {
      setSubjectId(people[0].id);
    }
  }, [people, subjectId]);

  const person = people.find((p) => p.id === subjectId) || people[0];

  const salaryBreakup = (base) => {
    const b = Math.round((Number(base) || 0) * 0.5);
    const hra = Math.round((Number(base) || 0) * 0.2);
    const allowances = Math.max(Number(base) || 0, b + hra) - b - hra;
    return { basic: b, hra, allowances };
  };

  const getRelativeDate7 = () => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return fmtDate(d.toISOString());
  };

  const prefill = (fieldName) => {
    const e = person && person.emp;
    if (!e) {
      const cand = (candidates || []).find((c) => c.id === subjectId) || (person && person.cand);
      if (fieldName === 'position') return cand ? cand.position : '—';
      if (fieldName === 'salary') return cand && cand.expectedSalary ? inr(cand.expectedSalary) : '—';
      if (fieldName === 'joiningDate') return 'a mutually agreed date';
      if (fieldName === 'employeeId') return '(to be allotted on joining)';
      if (fieldName === 'department') return cand ? cand.department : '—';
      if (fieldName === 'location') return 'Main Campus, Himayatnagar, Hyderabad';
      if (fieldName === 'validTill') return getRelativeDate7();
      return '';
    }
    switch (fieldName) {
      case 'employeeId': return e.employeeId || '—';
      case 'panNumber': return e.panNumber || '(PAN not on file)';
      case 'dateOfBirth': return e.dateOfBirth ? fmtDate(e.dateOfBirth) : '—';
      case 'email': return e.email || '—';
      case 'phone': return e.phone || '—';
      case 'department': return e.department || '—';
      case 'position': return e.designation;
      case 'newPosition': return 'Senior ' + e.designation;
      case 'salary': return inr(e.baseSalary);
      case 'newSalary': return inr(Math.round(e.baseSalary * 1.12));
      case 'oldSalary': return inr(e.baseSalary);
      case 'joiningDate': return fmtDate(e.joiningDate);
      case 'employmentType': return e.employmentType || 'Full-Time';
      case 'manager': return e.manager || '—';
      case 'effectiveDate': return fmtDate(new Date().toISOString());
      case 'lastWorkingDate': return e.expectedExitDate ? fmtDate(e.expectedExitDate) : fmtDate(new Date().toISOString());
      case 'probationMonths': return '3 (three)';
      case 'location': return e.workLocation || 'Main Campus, Himayatnagar, Hyderabad';
      case 'purpose': return 'official record / submission to the concerned authority';
      case 'validTill': return getRelativeDate7();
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
    db.createLetter({
      templateId: template.id,
      templateName: template.name,
      employeeId: person.kind === 'Employee' ? person.id : null,
      employeeName: person.name,
      generatedAt: new Date().toISOString().slice(0, 10),
      generatedBy: 'HR Desk',
      status: 'Downloaded',
    }).catch((err) => console.warn('[HRLetters] Failed to save letter history:', err));
  };

  const letterBody = () => {
    if (!preview) return null;
    const { person: p, values = {}, template: t } = preview;
    if (!p || !t) return null;
    const pName = p.name || '';
    const salutation = p.kind === 'Employee'
      ? `Dear ${pName.split(' ')[0] || 'Team Member'},`
      : `Dear ${pName.replace(' (Candidate)', '').split(' ')[0] || 'Candidate'},`;
    const cleanName = pName.replace(' (Candidate)', '');
    const bu = salaryBreakup(p.emp?.baseSalary);
    const bodies = {
      'LT-OFF': (
        <>
          <p>{salutation}</p>
          <p>We are pleased to offer you employment with {COMPANY} for the position of <strong>{values.position}</strong> in the <strong>{values.department}</strong> department, based at {values.location}.</p>
          <p>Your annual Cost to Company (CTC) will be <strong>{values.salary} per month</strong>, subject to statutory deductions as applicable. Your tentative date of joining is <strong>{values.joiningDate}</strong>.</p>
          <p>This offer is valid till <strong>{values.validTill}</strong> and is subject to satisfactory verification of documents, educational qualifications, and prior employment references. This offer does not constitute a contract of employment until formal acceptance and completion of joining formalities.</p>
          <p>Kindly sign and return a copy of this letter to confirm your acceptance.</p>
        </>
      ),
      'LT-APT': (
        <>
          <p>{salutation}</p>
          <p>Further to your acceptance of our offer, we are pleased to confirm your appointment as <strong>{values.position}</strong>, {values.department}, with {COMPANY}, with effect from <strong>{values.joiningDate}</strong>.</p>
          <p>Your Employee ID is <strong>{values.employeeId}</strong> and PAN on record is <strong>{values.panNumber}</strong>. You will report to <strong>{values.manager}</strong>. Your employment type is <strong>{values.employmentType}</strong>.</p>
          <p>You will be on probation for a period of <strong>{values.probationMonths}</strong> from the date of joining, during which either party may terminate this appointment with 7 days' written notice. On successful completion of probation, your services will be confirmed in writing.</p>
          <p>Your consolidated monthly remuneration will be <strong>{values.salary}</strong>, subject to applicable statutory deductions (PF/ESI/TDS as applicable) and institute policy.</p>
          <p>You shall be governed by the institute's Code of Conduct, confidentiality obligations, and HR policies as amended from time to time. Post confirmation, your notice period for resignation/termination shall be 30 (thirty) days or as specified in the HR policy.</p>
          <p>We welcome you to {COMPANY} and look forward to a long and mutually rewarding association.</p>
        </>
      ),
      'LT-INC': (
        <>
          <p>{salutation}</p>
          <p>We are pleased to inform you that, in recognition of your performance and contribution, your compensation has been revised as follows, effective <strong>{values.effectiveDate}</strong>:</p>
          <table className="hrms-letter-table">
            <tbody>
              <tr><td>Employee ID</td><td>{values.employeeId}</td></tr>
              <tr><td>Previous Monthly Salary</td><td>{values.oldSalary}</td></tr>
              <tr><td>Revised Monthly Salary</td><td><strong>{values.newSalary}</strong></td></tr>
              <tr><td>Effective From</td><td>{values.effectiveDate}</td></tr>
            </tbody>
          </table>
          <p>All other terms and conditions of your employment remain unchanged. We appreciate your continued dedication and look forward to your ongoing contribution to {COMPANY}.</p>
        </>
      ),
      'LT-EXP': (
        <>
          <p>TO WHOMSOEVER IT MAY CONCERN</p>
          <p>This is to certify that <strong>{cleanName}</strong> (Employee ID: <strong>{values.employeeId}</strong>) was employed with {COMPANY} as <strong>{values.position}</strong> from <strong>{values.joiningDate}</strong> to <strong>{values.lastWorkingDate}</strong>.</p>
          <p>During the tenure of employment, their conduct and performance were found to be satisfactory. This certificate is issued on request for whatever purpose it may serve.</p>
          <p>We wish them success in all future endeavors.</p>
        </>
      ),
      'LT-REL': (
        <>
          <p>TO WHOMSOEVER IT MAY CONCERN</p>
          <p>This is to certify that <strong>{cleanName}</strong> (Employee ID: <strong>{values.employeeId}</strong>) was employed with {COMPANY} as <strong>{values.position}</strong> from <strong>{values.joiningDate}</strong> and has been relieved from services with effect from <strong>{values.lastWorkingDate}</strong>, upon completion of due exit formalities.</p>
          <p>All dues, if any, stand settled as part of Full &amp; Final Settlement, and the necessary clearance from all departments has been obtained.</p>
          <p>We place on record our appreciation for their services and wish them success in their future endeavors.</p>
        </>
      ),
      'LT-SAL': (
        <>
          <p>TO WHOMSOEVER IT MAY CONCERN</p>
          <p>This is to certify that <strong>{cleanName}</strong> (Employee ID: <strong>{values.employeeId}</strong>, PAN: <strong>{values.panNumber}</strong>) is presently employed with {COMPANY} as <strong>{values.position}</strong> and draws the following monthly salary:</p>
          <table className="hrms-letter-table">
            <tbody>
              <tr><td>Basic Salary</td><td>{inr(bu.basic)}</td></tr>
              <tr><td>House Rent Allowance (HRA)</td><td>{inr(bu.hra)}</td></tr>
              <tr><td>Other Allowances</td><td>{inr(bu.allowances)}</td></tr>
              <tr><td><strong>Gross Monthly Salary</strong></td><td><strong>{values.salary}</strong></td></tr>
            </tbody>
          </table>
          <p>This certificate is issued on the employee's request for {values.purpose}.</p>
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
          <select className="hrms-stage-select" value={subjectId} onChange={(e) => setSubjectId(e.target.value)} disabled={people.length === 0}>
            {people.length === 0 && <option value="">No staff/candidates available</option>}
            {people.map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
          <button type="button" className="hrms-btn-sm btn-pay" onClick={generate} disabled={people.length === 0}>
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
            <HrmsIcon name="idCard" size={16} /> Letter Preview — {preview.template?.name || 'HR Letter'}
            <button type="button" className="hrms-btn-sm btn-print no-print" onClick={() => window.print()}>
              <HrmsIcon name="printer" size={13} /> Print / Download
            </button>
          </h3>
          <div className="hrms-letter-sheet">
            <div className="hrms-letter-head">
              <div className="hrms-letter-brand">{COMPANY.toUpperCase()}</div>
              <div className="hrms-letter-sub">Himayatnagar, Hyderabad 500029 • ambritstraininghub@gmail.com • +91 93919 93919</div>
            </div>
            <div className="hrms-letter-date">
              Ref: AMB/HR/{preview?.template?.id}/{new Date().getFullYear()}-{String(new Date().getMonth() + 1).padStart(2, '0')}
              <br />Date: {fmtDate(new Date().toISOString())}
            </div>
            <div className="hrms-letter-to">
              <strong>{(preview?.person?.name || 'Recipient').replace(' (Candidate)', '')}</strong>
              {preview?.person?.kind === 'Employee' && preview?.values?.employeeId && (
                <><br />Employee ID: {preview.values.employeeId}</>
              )}
            </div>
            <div className="hrms-letter-subject">
              <strong>Subject: {preview?.template?.name || 'Official Letter'}</strong>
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
