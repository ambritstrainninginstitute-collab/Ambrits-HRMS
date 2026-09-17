import React, { useState, useEffect, useMemo, useRef } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';
import { db } from '../../services/HrmsDataAdapter';
import HrmsIcon from '../common/HrmsIcon';
import { toast } from '../../../../components/Toast';
import { LETTER_TEMPLATES } from '../../mockData';

const COMPANY = 'Ambrits IELTS & PTE Training Institute';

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
          joiningDate: emp.joiningDate || '',
          salary: emp.salary || 0,
          // Never fabricate a PAN — a fake number on a real legal letter is
          // worse than a blank field HR notices and fills in.
          panNumber: emp.panNumber || '',
          managerName: emp.managerName || 'HR Manager',
          location: emp.location || 'Main Campus',
          probationPeriod: '3',
          employmentType: emp.type || 'Full Time',
          incrementPercentage: '10',
          newSalary: Math.round((emp.salary || 0) * 1.1),
          effectiveDate: new Date().toISOString().split('T')[0],
          lastWorkingDay: new Date().toISOString().split('T')[0],
        };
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
        generatedBy: 'Admin', // In real app, current user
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

    const formatCurrency = (amount) => {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount || 0);
    };

    let content = null;
    
    // Salary calculations
    const basic = Math.round((data.salary || 0) * 0.5);
    const hra = Math.round((data.salary || 0) * 0.2);
    const allowances = Math.round((data.salary || 0) * 0.3);

    switch(templateId) {
      case 'offer':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Subject: Offer of Employment</strong></p>
            <p>Dear {data.employeeName},</p>
            <p>We are pleased to offer you the position of <strong>{data.designation}</strong> in the <strong>{data.department}</strong> department at {COMPANY}. We believe your skills and experience will be a valuable asset to our team.</p>
            <p>Your expected joining date will be <strong>{new Date(data.joiningDate || new Date()).toLocaleDateString('en-IN')}</strong>.</p>
            <p>Your annual Total Target Cash (TTC) will be <strong>{formatCurrency(data.salary)}</strong>.</p>
            
            <h4 style={{ marginTop: '20px', marginBottom: '10px' }}>Salary Breakdown (Monthly)</h4>
            <table className="hrms-table" style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '20px' }}>
              <thead>
                <tr><th style={{ border: '1px solid #ccc', padding: '8px' }}>Component</th><th style={{ border: '1px solid #ccc', padding: '8px' }}>Amount</th></tr>
              </thead>
              <tbody>
                <tr><td style={{ border: '1px solid #ccc', padding: '8px' }}>Basic Salary (50%)</td><td style={{ border: '1px solid #ccc', padding: '8px' }}>{formatCurrency(basic / 12)}</td></tr>
                <tr><td style={{ border: '1px solid #ccc', padding: '8px' }}>HRA (20%)</td><td style={{ border: '1px solid #ccc', padding: '8px' }}>{formatCurrency(hra / 12)}</td></tr>
                <tr><td style={{ border: '1px solid #ccc', padding: '8px' }}>Special Allowances (30%)</td><td style={{ border: '1px solid #ccc', padding: '8px' }}>{formatCurrency(allowances / 12)}</td></tr>
                <tr><td style={{ border: '1px solid #ccc', padding: '8px' }}><strong>Total Gross Monthly</strong></td><td style={{ border: '1px solid #ccc', padding: '8px' }}><strong>{formatCurrency((data.salary || 0) / 12)}</strong></td></tr>
              </tbody>
            </table>
            
            <p>Please review this offer letter and sign below to indicate your acceptance.</p>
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
            <p>Dear {data.employeeName},</p>
            <p>Further to your offer and joining, we are pleased to confirm your appointment as <strong>{data.designation}</strong> at {COMPANY}, effective <strong>{new Date(data.joiningDate || new Date()).toLocaleDateString('en-IN')}</strong>.</p>
            <p><strong>Terms & Conditions:</strong></p>
            <ul style={{ paddingLeft: '20px', marginBottom: '20px' }}>
              <li><strong>Employment Type:</strong> {data.employmentType}</li>
              <li><strong>Probation:</strong> You will be on probation for a period of {data.probationPeriod} months from your date of joining.</li>
              <li><strong>Location:</strong> Your base location will be {data.location}.</li>
              <li><strong>Reporting:</strong> You will report to {data.managerName}.</li>
            </ul>
            <p>We welcome you to the Ambrits family and wish you a long and fruitful career with us.</p>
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
            <p>Dear {data.employeeName},</p>
            <p>In recognition of your performance and contribution to {COMPANY} over the past year, we are pleased to inform you that your compensation has been revised.</p>
            <p>Effective <strong>{new Date(data.effectiveDate || new Date()).toLocaleDateString('en-IN')}</strong>, your revised Annual Compensation will be <strong>{formatCurrency(data.newSalary)}</strong>, which represents an increment of <strong>{data.incrementPercentage}%</strong>.</p>
            <p>We appreciate your dedication and hard work. Keep up the good work!</p>
          </div>
        );
        break;
      case 'experience':
        const jDate = new Date(data.joiningDate);
        const lDate = new Date(data.lastWorkingDay);
        const diffTime = Math.abs(lDate - jDate);
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        const diffYears = (diffDays / 365).toFixed(1);

        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>TO WHOMSOEVER IT MAY CONCERN</strong></p>
            <br />
            <p>This is to certify that <strong>{data.employeeName}</strong> (Emp ID: {data.employeeId}) was employed with {COMPANY} from <strong>{jDate.toLocaleDateString('en-IN')}</strong> to <strong>{lDate.toLocaleDateString('en-IN')}</strong> (Approx {diffYears} years).</p>
            <p>During their tenure, they held the position of <strong>{data.designation}</strong> in the {data.department} department.</p>
            <p>We found {data.employeeName} to be a dedicated, hardworking, and valuable team member.</p>
            <p>We wish them all the best in their future endeavors.</p>
          </div>
        );
        break;
      case 'relieving':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Subject: Relieving Letter</strong></p>
            <p>Dear {data.employeeName},</p>
            <p>This has reference to your resignation letter. We would like to inform you that your resignation has been accepted and you are relieved from your duties as <strong>{data.designation}</strong> at {COMPANY} after the close of business hours on <strong>{new Date(data.lastWorkingDay || new Date()).toLocaleDateString('en-IN')}</strong>.</p>
            <p>We also confirm that your full and final settlement has been processed and there are no outstanding dues pending from you.</p>
            <p>We thank you for your contributions to the company and wish you success in your future career.</p>
          </div>
        );
        break;
      case 'salary':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>TO WHOMSOEVER IT MAY CONCERN</strong></p>
            <br />
            <p>This is to certify that <strong>{data.employeeName}</strong> (PAN: {data.panNumber || 'Not on file'}) is a bonafide employee of {COMPANY}, working as <strong>{data.designation}</strong> since {new Date(data.joiningDate || new Date()).toLocaleDateString('en-IN')}.</p>
            <p>Their current annual CTC is <strong>{formatCurrency(data.salary)}</strong>.</p>
            <p>This certificate is issued at the specific request of the employee and does not carry any financial liability on the part of the company.</p>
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
          <h2>{COMPANY}</h2>
          <p style={{ fontSize: '12px', color: '#64748b' }}>123 Education Hub, Knowledge City, State - 123456</p>
          <p style={{ fontSize: '12px', color: '#64748b' }}>contact@ambrits.edu | www.ambrits.edu</p>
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
    return (
      <div className="p-8 text-center text-slate-500">
        <HrmsIcon name="refresh" className="animate-spin h-8 w-8 mx-auto mb-4" />
        <p>Loading letters...</p>
      </div>
    );
  }

  // Find standard templates from mockData or define fallback
  const templates = LETTER_TEMPLATES || [
    { id: 'offer', name: 'Offer Letter', description: 'Standard employment offer with salary breakdown', icon: 'briefcase' },
    { id: 'appointment', name: 'Appointment Letter', description: 'Formal appointment with terms and probation details', icon: 'fileText' },
    { id: 'increment', name: 'Increment Letter', description: 'Salary revision and promotion intimation', icon: 'trendUp' },
    { id: 'experience', name: 'Experience Letter', description: 'Service certificate for past employees', icon: 'calendar' },
    { id: 'relieving', name: 'Relieving Letter', description: 'Formal relieving and full & final settlement confirmation', icon: 'logout' },
    { id: 'salary', name: 'Salary Certificate', description: 'Income proof for loans and visas', icon: 'banknote' }
  ];

  return (
    <div className="hrms-module p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">HR Letters</h1>
          <p className="text-slate-500 text-sm mt-1">Generate and manage official company letters</p>
        </div>
      </div>

      {/* KPI Dashboard */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center">
          <div className="h-10 w-10 rounded-lg bg-blue-100 text-blue-600 flex items-center justify-center mr-4">
            <HrmsIcon name="fileText" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Total Generated</p>
            <p className="text-xl font-bold text-slate-800">{kpis.total}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center">
          <div className="h-10 w-10 rounded-lg bg-green-100 text-green-600 flex items-center justify-center mr-4">
            <HrmsIcon name="calendar" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">This Month</p>
            <p className="text-xl font-bold text-slate-800">{kpis.thisMonth}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center">
          <div className="h-10 w-10 rounded-lg bg-amber-100 text-amber-600 flex items-center justify-center mr-4">
            <HrmsIcon name="clock" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Pending Signatures</p>
            <p className="text-xl font-bold text-slate-800">{kpis.pending}</p>
          </div>
        </div>
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex items-center">
          <div className="h-10 w-10 rounded-lg bg-purple-100 text-purple-600 flex items-center justify-center mr-4">
            <HrmsIcon name="briefcase" />
          </div>
          <div>
            <p className="text-xs text-slate-500 font-medium">Most Common</p>
            <p className="text-sm font-bold text-slate-800 truncate">
              {Object.entries(kpis.byType).sort((a,b)=>b[1]-a[1])[0]?.[0]?.toUpperCase() || 'None'}
            </p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 mb-6">
        <button
          className={`pb-3 px-4 text-sm font-medium mr-4 border-b-2 transition-colors ${activeTab === 'gallery' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          onClick={() => setActiveTab('gallery')}
        >
          Template Gallery
        </button>
        <button
          className={`pb-3 px-4 text-sm font-medium border-b-2 transition-colors ${activeTab === 'history' ? 'border-blue-600 text-blue-600' : 'border-transparent text-slate-500 hover:text-slate-700'}`}
          onClick={() => setActiveTab('history')}
        >
          Generated History
        </button>
      </div>

      {/* Tab Content */}
      <div className="hrms-tab-content">
        {activeTab === 'gallery' && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map(template => (
              <div key={template.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm hover:shadow-md transition-shadow">
                <div className="flex items-start mb-4">
                  <div className="h-12 w-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mr-4 shrink-0">
                    <HrmsIcon name={template.icon || 'fileText'} size={24} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-800">{template.name}</h3>
                    <p className="text-xs text-slate-500 mt-1 line-clamp-2">{template.description}</p>
                  </div>
                </div>
                <button
                  onClick={() => handleOpenGenerator(template)}
                  className="w-full py-2 bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-slate-700 hover:text-blue-700 text-sm font-medium rounded-lg transition-colors flex items-center justify-center"
                >
                  <HrmsIcon name="plus" className="mr-2 h-4 w-4" />
                  Generate
                </button>
              </div>
            ))}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white rounded-xl shadow-sm border border-slate-200 overflow-hidden">
            <div className="overflow-x-auto hrms-table-container">
              <table className="hrms-table w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-xs uppercase text-slate-500">
                    <th className="p-4 font-medium border-b border-slate-200">Letter Type</th>
                    <th className="p-4 font-medium border-b border-slate-200">Employee</th>
                    <th className="p-4 font-medium border-b border-slate-200">Date Generated</th>
                    <th className="p-4 font-medium border-b border-slate-200">Status</th>
                    <th className="p-4 font-medium border-b border-slate-200">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {letters.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="p-8 text-center text-slate-500">
                        No letters generated yet. Go to Template Gallery to create one.
                      </td>
                    </tr>
                  ) : (
                    letters.map(letter => (
                      <tr key={letter.id} className="border-b border-slate-100 hover:bg-slate-50">
                        <td className="p-4">
                          <p className="font-medium text-slate-800 text-sm">{letter.templateName}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-sm text-slate-700">{letter.employeeName}</p>
                        </td>
                        <td className="p-4">
                          <p className="text-sm text-slate-500">{new Date(letter.createdAt).toLocaleDateString('en-IN')}</p>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex px-2.5 py-0.5 rounded-full text-xs font-medium ${
                            letter.status === 'Sent' ? 'bg-blue-100 text-blue-700' :
                            letter.status === 'Signed' ? 'bg-green-100 text-green-700' :
                            'bg-slate-100 text-slate-700'
                          }`}>
                            {letter.status}
                          </span>
                        </td>
                        <td className="p-4">
                          <div className="flex gap-2">
                            <button
                              onClick={() => setViewLetter(letter)}
                              className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded"
                              title="View"
                            >
                              <HrmsIcon name="eye" size={16} />
                            </button>
                            <button
                              onClick={() => {
                                setViewLetter(letter);
                                setTimeout(() => window.print(), 500);
                              }}
                              className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded"
                              title="Print"
                            >
                              <HrmsIcon name="download" size={16} />
                            </button>
                            {letter.status === 'Draft' && (
                              <button
                                onClick={() => handleUpdateStatus(letter.id, 'Sent')}
                                className="p-1.5 text-slate-500 hover:text-green-600 hover:bg-green-50 rounded"
                                title="Mark as Sent"
                              >
                                <HrmsIcon name="check" size={16} />
                              </button>
                            )}
                            <button
                              onClick={() => handleDeleteLetter(letter.id)}
                              className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded"
                              title="Delete"
                            >
                              <HrmsIcon name="trash" size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* Smart Letter Generator Modal */}
      {showGenerator && selectedTemplate && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-5 border-b border-slate-200 bg-slate-50">
              <div>
                <h2 className="text-xl font-bold text-slate-800 flex items-center">
                  <HrmsIcon name={selectedTemplate.icon || 'fileText'} className="mr-2 text-blue-600" />
                  Generate {selectedTemplate.name}
                </h2>
              </div>
              <button onClick={() => setShowGenerator(false)} className="text-slate-400 hover:text-slate-600">
                <HrmsIcon name="x" size={24} />
              </button>
            </div>
            
            <div className="flex-1 overflow-hidden flex">
              {/* Form Sidebar */}
              <div className="w-1/3 border-r border-slate-200 bg-white overflow-y-auto p-5">
                <div className="mb-5">
                  <label className="block text-sm font-medium text-slate-700 mb-1">Select Employee / Candidate</label>
                  <select
                    className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    value={selectedEmployeeId}
                    onChange={handleEmployeeSelect}
                  >
                    <option value="">-- Search & Select --</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>{emp.name} ({emp.employeeId || emp.department})</option>
                    ))}
                  </select>
                </div>

                {selectedEmployeeId && (
                  <div className="space-y-4">
                    <h3 className="text-sm font-bold text-slate-800 border-b pb-2">Edit Details</h3>
                    
                    {/* Dynamic Fields based on template */}
                    <div>
                      <label className="block text-xs font-medium text-slate-700 mb-1">Letter Date</label>
                      <input type="date" value={formData.date || ''} onChange={(e) => setFormData({...formData, date: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                    </div>
                    
                    {['offer', 'appointment', 'experience', 'relieving', 'salary', 'increment'].includes(selectedTemplate.id) && (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Employee Name</label>
                          <input type="text" value={formData.employeeName || ''} onChange={(e) => setFormData({...formData, employeeName: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Designation</label>
                          <input type="text" value={formData.designation || ''} onChange={(e) => setFormData({...formData, designation: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                        </div>
                      </>
                    )}

                    {['offer', 'appointment', 'salary'].includes(selectedTemplate.id) && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Annual CTC (₹)</label>
                        <input type="number" value={formData.salary || ''} onChange={(e) => setFormData({...formData, salary: Number(e.target.value)})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                      </div>
                    )}

                    {['appointment'].includes(selectedTemplate.id) && (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Probation Period (Months)</label>
                          <input type="number" value={formData.probationPeriod || ''} onChange={(e) => setFormData({...formData, probationPeriod: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Location</label>
                          <input type="text" value={formData.location || ''} onChange={(e) => setFormData({...formData, location: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                        </div>
                      </>
                    )}
                    
                    {['experience', 'relieving'].includes(selectedTemplate.id) && (
                      <div>
                        <label className="block text-xs font-medium text-slate-700 mb-1">Last Working Day</label>
                        <input type="date" value={formData.lastWorkingDay || ''} onChange={(e) => setFormData({...formData, lastWorkingDay: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                      </div>
                    )}

                    {['increment'].includes(selectedTemplate.id) && (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Increment %</label>
                          <input type="number" value={formData.incrementPercentage || ''} onChange={(e) => setFormData({...formData, incrementPercentage: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">New Annual Salary (₹)</label>
                          <input type="number" value={formData.newSalary || ''} onChange={(e) => setFormData({...formData, newSalary: Number(e.target.value)})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-slate-700 mb-1">Effective Date</label>
                          <input type="date" value={formData.effectiveDate || ''} onChange={(e) => setFormData({...formData, effectiveDate: e.target.value})} className="w-full border border-slate-300 rounded-lg p-2 text-sm" />
                        </div>
                      </>
                    )}
                  </div>
                )}
              </div>
              
              {/* Preview Panel */}
              <div className="w-2/3 bg-slate-100 p-6 overflow-y-auto flex justify-center">
                {selectedEmployeeId ? (
                  <div className="scale-[0.85] origin-top">
                    {renderLetterContent(selectedTemplate.id, formData)}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center h-full text-slate-400">
                    <HrmsIcon name="eye" size={48} className="mb-4 opacity-50" />
                    <p>Select an employee to view preview</p>
                  </div>
                )}
              </div>
            </div>
            
            <div className="p-4 border-t border-slate-200 bg-white flex justify-end gap-3">
              <button 
                onClick={() => setShowGenerator(false)}
                className="px-4 py-2 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleGenerateLetter}
                disabled={!selectedEmployeeId}
                className={`px-6 py-2 text-sm font-medium text-white rounded-lg transition-colors ${selectedEmployeeId ? 'bg-blue-600 hover:bg-blue-700' : 'bg-blue-300 cursor-not-allowed'}`}
              >
                Save & Generate
              </button>
            </div>
          </div>
        </div>
      )}

      {/* View/Print Modal */}
      {viewLetter && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm print-modal">
          <div className="bg-white rounded-xl shadow-xl w-full max-w-4xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex justify-between items-center p-4 border-b border-slate-200 bg-slate-50 no-print">
              <h2 className="text-lg font-bold text-slate-800">{viewLetter.templateName} - {viewLetter.employeeName}</h2>
              <div className="flex gap-2">
                <button onClick={printLetter} className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-sm font-medium rounded-lg flex items-center">
                  <HrmsIcon name="download" className="mr-2" size={16} /> Print/PDF
                </button>
                <button onClick={() => setViewLetter(null)} className="p-2 text-slate-400 hover:text-slate-600">
                  <HrmsIcon name="x" size={20} />
                </button>
              </div>
            </div>
            
            <div className="flex-1 overflow-y-auto p-8 bg-slate-100 flex justify-center print-content">
              <div ref={printRef} className="print-area">
                {renderLetterContent(viewLetter.templateId, viewLetter.contentData)}
              </div>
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
