import { describe, it, expect } from 'vitest';
import { createHash } from 'node:crypto';
import { jsPDF } from 'jspdf';
import { PAGE, layoutLetter } from '../letterLayout';
import { offerLetterBody } from '../offerLetterPdf';

const HEADER = [['Date:', '5 October 2026'], ['To:', 'Sample Employee'], ['Subject:', 'Code of Conduct']];
const lay = (body) => layoutLetter(new jsPDF({ unit: 'mm', format: 'a4' }), { headerLines: HEADER, body, company: 'Ambrits' });
const para = 'We are pleased to confirm your appointment with Ambrits Training Hub. This letter sets out the terms and conditions of your employment, including your role, reporting line, working hours, probation period and the notice that applies to either side.';
const paras = (n) => Array.from({ length: n }, (_, i) => `${i + 1}. ${para}`).join('\n\n');

// Every number of every run, so a letter that moved by a hair changes the fingerprint.
const fingerprint = (pages) => createHash('sha1').update(JSON.stringify(pages.map((pg) => ({
  runs: pg.runs.map((r) => [r.text, r.x, r.y, r.bold, r.italic, r.size, r.color, r.body, r.font]),
  stamp: pg.stamp,
  signature: pg.signature,
})))).digest('hex');

describe('letters written before the font and size markers lay out exactly as they did', () => {
  // Fingerprints recorded from letterLayout.js BEFORE this feature touched it. Only a jsPDF upgrade with new font metrics
  // may change them, and then re-record from a commit that predates any layout change.
  const offer = { employeeName: 'Sana Khan', location: 'Mehdipatnam, Hyderabad', salary: 'Rs. 45,000 per month' };
  const BEFORE = {
    plain: paras(12),
    oneLinePerClause: Array.from({ length: 80 }, (_, i) => `Clause ${i + 1}: ${para}`).join('\n'),
    offerTrainer: offerLetterBody({ ...offer, designation: 'IELTS Trainer' }),
    offerCounsellor: offerLetterBody({ ...offer, designation: 'Admission Counselor', department: 'Admissions' }),
    boldAndItalic: Array.from({ length: 14 }, (_, i) => `**${i + 1}.** ${para} *${para}* ***both***`).join('\n\n'),
    longAddress: `see **https://example.com/${'a'.repeat(200)}** now\n\nand https://example.com/${'b'.repeat(200)} too`,
    oddText: 'First paragraph.\r\n  \r\nSecond\tparagraph. Fee Rs. 5,000* plus 5 * 3 and a ** b.\n\nDear [Candidate Name], [IELTS / PTE] [N]\n\nSignature: _____    Date: _____',
  };

  it('every kind of old letter has the same runs, signature and stamp, to the last digit', () => {
    expect(Object.fromEntries(Object.entries(BEFORE).map(([k, v]) => [k, fingerprint(lay(v))]))).toEqual({
      plain: '4702689d661d588e7d4869639f96a76777652170',
      oneLinePerClause: 'c4582198ccca05b41bafe021cb5de6861faf2650',
      offerTrainer: '1c0688173bc3cfa2f4a8730afa5be0d4e4fe04e3',
      offerCounsellor: '8230c353c1c7986374bac5ac82def0727cce5678',
      boldAndItalic: '12a3cb2c0db2941e61a8d92c0dbdc383b9970b5c',
      longAddress: 'aa7ef41be9fbb0dfda528bf32f4dc69748e913b0',
      oddText: 'ba4e34b4efd401ac45386dd5ab7e333790334a5a',
    });
  });

  it('a plain letter is one Times run per line down the left margin', () => {
    expect(PAGE.lineH).toBe(6.5);
    for (const pg of lay(paras(12))) {
      for (const r of pg.runs.filter((x) => x.body)) expect([r.x, r.size, r.font]).toEqual([PAGE.left, 11.5, undefined]);
    }
  });
});
