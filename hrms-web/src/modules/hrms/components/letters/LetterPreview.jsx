import React, { useMemo } from 'react';
import { jsPDF } from 'jspdf';
import { PAGE, layoutLetter } from './letterLayout';
import { offerLetterBody } from './offerLetterPdf';

export const COMPANY = 'Ambrits Training Hub';

export const KIND = {
  'LT-OFF': 'offer',
  'LT-APT': 'appointment',
  'LT-INC': 'increment',
  'LT-EXP': 'experience',
  'LT-REL': 'relieving',
  'LT-SAL': 'salary',
  'LT-COC': 'coc',
  'LT-RNR': 'rnr',
  'LT-BLANK': 'blank',
};

export const kindOf = (id) => KIND[id] || id;

export const KIND_FILE_LABEL = {
  offer: 'Offer_Letter',
  appointment: 'Appointment_Letter',
  increment: 'Increment_Letter',
  experience: 'Experience_Certificate',
  relieving: 'Relieving_Letter',
  salary: 'Salary_Certificate',
  coc: 'Code_of_Conduct',
  rnr: 'Roles_and_Responsibilities',
  blank: 'Letter',
};

export const letterFileName = (letter = {}) =>
  `Ambrits_${(letter.employeeName || 'Employee').replace(/[^a-z0-9]+/gi, '_')}_${KIND_FILE_LABEL[kindOf(letter.templateId)] || 'Letter'}.pdf`;

export const letterHeaderLines = (kind, data = {}, today = '') => {
  const formattedToday = today || new Date(data.date || new Date()).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  const recipient = data.employeeName || data.candidateName || '[Candidate Name]';
  const desig = data.designation || data.position || '';
  const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(desig);

  switch (kind) {
    case 'offer':
      return [
        ['Date:', formattedToday],
        ['To:', recipient],
        ['Subject:', data.subject || (desig ? (isTrainer ? 'Offer of Employment – Trainer Position' : `Offer of Employment – ${desig} Position`) : 'Offer of Employment')],
      ];
    case 'appointment':
      return [
        ['Date:', formattedToday],
        ['To:', recipient],
        ['Emp ID:', data.employeeId || ''],
        ['Subject:', 'Appointment Letter'],
      ];
    case 'increment':
      return [
        ['Date:', formattedToday],
        ['To:', recipient],
        ['Emp ID:', data.employeeId || ''],
        ['Subject:', 'Salary Revision'],
      ];
    case 'relieving':
      return [
        ['Date:', formattedToday],
        ['To:', recipient],
        ['Subject:', 'Relieving Letter'],
      ];
    case 'experience':
    case 'salary':
      return [
        ['Date:', formattedToday],
        [null, 'TO WHOMSOEVER IT MAY CONCERN'],
      ];
    case 'coc':
      return [
        ['Date:', formattedToday],
        ['To:', recipient],
        ['Subject:', 'Code of Conduct'],
      ];
    case 'rnr':
      return [
        ['Date:', formattedToday],
        ['To:', recipient],
        ['Subject:', 'Roles & Responsibilities'],
      ];
    case 'blank':
      return [
        ['Date:', formattedToday],
        ...(data.recipient ? [['To:', data.recipient]] : []),
        ...(data.subject ? [['Subject:', data.subject]] : []),
      ];
    default:
      return [['Date:', formattedToday]];
  }
};

