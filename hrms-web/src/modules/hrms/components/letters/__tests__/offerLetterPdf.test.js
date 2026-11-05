import { describe, it, expect } from 'vitest';
import { offerLetterBody, buildOfficialOfferPdf, formatSalaryDisplay } from '../offerLetterPdf';

describe('offerLetterPdf & unified offer letter', () => {
  it('formatSalaryDisplay handles plain numbers, strings with currency symbols, and monthly text', () => {
    expect(formatSalaryDisplay(600000)).toContain('6,00,000');
    expect(formatSalaryDisplay('₹50,000 / month')).toBe('₹50,000 / month');
    expect(formatSalaryDisplay('50000')).toContain('50,000');
    expect(formatSalaryDisplay('')).toContain('Competitive');
  });

  it('offerLetterBody merges Offer Terms, Section II (Roles & Responsibilities), and Section III (Code of Conduct) for Trainer', () => {
    const body = offerLetterBody({
      employeeName: 'Mohammed Zeeshan',
      designation: 'Senior Faculty Trainer',
      department: 'Academic Faculty & Counseling',
      joiningDate: '2026-11-01',
      salary: '₹65,000 / month',
      location: 'Main Campus — Hyderabad',
    });

    // Section I: Offer Terms
    expect(body).toContain('Dear Mohammed Zeeshan,');
    expect(body).toContain('Senior Faculty Trainer');
    expect(body).toContain('Academic Faculty & Counseling');
    expect(body).toContain('₹65,000 / month');
    expect(body).toContain('Probation Period: Three (3) months');

    // Section II: Roles & Responsibilities (from Trainer_Hiring_Documents.docx)
    expect(body).toContain('SECTION II — ROLES & RESPONSIBILITIES');
    expect(body).toContain('Deliver both in-person and online classes with full dedication');
    expect(body).toContain('Must not share personal contact details (mobile number, WhatsApp, or social media) with students.');
    expect(body).toContain('The employee must serve an advance notice of at least two (2) months before resignation.');

    // Section III: Code of Conduct (STEP 4 12 rules)
    expect(body).toContain('SECTION III — TRAINER CODE OF CONDUCT');
    expect(body).toContain('1. Maintain punctuality and report on time for all classes and meetings.');
    expect(body).toContain('3. Speak only in English during class and within Ambrits premises.');
    expect(body).toContain('10. Protect Ambrits\' confidential materials, student information, and reputation.');
    expect(body).toContain('ACCEPTANCE & ACKNOWLEDGMENT');
    expect(body).toContain('Trainer\'s Signature:');
    expect(body).toContain('Mr. Rasshad Ahmed');
  });

  it('offerLetterBody does not contain Rasshad Ahmed as a standalone closing line for both variants', () => {
    const trainerBody = offerLetterBody({
      employeeName: 'Mohammed Zeeshan',
      designation: 'Senior Faculty Trainer',
    });
    const generalBody = offerLetterBody({
      employeeName: 'Fatima Begum',
      designation: 'Admission Counselor',
    });

    // Reporting To line MUST stay
    expect(trainerBody).toContain('Mr. Rasshad Ahmed');
    expect(generalBody).toContain('Mr. Rasshad Ahmed');

    // Neither body should contain "Rasshad Ahmed" as a standalone closing line or "Warm regards"
    expect(trainerBody).not.toMatch(/^Rasshad Ahmed$/m);
    expect(trainerBody).not.toContain('Warm regards');
    expect(generalBody).not.toMatch(/^Rasshad Ahmed$/m);
    expect(generalBody).not.toContain('Warm regards');

    // Phone / email contact line is preserved
    expect(trainerBody).toMatch(/Phone:.*Email: hr@ambrits\.com/);
    expect(generalBody).toMatch(/Phone:.*Email: hr@ambrits\.com/);
  });

  it('offerLetterBody merges Offer Terms, Section II (Key Responsibilities), and Section III (Code of Conduct) for Counsellor / Admin', () => {
    const body = offerLetterBody({
      employeeName: 'Fatima Begum',
      designation: 'Admission Counselor / Front Office Executive',
      department: 'Admissions & Student Relations',
      joiningDate: '2026-11-05',
      salary: '₹25,000 / month',
      location: 'Mehdipatnam, Hyderabad',
    });

    // Section I: Offer Terms (from admission counsellor offer letter.docx)
    expect(body).toContain('Dear Fatima Begum,');
    expect(body).toContain('Admission Counselor / Front Office Executive');
    expect(body).toContain('8:30 a.m. – 6:00 p.m.');
    expect(body).toContain('₹25,000 / month');

    // Section II: Key Responsibilities
    expect(body).toContain('SECTION II — KEY RESPONSIBILITIES');
    expect(body).toContain('Handling walk-in inquiries, phone calls, and WhatsApp queries.');
    expect(body).toContain('Generating admissions through direct marketing and quality student support.');

    // Section III: Code of Conduct & Acceptance
    expect(body).toContain('SECTION III — CODE OF CONDUCT & ETHICS');
    expect(body).toContain('1. Maintain regular attendance, punctuality');
    expect(body).toContain('The employee shall serve a two (2) month notice period before resigning from employment.');
    expect(body).toContain('ACCEPTANCE & ACKNOWLEDGMENT');
    expect(body).toContain('Signature:');
    expect(body).toContain('Reporting To: Director (Mr. Rasshad Ahmed)');
  });

  it('buildOfficialOfferPdf generates official PDF with base64 and standard filename without crashing', async () => {
    const res = await buildOfficialOfferPdf({
      employeeName: 'Sara Ali',
      designation: 'PTE Trainer',
      department: 'Overseas & PTE Faculty',
      joiningDate: '2026-11-15',
      salary: 540000,
    });

    expect(res).toBeDefined();
    expect(res.fileName).toBe('Ambrits_Sara_Ali_Official_Offer_Letter.pdf');
    expect(typeof res.pdfBase64).toBe('string');
    expect(res.pdfBase64.length).toBeGreaterThan(100);
  });
});
