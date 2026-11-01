import { describe, it, expect } from 'vitest';
import { jsPDF } from 'jspdf';
import { PAGE, layoutLetter, drawRun, cssFont } from '../letterLayout';

const HEADER = [['Date:', '5 October 2026'], ['To:', 'Sample Employee'], ['Subject:', 'Code of Conduct']];
const lay = (text) => layoutLetter(new jsPDF({ unit: 'mm', format: 'a4' }), { headerLines: HEADER, body: text, company: 'Ambrits' });
const para = 'We are pleased to confirm your appointment with Ambrits Training Hub. This letter sets out the terms and conditions of your employment, including your role, reporting line, working hours, probation period and the notice that applies to either side.';
const body = (pages) => pages.flatMap((pg) => pg.runs).filter((r) => r.body);
// The width the PDF really draws: jsPDF measures with kerning but draws without it (up to 2 mm per line).
const measurer = new jsPDF({ unit: 'mm', format: 'a4' });
const drawnW = (r) => {
  measurer.setFont(r.font || 'times', r.bold && r.italic ? 'bolditalic' : r.bold ? 'bold' : r.italic ? 'italic' : 'normal');
  return measurer.getStringUnitWidth(r.text, { doKerning: false }) * r.size / measurer.internal.scaleFactor;
};
const RIGHT = PAGE.left + PAGE.textW;
const lineBase = (size) => PAGE.lineH * size / 11.5;

describe('alignment', () => {
  it('center and right place the line inside the text width; left is the margin', () => {
    const [c] = body(lay('[align=center]Short title'));
    expect(c.text).toBe('Short title');
    expect(c.x + drawnW(c) / 2).toBeCloseTo(PAGE.left + PAGE.textW / 2, 6);
    const [r] = body(lay('[align=right]Short title'));
    expect(r.x + drawnW(r)).toBeCloseTo(RIGHT, 6);
    const [l] = body(lay('[align=left]Short title'));
    expect([l.text, l.x]).toEqual(['Short title', PAGE.left]);
  });

  it('only the marked typed line moves, so a heading can centre over its bullets', () => {
    const [h, b] = body(lay('[align=center]**HEAD**\n• bullet'));
    expect(h.x).toBeGreaterThan(PAGE.left + 50);
    expect(b.x).toBe(PAGE.left);
    expect(h.bold).toBe(true);
  });

  it('every wrapped line of a long paragraph is aligned, in any font', () => {
    for (const font of ['times', 'helvetica', 'courier']) {
      const runs = body(lay(`[align=right][font=${font}]${para}[/font]`));
      expect(runs.length).toBeGreaterThan(1);
      for (const r of runs) expect(r.x + drawnW(r)).toBeCloseTo(RIGHT, 6);
    }
    for (const r of body(lay(`[align=center]${para}`))) expect(r.x + drawnW(r) / 2).toBeCloseTo(PAGE.left + PAGE.textW / 2, 6);
  });

  it('a right aligned line of mixed styles ends exactly at the limit', () => {
    const runs = body(lay('[align=right]plain **bold** [font=helvetica]sans[/font] [size=16]big[/size]'));
    expect(new Set(runs.map((r) => r.y)).size).toBe(1);
    const last = runs[runs.length - 1];
    expect(last.x + drawnW(last)).toBeCloseTo(RIGHT, 6);
    expect(runs[0].x).toBeGreaterThan(PAGE.left);
  });
});

describe('mixed fonts and sizes', () => {
  it('each piece carries its font and size, in order, with nothing overlapping as drawn', () => {
    const runs = body(lay('AWAY To. [size=18]AWAY[/size] [font=helvetica]**AWAY To.**[/font] [font=courier]*iiii*[/font] [size=9]small[/size] end'));
    expect(runs.find((r) => r.text === 'AWAY').size).toBe(18);
    expect(runs.some((r) => r.font === 'helvetica' && r.bold)).toBe(true);
    expect(runs.some((r) => r.font === 'courier' && r.italic)).toBe(true);
    for (let i = 1; i < runs.length; i++) expect(runs[i].x).toBeGreaterThanOrEqual(runs[i - 1].x + drawnW(runs[i - 1]) - 1e-6);
  });

  it('nothing passes the right limit, whatever the font and size, and long words still break', () => {
    const url = `https://example.com/${'a'.repeat(200)}`;
    for (const font of ['times', 'helvetica', 'courier']) for (const size of [9, 14, 18]) {
      const runs = body(lay(`[font=${font}][size=${size}]**${para}** ${url} ${para}[/size][/font]`));
      for (const r of runs) expect(r.x + drawnW(r)).toBeLessThanOrEqual(RIGHT + 1e-6);
      expect(runs.map((r) => r.text).join('').replace(/\s/g, '')).toContain(url);
    }
  });

  it('line height follows the largest size on the line', () => {
    const ys = [...new Set(body(lay('plain one\n[size=18]big[/size] small\nplain two\n[size=9]tiny[/size]')).map((r) => r.y))];
    expect(ys[1] - ys[0]).toBeCloseTo(lineBase(18), 6);
    expect(ys[2] - ys[1]).toBeCloseTo(PAGE.lineH, 6);
    expect(ys[3] - ys[2]).toBeCloseTo(lineBase(9), 6);
  });

  it('plain text after a big paragraph wraps as it would alone', () => {
    const alone = body(lay(para)).map((r) => r.text);
    const after = body(lay(`[size=18][font=courier]big[/font][/size]\n\n${para}`)).slice(1).map((r) => r.text);
    expect(after).toEqual(alone);
  });

  it('bad markers print as the text they are', () => {
    expect(body(lay('[size=99]x[/size]')).map((r) => r.text)).toEqual(['[size=99]x[/size]']);
    expect(body(lay('[size=14]open')).map((r) => r.text)).toEqual(['[size=14]open']);
  });
});