export const formatCurrency = (amount) => {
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

export const formatMonthlyBreakup = (salary) => {
  if (!salary) return '';
  if (typeof salary === 'string' && salary.toLowerCase().includes('month')) return '';
  const num = typeof salary === 'number' ? salary : Number(String(salary).replace(/[^0-9.-]+/g, ''));
  if (!isNaN(num) && num > 0) {
    const monthly = num > 100000 ? num / 12 : num;
    return ` (gross ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(monthly)} per month)`;
  }
  return '';
};

export const fmtDate = (v) => new Date(v || new Date()).toLocaleDateString('en-IN');

export const defaultLetterBody = (kind, data = {}) => {
  switch (kind) {
    case 'offer':
      return offerLetterBody(data);
    case 'appointment': {
      const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(data.designation || '');
      const empName = data.employeeName || data.candidateName || '[Employee Name]';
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
        `Their current annual CTC is ${formatCurrency(data.salary)}.`,
        'This certificate is issued at the specific request of the employee and does not carry any financial liability on the part of the company.',
      ].join('\n\n');
    case 'coc': {
      const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(data.designation || '');
      const empName = data.employeeName || data.candidateName || '[Employee Name]';
      const desig = data.designation || (isTrainer ? 'Trainer' : 'Staff');
      if (isTrainer) {
        return [
          `**TRAINER CODE OF CONDUCT**`,
          `I, ${empName}, employed as ${desig} at Ambrits Training Hub, agree to follow and uphold the professional standards set by the management. I understand that these rules are mandatory:\n` +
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
          `Failure to follow the above rules may result in disciplinary action or termination as per Ambrits' Employment Agreement.`,
          `Trainer's Signature: _______________________    Date: _______________________`,
        ].join('\n\n');
      }
      return [
        `**EMPLOYEE CODE OF CONDUCT & ETHICS**`,
        `As an employee of Ambrits Training Hub, you agree to:\n` +
        `1. Maintain regular attendance, punctuality, and adhere strictly to scheduled working hours.\n` +
        `2. Treat colleagues, students, candidates, and visitors with courtesy, equality, and respect.\n` +
        `3. Protect proprietary student data, enquiry leads, and confidential institutional information.\n` +
        `4. Use company resources, computers, and phone lines strictly for official institutional purposes.\n` +
        `5. Adhere to professional attire and grooming as per institute policy.\n` +
        `6. Refrain from discussing personal, political, or religious matters on premises.\n` +
        `7. Maintain zero tolerance for harassment, discrimination, or abusive behaviour.\n` +
        `8. Avoid outside activities, private tutoring, or freelance engagements conflicting with Ambrits interests.\n` +
        `9. Report any student grievance, complaint, or operational issue immediately to management.`,
        `Failure to adhere to these ethical standards may result in disciplinary action up to and including termination of employment.`,
        `Employee's Acknowledgment:\nName: ${empName}\nSignature: _______________________    Date: _______________________`,
      ].join('\n\n');
    }
    case 'rnr': {
      const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(data.designation || '');
      const empName = data.employeeName || data.candidateName || '[Employee Name]';
      const desig = data.designation || (isTrainer ? 'Trainer' : 'Staff');
      if (isTrainer) {
        return [
          `**ROLES & RESPONSIBILITIES — ${desig.toUpperCase()}**`,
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
          `Trainer's Acknowledgment:\nName: ${empName}\nSignature: _______________________    Date: _______________________`,
        ].join('\n\n');
      }
      return [
        `**KEY ROLES & RESPONSIBILITIES — ${desig.toUpperCase()}**`,
        `• Handling walk-in inquiries, phone calls, and WhatsApp queries from prospective students and parents.\n` +
        `• Counseling students for IELTS, PTE, Duolingo, Spoken English, and other courses offered at Ambrits.\n` +
        `• Maintaining accurate student records, admission documentation, and fee payment details.\n` +
        `• Coordinating with trainers and academic heads for smooth batch allocation and scheduling.\n` +
        `• Conducting systematic follow-ups with leads and converting inquiries into enrollments.\n` +
        `• Participating in field marketing activities, promotional booths, campus presentations, and campaigns.\n` +
        `• Generating admissions through direct marketing, follow-ups, and quality student guidance.\n` +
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

export const layoutOf = (pdf, kind, data = {}) => {
  const today = new Date(data.date || new Date()).toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  const body = (data.letterBody || defaultLetterBody(kind, data)).replace(/₹/g, 'Rs. ');
  return layoutLetter(pdf, { headerLines: letterHeaderLines(kind, data, today), body, company: COMPANY });
};

export default function LetterPreview({ templateId = 'LT-OFF', data = {}, className = '', style = {} }) {
  const pages = useMemo(
    () => layoutOf(new jsPDF({ unit: 'mm', format: 'a4' }), kindOf(templateId), data || {}),
    [templateId, data]
  );
  const mm = (pt) => (pt * 25.4) / 72;

  return (
    <div
      className={`letter-pages ${className}`.trim()}
      style={{ display: 'flex', flexDirection: 'column', gap: 14, ...style }}
    >
      {pages.map((pg, i) => (
        <div key={i}>
          <svg
            data-testid="letter-page"
            className="letter-a4"
            viewBox={`0 0 ${PAGE.w} ${PAGE.h}`}
            role="img"
            aria-label={`Letter page ${i + 1} of ${pages.length}`}
            style={{
              display: 'block',
              width: '100%',
              maxWidth: 794,
              margin: '0 auto',
              background: '#fff',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
            }}
          >
            <image href="/ambrits_letterhead.png" x="0" y="0" width={PAGE.w} height={PAGE.h} preserveAspectRatio="none" />
            {pg.runs.map((r, j) => {
              const textStr = r.text
                ? r.text.replace(/Roles & Responsibilities/gi, 'Roles &\u200B Responsibilities')
                        .replace(/Code of Conduct/gi, 'Code of\u200B Conduct')
                : r.text;
              return (
                <text
                  key={j}
                  x={r.x}
                  y={r.y}
                  fontSize={mm(r.size)}
                  fontWeight={r.bold ? 700 : 400}
                  fontStyle={r.italic ? 'italic' : 'normal'}
                  fill={`rgb(${r.color.join(',')})`}
                  fontFamily="'Times New Roman', Times, serif"
                  xmlSpace="preserve"
                >
                  {textStr}
                </text>
              );
            })}
            {pg.signature && (
              <image href="/ambrits_signature.png" x={pg.signature.x} y={pg.signature.y} width={pg.signature.w} height={pg.signature.h} />
            )}
            {pg.stamp && (
              <image
                href="/ambrits_stamp_seal.png"
                x={pg.stamp.x}
                y={pg.stamp.y}
                width={pg.stamp.w}
                height={pg.stamp.h}
                opacity="0.92"
                style={{ mixBlendMode: 'multiply' }}
              />
            )}
          </svg>
          {pages.length > 1 && (
            <p className="hrms-cell-muted" style={{ textAlign: 'center', margin: '6px 0 0', fontSize: 11 }}>
              Page {i + 1} of {pages.length}
            </p>
          )}
        </div>
      ))}
    </div>
  );
}
