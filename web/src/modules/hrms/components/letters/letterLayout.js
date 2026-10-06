// One page layout for every HR letter, used by BOTH the PDF and the on-screen preview, so what HR sees is what is printed.
//
// A4 in mm. The letterhead artwork prints its header down to ~72 mm and a footer band from ~268 mm, so text must stay between.
// Long text flows onto new pages by itself; the signature block + stamp (about 42 mm) always sit on the LAST page, and move to
// a fresh page when there is not enough room left above the footer.
export const PAGE = { w: 210, h: 297, left: 17, textW: 176, top: 72, lineH: 6.5, paraGap: 4, bodyLimit: 250, sigLimit: 249, footerTop: 268 };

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
  for (const para of text.split(/\n[ \t]*\n/).filter((p) => p.trim())) {
    for (const line of pdf.splitTextToSize(para, PAGE.textW)) {
      if (y > PAGE.bodyLimit) newPage();
      run(line, PAGE.left, { body: true });
      y += PAGE.lineH;
    }
    y += PAGE.paraGap;
  }

  // The signature block needs 14 + 31 mm below the last line; if it does not fit above the footer it starts a new page.
  if (y + 14 + 31 > PAGE.sigLimit) {
    // The last 3 lines of text travel with it, so the last page is never a signature on its own.
    const bodyRuns = page.runs.filter((r) => r.body);
    const moved = bodyRuns.slice(-3);
    const from = page;
    newPage();
    if (moved.length < bodyRuns.length) {
      from.runs = from.runs.filter((r) => !moved.includes(r));
      const dy = PAGE.top - moved[0].y;
      moved.forEach((r) => page.runs.push({ ...r, y: r.y + dy }));
      y = moved[moved.length - 1].y + dy + PAGE.lineH + PAGE.paraGap;
    }
  }
  y += 14;
  const sigY = y;
  run(`For ${company},`, PAGE.left);
  y += 25;
  run('Authorized Signatory', PAGE.left, { bold: true, color: [30, 58, 92] });
  y += 6;
  run('Human Resources', PAGE.left, { size: 10, color: [85, 85, 85] });
  page.stamp = { x: 155, y: sigY - 12, w: 35, h: 35 };
  // The signatory's signature sits in the 25 mm gap between "For <company>," and the name line (artwork is 703 x 553 px).
  page.signature = { x: PAGE.left + 1, y: sigY + 1, w: 25.4, h: 20 };
  return pages;
}
