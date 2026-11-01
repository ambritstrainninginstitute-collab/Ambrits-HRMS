import { describe, it, expect } from 'vitest';
import { hasInline, parseInline, splitAlign, setFont, changeSize, setAlign, toggleWrap, toggleBullet, formatAt } from '../letterFormat';

const sel = (text, word) => { const s = text.indexOf(word); return [s, s + word.length]; };
const seg = (text, o = {}) => ({ text, bold: false, italic: false, ...o });
const visible = (t) => t.split(/\n[ \t]*\n/).map((b) => parseInline(splitAlign(b).text).map((s) => s.text).join('')).join('|');
const selected = (r) => r.text.slice(r.start, r.end);

describe('parseInline: font and size markers', () => {
  it('a font or size marker styles its text and disappears', () => {
    expect(parseInline('a [font=helvetica]b[/font] c')).toEqual([seg('a '), seg('b', { font: 'helvetica' }), seg(' c')]);
    expect(parseInline('[size=14]big[/size]')).toEqual([seg('big', { size: 14 })]);
    expect(hasInline('[size=14]big[/size]')).toBe(true);
  });

  it('font and size combine, in either order', () => {
    const want = [seg('x', { font: 'courier', size: 16 })];
    expect(parseInline('[font=courier][size=16]x[/size][/font]')).toEqual(want);
    expect(parseInline('[size=16][font=courier]x[/font][/size]')).toEqual(want);
  });

  it('bold and italic work inside and around the markers', () => {
    const want = [seg('x', { bold: true, font: 'courier', size: 16 })];
    expect(parseInline('[font=courier][size=16]**x**[/size][/font]')).toEqual(want);
    expect(parseInline('**[font=courier][size=16]x[/size][/font]**')).toEqual(want);
    expect(parseInline('[size=16]**[font=courier]x[/font]**[/size]')).toEqual(want);
    expect(parseInline('[size=12]a ***b***[/size]')).toEqual([seg('a ', { size: 12 }), seg('b', { bold: true, italic: true, size: 12 })]);
  });

  it('bold may cover part of a sized piece', () => {
    expect(parseInline('**a [size=14]b** c[/size]')).toEqual([seg('a ', { bold: true }), seg('b', { bold: true, size: 14 }), seg(' c', { size: 14 })]);
  });

  it('an inner marker wins, then the outer one comes back', () => {
    expect(parseInline('[size=14]a[size=16]b[/size]c[/size]')).toEqual([seg('a', { size: 14 }), seg('b', { size: 16 }), seg('c', { size: 14 })]);
  });

  it('markers can run over several lines; 9 and 18 are the limits; half points are fine', () => {
    expect(parseInline('[font=courier]one\ntwo[/font]')).toEqual([seg('one\ntwo', { font: 'courier' })]);
    expect(parseInline('[size=9]a[/size][size=18]b[/size][size=12.5]c[/size]').map((s) => s.size)).toEqual([9, 18, 12.5]);
  });
});

describe('bad markers stay as plain text, never crash or vanish', () => {
  for (const t of [
    '[font=comic]x[/font]', '[size=8]x[/size]', '[size=19]x[/size]', '[size=8.9]x[/size]', '[size=18.5]x[/size]', '[size=]x[/size]', '[size=abc]x[/size]', '[size=-12]x[/size]', '[size=14.]x[/size]',
    '[font=helvetica]never closed', '[size=14]never closed', 'never opened[/font]', 'never opened[/size]', '[FONT=helvetica]x[/FONT]', '[font=helvetica', '[size=14', '[/size', '[]', '[font=]x[/font]',
    'Dear [Candidate Name], [IELTS / PTE / Duolingo] [N]', 'mid [align=center] line',
  ]) {
    it(t, () => {
      expect(hasInline(t)).toBe(false);
      expect(parseInline(t)).toEqual([seg(t)]);
    });
  }

  it('a bad marker inside a good one is text inside the styled piece', () => {
    expect(parseInline('[size=14]a[font=comic]b[/size]')).toEqual([seg('a[font=comic]b', { size: 14 })]);
    expect(parseInline('[size=14]a[size=99]b[/size]c')).toEqual([seg('a[size=99]b', { size: 14 }), seg('c')]);
    expect(parseInline('[size=14]a[size=15]b[/size]')).toEqual([seg('[size=14]a'), seg('b', { size: 15 })]);
  });

  it('a pair cut in two by a blank line prints as text, because each paragraph is read alone', () => {
    expect(visible('[size=14]a\n\nb[/size]')).toBe('[size=14]a|b[/size]');
  });
});

