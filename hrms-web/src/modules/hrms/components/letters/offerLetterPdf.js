// Builds the official Ambrits letterhead offer letter PDF (with R&R + CoC sections).
// Faithfully matches the official Ambrits Word documents:
// - Trainer_Hiring_Documents.docx (STEP 1 Offer + STEP 2 Terms + STEP 4 Code of Conduct)
// - admission counsellor offer letter.docx
// - Subject_ Offer of Employment – Admin _ Counselor (Marketing Executive) Position.docx

import { jsPDF } from 'jspdf';
import { PAGE, layoutLetter, fontOf, IMG_COMPRESSION } from './letterLayout';
import { pdfToBase64 } from '../../services/hrMailClient';

const COMPANY = 'Ambrits Training Hub';

/**
 * Robust salary formatter handling numbers, strings, and pre-formatted text
 */
export const formatSalaryDisplay = (amount) => {
  if (!amount) return 'Competitive / As mutually agreed';
  if (typeof amount === 'string') {
    const clean = amount.trim();
    if (clean.startsWith('₹') || clean.startsWith('Rs') || clean.toLowerCase().includes('month') || clean.toLowerCase().includes('annum') || clean.toLowerCase().includes('ctc') || clean.toLowerCase().includes('p.a')) {
      return clean;
    }
    const num = Number(clean.replace(/[^0-9.-]+/g, ''));
    if (!isNaN(num) && num > 0) {
      return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(num);
    }
    return clean;
  }
  if (typeof amount === 'number') {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(amount);
  }
  return String(amount);
};

const formatMonthlyBreakup = (amount) => {
  if (!amount) return '';
  if (typeof amount === 'string' && amount.toLowerCase().includes('month')) {
    return ''; // Already specifies monthly
  }
  const num = typeof amount === 'number' ? amount : Number(String(amount).replace(/[^0-9.-]+/g, ''));
  if (!isNaN(num) && num > 0) {
    const monthly = num > 100000 ? num / 12 : num;
    return ` (gross ${new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(monthly)} per month)`;
  }
  return '';
};

const fmtDate = (v) => {
  if (!v) return 'Immediate / To be scheduled';
  const d = new Date(v);
  return isNaN(d.getTime()) ? String(v) : d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
};

/**
 * Builds the official Ambrits offer letter body text, matching official Ambrits Word templates:
 * - Trainer Position: Trainer_Hiring_Documents.docx
 * - Counsellor / Admin / Marketing: admission counsellor offer letter.docx & Admin _ Counselor.docx
 */
