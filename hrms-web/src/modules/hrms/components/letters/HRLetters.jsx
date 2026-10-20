import React, { useState, useEffect, useMemo, useRef } from 'react';
import { collection, onSnapshot, addDoc, serverTimestamp, deleteDoc, doc, updateDoc, setDoc, query, orderBy } from 'firebase/firestore';
import { firestore, auth as fbAuth } from '../../../../config/firebase';
import { jsPDF } from 'jspdf';
import { db } from '../../services/HrmsDataAdapter';
import HrmsIcon from '../common/HrmsIcon';
import { toast } from '../../../../components/Toast';
import { LETTER_TEMPLATES } from '../../mockData';
import { PAGE, layoutLetter, fontOf, IMG_COMPRESSION } from './letterLayout';
import { statusChoices, statusPatch } from './letterStatus';
import { toggleWrap, toggleBullet } from './letterFormat';
import { pdfToBase64, letterMailData, recipientEmail, callHrMail } from '../../services/hrMailClient';
import { emailTemplate, fillEmail } from './letterEmail';
import LetterEmailDialog from './LetterEmailDialog';
import { offerLetterBody } from './offerLetterPdf';

const COMPANY = 'Ambrits Training Hub';

// LETTER_TEMPLATES ids ('LT-SAL') never matched the renderer's keys ('salary'),
// so every letter rendered "No template selected". Map once, here.
const KIND = { 'LT-OFF': 'offer', 'LT-APT': 'appointment', 'LT-INC': 'increment', 'LT-EXP': 'experience', 'LT-REL': 'relieving', 'LT-SAL': 'salary', 'LT-COC': 'coc', 'LT-RNR': 'rnr', 'LT-BLANK': 'blank' };
const kindOf = (id) => KIND[id] || id;
// "Ambrits_<Employee>_<Type>.pdf" — the download and the email attachment use the same name.
const letterFileName = (letter) =>
  `Ambrits_${(letter.employeeName || 'Employee').replace(/[^a-z0-9]+/gi, '_')}_${KIND_FILE_LABEL[kindOf(letter.templateId)] || 'Letter'}.pdf`;
// Human-readable letter type for downloaded filenames — "Ambrits_<Employee>_<Type>.pdf"
const KIND_FILE_LABEL = { offer: 'Offer_Letter', appointment: 'Appointment_Letter', increment: 'Increment_Letter', experience: 'Experience_Certificate', relieving: 'Relieving_Letter', salary: 'Salary_Certificate', coc: 'Code_of_Conduct', rnr: 'Roles_and_Responsibilities', blank: 'Letter' };
const letterHeaderLines = (kind, data, today) => {
  switch (kind) {
    case 'offer': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Offer of Employment']];
    case 'appointment': return [['Date:', today], ['To:', data.employeeName], ['Emp ID:', data.employeeId], ['Subject:', 'Appointment Letter']];
    case 'increment': return [['Date:', today], ['To:', data.employeeName], ['Emp ID:', data.employeeId], ['Subject:', 'Salary Revision']];
    case 'relieving': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Relieving Letter']];
    case 'experience': case 'salary': return [['Date:', today], [null, 'TO WHOMSOEVER IT MAY CONCERN']];
    case 'coc': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Code of Conduct']];
    case 'rnr': return [['Date:', today], ['To:', data.employeeName], ['Subject:', 'Roles & Responsibilities']];
    // Blank letter: the date, plus To and Subject only when HR typed them.
    case 'blank': return [['Date:', today], ...(data.recipient ? [['To:', data.recipient]] : []), ...(data.subject ? [['Subject:', data.subject]] : [])];
    default: return [['Date:', today]];
  }
};
const STACK = { display: 'flex', flexDirection: 'column', gap: 4, fontSize: 13 };

const formatCurrency = (amount) => {
  if (!amount && amount !== 0) return '₹0.00';
  if (typeof amount === 'string') {
    const clean = amount.trim();
    if (clean.startsWith('₹') || clean.startsWith('Rs') || clean.toLowerCase().includes('month') || clean.toLowerCase().includes('annum')) {
      return clean;
    }
    const num = Number(clean.replace(/[^0-9.-]+/g, ''));
    if (!isNaN(num) && num > 0) {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num);
    }
    return clean;
  }
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount || 0);
};

