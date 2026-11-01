// Word-like formatting for letter text. The letter stays one plain string, so nothing about how letters are stored changes:
//   **bold**    *italic*    ***bold and italic***    lines starting with "• " are bullets.
//   [font=helvetica]...[/font] (times, helvetica, courier)    [size=14]...[/size] (9 to 18 pt); both close inside their paragraph.
//   [align=center] or [align=right] at the very start of a line aligns that line, because each Enter is a paragraph in Word.
// Anything else in square brackets ([Candidate Name], [size=99], a marker with no partner) is ordinary text.
// HR uses the toolbar (or Ctrl+B / Ctrl+I) which only adds or removes these markers; the preview and the PDF draw the styles.

export const BASE_FONT = 'times';
export const BASE_SIZE = 11.5;
const MIN_SIZE = 9;
const MAX_SIZE = 18;

const BODY = '[^\\s*](?:[^*]*[^\\s*])?'; // text that does not start or end with a space or a star, so "5 * 3" and "a ** b" stay plain
const STARS = new RegExp(`\\*\\*\\*(${BODY})\\*\\*\\*|\\*\\*(${BODY})\\*\\*|\\*(${BODY})\\*`, 'g');
const TAG = /\[font=(times|helvetica|courier)\]|\[size=(\d+(?:\.\d+)?)\]|\[\/(font|size)\]/g;
const ALIGN = /^\[align=(left|center|right)\]/;
const ALIGN_LINES = /^\[align=(?:left|center|right)\]/gm;
const LINE_START = /^(?:\[align=(?:left|center|right)\])?(?:\[font=(?:times|helvetica|courier)\]|\[size=\d+(?:\.\d+)?\])*/;
const PARAGRAPH_BREAK = /(\n[ \t]*\n)/; // the same split the layout uses

const top = (stack) => stack[stack.length - 1];

// The tags that have a partner, in text order. Every other tag is ordinary text.
function pairedTags(s) {
  const open = { font: [], size: [] };
  const paired = [];
  for (const m of s.matchAll(TAG)) {
    if (m[3]) {
      const o = open[m[3]].pop();
      if (o) paired.push(o, m);
    } else if (m[1]) open.font.push(m);
    else if (Number(m[2]) >= MIN_SIZE && Number(m[2]) <= MAX_SIZE) open.size.push(m);
  }
  return paired.sort((a, b) => a.index - b.index);
}

const applyTag = (stack, m) => {
  if (m[3]) stack[m[3]].pop();
  else if (m[1]) stack.font.push(m[1]);
  else stack.size.push(Number(m[2]));
};

// One paragraph as characters, each with its own { c, i (place in the text), font, size, bold, italic, fixed (align marker) }.
// Tags and star markers are gone; every toolbar action and the parser work on this one model.
function readChars(block) {
  const fixed = new Set();
  for (const m of block.matchAll(ALIGN_LINES)) for (let k = 0; k < m[0].length; k++) fixed.add(m.index + k);
  const stack = { font: [], size: [] };
  const chars = [];
  let i = 0;
  const upTo = (stop) => {
    for (; i < stop; i++) chars.push({ c: block[i], i, font: top(stack.font), size: top(stack.size), fixed: fixed.has(i) });
  };
  for (const m of pairedTags(block)) {
    upTo(m.index);
    applyTag(stack, m);
    i = m.index + m[0].length;
  }
  upTo(block.length);

  const shown = chars.filter((c) => !c.fixed);
  for (const m of shown.map((c) => c.c).join('').matchAll(STARS)) {
    const n = (m[0].length - (m[1] ?? m[2] ?? m[3]).length) / 2;
    for (let k = 0; k < m[0].length; k++) {
      const c = shown[m.index + k];
      if (k < n || k >= m[0].length - n) c.star = true;
      else { c.bold = n >= 2; c.italic = n !== 2; }
    }
  }
  return chars.filter((c) => !c.star);
}

// Characters back to text. Stars must not start or end on a space or hold a literal star, so those stay outside them.
function writeChars(chars) {
  const shown = chars.filter((c) => !c.fixed);
  const key = (c) => `${c.n}|${c.f}|${c.z}`;
  for (const c of shown) {
    c.f = c.font === BASE_FONT ? undefined : c.font;
    c.z = c.size === BASE_SIZE ? undefined : c.size;
    c.n = c.c === '*' ? 0 : (c.bold ? 2 : 0) + (c.italic ? 1 : 0);
  }
  for (const seq of [shown, [...shown].reverse()]) {
    let prev = '0|undefined|undefined';
    for (const c of seq) {
      if (/\s/.test(c.c) && key(c) !== prev) c.n = 0;
      prev = key(c);
    }
  }
  let out = '';
  let font;
  let size;
  let n = 0;
  for (const c of chars) {
    if (!c.fixed && (c.f !== font || c.z !== size || c.n !== n)) {
      out += '*'.repeat(n);
      if (c.f !== font || c.z !== size) {
        if (size !== undefined) out += '[/size]';
        if (c.f !== font) out += (font ? '[/font]' : '') + (c.f ? `[font=${c.f}]` : '');
        if (c.z !== undefined) out += `[size=${c.z}]`;
        font = c.f;
        size = c.z;
      }
      out += '*'.repeat(c.n);
      n = c.n;
    }
    c.to = out.length;
    out += c.c;
  }
  return out + '*'.repeat(n) + (size !== undefined ? '[/size]' : '') + (font ? '[/font]' : '');
}

