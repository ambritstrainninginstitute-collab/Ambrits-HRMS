// One page layout for every HR letter, used by BOTH the PDF and the on-screen preview, so what HR sees is what is printed.
//
// A4 in mm. The letterhead artwork prints its header down to ~72 mm and a footer band from ~268 mm, so text must stay between.
// Long text flows onto new pages by itself; the signature block + stamp (about 42 mm) always sit on the LAST page, and move to
// a fresh page when there is not enough room left above the footer.
import { BASE_SIZE, hasInline, parseInline, splitAlign } from './letterFormat';

export const PAGE = { w: 210, h: 297, left: 17, textW: 176, top: 72, lineH: 6.5, paraGap: 4, bodyLimit: 250, sigLimit: 249, footerTop: 268 };

// Images go into the PDF flate-compressed. The letterhead/stamp/signature PNGs have an alpha channel, which jsPDF otherwise
// stores as raw pixels: 35.6 MB per letter, too big to email (Google rejects requests over 32 MB) or share. 'FAST' = 0.9 MB.
export const IMG_COMPRESSION = 'FAST';

// jsPDF font style, and the same words for the preview: a run is { bold, italic }.
export const fontOf = (r) => (r.bold && r.italic ? 'bolditalic' : r.bold ? 'bold' : r.italic ? 'italic' : 'normal');

// One run on the PDF. A run without a font is Times.
export const drawRun = (pdf, r) => {
  pdf.setFont(r.font || 'times', fontOf(r));
  pdf.setFontSize(r.size);
  pdf.setTextColor(...r.color);
  pdf.text(r.text, r.x, r.y);
};

// The same fonts on screen: Arial and Courier New have the widths of Helvetica and Courier, so the preview lines up with the PDF.
const CSS_FONT = { times: "'Times New Roman', Times, serif", helvetica: 'Helvetica, Arial, sans-serif', courier: "'Courier New', Courier, monospace" };
export const cssFont = (font) => CSS_FONT[font] || CSS_FONT.times;

// PAGE.lineH is for the base size; other sizes need that much more (or less) room above their baseline.
const extraAbove = (size) => PAGE.lineH * (size / BASE_SIZE - 1);

// Word wrap for text with bold/italic pieces (a plain paragraph keeps using jsPDF's own splitTextToSize, so letters without
// styling lay out exactly as before). A line break in the text is a forced new line. Returns lines { runs, size } with runs
// { text, bold, italic, font?, size?, x }, x measured from the left margin with each piece measured in its own font and size.
// aligns has one entry per typed line. getTextWidth counts kerning that the PDF does not draw (up to 2 mm a line), so a paragraph with
// a font, size or alignment measures what is really drawn, or runs overlap and right aligned text overshoots. Older paragraphs
// keep getTextWidth so they lay out exactly as before.
function wrapStyled(pdf, segs, width, aligns) {
  const useFont = (s) => { pdf.setFont(s.font || 'times', fontOf(s)); pdf.setFontSize(s.size || BASE_SIZE); };
  const asDrawn = aligns.some((a) => a !== 'left') || segs.some((s) => s.font || s.size);
  const widthOf = (t) => (asDrawn ? pdf.getStringUnitWidth(t, { doKerning: false }) * pdf.getFontSize() / pdf.internal.scaleFactor : pdf.getTextWidth(t));
  const toks = [];
  for (const s of segs) {
    useFont(s);
    for (const t of s.text.split(/(\n|[ \t]+)/)) {
      if (t === '') continue;
      const kind = t === '\n' ? 'break' : /^[ \t]+$/.test(t) ? 'space' : 'word';
      const text = kind === 'space' ? ' ' : t;
      toks.push({ ...s, text, kind, w: kind === 'break' ? 0 : widthOf(text) });
    }
  }
  const lines = [[]];
  const typed = [0]; // the typed line each wrapped line came from
  let typedLine = 0;
  let x = 0;
  const add = (tk) => { lines[lines.length - 1].push({ ...tk, x }); x += tk.w; };
  const next = () => { const cur = lines[lines.length - 1]; while (cur.length && cur[cur.length - 1].kind === 'space') cur.pop(); lines.push([]); typed.push(typedLine); x = 0; };
  for (const tk of toks) {
    const cur = lines[lines.length - 1];
    if (tk.kind === 'break') { typedLine++; next(); continue; }
    if (tk.kind === 'space') { if (cur.length) add(tk); continue; }
    if (x + tk.w > width && cur.length) next();
    if (tk.w > width) { // one very long word (a web address): break it by letters so it never runs off the page
      useFont(tk);
      let piece = '';
      for (const ch of tk.text) {
        if (piece && widthOf(piece + ch) > width - x) { add({ ...tk, text: piece, w: widthOf(piece) }); next(); piece = ''; }
        piece += ch;
      }
      if (piece) add({ ...tk, text: piece, w: widthOf(piece) });
    } else add(tk);
  }
  // neighbours in the same style become one run, a line never ends with a space, and its alignment moves the whole line
  return lines.map((ln, i) => {
    while (ln.length && ln[ln.length - 1].kind === 'space') ln.pop();
    const end = ln.length ? ln[ln.length - 1].x + ln[ln.length - 1].w : 0;
    const shift = { center: (width - end) / 2, right: width - end }[aligns[typed[i]]] || 0;
    const runs = [];
    for (const p of ln) {
      const last = runs[runs.length - 1];
      if (last && last.bold === p.bold && last.italic === p.italic && last.font === p.font && last.size === p.size) last.text += p.text;
      else runs.push({ text: p.text, bold: p.bold, italic: p.italic, ...(p.font && { font: p.font }), ...(p.size && { size: p.size }), x: p.x + shift });
    }
    return { runs, size: ln.length ? Math.max(...ln.map((p) => p.size || BASE_SIZE)) : BASE_SIZE };
  });
}