const formatMonthlyBreakup = (salary) => {
  if (!salary) return '';
  if (typeof salary === 'string' && salary.toLowerCase().includes('month')) return '';
  const num = typeof salary === 'number' ? salary : Number(String(salary).replace(/[^0-9.-]+/g, ''));
  if (!isNaN(num) && num > 0) {
    const monthly = num > 100000 ? num / 12 : num;
    return ` (gross ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(monthly)} per month)`;
  }
  return '';
};

const fmtDate = (v) => new Date(v || new Date()).toLocaleDateString('en-IN');

// Every letter's wording used to be hardcoded JSX — HR could fill in the
// fields but never change what it actually said. This builds the same
// wording as plain, editable text (any time HR asks for the default back);
// after that it's just a string HR can rewrite freely, stored with the letter.
const defaultLetterBody = (kind, data) => {
  switch (kind) {
    case 'offer':
      return offerLetterBody(data);
    case 'appointment': {
      const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(data.designation || '');
      const empName = data.employeeName || '[Employee Name]';
      const desig = data.designation || (isTrainer ? 'Trainer' : 'Staff');
      const salaryStr = formatCurrency(data.salary || data.monthlySalary || data.baseSalary);
      if (isTrainer) {
        return [
          `Dear ${empName},`,
          `We are pleased to confirm your appointment as a Trainer at Ambrits Training Hub, Hyderabad, effective from ${fmtDate(data.joiningDate)}.`,
          `You will be responsible for conducting training sessions in [IELTS / PTE / Duolingo / Spoken English], through both offline and online modes of delivery, as assigned by the management.`,
          `You will perform your duties in accordance with the Employment Agreement and Code of Conduct signed on the date of joining. Your employment will initially be on a probation period of three (3) months, after which your performance will be reviewed for confirmation.`,
          `Your monthly salary will be ${salaryStr}, payable as per Ambrits' payroll schedule. You are expected to maintain punctuality, professionalism, and adhere to the syllabus and standards established by Ambrits Training Hub.`,
          `We trust that your efforts and commitment will contribute to maintaining the high training standards of Ambrits and to the success of our students.`,
          `Welcome to the Ambrits family!`,
          `**ACKNOWLEDGMENT BY TRAINER**\n` +
          `I, ${empName}, acknowledge the receipt of this Appointment Letter and accept my appointment as Trainer at Ambrits Training Hub under the terms stated herein and in my signed Employment Agreement and Code of Conduct.\n\n` +
          `Signature: _________________________    Date: ___________________`,
        ].join('\n\n');
      }
      return [
        `Dear ${empName},`,
        `We are pleased to confirm your appointment as ${desig} at Ambrits Training Hub, Mehdipatnam, Hyderabad, effective from ${fmtDate(data.joiningDate)}.`,
        `In this role, you will be responsible for student counselling, admissions, telecalling, enquiry handling, and follow-up activities, ensuring smooth day-to-day communication with prospective students and contributing to the growth of the institute through quality student support and admissions.`,
        `You will perform your duties in accordance with the Employment Agreement and Code of Conduct signed on the date of joining. Your employment will initially be on a probation period of three (3) months, after which your performance will be reviewed.`,
        `Your monthly salary will be ${salaryStr} during the probation period, payable as per Ambrits' payroll schedule. Working hours will be as scheduled (8:30 a.m. – 6:00 p.m. / 11:00 a.m. – 10:00 p.m.).`,
        `The employee shall serve a two (2) month notice period before resigning from employment.`,
        `We welcome you to Ambrits Training Hub and look forward to a professional and productive association.`,
        `**ACKNOWLEDGMENT BY EMPLOYEE**\n` +
        `I, ${empName}, acknowledge receipt of this Appointment Letter and accept my appointment as ${desig} at Ambrits Training Hub under the terms stated herein.\n\n` +
        `Signature: _________________________    Date: ___________________`,
      ].join('\n\n');
    }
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
        `Their current annual CTC is ${formatCurrency((Number(data.salary) || 0) * 12)}.`,
        'This certificate is issued at the specific request of the employee and does not carry any financial liability on the part of the company.',
      ].join('\n\n');
    case 'coc': {
      const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(data.designation || '');
      const empName = data.employeeName || '[Employee Name]';
      const desig = data.designation || (isTrainer ? 'Trainer' : 'Staff');
      if (isTrainer) {
        return [
          `**TRAINER CODE OF CONDUCT**`,
          `I, ${empName}, employed as ${desig} at Ambrits Training Hub, agree to follow and uphold the professional standards set by the management. I understand that these rules are mandatory and are meant to maintain discipline, integrity, and a positive learning environment.`,
          `I agree to the following:\n` +
          `1. Maintain punctuality and report on time for all classes and meetings.\n` +
          `2. Follow the official syllabus and methods provided by Ambrits.\n` +
          `3. Speak only in English during class and within Ambrits premises.\n` +
          `4. Refrain from sharing personal contact information with students.\n` +
          `5. Maintain professional dress and grooming standards.\n` +
          `6. Treat all students with equality, respect, and patience.\n` +
          `7. Avoid any discussion of religious, political, or personal topics in class.\n` +
          `8. Ensure discipline and order in every session.\n` +
          `9. Refrain from using mobile phones or social media during class hours.\n` +
          `10. Protect Ambrits' confidential materials, student information, and reputation.\n` +
          `11. Avoid involvement in freelance or outside teaching during employment.\n` +
          `12. Report any student complaint, misconduct, or incident immediately to the management.`,
          `I understand that failure to follow the above rules may result in disciplinary action or termination as per Ambrits' Employment Agreement.`,
          `**ACCEPTANCE & ACKNOWLEDGMENT**\n` +
          `Name: ${empName}\n` +
          `Date: _______________________\n` +
          `Contact Number: _______________________\n` +
          `Aadhaar Number: _______________________\n` +
          `Trainer's Signature: _______________________`,
        ].join('\n\n');
      }
      return [
        `**CODE OF CONDUCT & WORKPLACE ETHICS**`,
        `Dear ${empName},`,
        `As an employee of Ambrits Training Hub, you are expected to conduct yourself with professionalism, integrity, and respect at all times. This document outlines the standard code of conduct applicable to your role as ${desig}.`,
        `You agree to adhere strictly to the following standards:\n` +
        `1. Maintain regular attendance, punctuality, and adhere strictly to scheduled working hours (8:30 a.m. – 6:00 p.m. / 11:00 a.m. – 10:00 p.m.).\n` +
        `2. Treat colleagues, students, candidates, and visitors with courtesy, equality, and respect.\n` +
        `3. Protect proprietary student data, enquiry leads, and confidential institutional information.\n` +
        `4. Use company resources, computers, and phone lines strictly for official institutional purposes.\n` +
        `5. Mobile phone usage during working hours is permitted only for official purposes.\n` +
        `6. Adhere to professional attire and grooming as per institute policy.\n` +
        `7. Refrain from discussing personal, political, or religious matters on premises.\n` +
        `8. Maintain zero tolerance for harassment, discrimination, or abusive behaviour.\n` +
        `9. Avoid outside activities, private tutoring, or freelance engagements conflicting with Ambrits interests.\n` +
        `10. The employee shall serve a two (2) month notice period before resigning from employment.\n` +
        `11. Report any student grievance, complaint, or operational issue immediately to management.`,
        `Failure to follow the above rules may result in disciplinary action or termination as per Ambrits' policies.`,
        `**ACCEPTANCE & ACKNOWLEDGMENT**\n` +
        `I have read, understood, and agree to abide by the above terms and code of conduct.\n\n` +
        `Name: ${empName}\n` +
        `Date: _______________________\n` +
        `Contact Number: _______________________\n` +
        `Aadhaar Number: _______________________\n` +
        `Signature: _______________________`,
      ].join('\n\n');
    }
    case 'rnr': {
      const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(data.designation || '');
      const empName = data.employeeName || '[Employee Name]';
      const desig = data.designation || (isTrainer ? 'Trainer' : 'Staff');
      if (isTrainer) {
        return [
          `Dear ${empName},`,
          `This document outlines your roles, responsibilities, and professional duties as ${desig} at Ambrits Training Hub, Hyderabad.`,
          `**ROLES & RESPONSIBILITIES**\n` +
          `• Deliver both in-person and online classes with full dedication, preparation, and sincerity, ensuring effective student learning.\n` +
          `• Strictly follow the course syllabus and teaching methods provided by Ambrits.\n` +
          `• All classes must begin and end on time as per the assigned schedule.\n` +
          `• Maintain punctuality and professional conduct at all times. All leave must be approved in advance.\n` +
          `• Must not share personal contact details (mobile number, WhatsApp, or social media) with students.\n` +
          `• Strictly prohibited from creating, managing, or participating in unofficial student groups.\n` +
          `• Complete assigned batches and modules within the timelines set by Ambrits.\n` +
          `• Conduct student counselling sessions as and when required by the management.\n` +
          `• Maintain regular attendance to avoid salary deductions.\n` +
          `• Report directly to the Academic Head or Director and follow all instructions issued by management.\n` +
          `• Shall not engage in any other employment, freelancing, or private tutoring without prior written permission from Ambrits.\n` +
          `• English shall be used as the primary language of communication within Ambrits premises.\n` +
          `• All training materials, curriculum, and video content recorded during employment shall remain the exclusive property of Ambrits Training Hub.\n` +
          `• The Trainer shall not solicit, contact, or teach any student of Ambrits Training Hub for personal or competitive purposes during employment and for twelve (12) months after termination.\n` +
          `• The employee must serve an advance notice of at least two (2) months before resignation.`,
          `You are expected to perform these duties diligently and contribute toward the academic excellence of Ambrits Training Hub.`,
          `Trainer's Acknowledgment:\nName: ${empName}\nSignature: _______________________    Date: _______________________`,
        ].join('\n\n');
      }
      return [
        `Dear ${empName},`,
        `This document outlines your key roles, responsibilities, and operational duties as ${desig} at Ambrits Training Hub, Mehdipatnam, Hyderabad.`,
        `**KEY RESPONSIBILITIES**\n` +
        `• Handling walk-in inquiries, phone calls, and WhatsApp queries.\n` +
        `• Counseling students for IELTS, PTE, Duolingo, Spoken English, and other courses.\n` +
        `• Maintaining student records, admission documentation, and fee details.\n` +
        `• Coordinating with trainers and management for smooth operations.\n` +
        `• Conducting follow-ups with leads and converting them into enrollments.\n` +
        `• Participating in field marketing activities, promotional booths, campus promotions, and campaigns.\n` +
        `• Generating admissions through direct marketing efforts and quality student support.\n` +
        `• Representing Ambrits professionally at all times and contributing toward achieving enrollment targets.\n` +
        `• Adhering to assigned working hours (8:30 a.m. – 6:00 p.m. / 11:00 a.m. – 10:00 p.m.).\n` +
        `• The employee shall serve a two (2) month notice period before resigning from employment.`,
        `You are expected to perform these duties diligently and contribute toward the growth and success of Ambrits Training Hub.`,
        `Employee's Acknowledgment:\nName: ${empName}\nSignature: _______________________    Date: _______________________`,
      ].join('\n\n');
    }
    default:
      return '';
  }
};

