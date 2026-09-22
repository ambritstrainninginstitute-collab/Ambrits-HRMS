import React, { useState, useEffect, useMemo, useRef } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { firestore, auth as fbAuth } from '../../../../config/firebase';
import { db } from '../../services/HrmsDataAdapter';
import HrmsIcon from '../common/HrmsIcon';
import { toast } from '../../../../components/Toast';
import { LETTER_TEMPLATES } from '../../mockData';

const COMPANY = 'Ambrits IELTS & PTE Training Institute';

// LETTER_TEMPLATES ids ('LT-SAL') never matched the renderer's keys ('salary'),
// so every letter rendered "No template selected". Map once, here.
const KIND = { 'LT-OFF': 'offer', 'LT-APT': 'appointment', 'LT-INC': 'increment', 'LT-EXP': 'experience', 'LT-REL': 'relieving', 'LT-SAL': 'salary' };
const kindOf = (id) => KIND[id] || id;
const STACK = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 };

const formatCurrency = (amount) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount || 0);
const fmtDate = (v) => new Date(v || new Date()).toLocaleDateString('en-IN');

// Every letter's wording used to be hardcoded JSX — HR could fill in the
// fields but never change what it actually said. This builds the same
// wording as plain, editable text (any time HR asks for the default back);
// after that it's just a string HR can rewrite freely, stored with the letter.
const defaultLetterBody = (kind, data) => {
  switch (kind) {
    case 'offer':
      return [
        `Dear ${data.employeeName || '[Employee Name]'},`,
        `We are pleased to offer you the position of ${data.designation || '[Designation]'} in the ${data.department || '[Department]'} department at ${COMPANY}. We believe your skills and experience will be a valuable asset to our team.`,
        `Your expected joining date will be ${fmtDate(data.joiningDate)}.`,
        `Your annual CTC will be ${formatCurrency(data.salary)} (gross ${formatCurrency((data.salary || 0) / 12)} per month).`,
        'Please review this offer letter and sign below to indicate your acceptance.',
      ].join('\n\n');
    case 'appointment':
      return [
        `Dear ${data.employeeName || '[Employee Name]'},`,
        `Further to your offer and joining, we are pleased to confirm your appointment as ${data.designation || '[Designation]'} at ${COMPANY}, effective ${fmtDate(data.joiningDate)}.`,
        `Terms & Conditions:\n- Employment Type: ${data.employmentType || '[Employment Type]'}\n- Probation: You will be on probation for a period of ${data.probationPeriod || '[N]'} months from your date of joining.\n- Location: Your base location will be ${data.location || '[Location]'}.\n- Reporting: You will report to ${data.managerName || '[Manager]'}.`,
        'We welcome you to the Ambrits family and wish you a long and fruitful career with us.',
      ].join('\n\n');
    case 'increment':
      return [
        `Dear ${data.employeeName || '[Employee Name]'},`,
        `In recognition of your performance and contribution to ${COMPANY} over the past year, we are pleased to inform you that your compensation has been revised.`,
        `Effective ${fmtDate(data.effectiveDate)}, your revised Annual Compensation will be ${formatCurrency(data.newSalary)}, which represents an increment of ${data.incrementPercentage || '0'}%.`,
        'We appreciate your dedication and hard work. Keep up the good work!',
      ].join('\n\n');
    case 'experience': {
      const years = data.joiningDate && data.lastWorkingDay
        ? (Math.ceil(Math.abs(new Date(data.lastWorkingDay) - new Date(data.joiningDate)) / 86400000) / 365).toFixed(1)
        : '[N]';
      return [
        `This is to certify that ${data.employeeName || '[Employee Name]'} (Emp ID: ${data.employeeId || '[Emp ID]'}) was employed with ${COMPANY} from ${fmtDate(data.joiningDate)} to ${fmtDate(data.lastWorkingDay)} (approx ${years} years).`,
        `During their tenure, they held the position of ${data.designation || '[Designation]'} in the ${data.department || '[Department]'} department.`,
        `We found ${data.employeeName || 'them'} to be a dedicated, hardworking, and valuable team member.`,
        'We wish them all the best in their future endeavors.',
      ].join('\n\n');
    }
    case 'relieving':
      return [
        `Dear ${data.employeeName || '[Employee Name]'},`,
        `This has reference to your resignation letter. We would like to inform you that your resignation has been accepted and you are relieved from your duties as ${data.designation || '[Designation]'} at ${COMPANY} after the close of business hours on ${fmtDate(data.lastWorkingDay)}.`,
        'We also confirm that your full and final settlement has been processed and there are no outstanding dues pending from you.',
        'We thank you for your contributions to the company and wish you success in your future career.',
      ].join('\n\n');
    case 'salary':
      return [
        `This is to certify that ${data.employeeName || '[Employee Name]'} (PAN: ${data.panNumber || 'Not on file'}) is a bonafide employee of ${COMPANY}, working as ${data.designation || '[Designation]'} since ${fmtDate(data.joiningDate)}.`,
        `Their current annual CTC is ${formatCurrency(data.salary)}.`,
        'This certificate is issued at the specific request of the employee and does not carry any financial liability on the part of the company.',
      ].join('\n\n');
    default:
      return '';
  }
};

