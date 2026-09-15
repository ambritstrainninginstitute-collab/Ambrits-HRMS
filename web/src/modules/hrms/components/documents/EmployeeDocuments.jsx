import React, { useMemo, useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import {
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
  const [isUploading, setIsUploading] = useState(false);

  useEffect(() => {
    let active = true;
    db.getDocuments(empFilter).then((data) => {
      if (active && Array.isArray(data)) {
        setDocs(data);
      }
    }).catch(err => console.warn('[EmployeeDocuments] Read error:', err));
    return () => { active = false; };
  }, [empFilter]);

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

  const upload = async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target);
    const file = e.target.fileInput?.files?.[0];
    const name = (fd.get('name') || file?.name || '').trim();
    if (!name) {
      toast.warning('Name Required', 'Please enter a document name or choose a file.');
      return;
    }

    const metadata = {
      employeeId: fd.get('employeeId'),
      name,
      category: fd.get('category') || 'General',
      expiryDate: fd.get('expiryDate') || null,
      access: fd.get('access') || 'HR + Employee',
      sizeKb: file ? Math.round(file.size / 1024) : 280,
    };

    setIsUploading(true);
    try {
      const created = await db.uploadDocument(file, metadata);
      setDocs((prev) => [created, ...prev]);
      e.target.reset();
      toast.success('Document Uploaded', `"${name}" stored in Document Vault`);
    } catch (err) {
      console.warn('Failed to upload document:', err);
      toast.error('Upload Failed', err?.message || 'Could not store document');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (d) => {
    if (!window.confirm(`Delete document "${d.name}"?`)) return;
    const prevDocs = [...docs];
    setDocs((prev) => prev.filter((item) => item.id !== d.id));
    try {
      await db.deleteDocument(d.id, d.storagePath);
      toast.success('Document Deleted', `"${d.name}" removed from vault`);
    } catch (err) {
      console.warn('Failed to delete document:', err);
      setDocs(prevDocs);
      toast.error('Delete Failed', err?.message || 'Could not delete document');
    }
  };

  const handleDownload = (d) => {
    if (d.downloadUrl) {
      window.open(d.downloadUrl, '_blank');
      return;
    }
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
                      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                        <button type="button" className="hrms-btn-sm btn-print" title="Download Document" onClick={() => handleDownload(d)}>
                          <HrmsIcon name="downloadIn" size={13} /> Download
                        </button>
                        <button type="button" className="hrms-btn-sm btn-undo" style={{ color: '#dc2626' }} title="Delete Document" onClick={() => handleDelete(d)}>
                          ✕
                        </button>
                      </div>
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
          <input
            name="fileInput"
            type="file"
            className="hrms-cell-input"
            style={{ maxWidth: '200px' }}
          />
          <input name="name" className="hrms-cell-input hrms-grow" placeholder="Document title / file name (e.g. Degree Certificate.pdf)" />
          <select name="category" className="hrms-stage-select" defaultValue={DOCUMENT_CATEGORIES[0]}>
            {DOCUMENT_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <input name="expiryDate" type="date" className="hrms-cell-input" title="Expiry (optional)" />
          <select name="access" className="hrms-stage-select" defaultValue="HR + Employee">
            <option value="HR Only">HR Only</option>
            <option value="HR + Employee">HR + Employee</option>
          </select>
          <button
            type="submit"
            disabled={isUploading}
            className="hrms-btn-sm btn-pay hrms-submit-btn"
            style={{ opacity: isUploading ? 0.7 : 1, cursor: isUploading ? 'not-allowed' : 'pointer' }}
          >
            {isUploading ? 'Uploading...' : 'Upload'}
          </button>
        </form>
      </div>
    </div>
  );
}