// Same layout for the PDF and the preview. jsPDF's built-in Times font has no ₹ glyph (it prints a stray mark), so both use "Rs. ".
const layoutOf = (pdf, kind, data) => {
  const today = new Date(data.date || new Date()).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  const body = (data.letterBody || defaultLetterBody(kind, data)).replace(/₹/g, 'Rs. ');
  return layoutLetter(pdf, { headerLines: letterHeaderLines(kind, data, today), body, company: COMPANY });
};

// The on-screen letter: every page of the PDF, drawn from the same layout (SVG in mm, so it scales with the width).
function LetterPreview({ templateId, data }) {
  const pages = useMemo(() => layoutOf(new jsPDF({ unit: 'mm', format: 'a4' }), kindOf(templateId), data || {}), [templateId, data]);
  const mm = (pt) => pt * 25.4 / 72;
  return (
    <div className="letter-pages" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
      {pages.map((pg, i) => (
        <div key={i}>
          <svg data-testid="letter-page" className="letter-a4" viewBox={`0 0 ${PAGE.w} ${PAGE.h}`} role="img" aria-label={`Letter page ${i + 1} of ${pages.length}`}
            style={{ display: 'block', width: '100%', maxWidth: 794, margin: '0 auto', background: '#fff', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            <image href="/ambrits_letterhead.png" x="0" y="0" width={PAGE.w} height={PAGE.h} preserveAspectRatio="none" />
            {pg.runs.map((r, j) => (
              <text key={j} x={r.x} y={r.y} fontSize={mm(r.size)} fontWeight={r.bold ? 700 : 400} fontStyle={r.italic ? 'italic' : 'normal'} fill={`rgb(${r.color.join(',')})`}
                fontFamily="'Times New Roman', Times, serif" xmlSpace="preserve">{r.text}</text>
            ))}
            {pg.signature && <image href="/ambrits_signature.png" x={pg.signature.x} y={pg.signature.y} width={pg.signature.w} height={pg.signature.h} />}
            {pg.stamp && <image href="/ambrits_stamp_seal.png" x={pg.stamp.x} y={pg.stamp.y} width={pg.stamp.w} height={pg.stamp.h} opacity="0.92" style={{ mixBlendMode: 'multiply' }} />}
          </svg>
          {pages.length > 1 && <p className="hrms-cell-muted" style={{ textAlign: 'center', margin: '6px 0 0' }}>Page {i + 1} of {pages.length}</p>}
        </div>
      ))}
    </div>
  );
}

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
  const [sendingId, setSendingId] = useState(null); // letter being emailed right now — blocks a double send
  const [emailDialog, setEmailDialog] = useState(null); // { mode: 'send' | 'template', kind, title, letter?, initialTo? }
  const [savedEmails, setSavedEmails] = useState({}); // HR's email templates per letter type (hrms_settings/letterEmails)
  const bodyRef = useRef(null); // the letter text box, so the B / I / bullet buttons know what is selected

  useEffect(() => onSnapshot(doc(firestore, 'hrms_settings', 'letterEmails'),
    (snap) => setSavedEmails((snap.exists() && snap.data().templates) || {}),
    (e) => console.warn('letter email templates:', e?.message)), []);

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
    // A blank letter needs no employee, so it starts with today's date and an empty page.
    setFormData(kindOf(template.id) === 'blank' ? { date: new Date().toISOString().split('T')[0] } : {});
    setPreviewMode(false);
    setShowGenerator(true);
  };

  const handleEmployeeSelect = (e) => {
    const empId = e.target.value;
    setSelectedEmployeeId(empId);

    // A blank letter keeps whatever HR already typed; choosing an employee only fills in "To".
    if (kindOf(selectedTemplate?.id) === 'blank') {
      const picked = employees.find((x) => x.id === empId);
      setFormData((f) => ({ ...f, employeeName: picked?.name || '', recipient: f.recipient || picked?.name || '' }));
      return;
    }
    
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
          // Employee records hold MONTHLY baseSalary; letters take monthly
          // (salary certificate derives annual CTC itself).
          salary: Number(emp.baseSalary) || 0,
          // Never fabricate a PAN — a fake number on a real legal letter is
          // worse than a blank field HR notices and fills in.
          panNumber: emp.panNumber || '',
          managerName: emp.managerName || 'the Head of Department',
          location: emp.location || emp.workLocation || 'Main Campus',
          probationPeriod: '3',
          employmentType: emp.employmentType || emp.type || 'Full-Time',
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
    const blank = kindOf(selectedTemplate?.id) === 'blank';
    if (!selectedTemplate || (!blank && !selectedEmployeeId)) {
      toast.error('Please select an employee');
      return;
    }
    if (blank && !String(formData.letterBody || '').trim()) {
      toast.error('Write the letter first', 'Type or paste the letter on the left.');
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
        employeeName: emp?.name || formData.recipient || formData.employeeName || (blank ? 'General' : ''),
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
      await updateDoc(doc(firestore, 'hrms_letters', id), statusPatch(status, fbAuth.currentUser?.email, serverTimestamp()));
      toast.success(`Letter marked as ${status}`);
    } catch (error) {
      console.warn("Error updating letter status:", error);
      toast.error('Failed to update status');
    }
  };

  // Builds the real letterhead PDF — the 300dpi letterhead image as a true full-bleed page background, with the text placed by
  // the same layout the on-screen preview uses (letterLayout.js). Shared by the Download PDF button and the email-attach flow.
  const generateLetterPDF = async (letter) => {
    const kind = kindOf(letter.templateId);
    const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
    const pages = layoutOf(pdf, kind, letter.contentData || {});
    const img = new Image();
    img.src = '/ambrits_letterhead.png';
    await new Promise((resolve) => { img.onload = resolve; img.onerror = resolve; });

    pages.forEach((pg, i) => {
      if (i) pdf.addPage();
      pdf.addImage(img, 'PNG', 0, 0, PAGE.w, PAGE.h, 'letterhead', IMG_COMPRESSION); // alias: one copy shared by every page
      pg.runs.forEach((r) => {
        pdf.setFont('times', fontOf(r));
        pdf.setFontSize(r.size);
        pdf.setTextColor(...r.color);
        pdf.text(r.text, r.x, r.y);
      });
    });

    // Signatory's signature: already a transparent PNG, drawn straight onto the last page.
    const sig = pages[pages.length - 1].signature;
    try {
      const sigEl = new Image();
      sigEl.src = '/ambrits_signature.png';
      await new Promise((res) => { sigEl.onload = res; sigEl.onerror = res; });
      if (sigEl.naturalWidth > 0) pdf.addImage(sigEl, 'PNG', sig.x, sig.y, sig.w, sig.h, 'signature', IMG_COMPRESSION);
    } catch (_) { /* signature optional — never break the PDF */ }

    // Company stamp (on the last page, where the pdf now is) — process on a canvas to strip the white background,
    // then embed as a transparent PNG so the blue ink sits naturally on the letterhead.
    const stamp = pages[pages.length - 1].stamp;
    try {
      const stampEl = new Image();
      stampEl.src = '/ambrits_stamp_seal.png';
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
        pdf.addImage(cv.toDataURL('image/png'), 'PNG', stamp.x, stamp.y, stamp.w, stamp.h, 'stamp', IMG_COMPRESSION);
      }
    } catch (_) { /* stamp optional — never break the PDF */ }

    return { pdf, fileName: letterFileName(letter) };
  };

  const printLetter = async () => {
    const { pdf, fileName } = await generateLetterPDF(viewLetter);
    pdf.save(fileName);
  };

  // Email button: open the send dialog. To starts as the linked employee's email (personal first) and stays editable;
  // a Blank letter, or anyone without an email on file, starts empty and HR types the address.
  const openEmail = (letter) => {
    const emp = employees.find((e) => e.id === letter.employeeId || e.employeeId === letter.employeeId);
    setEmailDialog({
      mode: 'send', kind: kindOf(letter.templateId), letter, initialTo: recipientEmail(emp),
      title: `Email ${letter.templateName || 'letter'}${letter.employeeName ? ` to ${letter.employeeName}` : ''}`,
    });
  };

  // Save HR's subject/message as the template for one letter type (merged into hrms_settings/letterEmails).
  const saveEmailTemplate = async (kind, subject, body) => {
    try {
      await setDoc(doc(firestore, 'hrms_settings', 'letterEmails'),
        { templates: { [kind]: { subject, body } }, updatedBy: fbAuth.currentUser?.email || '', updatedAt: serverTimestamp() }, { merge: true });
      toast.success('Template Saved', 'Used for every email of this letter type from now on.');
      return true;
    } catch (e) {
      toast.error('Template Not Saved', e?.message || 'Please try again.');
      return false;
    }
  };

  // Send one letter from the HR mailbox (hr@ambrits.com via sendHrMail) with the PDF attached. Nothing is downloaded:
  // on failure HR sees why, the dialog stays open and the letter stays a Draft.
  const sendLetterEmail = async (letter, { to, subject, body }) => {
    const vars = { name: letter.employeeName || letter.contentData?.recipient || 'Sir/Madam', letter: letter.templateName || 'letter', company: COMPANY };
    const { pdf, fileName } = await generateLetterPDF(letter);
    setSendingId(letter.id);
    try {
      await callHrMail(letterMailData({ to, subject: fillEmail(subject, vars), body: fillEmail(body, vars), pdfBase64: pdfToBase64(pdf), fileName, letterId: letter.id }));
    } catch (err) {
      console.warn('sendHrMail failed:', err?.message);
      // the function's own messages are readable ("The mail server rejected the login."); a bare "internal" means unreachable
      const why = err?.message && err.message !== 'internal' ? err.message : 'the mail service could not be reached.';
      toast.error('Email Not Sent', `${letter.templateName || 'Letter'} was not sent: ${why} It is still a Draft, try again.`);
      return;
    } finally {
      setSendingId(null);
    }
    toast.success('Email Sent', `${fileName} emailed to ${to} from hr@ambrits.com.`);
    setEmailDialog(null);
    // The mail is out; a failed status write must not read as a failed send.
    if (letter.id) {
      updateDoc(doc(firestore, 'hrms_letters', letter.id), statusPatch('Sent by email', fbAuth.currentUser?.email, serverTimestamp()))
        .catch(() => toast.error('Status Not Saved', 'The email was sent, but the letter could not be marked "Sent by email". Set it by hand.'));
    }
  };

  const renderLetterContent = (templateId, data) => <LetterPreview templateId={templateId} data={data} />;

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
  const isBlank = is('blank');

  // Toolbar: only adds or removes the **bold** / *italic* / "• " markers in the text; the selection is put back on the same words.
  const format = (fn, ...args) => {
    const el = bodyRef.current;
    if (!el) return;
    const r = fn(formData.letterBody ?? '', el.selectionStart, el.selectionEnd, ...args);
    setFormData((f) => ({ ...f, letterBody: r.text }));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(r.start, r.end); });
  };
  const onBodyKey = (e) => { // Ctrl+B and Ctrl+I, as in Word
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 'b' || k === 'i') { e.preventDefault(); format(toggleWrap, k === 'b' ? 2 : 1); }
  };
  const FORMAT_BUTTONS = [
    ['bold', 'B', 'Bold (Ctrl+B)', () => format(toggleWrap, 2), { fontWeight: 800 }],
    ['italic', 'I', 'Italic (Ctrl+I)', () => format(toggleWrap, 1), { fontStyle: 'italic', fontFamily: 'Georgia, serif' }],
    ['bullet', '•', 'Bullet list', () => format(toggleBullet), { fontSize: 20, lineHeight: 1 }],
  ];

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
              <div className="hrms-btn-group">
                <button type="button" className="hrms-btn-sm btn-pay" onClick={() => handleOpenGenerator(template)}>
                  <HrmsIcon name="plus" size={13} /> Generate
                </button>
                <button type="button" className="hrms-btn-sm btn-undo" data-testid={`email-template-${template.id}`}
                  onClick={() => setEmailDialog({ mode: 'template', kind: kindOf(template.id), title: `${template.name}: email template` })}>
                  <HrmsIcon name="mail" size={13} /> Email template
                </button>
              </div>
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
                  <td>
                    {/* HR picks how the letter reached the employee; the employee sees the same value, read-only, under My Letters. */}
                    <select className="hrms-stage-select" data-testid="letter-status" value={letter.status || 'Draft'}
                      aria-label={`Status of ${letter.templateName} for ${letter.employeeName}`}
                      onChange={(e) => handleUpdateStatus(letter.id, e.target.value)}>
                      {statusChoices(letter.status).map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                    {letter.sentAt && <div className="hrms-cell-muted">{fmtDate(letter.sentAt.toDate?.() || letter.sentAt)}</div>}
                  </td>
                  <td>
                    <div className="hrms-btn-group">
                      <button type="button" className="hrms-letter-action-btn view" title="View letter" onClick={() => setViewLetter(letter)}><HrmsIcon name="search" size={16} /> View</button>
                      <button type="button" className="hrms-letter-action-btn download" title="Download PDF" onClick={async () => { const { pdf, fileName } = await generateLetterPDF(letter); pdf.save(fileName); }}><HrmsIcon name="download" size={16} /> PDF</button>
                      <button type="button" className="hrms-letter-action-btn email" title="Send to Email" disabled={sendingId === letter.id} onClick={() => openEmail(letter)}><HrmsIcon name="mail" size={16} /> {sendingId === letter.id ? 'Sending…' : 'Email'}</button>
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
            <div className="hrms-letter-gen-grid" style={{ display: 'grid', gridTemplateColumns: 'minmax(min(260px, 100%), 1fr) 2fr', gap: 20, padding: '20px 24px', overflow: 'auto', flex: 1 }}>
              <div className="hrms-mod-stack hrms-theme-editor">
                <label className="hrms-theme-field-label" style={STACK}>Select Employee / Candidate{isBlank ? ' (optional)' : ''}
                  <select className="hrms-cell-input" value={selectedEmployeeId} onChange={handleEmployeeSelect}>
                    <option value="">{isBlank ? '-- None: a letter to anyone --' : '-- Search & Select --'}</option>
                    {employees.map((emp) => (
                      <option key={emp.id} value={emp.id}>{emp.name} ({emp.employeeId || emp.department})</option>
                    ))}
                  </select>
                </label>
                {(selectedEmployeeId || isBlank) && (
                  <>
                    {field('Letter Date', 'date', 'date')}
                    {isBlank && field('To (name or company, optional)', 'recipient')}
                    {isBlank && field('Subject (optional)', 'subject')}
                    {!isBlank && field('Employee Name', 'employeeName')}
                    {!isBlank && field('Designation', 'designation')}
                    {is('offer', 'appointment', 'salary') && field('Monthly Salary (₹)', 'salary', 'number', Number)}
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
                      <button type="button" className="hrms-btn-sm btn-undo" title={isBlank ? 'Empty the letter' : 'Rebuild the wording from the fields above'}
                        onClick={() => setFormData((f) => ({ ...f, letterBody: defaultLetterBody(kindOf(selectedTemplate?.id), f) }))}>
                        <HrmsIcon name="lifecycle" size={12} /> {isBlank ? 'Clear' : 'Reset wording'}
                      </button>
                    </div>
                    <div role="toolbar" aria-label="Text formatting" data-testid="letter-toolbar" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                      {FORMAT_BUTTONS.map(([id, label, title, onClick, extra]) => (
                        <button key={id} type="button" data-testid={`letter-fmt-${id}`} title={title} aria-label={title}
                          onMouseDown={(e) => e.preventDefault()} onClick={onClick}
                          style={{ width: 40, height: 40, border: '1.5px solid #cbd5e1', borderRadius: 6, background: '#fff', color: '#0f172a', cursor: 'pointer', fontSize: 16, ...extra }}>{label}</button>
                      ))}
                      <span className="hrms-cell-muted" style={{ fontSize: 11.5, flex: '1 1 160px' }}>Select text, then B or I. Enter starts a new line; a blank line starts a new paragraph.</span>
                    </div>
                    <textarea ref={bodyRef} data-testid="letter-body" className="hrms-cell-input" rows={11} style={{ minHeight: 200, lineHeight: 1.5 }}
                      placeholder={isBlank ? 'Type or paste your letter here. It prints on the letterhead with the signature and stamp.' : undefined}
                      onKeyDown={onBodyKey}
                      value={formData.letterBody ?? ''} onChange={(e) => setFormData({ ...formData, letterBody: e.target.value })} />
                  </>
                )}
              </div>
              <div>
                <p className="hrms-job-form-block-title" style={{ marginBottom: 8 }}><HrmsIcon name="fileText" size={13} /> Live preview</p>
                <div style={{ background: '#f1f5f9', padding: '12px', borderRadius: '8px' }}>
                  {(selectedEmployeeId || isBlank)
                    ? renderLetterContent(selectedTemplate.id, formData)
                    : <p className="hrms-cell-muted">Select an employee to view preview</p>}
                </div>
              </div>
            </div>
            <div className="hrms-job-form-actions" style={{ margin: 0, padding: '16px 24px' }}>
              <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setShowGenerator(false)}>Cancel</button>
              <button type="button" className="hrms-btn-sm btn-pay" disabled={!selectedEmployeeId && !isBlank} onClick={handleGenerateLetter}>Save &amp; Generate</button>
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
                <button type="button" className="hrms-letter-pill-btn email" disabled={sendingId === viewLetter.id} onClick={() => openEmail(viewLetter)}><HrmsIcon name="mail" size={18} /> {sendingId === viewLetter.id ? 'Sending…' : 'Send to Email'}</button>
                <button type="button" className="hrms-letter-modal-close" title="Close" onClick={() => setViewLetter(null)}><HrmsIcon name="x" size={18} /></button>
              </div>
            </div>
            <div style={{ maxHeight: '75vh', overflow: 'auto' }}>
              {renderLetterContent(viewLetter.templateId, viewLetter.contentData)}
            </div>
          </div>
        </div>
      )}

      {emailDialog && (
        <LetterEmailDialog
          key={`${emailDialog.mode}-${emailDialog.kind}-${emailDialog.letter?.id || ''}`}
          mode={emailDialog.mode}
          title={emailDialog.title}
          initialTo={emailDialog.initialTo}
          attachment={emailDialog.letter ? letterFileName(emailDialog.letter) : ''}
          template={emailTemplate(emailDialog.kind, savedEmails)}
          onSave={async (subject, body) => {
            if (await saveEmailTemplate(emailDialog.kind, subject, body) && emailDialog.mode === 'template') setEmailDialog(null);
          }}
          onSend={(v) => sendLetterEmail(emailDialog.letter, v)}
          onClose={() => setEmailDialog(null)} />
      )}

    </div>
  );
}