export default function HRLetters({ employees = [] }) {
  const [letters, setLetters] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // UI State
  const [activeTab, setActiveTab] = useState('gallery'); // gallery, history
  const [showGenerator, setShowGenerator] = useState(false);
  const [selectedTemplate, setSelectedTemplate] = useState(null);
  
  // Generator State
  const [selectedEmployeeId, setSelectedEmployeeId] = useState('');
  const [formData, setFormData] = useState({});
  const [previewMode, setPreviewMode] = useState(false);
  
  // View State for history
  const [viewLetter, setViewLetter] = useState(null);
  const printRef = useRef(null);

  // Subscribe to letters history
  useEffect(() => {
    const q = query(collection(firestore, 'hrms_letters'), orderBy('createdAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      const data = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data(),
        createdAt: doc.data().createdAt?.toDate() || new Date()
      }));
      setLetters(data);
      setLoading(false);
    }, (error) => {
      console.warn("Error fetching letters:", error);
      toast.error('Failed to load letter history');
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // KPIs
  const kpis = useMemo(() => {
    const total = letters.length;
    const thisMonth = letters.filter(l => {
      const date = new Date(l.createdAt);
      const now = new Date();
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }).length;
    const pending = letters.filter(l => l.status === 'Draft').length;
    
    const byType = letters.reduce((acc, l) => {
      acc[l.templateId] = (acc[l.templateId] || 0) + 1;
      return acc;
    }, {});

    return { total, thisMonth, pending, byType };
  }, [letters]);

  const handleOpenGenerator = (template) => {
    setSelectedTemplate(template);
    setSelectedEmployeeId('');
    setFormData({});
    setPreviewMode(false);
    setShowGenerator(true);
  };

  const handleEmployeeSelect = (e) => {
    const empId = e.target.value;
    setSelectedEmployeeId(empId);
    
    if (empId) {
      const emp = employees.find(e => e.id === empId);
      if (emp) {
        // Auto-populate form based on employee data
        const initialData = {
          date: new Date().toISOString().split('T')[0],
          employeeName: emp.name || '',
          employeeId: emp.employeeId || emp.id || '',
          department: emp.department || '',
          designation: emp.designation || '',
          joiningDate: emp.joiningDate || emp.dateOfJoining || '',
          // Employee records hold MONTHLY baseSalary; every template here is
          // annual CTC. emp.salary never existed, so letters printed ₹0.
          salary: (Number(emp.baseSalary) || 0) * 12,
          // Never fabricate a PAN — a fake number on a real legal letter is
          // worse than a blank field HR notices and fills in.
          panNumber: emp.panNumber || '',
          managerName: emp.managerName || 'the Head of Department',
          location: emp.location || emp.workLocation || 'Main Campus',
          probationPeriod: '3',
          employmentType: emp.type || 'Full Time',
          // HR decides the raise; a pre-filled 10% ends up printed unread.
          incrementPercentage: '',
          newSalary: '',
          effectiveDate: new Date().toISOString().split('T')[0],
          lastWorkingDay: new Date().toISOString().split('T')[0],
        };
        initialData.letterBody = defaultLetterBody(kindOf(selectedTemplate?.id), initialData);
        setFormData(initialData);
      }
    } else {
      setFormData({});
    }
  };

  const handleGenerateLetter = async () => {
    if (!selectedEmployeeId || !selectedTemplate) {
      toast.error('Please select an employee');
      return;
    }
    
    const emp = employees.find(e => e.id === selectedEmployeeId);
    
    try {
      await addDoc(collection(firestore, 'hrms_letters'), {
        templateId: selectedTemplate.id,
        templateName: selectedTemplate.name,
        employeeId: selectedEmployeeId,
        employeeName: emp?.name || formData.employeeName,
        contentData: formData,
        status: 'Draft',
        generatedBy: fbAuth.currentUser?.email || 'unknown',
        createdAt: serverTimestamp()
      });
      
      toast.success(`${selectedTemplate.name} generated successfully`);
      setShowGenerator(false);
      setActiveTab('history');
    } catch (error) {
      console.warn("Error generating letter:", error);
      toast.error('Failed to generate letter');
    }
  };

  const handleDeleteLetter = async (id) => {
    if (!window.confirm('Are you sure you want to delete this letter?')) return;
    try {
      await deleteDoc(doc(firestore, 'hrms_letters', id));
      toast.success('Letter deleted successfully');
    } catch (error) {
      console.warn("Error deleting letter:", error);
      toast.error('Failed to delete letter');
    }
  };

  const handleUpdateStatus = async (id, status) => {
    try {
      await updateDoc(doc(firestore, 'hrms_letters', id), { status });
      toast.success(`Letter marked as ${status}`);
    } catch (error) {
      console.warn("Error updating letter status:", error);
      toast.error('Failed to update status');
    }
  };

  const printLetter = () => {
    window.print();
  };

  // Render Letter Content
  const renderLetterContent = (templateId, data) => {
    const today = new Date(data.date || new Date()).toLocaleDateString('en-IN', {
      year: 'numeric', month: 'long', day: 'numeric'
    });

    const kind = kindOf(templateId);
    // Letters generated before this became editable have no letterBody —
    // fall back to the same wording so old history entries still render.
    const bodyText = data.letterBody || defaultLetterBody(kind, data);
    const paragraphs = bodyText.split('\n\n').filter(Boolean).map((para, i) => (
      <p key={i} style={{ whiteSpace: 'pre-line' }}>{para}</p>
    ));

    let content = null;

    switch (kind) {
      case 'offer':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Subject: Offer of Employment</strong></p>
            {paragraphs}
          </div>
        );
        break;
      case 'appointment':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Emp ID:</strong> {data.employeeId}</p>
            <p><strong>Subject: Appointment Letter</strong></p>
            {paragraphs}
          </div>
        );
        break;
      case 'increment':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Emp ID:</strong> {data.employeeId}</p>
            <p><strong>Subject: Salary Revision</strong></p>
            {paragraphs}
          </div>
        );
        break;
      case 'experience':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>TO WHOMSOEVER IT MAY CONCERN</strong></p>
            <br />
            {paragraphs}
          </div>
        );
        break;
      case 'relieving':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Subject: Relieving Letter</strong></p>
            {paragraphs}
          </div>
        );
        break;
      case 'salary':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>TO WHOMSOEVER IT MAY CONCERN</strong></p>
            <br />
            {paragraphs}
          </div>
        );
        break;
      default:
        content = <p>No template selected.</p>;
    }

    return (
      <div className="letter-a4" style={a4Styles}>
        {/* Letterhead */}
        <div style={headerStyles}>
          <img src="/ambrits_logo.png" alt={COMPANY} style={{ height: 56, margin: '0 auto 10px', display: 'block' }}
            onError={(e) => { e.target.onerror = null; e.target.src = '/logo.png'; }} />
          <h2>{COMPANY}</h2>
          {/* ponytail: locality from the client's own hiring form; full postal
              address, phone and email go here once the client confirms them. */}
          <p style={{ fontSize: '12px', color: '#64748b' }}>Mehdipatnam, Hyderabad</p>
        </div>
        
        <hr style={{ margin: '20px 0', borderColor: '#e2e8f0' }} />
        
        {/* Body */}
        <div style={{ minHeight: '600px', lineHeight: '1.6', fontSize: '14px', color: '#1e293b' }}>
          {content}
        </div>
        
        {/* Footer / Signature */}
        <div style={{ marginTop: '50px', display: 'flex', justifyContent: 'space-between' }}>
          <div>
            <p>For {COMPANY}</p>
            <br /><br /><br />
            <p><strong>Authorized Signatory</strong></p>
            <p>Human Resources</p>
          </div>
          <div style={{ width: '150px', height: '150px', border: '2px dashed #cbd5e1', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#94a3b8', fontSize: '12px', textAlign: 'center' }}>
            Company Seal
          </div>
        </div>
      </div>
    );
  };

  const a4Styles = {
    background: 'white',
    width: '100%',
    maxWidth: '800px',
    margin: '0 auto',
    padding: '40px 60px',
    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    fontFamily: '"Times New Roman", Times, serif'
  };

  const headerStyles = {
    textAlign: 'center',
    color: '#1e40af'
  };

  if (loading) {
    return <div className="hrms-card hrms-cell-muted">Loading letters…</div>;
  }

  const templates = LETTER_TEMPLATES;
  const field = (label, key, type = 'text', cast = (v) => v) => (
    <label key={key} className="hrms-theme-field-label" style={STACK}>{label}
      <input type={type} className="hrms-cell-input" value={formData[key] ?? ''}
        onChange={(e) => setFormData({ ...formData, [key]: cast(e.target.value) })} />
    </label>
  );
  const is = (...kinds) => kinds.includes(kindOf(selectedTemplate?.id));

  // Styled with the shared design system — this screen was written against
  // Tailwind, which this project does not ship, so it rendered as raw HTML.
  return (
    <div className="hrms-mod-stack">
      <div className="hrms-grid-4">
        <div className="hrms-kpi-card"><span className="hrms-kpi-label">Total Generated</span><span className="hrms-kpi-val">{kpis.total}</span></div>
        <div className="hrms-kpi-card"><span className="hrms-kpi-label">This Month</span><span className="hrms-kpi-val">{kpis.thisMonth}</span></div>
        <div className="hrms-kpi-card"><span className="hrms-kpi-label">Pending Signatures</span><span className="hrms-kpi-val">{kpis.pending}</span></div>
        <div className="hrms-kpi-card">
          <span className="hrms-kpi-label">Most Common</span>
          <span className="hrms-kpi-val">{Object.entries(kpis.byType).sort((a, b) => b[1] - a[1])[0]?.[0]?.toUpperCase() || 'None'}</span>
        </div>
      </div>

      <div className="hrms-job-actions">
        <button type="button" className={`hrms-filter-btn ${activeTab === 'gallery' ? 'active' : ''}`} onClick={() => setActiveTab('gallery')}>Template Gallery</button>
        <button type="button" className={`hrms-filter-btn ${activeTab === 'history' ? 'active' : ''}`} onClick={() => setActiveTab('history')}>Generated History</button>
      </div>

      {activeTab === 'gallery' && (
        <div className="hrms-grid-4">
          {templates.map((template) => (
            <div key={template.id} className="hrms-card">
              <h3 className="hrms-card-title"><HrmsIcon name={template.icon || 'fileText'} size={16} /> {template.name}</h3>
              <p className="hrms-card-desc">{template.description}</p>
              <button type="button" className="hrms-btn-sm btn-pay" onClick={() => handleOpenGenerator(template)}>
                <HrmsIcon name="plus" size={13} /> Generate
              </button>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="hrms-card hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead>
              <tr><th>Letter Type</th><th>Employee</th><th>Date Generated</th><th>Status</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {letters.length === 0 && (
                <tr><td colSpan="5" className="hrms-kanban-empty">No letters generated yet. Go to Template Gallery to create one.</td></tr>
              )}
              {letters.map((letter) => (
                <tr key={letter.id}>
                  <td><strong>{letter.templateName}</strong></td>
                  <td>{letter.employeeName}</td>
                  <td>{new Date(letter.createdAt).toLocaleDateString('en-IN')}</td>
                  <td><span className={`hrms-badge ${letter.status === 'Draft' ? 'badge-draft' : 'badge-paid'}`}>{letter.status}</span></td>
                  <td>
                    <div className="hrms-btn-group">
                      <button type="button" className="hrms-btn-sm btn-undo" title="View" onClick={() => setViewLetter(letter)}><HrmsIcon name="search" size={14} /></button>
                      <button type="button" className="hrms-btn-sm btn-print" title="Print" onClick={() => { setViewLetter(letter); setTimeout(() => window.print(), 500); }}><HrmsIcon name="download" size={14} /></button>
                      {letter.status === 'Draft' && (
                        <button type="button" className="hrms-btn-sm btn-pay" title="Mark as Sent" onClick={() => handleUpdateStatus(letter.id, 'Sent')}><HrmsIcon name="check" size={14} /></button>
                      )}
                      <button type="button" className="hrms-btn-sm btn-undo" title="Delete" onClick={() => handleDeleteLetter(letter.id)}><HrmsIcon name="trash" size={14} /></button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {showGenerator && selectedTemplate && (
        <div className="hrms-modal-overlay" onClick={() => setShowGenerator(false)}>
          <div className="hrms-modal-content hrms-job-form-modal" onClick={(e) => e.stopPropagation()}
            style={{ maxWidth: '1100px', width: '95vw', padding: 0, display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>
            <div className="hrms-job-form-head">
              <div className="hrms-job-form-head-icon"><HrmsIcon name={selectedTemplate.icon || 'fileText'} size={18} /></div>
              <div>
                <h3>Generate {selectedTemplate.name}</h3>
                <p>Fill in the employee details — the letter preview updates live on the right.</p>
              </div>
              <button type="button" className="hrms-job-form-close" aria-label="Close" onClick={() => setShowGenerator(false)}>
                <HrmsIcon name="x" size={16} />
              </button>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(260px, 1fr) 2fr', gap: 20, padding: '20px 24px', overflow: 'auto', flex: 1 }}>
              <div className="hrms-mod-stack hrms-theme-editor">
                <label className="hrms-theme-field-label" style={STACK}>Select Employee / Candidate
                  <select className="hrms-cell-input" value={selectedEmployeeId} onChange={handleEmployeeSelect}>
                    <option value="">-- Search & Select --</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>{emp.name} ({emp.employeeId || emp.department})</option>
                    ))}
                  </select>
                </label>
                {selectedEmployeeId && (
                  <>
                    {field('Letter Date', 'date', 'date')}
                    {field('Employee Name', 'employeeName')}
                    {field('Designation', 'designation')}
                    {is('offer', 'appointment', 'salary') && field('Annual CTC (₹)', 'salary', 'number', Number)}
                    {is('offer', 'appointment', 'salary', 'experience') && field('Joining Date', 'joiningDate', 'date')}
                    {is('appointment') && field('Probation Period (Months)', 'probationPeriod', 'number')}
                    {is('appointment') && field('Location', 'location')}
                    {is('experience', 'relieving') && field('Last Working Day', 'lastWorkingDay', 'date')}
                    {is('increment') && field('Increment %', 'incrementPercentage', 'number')}
                    {is('increment') && field('New Annual Salary (₹)', 'newSalary', 'number', Number)}
                    {is('increment') && field('Effective Date', 'effectiveDate', 'date')}
                    <div className="hrms-job-actions" style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
                      <label className="hrms-theme-field-label" style={{ margin: 0 }}>Letter content — edit freely, blank line between paragraphs</label>
                      <button type="button" className="hrms-btn-sm btn-undo" title="Rebuild the wording from the fields above"
                        onClick={() => setFormData((f) => ({ ...f, letterBody: defaultLetterBody(kindOf(selectedTemplate?.id), f) }))}>
                        <HrmsIcon name="lifecycle" size={12} /> Reset wording
                      </button>
                    </div>
                    <textarea className="hrms-cell-input" rows={11} style={{ minHeight: 200, lineHeight: 1.5 }}
                      value={formData.letterBody ?? ''} onChange={(e) => setFormData({ ...formData, letterBody: e.target.value })} />
                  </>
                )}
              </div>
              <div>
                <p className="hrms-job-form-block-title" style={{ marginBottom: 8 }}><HrmsIcon name="fileText" size={13} /> Live preview</p>
                <div style={{ background: '#f1f5f9', padding: '12px', borderRadius: '8px' }}>
                  {selectedEmployeeId
                    ? renderLetterContent(selectedTemplate.id, formData)
                    : <p className="hrms-cell-muted">Select an employee to view preview</p>}
                </div>
              </div>
            </div>
            <div className="hrms-job-form-actions" style={{ margin: 0, padding: '16px 24px' }}>
              <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setShowGenerator(false)}>Cancel</button>
              <button type="button" className="hrms-btn-sm btn-pay" disabled={!selectedEmployeeId} onClick={handleGenerateLetter}>Save &amp; Generate</button>
            </div>
          </div>
        </div>
      )}

      {viewLetter && (
        <div className="hrms-modal-overlay print-modal" onClick={() => setViewLetter(null)}>
          <div className="hrms-modal-content" style={{ maxWidth: '900px', width: '95vw' }} onClick={(e) => e.stopPropagation()}>
            <div className="hrms-card-head-row no-print">
              <h3 className="hrms-card-title">{viewLetter.templateName} — {viewLetter.employeeName}</h3>
              <div className="hrms-btn-group">
                <button type="button" className="hrms-btn-sm btn-pay" onClick={printLetter}><HrmsIcon name="download" size={14} /> Print/PDF</button>
                <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setViewLetter(null)}><HrmsIcon name="x" size={14} /></button>
              </div>
            </div>
            <div className="print-area" ref={printRef} style={{ maxHeight: '75vh', overflow: 'auto' }}>
              {renderLetterContent(viewLetter.templateId, viewLetter.contentData)}
            </div>
          </div>
        </div>
      )}

      {/* Add print styles globally for this component */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          .print-area, .print-area * {
            visibility: visible;
          }
          .print-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
            margin: 0;
            padding: 0;
            box-shadow: none !important;
          }
          .print-modal {
            position: absolute;
            left: 0;
            top: 0;
            margin: 0;
            padding: 0;
            background: white !important;
          }
          .no-print {
            display: none !important;
          }
          .letter-a4 {
            box-shadow: none !important;
            padding: 20px !important;
          }
        }
      `}} />
    </div>
  );
}