export function offerLetterBody(data = {}) {
  const empName = data.employeeName || data.candidateName || '[Candidate Name]';
  const desig = data.designation || data.position || 'Trainer';
  const dept = data.department || 'Academic Faculty & Operations';
  const loc = data.location || data.workLocation || 'Mehdipatnam, Hyderabad';
  const joining = fmtDate(data.joiningDate);
  const salaryStr = formatSalaryDisplay(data.salary || data.offeredSalary);
  const grossMonthly = formatMonthlyBreakup(data.salary || data.offeredSalary);

  const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(desig);

  if (isTrainer) {
    return [
      `Dear ${empName},`,
      `We are pleased to offer you the position of ${desig} at Ambrits Training Hub, Hyderabad. In this role, you will be responsible for delivering effective training sessions in [IELTS / PTE / Duolingo / Spoken English], following the syllabus and methods prescribed by Ambrits.`,
      `You are expected to maintain a high level of professionalism, punctuality, and commitment to helping students achieve their learning goals.`,
      `**EMPLOYMENT DETAILS**\n` +
      `• Position Offered: ${desig}\n` +
      (data.department ? `• Department: ${dept}\n` : '') +
      `• Location: ${loc}\n` +
      `• Joining Date: ${joining}\n` +
      `• Probation Period: Three (3) months\n` +
      `• Working Hours: As per assigned batch schedule\n` +
      `• Reporting To: Academic Head / Director (Mr. Rasshad Ahmed)\n` +
      `• Salary: ${salaryStr} per month${grossMonthly}, payable as per Ambrits' payroll schedule.`,
      ...(data.offerNotes ? [`Additional Terms / Notes: ${data.offerNotes}`] : []),
      `**SECTION II — ROLES & RESPONSIBILITIES**\n` +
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
      `• The employee must serve an advance notice of at least two (2) months before resignation.\n` +
      `• Please bring your Aadhaar Card, PAN Card, educational certificates, resume, and 2 passport-size photographs on your first working day.`,
      `**SECTION III — TRAINER CODE OF CONDUCT**\n` +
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
      `12. Report any student complaint, misconduct, or incident immediately to the management.\n` +
      `Failure to follow the above rules may result in disciplinary action or termination as per Ambrits' Employment Agreement.`,
      `**ACCEPTANCE & ACKNOWLEDGMENT**\n` +
      `I have read and understood the above terms and conditions, responsibilities, and code of conduct, and accept this offer of employment.\n\n` +
      `Name: ${empName}\n` +
      `Date: _______________________\n` +
      `Contact Number: _______________________\n` +
      `Aadhaar Number: _______________________\n` +
      `Trainer's Signature: _______________________`,
      `Warm regards,\nRasshad Ahmed\nDirector – Ambrits Training Hub\n📞 +91-9705454000 / 9298109648 | ✉️ hr@ambrits.com`,
    ].join('\n\n');
  }

  // Counsellor / Admin / Marketing / General Offer Letter
  return [
    `Dear ${empName},`,
    `We are pleased to offer you the position of ${desig} at Ambrits Training Hub, Mehdipatnam, Hyderabad.`,
    `In this role, you will be responsible for student counselling, admissions, telecalling, enquiry handling, and follow-up activities, ensuring smooth day-to-day communication with prospective students and contributing to the growth of the institute through quality student support and admissions.`,
    `You are expected to communicate clearly with students, manage enquiries and admissions, conduct follow-ups, and maintain professional standards as per Ambrits Training Hub policies and guidelines.`,
    `**EMPLOYMENT DETAILS**\n` +
    `• Position Offered: ${desig}\n` +
    (data.department ? `• Department: ${dept}\n` : '') +
    `• Location: ${loc}\n` +
    `• Joining Date: ${joining}\n` +
    `• Probation Period: Three (3) months\n` +
    `• Working Days: Monday – Saturday\n` +
    `• Working Hours: 8:30 a.m. – 6:00 p.m. / 11:00 a.m. – 10:00 p.m.\n` +
    `• Reporting To: Director (Mr. Rasshad Ahmed)\n` +
    `• Salary: ${salaryStr} per month${grossMonthly} during the probation period. Upon successful completion of probation, salary will be reviewed.`,
    ...(data.offerNotes ? [`Additional Terms / Notes: ${data.offerNotes}`] : []),
    `**SECTION II — KEY RESPONSIBILITIES**\n` +
    `• Handling walk-in inquiries, phone calls, and WhatsApp queries.\n` +
    `• Counseling students for IELTS, PTE, Duolingo, Spoken English, and other courses.\n` +
    `• Maintaining student records, admission documentation, and fee details.\n` +
    `• Coordinating with trainers and management for smooth operations.\n` +
    `• Conducting follow-ups with leads and converting them into enrollments.\n` +
    `• Participating in field marketing activities, booths, campus promotions, and campaigns.\n` +
    `• Generating admissions through direct marketing and quality student support.`,
    `**TERMS SUMMARY**\n` +
    `• You will be on a three (3) month probation period, during which your performance, professionalism, communication skills, and role fulfilment will be evaluated.\n` +
    `• All detailed policies, duties, and responsibilities will be outlined in the Employment Agreement, which you will sign on your joining date.\n` +
    `• You are expected to maintain professional behaviour, confidentiality, punctuality, and clear communication with students, parents, and staff at all times.\n` +
    `• Mobile phone usage during working hours is permitted only for official purposes.\n` +
    `• The employee shall serve a two (2) month notice period before resigning from employment.\n` +
    `• The management reserves the right to terminate employment without prior notice in case of serious misconduct or violation of institute policies.\n` +
    `• Please bring your Aadhaar Card, PAN Card, educational certificates, resume, and 2 passport-size photographs on your first working day.`,
    `**SECTION III — CODE OF CONDUCT & ETHICS**\n` +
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
    `**ACCEPTANCE & ACKNOWLEDGMENT**\n` +
    `I have read and understood the above terms and conditions, responsibilities, and code of conduct, and accept this offer of employment.\n\n` +
    `Name: ${empName}\n` +
    `Date: _______________________\n` +
    `Contact Number: _______________________\n` +
    `Aadhaar Number: _______________________\n` +
    `Signature: _______________________`,
    `Warm regards,\nRasshad Ahmed\nDirector – Ambrits Training Hub\n📞 9298109648 / +91-9705454000 | ✉️ hr@ambrits.com`,
  ].join('\n\n');
}

const loadImageSafe = (src, timeoutMs = 400) => {
  if (
    typeof window === 'undefined' ||
    typeof document === 'undefined' ||
    typeof Image === 'undefined' ||
    !window.location ||
    !window.location.protocol ||
    !window.location.protocol.startsWith('http')
  ) {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const img = new Image();
      let done = false;
      const finish = (result) => {
        if (!done) {
          done = true;
          resolve(result);
        }
      };
      img.onload = () => finish(img);
      img.onerror = () => finish(null);
      img.src = src;
      setTimeout(() => finish(null), timeoutMs);
    } catch (_) {
      resolve(null);
    }
  });
};