describe('splitAlign: a marker at the start of a typed line aligns that line, as each Enter is a paragraph in Word', () => {
  it('finds the marker on each line and takes it out of the text', () => {
    expect(splitAlign('[align=center]HEAD\n• one\n[align=right]end\n[align=left]x')).toEqual({ text: 'HEAD\n• one\nend\nx', aligns: ['center', 'left', 'right', 'left'] });
  });
  it('anything else stays text', () => {
    expect(splitAlign('[align=middle]a')).toEqual({ text: '[align=middle]a', aligns: ['left'] });
    expect(splitAlign(' [align=center]a')).toEqual({ text: ' [align=center]a', aligns: ['left'] });
  });
});

describe('setFont', () => {
  it('wraps the selection and keeps the selection on the word', () => {
    const r = setFont('Hello world', 6, 11, 'helvetica');
    expect(r.text).toBe('Hello [font=helvetica]world[/font]');
    expect(selected(r)).toBe('world');
  });
  it('another font replaces the marker; Times, the default, removes it', () => {
    const a = setFont('Hello world', 6, 11, 'helvetica');
    const b = setFont(a.text, a.start, a.end, 'courier');
    expect(b.text).toBe('Hello [font=courier]world[/font]');
    expect(setFont(b.text, b.start, b.end, 'times').text).toBe('Hello world');
  });
  it('a selection that includes its own markers counts as the word inside', () => {
    const t = '[font=courier]word[/font]';
    expect(setFont(t, 0, t.length, 'helvetica').text).toBe('[font=helvetica]word[/font]');
  });
  it('part of a marked piece changes only that part', () => {
    const t = '[font=courier]one two[/font]';
    expect(parseInline(setFont(t, ...sel(t, 'two'), 'helvetica').text)).toEqual([seg('one ', { font: 'courier' }), seg('two', { font: 'helvetica' })]);
  });
  it('keeps size, bold and italic', () => {
    const t = '[size=14]***word***[/size]';
    expect(parseInline(setFont(t, ...sel(t, 'word'), 'courier').text)).toEqual([seg('word', { bold: true, italic: true, size: 14, font: 'courier' })]);
  });
  it('select-all over paragraphs: each paragraph has its own pair, and Times gives the text back', () => {
    const t = '**HEAD**\n• one\n\nsecond\n\nthird';
    const r = setFont(t, 0, t.length, 'helvetica');
    expect(r.text).toBe('[font=helvetica]**HEAD**\n• one[/font]\n\n[font=helvetica]second[/font]\n\n[font=helvetica]third[/font]');
    expect(setFont(r.text, r.start, r.end, 'times').text).toBe(t);
  });
  it('a double-clicked word with its trailing space stays tight', () => {
    expect(setFont('Hello world ok', 6, 12, 'courier').text).toBe('Hello [font=courier]world[/font] ok');
  });
  it('never swallows an align marker', () => {
    const t = '[align=center]Title';
    expect(setFont(t, 0, t.length, 'courier').text).toBe('[align=center][font=courier]Title[/font]');
  });
  it('nothing selected: pair with the caret between; another font changes it; Times removes it', () => {
    const a = setFont('ab', 1, 1, 'courier');
    expect(a.text).toBe('a[font=courier][/font]b');
    expect(a.start).toBe('a[font=courier]'.length);
    const b = setFont(a.text, a.start, a.end, 'helvetica');
    expect(b.text).toBe('a[font=helvetica][/font]b');
    const c = setFont(b.text, b.start, b.end, 'times');
    expect([c.text, c.start, c.end]).toEqual(['ab', 1, 1]);
  });
  it('a caret before an align marker puts the pair after it', () => {
    expect(setFont('[align=center]x', 0, 0, 'courier').text).toBe('[align=center][font=courier][/font]x');
  });
});