export const hasInline = (text) => {
  const s = String(text ?? '');
  return pairedTags(s).length > 0 || new RegExp(STARS.source).test(s);
};

// "plain **bold** and [size=14]big[/size]" -> [{ text, bold, italic, font?, size? }]
export function parseInline(text) {
  const out = [];
  for (const c of readChars(String(text ?? ''))) {
    const last = out[out.length - 1];
    if (last && last.bold === !!c.bold && last.italic === !!c.italic && last.font === c.font && last.size === c.size) last.text += c.c;
    else out.push({ text: c.c, bold: !!c.bold, italic: !!c.italic, ...(c.font && { font: c.font }), ...(c.size && { size: c.size }) });
  }
  return out;
}

/** A paragraph without its align markers, and the alignment of each typed line. */
export function splitAlign(para) {
  const aligns = [];
  const text = para.split('\n').map((l) => {
    const m = ALIGN.exec(l);
    aligns.push(m ? m[1] : 'left');
    return m ? l.slice(m[0].length) : l;
  }).join('\n');
  return { text, aligns };
}

// The characters a selection covers, paragraph by paragraph. Spaces around it do not count (a double click on Windows takes one).
function pick(text, start, end) {
  while (end > start && /\s/.test(text[end - 1])) end--;
  while (start < end && /\s/.test(text[start])) start++;
  let at = 0;
  const parts = text.split(PARAGRAPH_BREAK).map((raw, n) => {
    const p = { raw, at };
    at += raw.length;
    if (n % 2 === 0 && p.at < end && p.at + raw.length > start) {
      p.chars = readChars(raw);
      p.picked = p.chars.filter((c) => !c.fixed && p.at + c.i >= start && p.at + c.i < end);
    }
    return p;
  });
  return { parts, picked: parts.flatMap((p) => p.picked || []) };
}

// Change the selected characters and write back only the paragraphs they are in. Null when no text is selected.
function restyle(text, start, end, change) {
  const { parts, picked } = pick(text, start, end);
  if (!picked.length) return null;
  // a stray typed tag in these paragraphs would pair with the markers written here and vanish, so leave them as they are
  const stray = (p) => [...p.chars.map((c) => c.c).join('').matchAll(TAG)].some((m) => !m[2] || (Number(m[2]) >= MIN_SIZE && Number(m[2]) <= MAX_SIZE));
  if (parts.some((p) => p.picked?.length && stray(p))) return { text, start, end };
  change(picked);
  let out = '';
  let s;
  let e;
  for (const p of parts) {
    if (!p.picked?.length) { out += p.raw; continue; }
    const written = writeChars(p.chars);
    s ??= out.length + p.picked[0].to;
    e = out.length + p.picked[p.picked.length - 1].to + 1;
    out += written;
  }
  return { text: out, start: s, end: e };
}

// Font and size in force at a caret.
function styleAt(text, pos) {
  let at = 0;
  const stack = { font: [BASE_FONT], size: [BASE_SIZE] };
  text.split(PARAGRAPH_BREAK).forEach((raw, n) => {
    if (n % 2 === 0 && pos >= at && pos <= at + raw.length) {
      for (const m of pairedTags(raw)) if (at + m.index + m[0].length <= pos) applyTag(stack, m);
    }
    at += raw.length;
  });
  return { font: top(stack.font), size: top(stack.size) };
}

const lineStart = (text, pos) => (pos > 0 ? text.lastIndexOf('\n', pos - 1) + 1 : 0);

// A marker put before an align marker would stop it being first on the line.
const afterAlign = (text, pos) => {
  const from = lineStart(text, pos);
  const m = ALIGN.exec(text.slice(from));
  return m && pos < from + m[0].length ? from + m[0].length : pos;
};

// Nothing selected: a pair with the caret between, like B and I. Pressing again changes that empty pair, or takes it off.
function pairAtCaret(text, caret, kind, next) {
  const pos = afterAlign(text, caret);
  const close = `[/${kind}]`;
  const open = text.slice(0, pos).match(new RegExp(`\\[${kind}=[^\\]]*\\]$`));
  const inPair = open && text.startsWith(close, pos);
  const from = inPair ? pos - open[0].length : pos;
  const to = inPair ? pos + close.length : pos;
  const value = next(styleAt(text, pos)[kind]);
  const tag = value === styleAt(text, from)[kind] ? '' : `[${kind}=${value}]`;
  const caretAt = from + tag.length;
  return { text: text.slice(0, from) + tag + (tag && close) + text.slice(to), start: caretAt, end: caretAt };
}

