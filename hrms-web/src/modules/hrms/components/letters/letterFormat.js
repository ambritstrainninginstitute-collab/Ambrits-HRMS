// Word-like formatting for letter text. The letter stays one plain string, so nothing about how letters are stored changes:
//   **bold**    *italic*    ***bold and italic***    lines starting with "• " are bullets.
// HR uses the toolbar (or Ctrl+B / Ctrl+I) which only adds or removes these markers; the preview and the PDF draw the styles.

const BODY = '[^\\s*](?:[^*]*[^\\s*])?'; // text that does not start or end with a space or a star, so "5 * 3" and "a ** b" stay plain
const STARS = new RegExp(`\\*\\*\\*(${BODY})\\*\\*\\*|\\*\\*(${BODY})\\*\\*|\\*(${BODY})\\*`, 'g');

export const hasInline = (text) => new RegExp(STARS.source).test(String(text ?? ''));

// "plain **bold** and *italic*" -> [{ text, bold, italic }]
export function parseInline(text) {
  const s = String(text ?? '');
  const out = [];
  let last = 0;
  for (const m of s.matchAll(STARS)) {
    if (m.index > last) out.push({ text: s.slice(last, m.index), bold: false, italic: false });
    out.push(m[1] != null ? { text: m[1], bold: true, italic: true } : m[2] != null ? { text: m[2], bold: true, italic: false } : { text: m[3], bold: false, italic: true });
    last = m.index + m[0].length;
  }
  if (last < s.length) out.push({ text: s.slice(last), bold: false, italic: false });
  return out;
}

const runBefore = (t, i) => { let n = 0; while (i - n - 1 >= 0 && t[i - n - 1] === '*') n++; return n; };
const runAfter = (t, i) => { let n = 0; while (t[i + n] === '*') n++; return n; };

/**
 * Bold (size 2) or italic (size 1) on the selection, like the B and I buttons in Word. Pressing again takes it off.
 * The stars right around the selection say what is on already: 1 = italic, 2 = bold, 3 = both.
 * Returns the new text and the selection to restore (it stays on the same words).
 */
export function toggleWrap(text, start, end, size) {
  // a selection that already includes its own stars: move inside them so "**abc**" selected counts as "abc" with bold on
  while (end - start > 2 && text[start] === '*' && text[end - 1] === '*') { start++; end--; }
  const on = Math.min(runBefore(text, start), runAfter(text, end), 3);
  const bold = on >= 2;
  const italic = on === 1 || on === 3;
  const has = size === 2 ? bold : italic;
  if (start === end && !has) { // nothing selected: put the markers down and leave the caret between them
    const m = '*'.repeat(size);
    return { text: text.slice(0, start) + m + m + text.slice(end), start: start + size, end: start + size };
  }
  if (has) {
    return { text: text.slice(0, start - size) + text.slice(start, end) + text.slice(end + size), start: start - size, end: end - size };
  }
  const m = '*'.repeat(size);
  return { text: text.slice(0, start) + m + text.slice(start, end) + m + text.slice(end), start: start + size, end: end + size };
}

/** Bullets on the lines the selection touches; if they all have one already, take them off. Empty lines are left alone. */
export function toggleBullet(text, start, end) {
  const from = text.lastIndexOf('\n', start - 1) + 1;
  const stop = text.indexOf('\n', end);
  const to = stop === -1 ? text.length : stop;
  const lines = text.slice(from, to).split('\n');
  const filled = lines.filter((l) => l.trim());
  const allBulleted = filled.length > 0 && filled.every((l) => l.startsWith('• '));
  const changed = lines.map((l) => (!l.trim() ? l : allBulleted ? l.slice(2) : l.startsWith('• ') ? l : `• ${l}`)).join('\n');
  return { text: text.slice(0, from) + changed + text.slice(to), start: from, end: from + changed.length };
}