describe('changeSize', () => {
  it('steps one point from the 11.5 base, and back to base removes the marker', () => {
    const up = changeSize('a word b', 2, 6, 1);
    expect(up.text).toBe('a [size=12.5]word[/size] b');
    expect(selected(up)).toBe('word');
    const down = changeSize(up.text, up.start, up.end, -1);
    expect(down.text).toBe('a word b');
    expect(selected(down)).toBe('word');
    expect(changeSize('a word b', 2, 6, -1).text).toBe('a [size=10.5]word[/size] b');
  });
  it('steps from the current size', () => {
    const t = '[size=14]word[/size]';
    expect(changeSize(t, ...sel(t, 'word'), 1).text).toBe('[size=15]word[/size]');
  });
  it('clamps at 9 and 18', () => {
    const big = '[size=18]w[/size]';
    expect(changeSize(big, ...sel(big, 'w'), 1).text).toBe(big);
    const small = '[size=9]w[/size]';
    expect(changeSize(small, ...sel(small, 'w'), -1).text).toBe(small);
    const near = '[size=17.5]w[/size]';
    expect(changeSize(near, ...sel(near, 'w'), 1).text).toBe('[size=18]w[/size]');
  });
  it('a mixed selection steps each piece', () => {
    const t = '[size=14]a[/size] b';
    expect(parseInline(changeSize(t, 0, t.length, 1).text).map((s) => s.size)).toEqual([15, 12.5]);
  });
  it('sizes inside a bold word put the stars inside the marker, and bold still toggles', () => {
    const b = toggleWrap('word', 0, 4, 2);
    const s = changeSize(b.text, b.start, b.end, 1);
    expect(s.text).toBe('[size=12.5]**word**[/size]');
    expect(toggleWrap(s.text, s.start, s.end, 2).text).toBe('[size=12.5]word[/size]');
  });
  it('a word inside a bold sentence keeps the rest bold and prints no stars', () => {
    const t = '**hello world**';
    expect(parseInline(changeSize(t, ...sel(t, 'world'), 1).text)).toEqual([seg('hello', { bold: true }), seg(' '), seg('world', { bold: true, size: 12.5 })]);
  });
  it('nothing selected: pair with the caret between, steps it, removes it at base, stops at the limit', () => {
    const a = changeSize('ab', 1, 1, 1);
    expect(a.text).toBe('a[size=12.5][/size]b');
    const b = changeSize(a.text, a.start, a.end, 1);
    expect(b.text).toBe('a[size=13.5][/size]b');
    const c = changeSize(b.text, b.start, b.end, -1);
    expect(changeSize(c.text, c.start, c.end, -1).text).toBe('ab');
    const t = '[size=18]ab[/size]';
    expect(changeSize(t, t.indexOf('b'), t.indexOf('b'), 1).text).toBe(t);
  });
});

describe('setAlign', () => {
  it('puts the marker first and keeps the selection on the same words', () => {
    const r = setAlign('one two', 4, 7, 'center');
    expect(r.text).toBe('[align=center]one two');
    expect(selected(r)).toBe('two');
  });
  it('left removes the marker; another side replaces it', () => {
    const t = '[align=center]one two';
    const r = setAlign(t, ...sel(t, 'two'), 'right');
    expect(r.text).toBe('[align=right]one two');
    expect(selected(r)).toBe('two');
    const l = setAlign(r.text, r.start, r.end, 'left');
    expect(l.text).toBe('one two');
    expect(selected(l)).toBe('two');
  });
  it('a caret on a heading aligns that line, not the bullets under it', () => {
    expect(setAlign('**HEAD**\n• a\n• b', 3, 3, 'center').text).toBe('[align=center]**HEAD**\n• a\n• b');
  });
  it('every line and paragraph the selection touches, leaving blank lines alone', () => {
    const t = 'one\ntwo\n\nthree\n\nfour';
    const r = setAlign(t, 0, t.indexOf('three') + 2, 'right');
    expect(r.text).toBe('[align=right]one\n[align=right]two\n\n[align=right]three\n\nfour');
  });
  it('a selection ending just after a line break does not touch the next line', () => {
    expect(setAlign('one\ntwo', 0, 4, 'center').text).toBe('[align=center]one\ntwo');
  });
  it('a caret on an empty letter leaves the marker with the caret after it', () => {
    const r = setAlign('', 0, 0, 'center');
    expect([r.text, r.start, r.end]).toEqual(['[align=center]', 14, 14]);
  });
  it('a caret before the marker lands after it', () => {
    expect(setAlign('[align=center]abc', 0, 0, 'right').start).toBe('[align=right]'.length);
  });
});

