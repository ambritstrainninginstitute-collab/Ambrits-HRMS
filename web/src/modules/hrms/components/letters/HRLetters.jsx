import React, { useState, useEffect, useMemo, useRef } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc, query, orderBy } from 'firebase/firestore';
import { firestore, auth as fbAuth } from '../../../../config/firebase';
import { jsPDF } from 'jspdf';
import { db } from '../../services/HrmsDataAdapter';
import HrmsIcon from '../common/HrmsIcon';
import { toast } from '../../../../components/Toast';
import { LETTER_TEMPLATES } from '../../mockData';

const COMPANY = 'Ambrits IELTS & PTE Training Institute';
const LH_NAVY = '#1e3a5c';
const LH_GREEN = '#76b72a';
const LH_FOOTER_BG = '#f0f0f0';

// LETTER_TEMPLATES ids ('LT-SAL') never matched the renderer's keys ('salary'),
// so every letter rendered "No template selected". Map once, here.
const KIND = { 'LT-OFF': 'offer', 'LT-APT': 'appointment', 'LT-INC': 'increment', 'LT-EXP': 'experience', 'LT-REL': 'relieving', 'LT-SAL': 'salary', 'LT-COC': 'coc', 'LT-RNR': 'rnr' };
const kindOf = (id) => KIND[id] || id;
// Human-readable letter type for downloaded filenames — "Ambrits_<Employee>_<Type>.pdf"
const KIND_FILE_LABEL = { offer: 'Offer_Letter', appointment: 'Appointment_Letter', increment: 'Increment_Letter', experience: 'Experience_Certificate', relieving: 'Relieving_Letter', salary: 'Salary_Certificate', coc: 'Code_of_Conduct', rnr: 'Roles_and_Responsibilities' };
const letterHeaderLines = (kind, data, today) => {
  switch (kind) {
    case 'offer': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Offer of Employment']];
    case 'appointment': return [['Date:', today], ['To:', data.employeeName], ['Emp ID:', data.employeeId], ['Subject:', 'Appointment Letter']];
    case 'increment': return [['Date:', today], ['To:', data.employeeName], ['Emp ID:', data.employeeId], ['Subject:', 'Salary Revision']];
    case 'relieving': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Relieving Letter']];
    case 'experience': case 'salary': return [['Date:', today], [null, 'TO WHOMSOEVER IT MAY CONCERN']];
    case 'coc': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Code of Conduct']];
    case 'rnr': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Roles & Responsibilities']];
    default: return [['Date:', today]];
  }
};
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
    case 'coc':
      return [
        `Dear ${data.employeeName || '[Employee Name]'},`,
        `As an employee of ${COMPANY}, you are expected to conduct yourself with professionalism, integrity, and respect at all times. This document outlines the standard code of conduct applicable to all employees.`,
        `1. Punctuality & Attendance: Maintain regular attendance and adhere to your scheduled working hours.\n2. Professional Behaviour: Treat colleagues, students, and visitors with courtesy and respect.\n3. Confidentiality: Do not disclose proprietary or confidential information of the company.\n4. Use of Resources: Company resources (equipment, internet, facilities) are for official use only.\n5. Dress Code: Follow the prescribed dress code as per company policy.\n6. Workplace Safety: Comply with all safety regulations and report any hazards.\n7. Anti-Harassment: Any form of harassment, discrimination, or bullying is strictly prohibited.\n8. Conflict of Interest: Avoid situations that may create a conflict between personal interests and company interests.\n9. Compliance: Adhere to all applicable laws, regulations, and company policies.`,
        `Violation of any of the above may result in disciplinary action, up to and including termination of employment.`,
        `I, ${data.employeeName || '[Employee Name]'}, acknowledge that I have read, understood, and agree to abide by the above code of conduct.`,
      ].join('\n\n');
    case 'rnr':
      return [
        `Dear ${data.employeeName || '[Employee Name]'},`,
        `This document outlines your roles, responsibilities, and duties as ${data.designation || '[Designation]'} in the ${data.department || '[Department]'} department at ${COMPANY}.`,
        `Role: ${data.designation || '[Designation]'}`,
        `Key Responsibilities:\n- [Responsibility 1]\n- [Responsibility 2]\n- [Responsibility 3]\n- [Responsibility 4]\n- [Responsibility 5]`,
        `Duties:\n- [Duty 1]\n- [Duty 2]\n- [Duty 3]`,
        `You are expected to perform the above duties diligently and contribute to the overall goals of the organization. Your reporting manager will review your performance periodically.`,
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
          incrementPercentage: emp.appraisalPercentage || '',
          newSalary: emp.revisedBaseSalary ? (Number(emp.revisedBaseSalary) || 0) * 12 : '',
          effectiveDate: emp.appraisalDate || new Date().toISOString().split('T')[0],
          lastWorkingDay: new Date().toISOString().split('T')[0],
        };
        initialData.letterBody = defaultLetterBody(kindOf(selectedTemplate?.id), initialData);
        setFormData(initialData);
      }
    } else {
      setFormData({});
    }
  };

  // A double-click on "Save & Generate" used to create two letters: the second click ran before the first
  // addDoc resolved. A ref (not state) so the guard holds within the same tick.
  const generatingLetter = useRef(false);
  const handleGenerateLetter = async () => {
    if (!selectedEmployeeId || !selectedTemplate) {
      toast.error('Please select an employee');
      return;
    }
    if (generatingLetter.current) return;
    generatingLetter.current = true;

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
    } finally {
      generatingLetter.current = false;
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

  // Builds the real letterhead PDF — the 300dpi letterhead image as a true
  // full-page background (avoids Chrome's print-dialog margins clipping a
  // CSS/@media-print full-bleed layout) with text positioned to match the
  // on-screen preview. Shared by the Print/PDF button and the email-attach flow.
  const generateLetterPDF = async (letter) => {
    const kind = kindOf(letter.templateId);
    const data = letter.contentData || {};
    const today = new Date(data.date || new Date()).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
    // jsPDF's built-in Times font has no ₹ glyph — it prints as a stray mark.
    // Screen preview keeps ₹ (browser fonts render it fine); only the PDF text swaps it.
    const bodyText = (data.letterBody || defaultLetterBody(kind, data)).replace(/₹/g, 'Rs. ');

    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const img = new Image();
    img.src = '/ambrits_letterhead.png';
    await new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; });
    const addLetterhead = () => pdf.addImage(img, 'PNG', 0, 0, 210, 297);
    addLetterhead();

    const left = 17;
    let y = 72;
    pdf.setFont('times', 'normal');
    pdf.setFontSize(11.5);

    letterHeaderLines(kind, data, today).forEach(([label, value]) => {
      if (label) {
        pdf.setFont('times', 'bold');
        pdf.setTextColor(30, 58, 92);
        pdf.text(label, left, y);
        pdf.setFont('times', 'normal');
        pdf.setTextColor(26, 26, 26);
        pdf.text(String(value ?? ''), left + pdf.getTextWidth(label + ' '), y);
      } else {
        pdf.setFont('times', 'bold');
        pdf.setTextColor(26, 26, 26);
        pdf.text(String(value), left, y);
      }
      y += 8;
    });
    y += 4;

    pdf.setFont('times', 'normal');
    pdf.setTextColor(26, 26, 26);
    bodyText.split('\n\n').filter(Boolean).forEach((para) => {
      pdf.splitTextToSize(para, 176).forEach((line) => {
        if (y > 250) { pdf.addPage(); addLetterhead(); y = 72; }
        pdf.text(line, left, y);
        y += 6.5;
      });
      y += 4;
    });

    // The body loop above page-breaks at y > 250, but the signature block +
    // stamp that follows needs its own ~42mm of room. A long letter can end
    // its body right at that 250mm limit, which then pushed the signature
    // block and stamp straight into the letterhead's printed footer band —
    // reproduce with a long letter body; short letters never hit this.
    if (y + 14 + 28 > 249) { pdf.addPage(); addLetterhead(); y = 72; }
    y += 14;
    const sigY = y; // anchor for stamp positioning
    pdf.text(`For ${COMPANY},`, left, y);
    y += 22;
    pdf.setFont('times', 'bold');
    pdf.setTextColor(30, 58, 92);
    pdf.text('Authorized Signatory', left, y);
    y += 6;
    pdf.setFont('times', 'normal');
    pdf.setFontSize(10);
    pdf.setTextColor(85, 85, 85);
    pdf.text('Human Resources', left, y);

    // Company stamp — process on a canvas to strip the white background,
    // then embed as a transparent PNG so the blue ink sits naturally on the letterhead.
    try {
      const stampEl = new Image();
      stampEl.src = '/ambrits_stamp.png';
      await new Promise((res) => { stampEl.onload = res; stampEl.onerror = res; });
      if (stampEl.naturalWidth > 0) {
        const sz = 300;
        const cv = document.createElement('canvas');
        cv.width = sz; cv.height = sz;
        const ctx = cv.getContext('2d');
        ctx.drawImage(stampEl, 0, 0, sz, sz);
        const id = ctx.getImageData(0, 0, sz, sz);
        const d = id.data;
        for (let i = 0; i < d.length; i += 4) {
          // Make near-white pixels transparent so the ink blends on the letterhead
          if (d[i] > 210 && d[i + 1] > 210 && d[i + 2] > 210) d[i + 3] = 0;
        }
        ctx.putImageData(id, 0, 0);
        // 35×35 mm stamp, right-aligned in the signature row
        pdf.addImage(cv.toDataURL('image/png'), 'PNG', 155, sigY - 12, 35, 35);
      }
    } catch (_) { /* stamp optional — never break the PDF */ }

    const empName = (letter.employeeName || 'Employee').replace(/[^a-z0-9]+/gi, '_');
    const fileName = `Ambrits_${empName}_${KIND_FILE_LABEL[kind] || 'Letter'}.pdf`;
    return { pdf, fileName };
  };

  const printLetter = async () => {
    const { pdf, fileName } = await generateLetterPDF(viewLetter);
    pdf.save(fileName);
  };

  // Subject/intro line varies by letter type — congratulatory for good news,
  // neutral for administrative letters.
  const LETTER_EMAIL_COPY = {
    offer: { subject: 'Congratulations! Your Offer Letter', intro: 'Congratulations! Please find your offer letter attached.' },
    increment: { subject: 'Your Increment Letter', intro: 'Congratulations! Please find your increment letter attached.' },
    appointment: { subject: 'Your Appointment Letter', intro: 'Please find your appointment letter attached.' },
    experience: { subject: 'Your Experience Letter', intro: 'Please find your experience letter attached.' },
    relieving: { subject: 'Your Relieving Letter', intro: 'Please find your relieving letter attached.' },
    salary: { subject: 'Your Salary Certificate', intro: 'Please find your salary certificate attached.' },
  };

  // A website cannot pre-attach a file to Gmail's compose window — that's a
  // Google security restriction, not fixable from here. So this downloads a
  // real PDF of the letter AND opens Gmail compose pre-filled at the same
  // time; HR drags the just-downloaded file into the email before sending.
  const handleSendEmail = async (letter) => {
    const emp = employees.find((e) => e.id === letter.employeeId || e.employeeId === letter.employeeId);
    const recipientEmail = (emp?.personalEmail || emp?.email || '').trim();
    if (!recipientEmail) {
      toast.error('No Email On File', `Add a Personal Email or Email on ${letter.employeeName}'s profile first.`);
      return;
    }
    const kind = kindOf(letter.templateId);
    const copy = LETTER_EMAIL_COPY[kind] || { subject: 'A Letter from Ambrits', intro: 'Please find your letter attached.' };

    const { pdf, fileName } = await generateLetterPDF(letter);
    pdf.save(fileName);

    const emailBody = `Hello ${letter.employeeName || ''},\n\n${copy.intro}\n\n— ${COMPANY}`;
    const url = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(recipientEmail)}&su=${encodeURIComponent(copy.subject)}&body=${encodeURIComponent(emailBody)}`;
    window.open(url, '_blank', 'noopener');
    toast.success('PDF Downloaded', `${fileName} saved — attach it to the Gmail draft that just opened, then hit Send.`);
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
      case 'coc':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Subject: Code of Conduct</strong></p>
            {paragraphs}
          </div>
        );
        break;
      case 'rnr':
        content = (
          <div className="letter-body">
            <p><strong>Date:</strong> {today}</p>
            <p><strong>To:</strong> {data.employeeName}</p>
            <p><strong>Subject: Roles &amp; Responsibilities</strong></p>
            {paragraphs}
          </div>
        );
        break;
      default:
        content = <p>No template selected.</p>;
    }

    return (
      <div className="letter-a4" style={a4Styles}>
        {/* 300dpi letterhead as background — pixel-perfect from CDR export */}
        <img src="/ambrits_letterhead.png" alt="" style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', objectFit: 'fill', zIndex: 0, pointerEvents: 'none' }} />

        {/* Content overlay — positioned below header/navy band, above footer */}
        <div style={{ position: 'relative', zIndex: 1, padding: '24% 7% 16% 8%', fontFamily: 'Georgia, "Times New Roman", Times, serif', fontSize: 14, lineHeight: 1.85, color: '#1a1a1a' }}>
          {content}

          <div style={{ marginTop: 32, position: 'relative' }}>
            <p style={{ margin: 0 }}>For {COMPANY},</p>
            <div style={{ height: 48 }} />
            <p style={{ margin: 0, fontWeight: 700, color: LH_NAVY }}>Authorized Signatory</p>
            <p style={{ margin: '2px 0 0', fontSize: 12.5, color: '#555' }}>Human Resources</p>
            <img src="/ambrits_stamp.png" alt="Company Seal" style={{ position: 'absolute', right: 0, top: -10, width: 100, height: 100, mixBlendMode: 'multiply', opacity: 0.92, objectFit: 'contain' }} />
          </div>
        </div>
      </div>
    );
  };

  const a4Styles = {
    background: 'white',
    width: '100%',
    maxWidth: '794px',
    aspectRatio: '2480 / 3508',
    margin: '0 auto',
    overflow: 'hidden',
    position: 'relative',
    boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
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
          <span className="hrms-kpi-val">{(() => { const top = Object.entries(kpis.byType).sort((a, b) => b[1] - a[1])[0]?.[0]; return (templates.find((t) => t.id === top)?.name || top || 'None'); })()}</span>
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
                      <button type="button" className="hrms-letter-action-btn view" title="View letter" onClick={() => setViewLetter(letter)}><HrmsIcon name="search" size={16} /> View</button>
                      <button type="button" className="hrms-letter-action-btn download" title="Download PDF" onClick={async () => { const { pdf, fileName } = await generateLetterPDF(letter); pdf.save(fileName); }}><HrmsIcon name="download" size={16} /> PDF</button>
                      <button type="button" className="hrms-letter-action-btn email" title="Send to Email" onClick={() => handleSendEmail(letter)}><HrmsIcon name="mail" size={16} /> Email</button>
                      {letter.status === 'Draft' && (
                        <button type="button" className="hrms-letter-action-btn sent icon-only" title="Mark as Sent manually" onClick={() => handleUpdateStatus(letter.id, 'Sent')}><HrmsIcon name="check" size={17} /></button>
                      )}
                      <button type="button" className="hrms-letter-action-btn delete icon-only" title="Delete letter" onClick={() => handleDeleteLetter(letter.id)}><HrmsIcon name="trash" size={17} /></button>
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
            <div style={{ display: 'grid', gridTemplateColumns: 'minmax(min(260px, 100%), 1fr) 2fr', gap: 20, padding: '20px 24px', overflow: 'auto', flex: 1 }}>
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
                    {is('increment') && !formData.incrementPercentage && selectedEmployeeId && (
                      <div style={{ padding: '8px 12px', background: '#fef3c7', border: '1px solid #f59e0b', borderRadius: 6, fontSize: 11, color: '#92400e', marginBottom: 8 }}>
                        ⚠ No appraisal on record for this employee — fill increment details manually.
                      </div>
                    )}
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
        <div className="hrms-modal-overlay" onClick={() => setViewLetter(null)}>
          <div className="hrms-modal-content" style={{ maxWidth: '900px', width: '95vw' }} onClick={(e) => e.stopPropagation()}>
            <div className="hrms-card-head-row">
              <h3 className="hrms-card-title">{viewLetter.templateName} — {viewLetter.employeeName}</h3>
              <div className="hrms-letter-modal-actions">
                <button type="button" className="hrms-letter-pill-btn download" onClick={printLetter}><HrmsIcon name="download" size={18} /> Download PDF</button>
                <button type="button" className="hrms-letter-pill-btn email" onClick={() => handleSendEmail(viewLetter)}><HrmsIcon name="mail" size={18} /> Send to Email</button>
                <button type="button" className="hrms-letter-modal-close" title="Close" onClick={() => setViewLetter(null)}><HrmsIcon name="x" size={18} /></button>
              </div>
            </div>
            <div style={{ maxHeight: '75vh', overflow: 'auto' }}>
              {renderLetterContent(viewLetter.templateId, viewLetter.contentData)}
            </div>
          </div>
        </div>
      )}

      {/* Professional letter typography */}
      <style dangerouslySetInnerHTML={{__html: `
        .letter-body p { margin: 0 0 12px; }
        .letter-body strong { color: ${LH_NAVY}; font-weight: 700; }
      `}} />
    </div>
  );
}