describe('pagination with big text', () => {
  const clean = (pages) => {
    for (const pg of pages) for (const r of pg.runs) expect(r.y).toBeLessThanOrEqual(PAGE.bodyLimit);
    for (const pg of pages) for (const r of pg.runs.filter((x) => x.body)) expect(r.y).toBeGreaterThanOrEqual(PAGE.top);
    const last = pages[pages.length - 1];
    expect(pages.filter((pg) => pg.stamp && pg.signature)).toEqual([last]);
    expect(last.signature.y + last.signature.h).toBeLessThanOrEqual(PAGE.sigLimit);
    expect(last.stamp.y + last.stamp.h).toBeLessThanOrEqual(PAGE.sigLimit);
    if (pages.length > 1) expect(last.runs.some((r) => r.body)).toBe(true);
    // lines on a page never collide: each baseline is at least its own text height below the one above
    for (const pg of pages) {
      const lines = [...new Set(pg.runs.filter((r) => r.body).map((r) => r.y))];
      for (let i = 1; i < lines.length; i++) {
        const size = Math.max(...pg.runs.filter((r) => r.body && r.y === lines[i]).map((r) => r.size));
        expect(lines[i] - lines[i - 1]).toBeGreaterThanOrEqual((size * 25.4) / 72);
      }
    }
  };

  it('every length at 18 pt, 9 pt and mixed keeps text and signature off the footer', () => {
    for (let n = 1; n <= 40; n++) {
      clean(lay(Array.from({ length: n }, (_, i) => `[size=18]Heading ${i}[/size]`).join('\n')));
      clean(lay(Array.from({ length: n }, (_, i) => `[size=18]${i}. ${para}[/size]`).join('\n\n')));
      clean(lay(Array.from({ length: n }, (_, i) => `[size=9]${i}. ${para}[/size]`).join('\n\n')));
      clean(lay(Array.from({ length: n }, (_, i) => `[align=center]${i % 2 ? '[size=16]' : '[size=10]'}${i}. ${para}[/size]`).join('\n\n')));
    }
  });

  it('a big line that travels with the signature keeps room above its baseline', () => {
    let moved = 0;
    for (let n = 1; n <= 40; n++) {
      const pages = lay(Array.from({ length: n }, (_, i) => `[size=18]Heading ${i}[/size]`).join('\n'));
      if (pages.length > 1) {
        moved++;
        expect(pages[pages.length - 1].runs.find((r) => r.body).y).toBeCloseTo(PAGE.top + lineBase(18) - PAGE.lineH, 6);
      }
    }
    expect(moved).toBeGreaterThan(0);
  });

  it('every word survives pagination and no marker is printed', () => {
    const text = Array.from({ length: 30 }, (_, i) => `[align=right][font=helvetica][size=15]**word${i}** ${para}[/size][/font]`).join('\n\n');
    const printed = body(lay(text)).map((r) => r.text).join(' ');
    for (let i = 0; i < 30; i++) expect(printed).toContain(`word${i}`);
    expect(printed).not.toMatch(/\[|\]|\*/);
  });
});

describe('drawing a run', () => {
  it('sets the run\'s own font, style, size and colour, Times when it has none', () => {
    const calls = [];
    const pdf = { setFont: (...a) => calls.push(['font', ...a]), setFontSize: (s) => calls.push(['size', s]), setTextColor: (...c) => calls.push(['color', ...c]), text: (...a) => calls.push(['text', ...a]) };
    drawRun(pdf, { text: 'x', x: 1, y: 2, font: 'courier', bold: true, italic: true, size: 14, color: [1, 2, 3] });
    drawRun(pdf, { text: 'y', x: 3, y: 4, bold: false, size: 11.5, color: [0, 0, 0] });
    expect(calls).toEqual([['font', 'courier', 'bolditalic'], ['size', 14], ['color', 1, 2, 3], ['text', 'x', 1, 2], ['font', 'times', 'normal'], ['size', 11.5], ['color', 0, 0, 0], ['text', 'y', 3, 4]]);
  });
  it('the preview maps each font to a matching family', () => {
    expect(cssFont(undefined)).toMatch(/Times/);
    expect(cssFont('helvetica')).toMatch(/Helvetica.*sans-serif/);
    expect(cssFont('courier')).toMatch(/Courier.*monospace/);
  });
});