describe('bold and italic around the new markers', () => {
  it('inside a sized word, and off again', () => {
    const t = '[size=14]word[/size]';
    const on = toggleWrap(t, ...sel(t, 'word'), 2);
    expect(on.text).toBe('[size=14]**word**[/size]');
    expect(toggleWrap(on.text, on.start, on.end, 2).text).toBe(t);
    expect(toggleWrap(t, 0, t.length, 2).text).toBe('[size=14]**word**[/size]');
  });
  it('stars outside the marker come off', () => {
    const t = '**[size=14]word[/size]**';
    expect(toggleWrap(t, ...sel(t, 'word'), 2).text).toBe('[size=14]word[/size]');
  });
  it('part of a bold sentence: bold off one word, italic on another, no stars printed', () => {
    const t = '**hello world**';
    expect(toggleWrap(t, ...sel(t, 'hello'), 2).text).toBe('hello **world**');
    expect(toggleWrap(t, ...sel(t, 'world'), 1).text).toBe('**hello** ***world***');
  });
  it('select-all over paragraphs, including an already bold heading, and off again', () => {
    const t = '**HEAD**\nbody\n\nnext';
    const on = toggleWrap(t, 0, t.length, 2);
    expect(on.text).toBe('**HEAD\nbody**\n\n**next**');
    expect(toggleWrap(on.text, on.start, on.end, 2).text).toBe('HEAD\nbody\n\nnext');
  });
  it('a double-clicked word with its trailing space still turns bold', () => {
    expect(toggleWrap('Hello world ok', 6, 12, 2).text).toBe('Hello **world** ok');
  });
  it('a footnote star in the selection stays a star, and bold comes back off', () => {
    const t = 'Fee 5,000* plus tax';
    const on = toggleWrap(t, 0, t.length, 2);
    expect(visible(on.text)).toBe(t);
    expect(toggleWrap(on.text, on.start, on.end, 2).text).toBe(t);
  });
  it('never swallows an align marker, selected or at the caret', () => {
    const t = '[align=center]Title';
    expect(toggleWrap(t, 0, t.length, 2).text).toBe('[align=center]**Title**');
    expect(toggleWrap('[align=center]x', 0, 0, 2).text).toBe('[align=center]****x');
  });
});

describe('bullets around the new markers', () => {
  it('the bullet goes after an align marker and opening tags, and comes off again', () => {
    const on = toggleBullet('[align=center]one', 0, 0);
    expect(on.text).toBe('[align=center]• one');
    expect(toggleBullet(on.text, 0, on.text.length).text).toBe('[align=center]one');
    expect(toggleBullet('[font=courier]one\ntwo[/font]', 0, 27).text).toBe('[font=courier]• one\n• two[/font]');
    expect(toggleBullet('[font=courier]• one\n• two[/font]', 0, 31).text).toBe('[font=courier]one\ntwo[/font]');
  });
});

describe('formatAt: what the toolbar shows', () => {
  it('defaults on plain text', () => {
    expect(formatAt('plain', 2, 2)).toEqual({ font: 'times', size: 11.5, align: 'left' });
  });
  it('a caret or selection inside marked text', () => {
    const t = '[align=right][font=courier][size=14]word[/size][/font] x';
    expect(formatAt(t, t.indexOf('word') + 1, t.indexOf('word') + 1)).toEqual({ font: 'courier', size: 14, align: 'right' });
    expect(formatAt(t, ...sel(t, 'word'))).toEqual({ font: 'courier', size: 14, align: 'right' });
    expect(formatAt('[size=14][/size]', 9, 9).size).toBe(14);
  });
  it('a mixed selection is not knowable', () => {
    const t = '[size=14]a[/size] b';
    expect(formatAt(t, 0, t.length)).toEqual({ font: 'times', size: null, align: 'left' });
  });
});

describe('no toolbar action ever changes or loses the words', () => {
  // Seeded, so a failure repeats.
  const TOKENS = ['alpha', 'beta ', ' ', '\n', '\n\n', '[size=14]', '[/size]', '[font=courier]', '[/font]', '**', '[size=99]', '[align=center]', '• ', 'Rs. 5,000'];
  let seed = 12345;
  const rnd = (n) => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const OPS = [
    (t, s, e) => setFont(t, s, e, 'helvetica'), (t, s, e) => setFont(t, s, e, 'times'), (t, s, e) => changeSize(t, s, e, 1), (t, s, e) => changeSize(t, s, e, -1),
    (t, s, e) => toggleWrap(t, s, e, 2), (t, s, e) => toggleWrap(t, s, e, 1),
  ];

  it('600 random letters and selections', () => {
    for (let i = 0; i < 600; i++) {
      const t = Array.from({ length: 1 + rnd(14) }, () => TOKENS[rnd(TOKENS.length)]).join('');
      const s = rnd(t.length + 1);
      const e = s + rnd(t.length - s + 1);
      if (s === e) continue;
      const r = OPS[i % OPS.length](t, s, e);
      const words = (x) => visible(x).replace(/\*/g, '').replace(/\s+/g, ' ').trim();
      if (r.text.slice(r.start, r.end).trim() || !t.slice(s, e).trim()) expect(words(r.text), JSON.stringify([t, s, e, i % OPS.length])).toBe(words(t));
      expect(r.start).toBeLessThanOrEqual(r.end);
      expect(r.end).toBeLessThanOrEqual(r.text.length);
    }
  });
});
