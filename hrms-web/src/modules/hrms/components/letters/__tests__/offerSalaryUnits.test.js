import { describe, it, expect } from 'vitest';
import { offerLetterBody } from '../offerLetterPdf';

const salaryLine = (salary, designation = 'Trainer') =>
  offerLetterBody({ employeeName: 'A', designation, salary }).split('\n').find((l) => l.startsWith('• Salary:'));

describe('offer letter salary unit', () => {
  it('prints typed monthly string as typed, no extra unit', () => {
    const l = salaryLine('₹45,000 / month');
    expect(l).toContain('₹45,000 / month');
    expect(l).not.toMatch(/per month/);
  });
  it('plain number -> monthly, one unit, no /12', () => {
    const l = salaryLine(30000, 'Counsellor');
    expect(l).toContain('30,000');
    expect(l.match(/month/g)).toHaveLength(1);
  });
  it('typed annual string stays annual, no per month, no /12 breakup', () => {
    const l = salaryLine('₹6,00,000 per annum');
    expect(l).toContain('₹6,00,000 per annum');
    expect(l).not.toMatch(/month/);
  });
  it('large plain number not divided by 12', () => {
    expect(salaryLine(150000)).not.toContain('12,500');
  });
  it('no emoji in signature', () => {
    const b = offerLetterBody({ designation: 'Trainer' }) + offerLetterBody({ designation: 'Counsellor' });
    expect(b).not.toMatch(/📞|✉/);
    expect(b).toContain('Phone:');
    expect(b).toContain('Email:');
  });
});
