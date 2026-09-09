import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import {
  initialEmployees,
  DOCUMENT_CATEGORIES,
} from '../../mockData';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const daysUntil = (d) => {
  if (!d) return null;
  return Math.ceil((new Date(d) - new Date()) / 86400000);
};

/**
 * MODULE 12 — Employee Documents
 * Digital storage for resumes, identity docs, letters, salary documents,
 * certificates and agreements — with categories, access permissions,
 * expiry tracking and download.
 */
export default function EmployeeDocuments({ employees = [] }) {
  const staff = useMemo(() => (employees && employees.length > 0 ? employees : []), [employees]);
  const [docs, setDocs] = useState([]);
  const [catFilter, setCatFilter] = useState('All');
  const [empFilter, setEmpFilter] = useState('All');

  const filtered = useMemo(
    () =>
      docs.filter(
        (d) =>
          (catFilter === 'All' || d.category === catFilter) &&
          (empFilter === 'All' || d.employeeId === empFilter),
      ),
    [docs, catFilter, empFilter],
  );

  const expiring = docs.filter((d) => {
    const days = daysUntil(d.expiryDate);
    return days != null && days <= 120;
  });

  const upload = (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const name = fd.get('name');
    if (!name) return;
    setDocs((prev) => [
      {
        id: `DOC-${prev.length + 20}`,
        employeeId: fd.get('employeeId'),
        name,
        category: fd.get('category'),
        uploadedAt: new Date().toISOString().slice(0, 10),
        expiryDate: fd.get('expiryDate') || null,
        access: fd.get('access'),
        sizeKb: 280,
      },
      ...prev,
    ]);
    e.target.reset();
  };

  const handleDownload = (d) => {
    const text = `AMBRITS IELTS & PTE TRAINING INSTITUTE\nDocument Vault Archive\n\nTitle: ${d.name}\nCategory: ${d.category}\nEmployee ID: ${d.employeeId}\nUploaded: ${d.uploadedAt}\nAccess Level: ${d.access}\nStatus: Verified\n\n[Official Educational Record — Ambrits HRMS Repository]`;
    const blob = new Blob([text], { type: 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = d.name.endsWith('.pdf') || d.name.endsWith('.txt') ? d.name : `${d.name}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="hrms-mod-stack">
      {/* ── Filters + upload ── */}
      <div className="hrms-doc-toolbar">
        <div className="hrms-filter-pills">
          {['All', ...DOCUMENT_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              className={`hrms-filter-pill ${catFilter === c ? 'active' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              {c}
            </button>
          ))}
        </div>
        <select
          className="hrms-stage-select"
          value={empFilter}
          onChange={(e) => setEmpFilter(e.target.value)}
        >
          <option value="All">All employees</option>
          {staff.map((e) => (
            <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId})</option>
          ))}
        </select>
      </div>

      {expiring.length > 0 && (
        <div className="hrms-banner-info hrms-banner-warn">
          <HrmsIcon name="alertTriangle" size={18} className="hrms-banner-ic" />
          <strong>Expiry tracking:</strong> {expiring.length} document(s) expire within
          120 days — {expiring.map((d) => d.name).join(', ')}
        </div>
      )}

      {/* ── Documents table ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="folder" size={16} /> Document Register
          <span className="hrms-count-chip">{filtered.length} shown</span>
        </h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Document</th>
                <th>Employee</th>
                <th>Category</th>
                <th>Uploaded</th>
                <th>Expiry</th>
                <th>Access</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan="7" className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '20px' }}>
                    No employee documents found.
                  </td>
                </tr>
              )}
              {filtered.map((d) => {
                const emp = staff.find((x) => x.employeeId === d.employeeId);
                const days = daysUntil(d.expiryDate);
                const expiringSoon = days != null && days <= 120;
                return (
                  <tr key={d.id}>
                    <td>
                      <span className="hrms-doc-cell">
                        <HrmsIcon name="fileText" size={14} />
                        <strong>{d.name}</strong>
                        <small>{d.sizeKb} KB</small>
                      </span>
                    </td>
                    <td>{emp ? emp.name : d.employeeId}</td>
                    <td><span className="hrms-dept-pill">{d.category}</span></td>
                    <td>{fmtDate(d.uploadedAt)}</td>
                    <td>
                      {d.expiryDate ? (
                        <span className={expiringSoon ? 'hrms-expiry-warn' : ''}>
                          {fmtDate(d.expiryDate)}
                        </span>
                      ) : '—'}
                    </td>
                    <td>
                      <span className={`hrms-badge ${d.access === 'HR Only' ? 'badge-draft' : 'badge-paid'}`}>
                        {d.access}
                      </span>
                    </td>
                    <td>
                      <button type="button" className="hrms-btn-sm btn-print" title="Download Document" onClick={() => handleDownload(d)}>
                        <HrmsIcon name="downloadIn" size={13} /> Download
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Upload ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="downloadIn" size={16} /> Upload Document</h3>
        <form className="hrms-apply-form hrms-form-wrap" onSubmit={upload}>
          <select name="employeeId" className="hrms-stage-select" defaultValue={staff[0]?.employeeId || 'AMB-001'}>
            {staff.map((e) => (
              <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId})</option>
            ))}
          </select>
          <input name="name" className="hrms-cell-input hrms-grow" placeholder="Document file name (e.g. Degree Certificate.pdf)" />
          <select name="category" className="hrms-stage-select" defaultValue={DOCUMENT_CATEGORIES[0]}>
            {DOCUMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input name="expiryDate" type="date" className="hrms-cell-input" title="Expiry (optional)" />
          <select name="access" className="hrms-stage-select" defaultValue="HR + Employee">
            <option value="HR Only">HR Only</option>
            <option value="HR + Employee">HR + Employee</option>
          </select>
          <button type="submit" className="hrms-btn-sm btn-pay hrms-submit-btn">Upload</button>
        </form>
      </div>
    </div>
  );
}
