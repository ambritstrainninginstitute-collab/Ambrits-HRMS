import { describe, it, expect } from 'vitest';
import { hasInline, parseInline, toggleWrap, toggleBullet } from '../letterFormat';

const B = 2;
const I = 1;
const sel = (text, word) => { const s = text.indexOf(word); return [s, s + word.length]; };

describe('parseInline', () => {
  it('splits bold, italic and both out of plain text', () => {
    expect(parseInline('Dear **Sana**, this is *urgent* and ***final***.')).toEqual([
      { text: 'Dear ', bold: false, italic: false },
      { text: 'Sana', bold: true, italic: false },
      { text: ', this is ', bold: false, italic: false },
      { text: 'urgent', bold: false, italic: true },
      { text: ' and ', bold: false, italic: false },
      { text: 'final', bold: true, italic: true },
      { text: '.', bold: false, italic: false },
    ]);
  });

  it('leaves ordinary stars alone: footnotes, maths, spaced stars', () => {
    for (const t of ['Fee Rs. 5,000* plus tax', '5 * 3 = 15', 'a ** b', 'Note: ** see below **', '*', '**', 'plain text']) {
      expect(hasInline(t), t).toBe(false);
      expect(parseInline(t)).toEqual([{ text: t, bold: false, italic: false }]);
    }
  });

  it('empty or missing text gives no pieces', () => {
    expect(parseInline('')).toEqual([]);
    expect(parseInline(undefined)).toEqual([]);
  });

  it('bold can run over several lines, like selecting two lines in Word', () => {
    expect(parseInline('**line one\nline two** after')).toEqual([
      { text: 'line one\nline two', bold: true, italic: false },
      { text: ' after', bold: false, italic: false },
    ]);
    expect(hasInline('start\nend')).toBe(false);
  });
});

describe('toggleWrap', () => {
  it('bold on a selected word, and the selection stays on the word', () => {
    const t = 'Hello world';
    const [s, e] = sel(t, 'world');
    const r = toggleWrap(t, s, e, B);
    expect(r.text).toBe('Hello **world**');
    expect(r.text.slice(r.start, r.end)).toBe('world');
  });

  it('pressing bold again takes it off', () => {
    const on = toggleWrap('Hello world', 6, 11, B);
    const off = toggleWrap(on.text, on.start, on.end, B);
    expect(off.text).toBe('Hello world');
    expect(off.text.slice(off.start, off.end)).toBe('world');
  });

  it('italic and bold can be combined, and taken off one at a time', () => {
    let r = toggleWrap('x word y', 2, 6, B);
    r = toggleWrap(r.text, r.start, r.end, I);
    expect(r.text).toBe('x ***word*** y');
    r = toggleWrap(r.text, r.start, r.end, B);       // bold off, italic stays
    expect(r.text).toBe('x *word* y');
    r = toggleWrap(r.text, r.start, r.end, I);       // italic off
    expect(r.text).toBe('x word y');
  });

  it('bold on text that is only italic does not remove the italic', () => {
    const r = toggleWrap('a *word* b', 3, 7, B);
    expect(r.text).toBe('a ***word*** b');
  });

  it('a selection that already includes its stars is treated as the word inside', () => {
    const t = 'say **word** now';
    const [s, e] = sel(t, '**word**');
    expect(toggleWrap(t, s, e, B).text).toBe('say word now');
  });

  it('nothing selected puts a marker pair down with the caret between', () => {
    const r = toggleWrap('ab', 1, 1, B);
    expect(r.text).toBe('a****b');
    expect([r.start, r.end]).toEqual([3, 3]);
  });

  it('works on a selection at the very start and end of the text', () => {
    expect(toggleWrap('word', 0, 4, I).text).toBe('*word*');
    expect(toggleWrap('*word*', 1, 5, I).text).toBe('word');
  });
});

describe('toggleBullet', () => {
  it('bullets every line the selection touches', () => {
    const t = 'one\ntwo\nthree';
    const r = toggleBullet(t, 0, 7);
    expect(r.text).toBe('• one\n• two\nthree');
  });

  it('a caret in one line bullets just that line', () => {
    expect(toggleBullet('one\ntwo\nthree', 5, 5).text).toBe('one\n• two\nthree');
  });

  it('takes the bullets off when every touched line has one', () => {
    expect(toggleBullet('• one\n• two', 0, 11).text).toBe('one\ntwo');
  });

  it('leaves empty lines alone and does not double a bullet', () => {
    expect(toggleBullet('one\n\n• two', 0, 10).text).toBe('• one\n\n• two');
  });

  it('works on an empty text', () => {
    expect(toggleBullet('', 0, 0).text).toBe('');
  });
});
