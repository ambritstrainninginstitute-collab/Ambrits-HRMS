// Builds the official Ambrits letterhead offer letter PDF (with R&R + CoC sections).
// Shared by HR Letters gallery AND ATS offer email dispatch — one source of truth.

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
 * Builds the unified offer letter body text (Offer + R&R + CoC).
 * Same text used in the HR Letters UI and the ATS offer attachment.
 */
export function offerLetterBody(data = {}) {
  const empName = data.employeeName || data.candidateName || '[Employee Name]';
  const desig = data.designation || data.position || '[Designation]';
  const dept = data.department || 'Academic Faculty & Operations';
  const loc = data.location || data.workLocation || 'Main Campus — 3rd Floor, Sudha Nilayam, Mehdipatnam, Hyderabad';
  const joining = fmtDate(data.joiningDate);
  const salaryStr = formatSalaryDisplay(data.salary || data.offeredSalary);
  const grossMonthly = formatMonthlyBreakup(data.salary || data.offeredSalary);

  return [
    `Dear ${empName},`,
    `We are pleased to offer you the position of ${desig} in the ${dept} department at ${COMPANY}. We believe your skills, background, and dedication will be a valuable asset to our institution.`,
    `Your expected joining date will be ${joining} at our campus located at ${loc}.`,
    `Your offered compensation will be ${salaryStr}${grossMonthly}, subject to statutory deductions and applicable taxes.`,
    ...(data.offerNotes ? [`Special Terms / Additional Notes: ${data.offerNotes}`] : []),
    `**SECTION II — ROLES & RESPONSIBILITIES**`,
    `As ${desig} in the ${dept} department at ${COMPANY}, you will be entrusted with the following duties and responsibilities:`,
    `Key Responsibilities:\n- Deliver high-quality instruction, operations, and support aligned with Ambrits standards.\n- Collaborate with team members, management, and cross-functional departments to ensure operational excellence.\n- Maintain accurate academic/institutional records, attendance logs, and performance documentation.\n- Participate in departmental training, quality assessments, and faculty enhancement programs.\n- Adhere to all institutional timelines, batch schedules, and curriculum milestones.\n- Report to the designated Supervisor / Head of Department on deliverables and milestones.`,
    `Accountabilities:\n- Uphold Ambrits Training Hub quality benchmarks in all candidate and student interactions.\n- Diligently perform assigned administrative, evaluation, and operational tasks.`,
    `**SECTION III — CODE OF CONDUCT & WORKPLACE ETHICS**`,
    `As an employee of ${COMPANY}, you are expected to conduct yourself with professionalism, integrity, and respect at all times:`,
    `1. Punctuality & Attendance: Maintain regular attendance and adhere strictly to scheduled working hours.\n2. Professional Conduct: Treat colleagues, students, candidates, and visitors with utmost courtesy and respect.\n3. Confidentiality & Non-Disclosure: Do not disclose proprietary curriculum, student data, or confidential institutional information.\n4. Use of Resources: Company assets, equipment, software, and facilities are strictly for official institutional purposes.\n5. Dress Code: Adhere to professional attire as per institutional policy.\n6. Workplace Safety: Comply with all health, safety, and campus security regulations.\n7. Anti-Harassment Policy: Zero tolerance for any form of harassment, discrimination, or abusive behaviour.\n8. Conflict of Interest: Refrain from external employment or activities that create a conflict with Ambrits interests.\n9. Regulatory & Legal Compliance: Comply with all applicable labor laws, statutory mandates, and institutional policies.`,
    `Violation of any provisions of this Code of Conduct may result in disciplinary proceedings, up to and including immediate termination of employment.`,
    `**ACCEPTANCE & ACKNOWLEDGMENT**`,
    `I, ${empName}, hereby accept the offer of employment as ${desig} at ${COMPANY} under the terms and conditions, roles and responsibilities, and code of conduct set forth in this document.`,
    `Candidate Signature: _______________________      Date: ______________`,
    'Please review this offer letter in its entirety, sign, and return a copy to HR to confirm your acceptance.',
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
 * Includes Section I (Offer), Section II (Roles & Responsibilities), Section III (Code of Conduct).
 * @param {Object} data - { employeeName, designation, department, joiningDate, salary, location, offerNotes }
 * @returns {Promise<{ pdfBase64: string, fileName: string }>}
 */
export async function buildOfficialOfferPdf(data = {}) {
  const today = new Date().toLocaleDateString('en-IN', { year: 'numeric', month: 'long', day: 'numeric' });
  const rawBody = (data.letterBody || offerLetterBody(data)).replace(/₹/g, 'Rs. ');
  const candidateName = data.employeeName || data.candidateName || '[Candidate Name]';
  const headerLines = [
    ['Date:', today],
    ['To:', candidateName],
    ['Subject:', 'Offer of Employment & Appointment Terms']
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