const runBefore = (t, i) => { let n = 0; while (i - n - 1 >= 0 && t[i - n - 1] === '*') n++; return n; };
const runAfter = (t, i) => { let n = 0; while (t[i + n] === '*') n++; return n; };

/**
 * Bold (size 2) or italic (size 1) on the selection, like the B and I buttons in Word. Pressing again takes it off.
 * Returns the new text and the selection to restore (it stays on the same words).
 */
export function toggleWrap(text, start, end, size) {
  const style = size === 2 ? 'bold' : 'italic';
  const done = restyle(text, start, end, (picked) => {
    const words = picked.filter((c) => /\S/.test(c.c) && c.c !== '*');
    const on = words.length > 0 && words.every((c) => c[style]);
    picked.forEach((c) => { c[style] = !on; });
  });
  if (done) return done;
  // nothing selected: put the markers down and leave the caret between them, or take off the pair the caret sits in
  const pos = afterAlign(text, start);
  const on = Math.min(runBefore(text, pos), runAfter(text, pos), 3);
  if (size === 2 ? on >= 2 : on === 1 || on === 3) {
    return { text: text.slice(0, pos - size) + text.slice(pos + size), start: pos - size, end: pos - size };
  }
  const m = '*'.repeat(size);
  return { text: text.slice(0, pos) + m + m + text.slice(pos), start: pos + size, end: pos + size };
}

/** Font on the selection. Times is the default, so it takes the marker off. */
export function setFont(text, start, end, font) {
  return restyle(text, start, end, (picked) => picked.forEach((c) => { c.font = font; }))
    || pairAtCaret(text, start, 'font', () => font);
}

const stepSize = (size, by) => Math.min(MAX_SIZE, Math.max(MIN_SIZE, Number((size + by).toFixed(2))));

/** One point up (+1) or down (-1) from what the selection has now, inside the limits. Back at the base size the marker comes off. */
export function changeSize(text, start, end, by) {
  return restyle(text, start, end, (picked) => picked.forEach((c) => { c.size = stepSize(c.size ?? BASE_SIZE, by); }))
    || pairAtCaret(text, start, 'size', (cur) => stepSize(cur, by));
}

// The typed lines a selection touches, as [from, to]. A selection ending right after a line break does not touch the next line.
function touchedLines(text, start, end) {
  const last = end > start && text[end - 1] === '\n' ? end - 1 : end;
  const stop = text.indexOf('\n', last);
  return [lineStart(text, start), stop === -1 ? text.length : stop];
}

/** Alignment of the lines the selection touches, keeping the selection on the same words. Left is the default, so it takes the marker off. */
export function setAlign(text, start, end, align) {
  const [from, to] = touchedLines(text, start, end);
  const marker = align === 'left' ? '' : `[align=${align}]`;
  const lines = text.slice(from, to).split('\n');
  let at = from;
  let shift = 0;
  let s = start;
  let e = end;
  const changed = lines.map((l) => {
    const old = ALIGN.exec(l)?.[0] ?? '';
    const now = l.trim() || lines.length === 1 ? marker : old;
    const words = at + old.length;
    const place = (x) => words + shift + now.length - old.length + Math.max(0, x - words);
    if (start >= at && start <= at + l.length) s = place(start);
    if (end >= at && end <= at + l.length) e = place(end);
    at += l.length + 1;
    shift += now.length - old.length;
    return now + l.slice(old.length);
  }).join('\n');
  if (end > to) e = end + shift;
  return { text: text.slice(0, from) + changed + text.slice(to), start: s, end: e };
}

/** Bullets on the lines the selection touches; if they all have one already, take them off. Empty lines are left alone. */
export function toggleBullet(text, start, end) {
  const [from, to] = touchedLines(text, start, end);
  const lines = text.slice(from, to).split('\n').map((l) => {
    const pre = l.match(LINE_START)[0];
    return [pre, l.slice(pre.length)];
  });
  const filled = lines.filter(([, l]) => l.trim());
  const allBulleted = filled.length > 0 && filled.every(([, l]) => l.startsWith('• '));
  const changed = lines.map(([pre, l]) => pre + (!l.trim() ? l : allBulleted ? l.slice(2) : l.startsWith('• ') ? l : `• ${l}`)).join('\n');
  return { text: text.slice(0, from) + changed + text.slice(to), start: from, end: from + changed.length };
}

/** What the toolbar shows for a selection. Font or size is null when the selection mixes several. */
export function formatAt(text, start, end) {
  const words = pick(text, start, end).picked.filter((c) => /\S/.test(c.c));
  const at = styleAt(text, start);
  const same = (values) => (new Set(values).size === 1 ? values[0] : null);
  return {
    font: words.length ? same(words.map((c) => c.font ?? BASE_FONT)) : at.font,
    size: words.length ? same(words.map((c) => c.size ?? BASE_SIZE)) : at.size,
    align: ALIGN.exec(text.slice(lineStart(text, start)))?.[1] ?? 'left',
  };
}
