import React, { useState, useMemo, useEffect, useRef } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import { firestore } from '../../../../config/firebase';
import { collection, onSnapshot } from 'firebase/firestore';

const DOC_CATEGORIES = [
  'Resume', 'Identity', 'Offer Letter', 'Appointment Letter', 
  'Experience Letter', 'Relieving Letter', 'Salary Documents', 
  'Certificates', 'Agreements', 'KYC', 'General'
];

const ALLOWED_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'];
const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

const fmtDate = (d) => {
  if (!d) return '—';
  try {
    const dateObj = d?.toDate ? d.toDate() : new Date(d);
    return dateObj.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
  } catch(e) {
    return '—';
  }
};

const daysUntil = (d) => {
  if (!d) return null;
  const dateObj = d?.toDate ? d.toDate() : new Date(d);
  return Math.ceil((dateObj - new Date()) / 86400000);
};

export default function EmployeeDocuments({ employees = [] }) {
  const staff = useMemo(() => (employees && employees.length > 0 ? employees : []), [employees]);
  const [docs, setDocs] = useState([]);
  
  // Filters & State
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('All');
  const [empFilter, setEmpFilter] = useState('All');
  const [sortConfig, setSortConfig] = useState({ key: 'uploadedAt', dir: 'desc' });
  const [selectedDocs, setSelectedDocs] = useState([]);
  
  // Modals
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showPreviewModal, setShowPreviewModal] = useState(null);
  const [isUploading, setIsUploading] = useState(false);

  // Form State
  const fileInputRef = useRef(null);
  const [uploadData, setUploadData] = useState({
    file: null,
    name: '',
    category: 'Identity',
    employeeId: '',
    expiryDate: '',
    access: 'HR + Employee'
  });

  // Real-time listener
  useEffect(() => {
    const unsub = onSnapshot(
      collection(firestore, 'hrms_documents'),
      (snap) => {
        const list = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setDocs(list);
      },
      (err) => {
        console.warn('[EmployeeDocuments] Subscription error:', err);
        toast.error('Sync Error', 'Failed to sync documents data.');
      }
    );
    return () => unsub();
  }, []);

  // Filter & Sort Logic
  const filteredDocs = useMemo(() => {
    let list = [...docs];

    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(d => 
        d.name?.toLowerCase().includes(s) || 
        d.category?.toLowerCase().includes(s)
      );
    }
    
    if (catFilter !== 'All') {
      list = list.filter(d => d.category === catFilter);
    }

    if (empFilter !== 'All') {
      list = list.filter(d => d.employeeId === empFilter);
    }

    list.sort((a, b) => {
      let valA = a[sortConfig.key];
      let valB = b[sortConfig.key];
      
      if (sortConfig.key === 'uploadedAt' || sortConfig.key === 'expiryDate') {
        valA = valA?.toDate ? valA.toDate().getTime() : new Date(valA || 0).getTime();
        valB = valB?.toDate ? valB.toDate().getTime() : new Date(valB || 0).getTime();
      } else if (typeof valA === 'string') {
        valA = valA.toLowerCase();
        valB = (valB || '').toLowerCase();
      }
      
      if (valA < valB) return sortConfig.dir === 'asc' ? -1 : 1;
      if (valA > valB) return sortConfig.dir === 'asc' ? 1 : -1;
      return 0;
    });

    return list;
  }, [docs, search, catFilter, empFilter, sortConfig]);

  // Derived metrics
  const totalStorageKb = docs.reduce((acc, d) => acc + (d.sizeKb || 0), 0);
  const storageMb = (totalStorageKb / 1024).toFixed(1);
  const expiringDocs = docs.filter(d => {
    const dts = daysUntil(d.expiryDate);
    return dts !== null && dts > 0 && dts <= 30;
  });
  const catBreakdown = docs.reduce((acc, d) => {
    acc[d.category] = (acc[d.category] || 0) + 1;
    return acc;
  }, {});

  const handleSort = (key) => {
    setSortConfig(prev => ({
      key,
      dir: prev.key === key && prev.dir === 'asc' ? 'desc' : 'asc'
    }));
  };

  const handleSelect = (id) => {
    setSelectedDocs(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]);
  };

  const handleSelectAll = () => {
    if (selectedDocs.length === filteredDocs.length) {
      setSelectedDocs([]);
    } else {
      setSelectedDocs(filteredDocs.map(d => d.id));
    }
  };

  const handleFileDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0] || e.target?.files?.[0];
    if (file) validateAndSetFile(file);
  };

  const validateAndSetFile = (file) => {
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error('Invalid Type', 'Only PDF, DOCX, JPG, and PNG are allowed.');
      return;
    }
    if (file.size > MAX_FILE_SIZE) {
      toast.error('File too large', 'Max file size is 10MB.');
      return;
    }
    setUploadData(prev => ({
      ...prev,
      file,
      name: prev.name || file.name
    }));
  };

  const handleUploadSubmit = async (e) => {
    e.preventDefault();
    if (!uploadData.file || !uploadData.employeeId || !uploadData.name) {
      toast.warning('Required Fields Missing', 'Please select a file, employee, and name.');
      return;
    }

    setIsUploading(true);
    try {
      const meta = {
        employeeId: uploadData.employeeId,
        name: uploadData.name,
        category: uploadData.category,
        expiryDate: uploadData.expiryDate || null,
        access: uploadData.access,
        sizeKb: Math.round(uploadData.file.size / 1024)
      };
      
      await db.uploadDocument(uploadData.file, meta);
      toast.success('Upload Successful', `Document "${meta.name}" added to vault.`);
      
      setShowUploadModal(false);
      setUploadData({ file: null, name: '', category: 'Identity', employeeId: '', expiryDate: '', access: 'HR + Employee' });
    } catch (err) {
      console.warn('[EmployeeDocuments] Upload error:', err);
      toast.error('Upload Failed', err.message || 'Error saving document.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleDelete = async (id, path, name) => {
    if (!window.confirm(`Delete document "${name}"? This action cannot be undone.`)) return;
    try {
      await db.deleteDocument(id, path);
      toast.success('Document Deleted', `"${name}" removed.`);
      setSelectedDocs(prev => prev.filter(x => x !== id));
    } catch (err) {
      toast.error('Delete Failed', err.message);
    }
  };

  const handleBulkDelete = async () => {
    if (!window.confirm(`Delete ${selectedDocs.length} documents?`)) return;
    try {
      for (const id of selectedDocs) {
        const doc = docs.find(d => d.id === id);
        if (doc) await db.deleteDocument(doc.id, doc.storagePath);
      }
      toast.success('Bulk Delete', `${selectedDocs.length} documents deleted.`);
      setSelectedDocs([]);
    } catch(err) {
      toast.error('Bulk Delete Error', err.message);
    }
  };

  const downloadFile = (doc) => {
    if (doc.downloadUrl) {
      window.open(doc.downloadUrl, '_blank');
      return true;
    }
    // No fake placeholder file — that would silently hand HR the wrong
    // document. An honest error beats a fabricated one.
    toast.error('No file on record', `${doc.name} has no uploaded file to download.`);
    return false;
  };

  // ponytail: no zip lib — each file opens in its own tab sequentially.
  // Fine at institute scale; add JSZip only if bulk downloads regularly
  // exceed a handful of files.
  const handleBulkDownload = () => {
    const targets = selectedDocs.map((id) => docs.find((d) => d.id === id)).filter(Boolean);
    const ok = targets.filter((d) => downloadFile(d)).length;
    if (ok) toast.success('Bulk Download', `Opened ${ok} of ${targets.length} file(s).`);
    setSelectedDocs([]);
  };

  return (
    <div className="hrms-mod-stack">
      {/* ── Dashboard KPI Cards ── */}
      <div className="hrms-grid" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
        <div className="hrms-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', background: '#e0e7ff', color: '#083a7d', borderRadius: '8px' }}>
            <HrmsIcon name="folder" size={24} />
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#6b7280' }}>Total Documents</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>{docs.length}</div>
          </div>
        </div>
        <div className="hrms-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', background: '#fee2e2', color: '#dc2626', borderRadius: '8px' }}>
            <HrmsIcon name="clock" size={24} />
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#6b7280' }}>Expiring Soon (&lt;30d)</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>{expiringDocs.length}</div>
          </div>
        </div>
        <div className="hrms-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', background: '#dcfce7', color: '#16a34a', borderRadius: '8px' }}>
            <HrmsIcon name="layers" size={24} />
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#6b7280' }}>Categories</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>{Object.keys(catBreakdown).length}</div>
          </div>
        </div>
        <div className="hrms-card" style={{ padding: '16px', display: 'flex', alignItems: 'center', gap: '16px' }}>
          <div style={{ padding: '12px', background: '#f3f4f6', color: '#4b5563', borderRadius: '8px' }}>
            <HrmsIcon name="hardDrive" size={24} />
          </div>
          <div>
            <div style={{ fontSize: '13px', color: '#6b7280' }}>Storage Used</div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#1f2937' }}>{storageMb} MB</div>
          </div>
        </div>
      </div>

      {/* ── Expiry Alert Banner ── */}
      {expiringDocs.length > 0 && (
        <div className="hrms-banner-info hrms-banner-warn" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <div>
            <HrmsIcon name="alertTriangle" size={18} className="hrms-banner-ic" />
            <strong>Action Required:</strong> {expiringDocs.length} document(s) expiring within 30 days.
          </div>
          <button className="hrms-btn-sm" style={{ background: '#fff', color: '#d97706', border: '1px solid #d97706' }} onClick={() => setSortConfig({ key: 'expiryDate', dir: 'asc' })}>
            View Expiring
          </button>
        </div>
      )}

      {/* ── Advanced Search & Filter Toolbar ── */}
      <div className="hrms-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
          <div style={{ display: 'flex', gap: '12px', flex: 1, minWidth: '300px' }}>
            <div className="hrms-search-bar" style={{ flex: 1 }}>
              <HrmsIcon name="search" size={16} color="#6b7280" />
              <input 
                type="text" 
                placeholder="Search documents by name or category..." 
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ border: 'none', outline: 'none', background: 'transparent', width: '100%', marginLeft: '8px', fontSize: '14px' }}
              />
            </div>
            <select className="hrms-stage-select" value={empFilter} onChange={(e) => setEmpFilter(e.target.value)}>
              <option value="All">All Employees</option>
              {staff.map(e => <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId})</option>)}
            </select>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            {selectedDocs.length > 0 && (
              <>
                <button className="hrms-btn-sm" onClick={handleBulkDownload} style={{ background: '#f3f4f6', color: '#1f2937' }}>
                  <HrmsIcon name="download" size={14} /> Download ({selectedDocs.length})
                </button>
                <button className="hrms-btn-sm" onClick={handleBulkDelete} style={{ background: '#fee2e2', color: '#dc2626' }}>
                  <HrmsIcon name="trash" size={14} /> Delete ({selectedDocs.length})
                </button>
              </>
            )}
            <button className="hrms-btn-sm btn-primary" onClick={() => setShowUploadModal(true)}>
              <HrmsIcon name="upload" size={14} /> Upload Document
            </button>
          </div>
        </div>

        {/* Category Pills */}
        <div className="hrms-filter-pills" style={{ marginBottom: '16px', overflowX: 'auto', paddingBottom: '4px' }}>
          {['All', ...DOC_CATEGORIES].map((c) => (
            <button
              key={c}
              type="button"
              className={`hrms-filter-pill ${catFilter === c ? 'active' : ''}`}
              onClick={() => setCatFilter(c)}
            >
              {c} {c !== 'All' && catBreakdown[c] ? `(${catBreakdown[c]})` : ''}
            </button>
          ))}
        </div>

        {/* ── Documents Table ── */}
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr>
                <th style={{ width: '40px' }}>
                  <input type="checkbox" checked={selectedDocs.length === filteredDocs.length && filteredDocs.length > 0} onChange={handleSelectAll} />
                </th>
                <th onClick={() => handleSort('name')} style={{ cursor: 'pointer' }}>
                  Document <HrmsIcon name="chevronDown" size={12} />
                </th>
                <th onClick={() => handleSort('employeeId')} style={{ cursor: 'pointer' }}>
                  Employee <HrmsIcon name="chevronDown" size={12} />
                </th>
                <th onClick={() => handleSort('category')} style={{ cursor: 'pointer' }}>Category</th>
                <th onClick={() => handleSort('uploadedAt')} style={{ cursor: 'pointer' }}>Uploaded</th>
                <th onClick={() => handleSort('expiryDate')} style={{ cursor: 'pointer' }}>Expiry Status</th>
                <th>Size</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredDocs.length === 0 && (
                <tr>
                  <td colSpan="8" className="hrms-kanban-empty" style={{ textAlign: 'center', padding: '32px' }}>
                    <HrmsIcon name="folder" size={32} color="#d1d5db" />
                    <p style={{ marginTop: '8px', color: '#6b7280' }}>No documents found matching criteria.</p>
                  </td>
                </tr>
              )}
              {filteredDocs.map((d) => {
                const emp = staff.find((x) => x.employeeId === d.employeeId);
                const dts = daysUntil(d.expiryDate);
                const isExpiring = dts !== null && dts > 0 && dts <= 30;
                const isExpired = dts !== null && dts <= 0;
                
                return (
                  <tr key={d.id} className="hrms-table-row">
                    <td>
                      <input type="checkbox" checked={selectedDocs.includes(d.id)} onChange={() => handleSelect(d.id)} />
                    </td>
                    <td onClick={() => setShowPreviewModal(d)} style={{ cursor: 'pointer' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ padding: '6px', background: '#f3f4f6', borderRadius: '4px', color: '#4b5563' }}>
                          <HrmsIcon name="fileText" size={16} />
                        </div>
                        <div>
                          <div style={{ fontWeight: '500', color: '#1f2937' }}>{d.name}</div>
                          <div style={{ fontSize: '11px', color: '#6b7280' }}>{d.access}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: '#e5e7eb', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 'bold' }}>
                          {emp ? emp.name.charAt(0) : 'U'}
                        </div>
                        <div style={{ fontSize: '13px' }}>
                          <div>{emp ? emp.name : 'Unknown'}</div>
                          <div style={{ fontSize: '11px', color: '#6b7280' }}>{d.employeeId}</div>
                        </div>
                      </div>
                    </td>
                    <td><span className="hrms-dept-pill">{d.category}</span></td>
                    <td style={{ color: '#4b5563', fontSize: '13px' }}>{fmtDate(d.uploadedAt)}</td>
                    <td>
                      {d.expiryDate ? (
                        <span className={`hrms-badge ${isExpired ? 'badge-draft' : isExpiring ? 'badge-paid' : ''}`} style={{ background: isExpired ? '#fee2e2' : isExpiring ? '#fef3c7' : '#f3f4f6', color: isExpired ? '#dc2626' : isExpiring ? '#d97706' : '#4b5563' }}>
                          {isExpired ? 'Expired' : isExpiring ? `Exp in ${dts}d` : 'Valid'}
                          <span style={{ marginLeft: '4px', fontSize: '11px', opacity: 0.8 }}>({fmtDate(d.expiryDate)})</span>
                        </span>
                      ) : (
                        <span style={{ color: '#9ca3af', fontSize: '12px' }}>Lifetime</span>
                      )}
                    </td>
                    <td style={{ color: '#6b7280', fontSize: '13px' }}>{d.sizeKb} KB</td>
                    <td>
                      <div style={{ display: 'flex', gap: '6px' }}>
                        <button type="button" className="hrms-btn-sm" style={{ background: '#f3f4f6', padding: '6px' }} onClick={() => setShowPreviewModal(d)} title="View Document">
                          <HrmsIcon name="eye" size={14} />
                        </button>
                        <button type="button" className="hrms-btn-sm" style={{ background: '#f3f4f6', padding: '6px' }} onClick={() => downloadFile(d)} title="Download Document">
                          <HrmsIcon name="download" size={14} />
                        </button>
                        <button type="button" className="hrms-btn-sm" style={{ background: '#fee2e2', color: '#dc2626', padding: '6px' }} onClick={() => handleDelete(d.id, d.storagePath, d.name)} title="Delete Document">
                          <HrmsIcon name="trash" size={14} />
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

      {/* ── Professional Upload Modal ── */}
      {showUploadModal && (
        <div className="hrms-modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="hrms-modal-content" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '500px', padding: '24px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <HrmsIcon name="upload" size={20} /> Upload Document
              </h3>
              <button onClick={() => setShowUploadModal(false)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <HrmsIcon name="x" size={20} />
              </button>
            </div>

            <form onSubmit={handleUploadSubmit}>
              <div 
                style={{ 
                  border: '2px dashed #d1d5db', 
                  borderRadius: '8px', 
                  padding: '32px 16px', 
                  textAlign: 'center',
                  background: '#f9fafb',
                  marginBottom: '20px',
                  cursor: 'pointer',
                  position: 'relative'
                }}
                onDragOver={e => e.preventDefault()}
                onDrop={handleFileDrop}
                onClick={() => fileInputRef.current?.click()}
              >
                {uploadData.file ? (
                  <div>
                    <HrmsIcon name="fileText" size={32} color="#083a7d" />
                    <div style={{ marginTop: '12px', fontWeight: '500' }}>{uploadData.file.name}</div>
                    <div style={{ fontSize: '12px', color: '#6b7280' }}>{(uploadData.file.size / 1024 / 1024).toFixed(2)} MB</div>
                    <button type="button" onClick={(e) => { e.stopPropagation(); setUploadData(prev => ({...prev, file: null, name: ''})) }} style={{ marginTop: '8px', background: 'none', border: 'none', color: '#dc2626', cursor: 'pointer', fontSize: '12px' }}>
                      Remove File
                    </button>
                  </div>
                ) : (
                  <div>
                    <div style={{ background: '#e0e7ff', width: '48px', height: '48px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
                      <HrmsIcon name="upload" size={24} color="#083a7d" />
                    </div>
                    <div style={{ fontWeight: '500', color: '#374151' }}>Click to upload or drag and drop</div>
                    <div style={{ fontSize: '12px', color: '#6b7280', marginTop: '4px' }}>PDF, DOCX, JPG, PNG (Max. 10MB)</div>
                  </div>
                )}
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  onChange={handleFileDrop} 
                  style={{ display: 'none' }} 
                  accept=".pdf,.docx,.jpg,.jpeg,.png"
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', marginBottom: '6px', color: '#4b5563' }}>Employee *</label>
                  <select 
                    className="hrms-stage-select" 
                    style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                    value={uploadData.employeeId}
                    onChange={e => setUploadData(prev => ({...prev, employeeId: e.target.value}))}
                    required
                  >
                    <option value="" disabled>Select Employee</option>
                    {staff.map(e => <option key={e.employeeId} value={e.employeeId}>{e.name}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', marginBottom: '6px', color: '#4b5563' }}>Category *</label>
                  <select 
                    className="hrms-stage-select" 
                    style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                    value={uploadData.category}
                    onChange={e => setUploadData(prev => ({...prev, category: e.target.value}))}
                  >
                    {DOC_CATEGORIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '16px' }}>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', marginBottom: '6px', color: '#4b5563' }}>Document Name *</label>
                <input 
                  type="text" 
                  className="hrms-cell-input" 
                  style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                  value={uploadData.name}
                  onChange={e => setUploadData(prev => ({...prev, name: e.target.value}))}
                  placeholder="e.g. B.Tech Degree Certificate"
                  required
                />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', marginBottom: '6px', color: '#4b5563' }}>Expiry Date (Optional)</label>
                  <input 
                    type="date" 
                    className="hrms-cell-input" 
                    style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                    value={uploadData.expiryDate}
                    onChange={e => setUploadData(prev => ({...prev, expiryDate: e.target.value}))}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: '500', marginBottom: '6px', color: '#4b5563' }}>Access Level</label>
                  <select 
                    className="hrms-stage-select" 
                    style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px' }}
                    value={uploadData.access}
                    onChange={e => setUploadData(prev => ({...prev, access: e.target.value}))}
                  >
                    <option value="HR + Employee">HR + Employee</option>
                    <option value="HR Only">HR Only</option>
                    <option value="Confidential">Confidential</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
                <button type="button" className="hrms-btn-sm" style={{ background: '#f3f4f6', color: '#4b5563', padding: '8px 16px' }} onClick={() => setShowUploadModal(false)}>
                  Cancel
                </button>
                <button type="submit" className="hrms-btn-sm btn-primary" style={{ padding: '8px 24px', opacity: isUploading ? 0.7 : 1 }} disabled={isUploading}>
                  {isUploading ? 'Uploading...' : 'Save Document'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Document Preview Modal ── */}
      {showPreviewModal && (
        <div className="hrms-modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="hrms-modal-content" style={{ background: '#fff', borderRadius: '12px', width: '100%', maxWidth: '600px', padding: '24px', boxShadow: '0 10px 25px rgba(0,0,0,0.1)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '20px' }}>
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ background: '#f3f4f6', padding: '12px', borderRadius: '8px', color: '#083a7d' }}>
                  <HrmsIcon name="fileText" size={32} />
                </div>
                <div>
                  <h3 style={{ margin: '0 0 4px 0', fontSize: '18px' }}>{showPreviewModal.name}</h3>
                  <div style={{ fontSize: '13px', color: '#6b7280', display: 'flex', gap: '12px' }}>
                    <span>{showPreviewModal.employeeId}</span>
                    <span>•</span>
                    <span>{showPreviewModal.category}</span>
                    <span>•</span>
                    <span>{showPreviewModal.sizeKb} KB</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setShowPreviewModal(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b7280' }}>
                <HrmsIcon name="x" size={20} />
              </button>
            </div>

            <div style={{ background: '#f9fafb', padding: '16px', borderRadius: '8px', marginBottom: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', fontSize: '13px' }}>
              <div>
                <div style={{ color: '#6b7280', marginBottom: '4px' }}>Uploaded On</div>
                <div style={{ fontWeight: '500' }}>{fmtDate(showPreviewModal.uploadedAt)}</div>
              </div>
              <div>
                <div style={{ color: '#6b7280', marginBottom: '4px' }}>Expiry Date</div>
                <div style={{ fontWeight: '500' }}>{fmtDate(showPreviewModal.expiryDate)}</div>
              </div>
              <div>
                <div style={{ color: '#6b7280', marginBottom: '4px' }}>Access Level</div>
                <div style={{ fontWeight: '500' }}>{showPreviewModal.access}</div>
              </div>
              <div>
                <div style={{ color: '#6b7280', marginBottom: '4px' }}>Storage Path</div>
                <div style={{ fontWeight: '500', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} title={showPreviewModal.storagePath}>
                  {showPreviewModal.storagePath || '—'}
                </div>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '12px' }}>
              <button type="button" className="hrms-btn-sm" style={{ background: '#f3f4f6', color: '#4b5563', padding: '8px 16px' }} onClick={() => setShowPreviewModal(null)}>
                Close
              </button>
              <button 
                type="button" 
                className="hrms-btn-sm btn-primary" 
                style={{ padding: '8px 16px', display: 'flex', alignItems: 'center', gap: '6px' }}
                onClick={() => downloadFile(showPreviewModal)}
              >
                <HrmsIcon name="download" size={14} /> Download File
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
