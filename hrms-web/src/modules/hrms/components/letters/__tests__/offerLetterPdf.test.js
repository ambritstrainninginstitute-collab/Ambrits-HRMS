import { describe, it, expect } from 'vitest';
import { offerLetterBody, buildOfficialOfferPdf, formatSalaryDisplay } from '../offerLetterPdf';

describe('offerLetterPdf & unified offer letter', () => {
  it('formatSalaryDisplay handles plain numbers, strings with currency symbols, and monthly text', () => {
    expect(formatSalaryDisplay(600000)).toContain('6,00,000');
    expect(formatSalaryDisplay('₹50,000 / month')).toBe('₹50,000 / month');
    expect(formatSalaryDisplay('50000')).toContain('50,000');
    expect(formatSalaryDisplay('')).toContain('Competitive');
  });

  it('offerLetterBody merges Offer Terms, Section II (Roles & Responsibilities), and Section III (Code of Conduct) in one document', () => {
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

    // Section II: Roles & Responsibilities
    expect(body).toContain('SECTION II — ROLES & RESPONSIBILITIES');
    expect(body).toContain('Deliver high-quality instruction');
    expect(body).toContain('Maintain accurate academic/institutional records');

    // Section III: Code of Conduct
    expect(body).toContain('SECTION III — CODE OF CONDUCT & WORKPLACE ETHICS');
    expect(body).toContain('1. Punctuality & Attendance');
    expect(body).toContain('3. Confidentiality & Non-Disclosure');
    expect(body).toContain('7. Anti-Harassment Policy');
    expect(body).toContain('ACCEPTANCE & ACKNOWLEDGMENT');
    expect(body).toContain('Candidate Signature:');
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
