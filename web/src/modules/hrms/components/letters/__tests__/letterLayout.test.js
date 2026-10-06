import { describe, it, expect } from 'vitest';
import { jsPDF } from 'jspdf';
import { PAGE, layoutLetter } from '../letterLayout';

const HEADER = [['Date:', '5 October 2026'], ['To:', 'Sample Employee'], ['Subject:', 'Code of Conduct']];
const lay = (body) => layoutLetter(new jsPDF({ unit: 'mm', format: 'a4' }), { headerLines: HEADER, body, company: 'Ambrits' });
const para = 'We are pleased to confirm your appointment with Ambrits Training Hub. This letter sets out the terms and conditions of your employment, including your role, reporting line, working hours, probation period and the notice that applies to either side.';
const paras = (n) => Array.from({ length: n }, (_, i) => `${i + 1}. ${para}`).join('\n\n');

// The rules that keep the signature and stamp off the footer band, for ANY amount of text.
const expectClean = (pages) => {
  pages.forEach((pg) => pg.runs.forEach((r) => expect(r.y).toBeLessThanOrEqual(PAGE.bodyLimit)));
  const withStamp = pages.filter((pg) => pg.stamp);
  expect(withStamp).toHaveLength(1);                                   // one stamp
  expect(pages[pages.length - 1].stamp).toBeTruthy();                  // on the last page
  const sg = pages[pages.length - 1].signature;                        // the signature sits on the last page, above the footer
  expect(pages.filter((pg) => pg.signature)).toHaveLength(1);
  expect(sg.y + sg.h).toBeLessThanOrEqual(PAGE.sigLimit);
  const sigPages = pages.filter((pg) => pg.runs.some((r) => r.text === 'Authorized Signatory'));
  expect(sigPages).toEqual([pages[pages.length - 1]]);                 // the signature is only on the last page
  const st = pages[pages.length - 1].stamp;
  expect(st.y + st.h).toBeLessThanOrEqual(PAGE.sigLimit);              // the stamp ends above the footer limit
  expect(st.y + st.h).toBeLessThan(PAGE.footerTop);                    // and well clear of the printed footer band
  if (pages.length > 1) expect(pages[pages.length - 1].runs.some((r) => r.body)).toBe(true); // never a signature page on its own
};

describe('letter layout (PDF and preview share it)', () => {
  it('a short letter is one page with the signature and stamp on it', () => {
    const pages = lay(paras(2));
    expect(pages).toHaveLength(1);
    expectClean(pages);
  });

  it('long text flows onto new pages by itself', () => {
    expect(lay(paras(30)).length).toBeGreaterThan(2);
  });

  it('every length from 1 to 60 paragraphs keeps the signature and stamp off the footer', () => {
    for (let n = 1; n <= 60; n++) expectClean(lay(paras(n)));
  });

  it('one huge pasted paragraph with single line breaks also paginates', () => {
    const pages = lay(Array.from({ length: 150 }, (_, i) => `Clause ${i + 1}: ${para}`).join('\n'));
    expect(pages.length).toBeGreaterThan(3);
    expectClean(pages);
  });

  it('Windows line ends, tabs and blank lines that hold spaces still split paragraphs', () => {
    const pages = lay(`First paragraph.\r\n  \r\nSecond\tparagraph.`);
    const lines = pages[0].runs.map((r) => r.text);
    expect(lines).toContain('First paragraph.');
    expect(lines.some((l) => /^Second {4}paragraph\.$/.test(l))).toBe(true);
    expectClean(pages);
  });
});