/**
 * Generates official Ambrits letterhead offer letter PDF as base64.
 * Uses exact Ambrits Word templates:
 * - Header with Date, To, Subject
 * - Employment Details block with dynamic salary and joining date
 * - Section II: Key Responsibilities
 * - Section III: Official Code of Conduct
 * - Acceptance & Acknowledgment signing block
 * - Official Director signature and stamp
 */
export async function buildOfficialOfferPdf(data = {}) {
  const today = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  const rawBody = (data.letterBody || offerLetterBody(data)).replace(/₹/g, 'Rs. ');
  const candidateName = data.employeeName || data.candidateName || '[Candidate Name]';
  const desig = data.designation || data.position || 'Staff';
  const isTrainer = /trainer|faculty|ielts|pte|duolingo|english|instructor/i.test(desig);

  const headerLines = [
    ['Date:', today],
    ['To:', candidateName],
    ['Subject:', isTrainer ? 'Offer of Employment – Trainer Position' : `Offer of Employment – ${desig} Position`]
  ];

  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  const pages = layoutLetter(pdf, { headerLines, body: rawBody, company: COMPANY });

  // Safe load of letterhead image
  const img = await loadImageSafe('/ambrits_letterhead.png');

  pages.forEach((pg, i) => {
    if (i) pdf.addPage();
    let letterheadDrawn = false;
    if (img && (img.naturalWidth > 0 || img.width > 0)) {
      try {
        pdf.addImage(img, 'PNG', 0, 0, PAGE.w, PAGE.h, 'letterhead', IMG_COMPRESSION);
        letterheadDrawn = true;
      } catch (_) {}
    }
    if (!letterheadDrawn) {
      // Vector fallback banner for letterhead
      pdf.setFont('times', 'bold');
      pdf.setFontSize(16);
      pdf.setTextColor(10, 76, 163);
      pdf.text('AMBRITS TRAINING HUB', PAGE.left, 24);
      pdf.setFontSize(8.5);
      pdf.setFont('times', 'normal');
      pdf.setTextColor(100, 116, 139);
      pdf.text('Corporate HR & Talent Acquisition Division • Hyderabad Campus', PAGE.left, 29);
      pdf.setDrawColor(203, 213, 225);
      pdf.setLineWidth(0.4);
      pdf.line(PAGE.left, 32, PAGE.w - PAGE.left, 32);
    }

    pg.runs.forEach((r) => {
      pdf.setFont('times', fontOf(r));
      pdf.setFontSize(r.size);
      pdf.setTextColor(...r.color);
      pdf.text(r.text, r.x, r.y);
    });
  });

  // Safe load of signatory signature
  const lastPage = pages[pages.length - 1];
  const sig = lastPage.signature;
  if (sig) {
    const sigEl = await loadImageSafe('/ambrits_signature.png');
    if (sigEl && (sigEl.naturalWidth > 0 || sigEl.width > 0)) {
      try {
        pdf.addImage(sigEl, 'PNG', sig.x, sig.y, sig.w, sig.h, 'signature', IMG_COMPRESSION);
      } catch (_) {}
    }
  }

  // Safe load of corporate stamp seal
  const stamp = lastPage.stamp;
  if (stamp) {
    const stampEl = await loadImageSafe('/ambrits_stamp_seal.png');
    if (stampEl && (stampEl.naturalWidth > 0 || stampEl.width > 0)) {
      try {
        if (typeof document !== 'undefined' && document.createElement) {
          const sz = 300;
          const cv = document.createElement('canvas');
          cv.width = sz; cv.height = sz;
          const ctx = cv.getContext('2d');
          if (ctx) {
            ctx.drawImage(stampEl, 0, 0, sz, sz);
            const id = ctx.getImageData(0, 0, sz, sz);
            const d = id.data;
            for (let i = 0; i < d.length; i += 4) {
              if (d[i] > 210 && d[i + 1] > 210 && d[i + 2] > 210) d[i + 3] = 0;
            }
            ctx.putImageData(id, 0, 0);
            pdf.addImage(cv.toDataURL('image/png'), 'PNG', stamp.x, stamp.y, stamp.w, stamp.h, 'stamp', IMG_COMPRESSION);
          }
        } else {
          pdf.addImage(stampEl, 'PNG', stamp.x, stamp.y, stamp.w, stamp.h, 'stamp', IMG_COMPRESSION);
        }
      } catch (_) {}
    }
  }

  const cleanName = candidateName.replace(/[^a-z0-9]+/gi, '_').replace(/^_+|_+$/g, '');
  return {
    pdfBase64: pdfToBase64(pdf),
    fileName: `Ambrits_${cleanName || 'Candidate'}_Official_Offer_Letter.pdf`,
  };
}