/**
 * `pdf` is a jsPDF instance used only to measure text (same Times metrics the PDF is drawn with), so wrapping matches exactly.
 * Returns pages: [{ runs: [{ text, x, y, bold, size, color }], stamp?: { x, y, w, h }, signature?: { x, y, w, h } }] with y = text baseline in mm.
 */
export function layoutLetter(pdf, { headerLines, body, company }) {
  const pages = [{ runs: [] }];
  let page = pages[0];
  let y = PAGE.top;
  const run = (text, x, o = {}) => page.runs.push({ text, x, y, bold: false, size: 11.5, color: [26, 26, 26], ...o });
  const newPage = () => { page = { runs: [] }; pages.push(page); y = PAGE.top; };

  pdf.setFont('times', 'normal');
  pdf.setFontSize(11.5);

  for (const [label, value] of headerLines) {
    if (label) {
      run(label, PAGE.left, { bold: true, color: [30, 58, 92] });
      pdf.setFont('times', 'bold'); // the label is bold, so measure it bold or the value starts on top of it
      const labelW = pdf.getTextWidth(`${label} `);
      pdf.setFont('times', 'normal');
      run(String(value ?? ''), PAGE.left + labelW);
    } else {
      run(String(value), PAGE.left, { bold: true });
    }
    y += 8;
  }
  y += 4;

  // Pasted text: Windows line ends, tabs, and "blank" lines that hold spaces must still split paragraphs and wrap.
  const text = String(body ?? '').replace(/\r\n?/g, '\n').replace(/\t/g, '    ');
  for (const raw of text.split(/\n[ \t]*\n/).filter((p) => p.trim())) {
    const { text: para, aligns } = splitAlign(raw);
    if (hasInline(para) || aligns.some((a) => a !== 'left')) {
      pdf.setFontSize(11.5);
      for (const line of wrapStyled(pdf, parseInline(para), PAGE.textW, aligns)) {
        const extra = extraAbove(line.size);
        if (y + extra > PAGE.bodyLimit) newPage();
        y = Math.max(y + extra, PAGE.top);
        line.runs.forEach(({ text: t, x, ...style }) => run(t, PAGE.left + x, { body: true, ...style }));
        y += PAGE.lineH;
      }
      pdf.setFont('times', 'normal');
      pdf.setFontSize(11.5);
    } else {
      for (const line of pdf.splitTextToSize(para, PAGE.textW)) {
        if (y > PAGE.bodyLimit) newPage();
        run(line, PAGE.left, { body: true });
        y += PAGE.lineH;
      }
    }
    y += PAGE.paraGap;
  }

  // The signature block needs 14 + 31 mm below the last line; if it does not fit above the footer it starts a new page.
  if (y + 14 + 31 > PAGE.sigLimit) {
    // The last 3 lines of text travel with it, so the last page is never a signature on its own. (A styled line can be several runs.)
    const bodyRuns = page.runs.filter((r) => r.body);
    const lineYs = [...new Set(bodyRuns.map((r) => r.y))];
    const movedYs = lineYs.slice(-3);
    const moved = bodyRuns.filter((r) => movedYs.includes(r.y));
    const from = page;
    newPage();
    if (movedYs.length < lineYs.length) {
      from.runs = from.runs.filter((r) => !moved.includes(r));
      const firstSize = Math.max(...moved.filter((r) => r.y === moved[0].y).map((r) => r.size));
      const dy = PAGE.top + Math.max(extraAbove(firstSize), 0) - moved[0].y;
      moved.forEach((r) => page.runs.push({ ...r, y: r.y + dy }));
      y = moved[moved.length - 1].y + dy + PAGE.lineH + PAGE.paraGap;
    }
  }
  y += 14;
  const sigY = y;
  // Rasshad Ahmed signature artwork sits cleanly above his name
  page.signature = { x: PAGE.left + 1, y: sigY, w: 25.4, h: 20 };
  page.stamp = { x: 155, y: sigY - 8, w: 35, h: 35 };
  y += 24;
  run('Rasshad Ahmed', PAGE.left, { bold: true, color: [30, 58, 92] });
  y += 6;
  run('Director', PAGE.left, { size: 10, color: [85, 85, 85] });
  return pages;
}
