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
  const sigPages = pages.filter((pg) => pg.runs.some((r) => r.text === 'Rasshad Ahmed'));
  expect(sigPages).toEqual([pages[pages.length - 1]]);                 // the signature is only on the last page
  pages.forEach((pg) => pg.runs.forEach((r) => expect(r.text).not.toContain('For ')));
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

  describe('bold and italic', () => {
    const body = (pages) => pages.flatMap((pg) => pg.runs).filter((r) => r.body);

    it('draws a styled word as its own run, in order along the line, in the right style', () => {
      const r = body(lay('Dear **Sana**, this is *urgent*.'));
      expect(r.map((x) => x.text)).toEqual(['Dear ', 'Sana', ', this is ', 'urgent', '.']);
      expect(r.map((x) => [x.bold, !!x.italic])).toEqual([[false, false], [true, false], [false, false], [false, true], [false, false]]);
      for (let i = 1; i < r.length; i++) expect(r[i].x).toBeGreaterThan(r[i - 1].x);
      expect(new Set(r.map((x) => x.y)).size).toBe(1);   // all on one line
      expect(r[0].x).toBe(PAGE.left);
    });

    it('a styled paragraph wraps inside the text width, in every style', () => {
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
      const pages = layoutLetter(pdf, { headerLines: HEADER, body: `**${para}** ${para} *${para}*`, company: 'Ambrits' });
      const runs = body(pages);
      expect(new Set(runs.map((x) => `${x.y}`)).size).toBeGreaterThan(3);   // several lines
      for (const x of runs) {
        pdf.setFont('times', x.bold && x.italic ? 'bolditalic' : x.bold ? 'bold' : x.italic ? 'italic' : 'normal');
        pdf.setFontSize(11.5);
        expect(x.x + pdf.getTextWidth(x.text)).toBeLessThanOrEqual(PAGE.left + PAGE.textW + 0.5);
      }
      // a space between two styles is right; a space left hanging at the END of a line is not
      for (const pg of pages) {
        const ys = [...new Set(pg.runs.filter((r) => r.body).map((r) => r.y))];
        for (const y of ys) {
          const lineRuns = pg.runs.filter((r) => r.body && r.y === y);
          const last = lineRuns[lineRuns.length - 1];
          expect(last.text).toBe(last.text.trimEnd());
        }
      }
    });

    it('bold over two lines stays bold on both', () => {
      const r = body(lay('**first line\nsecond line**'));
      expect(r.map((x) => x.text)).toEqual(['first line', 'second line']);
      expect(r.every((x) => x.bold)).toBe(true);
      expect(r[1].y).toBeGreaterThan(r[0].y);
    });

    it('a web address longer than the line is broken instead of running off the page', () => {
      const url = `https://example.com/${'a'.repeat(200)}`;
      const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
      const runs = body(layoutLetter(pdf, { headerLines: HEADER, body: `see **${url}** now`, company: 'Ambrits' }));
      pdf.setFont('times', 'bold'); pdf.setFontSize(11.5);
      for (const x of runs) expect(x.x + pdf.getTextWidth(x.text)).toBeLessThanOrEqual(PAGE.left + PAGE.textW + 0.5);
      expect(runs.map((x) => x.text).join('').replace(/\s/g, '')).toContain(url);   // nothing lost
    });

    it('letters full of styled text still paginate with the signature and stamp clear of the footer', () => {
      for (const n of [1, 5, 12, 25, 40]) expectClean(lay(Array.from({ length: n }, (_, i) => `**${i + 1}.** ${para} *${para}*`).join('\n\n')));
    });

    it('text with no styling lays out exactly as it did before: one run per line', () => {
      const r = body(lay(paras(3)));
      expect(r.every((x) => x.x === PAGE.left && !x.italic && !x.bold)).toBe(true);
    });
  });

  it('Windows line ends, tabs and blank lines that hold spaces still split paragraphs', () => {
    const pages = lay(`First paragraph.\r\n  \r\nSecond\tparagraph.`);
    const lines = pages[0].runs.map((r) => r.text);
    expect(lines).toContain('First paragraph.');
    expect(lines.some((l) => /^Second {4}paragraph\.$/.test(l))).toBe(true);
    expectClean(pages);
  });
});
