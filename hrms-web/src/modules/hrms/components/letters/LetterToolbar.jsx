import React, { useEffect, useRef, useState } from 'react';
import { toggleWrap, toggleBullet, setFont, changeSize, setAlign, formatAt, BASE_FONT, BASE_SIZE } from './letterFormat';
import { cssFont } from './letterLayout';

const FONTS = [['times', 'Times'], ['helvetica', 'Helvetica'], ['courier', 'Courier']];
const ALIGNS = [['left', 'Align left'], ['center', 'Align center'], ['right', 'Align right']];

// Word's little stack of lines, pushed to one side.
function AlignIcon({ side }) {
  const left = (w) => (side === 'left' ? 3 : side === 'right' ? 21 - w : 12 - w / 2);
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" aria-hidden="true" style={{ display: 'block', margin: 'auto' }}>
      {[[5, 18], [10, 12], [15, 18], [20, 12]].map(([y, w]) => <line key={y} x1={left(w)} x2={left(w) + w} y1={y} y2={y} />)}
    </svg>
  );
}

function Btn({ id, label, pressed, onClick, style, children }) {
  return (
    <button type="button" data-testid={`letter-fmt-${id}`} title={label} aria-label={label} aria-pressed={pressed}
      onMouseDown={(e) => e.preventDefault()} onClick={onClick}
      style={{ minWidth: 40, height: 40, padding: '0 8px', border: `1.5px solid ${pressed ? '#2563eb' : '#cbd5e1'}`, borderRadius: 6, background: pressed ? '#dbeafe' : '#fff', color: '#0f172a', cursor: 'pointer', fontSize: 16, ...style }}>{children}</button>
  );
}

// The formatting bar for a letter's text box. It only adds or removes markers in the text (letterFormat.js) and puts the selection back.
// Ctrl+B and Ctrl+I live here too, so every text box with this bar has them.
export default function LetterToolbar({ targetRef, value, onChange }) {
  const [cur, setCur] = useState({ font: BASE_FONT, size: BASE_SIZE, align: 'left' });
  const ownText = useRef(null);
  const show = (n) => setCur((c) => (c.font === n.font && c.size === n.size && c.align === n.align ? c : n));
  const sync = () => {
    const el = targetRef.current;
    if (el) show(formatAt(el.value, el.selectionStart, el.selectionEnd));
  };
  const apply = (fn, ...args) => {
    const el = targetRef.current;
    if (!el) return;
    const r = fn(el.value, el.selectionStart, el.selectionEnd, ...args);
    ownText.current = r.text;
    onChange(r.text);
    show(formatAt(r.text, r.start, r.end));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(r.start, r.end); });
  };

  // the text was reset from outside; a change made here already showed its result (the caret is not back in place yet)
  useEffect(() => { if (value !== ownText.current) sync(); }, [value]);
  useEffect(() => {
    const el = targetRef.current;
    if (!el) return undefined;
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      const k = e.key.toLowerCase();
      if (k === 'b' || k === 'i') { e.preventDefault(); apply(toggleWrap, k === 'b' ? 2 : 1); }
    };
    const events = ['select', 'keyup', 'mouseup', 'input', 'focus'];
    events.forEach((t) => el.addEventListener(t, sync));
    el.addEventListener('keydown', onKey);
    return () => {
      events.forEach((t) => el.removeEventListener(t, sync));
      el.removeEventListener('keydown', onKey);
    };
  });

  return (
    <div role="toolbar" aria-label="Text formatting" data-testid="letter-toolbar" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
      <Btn id="bold" label="Bold (Ctrl+B)" onClick={() => apply(toggleWrap, 2)} style={{ fontWeight: 800 }}>B</Btn>
      <Btn id="italic" label="Italic (Ctrl+I)" onClick={() => apply(toggleWrap, 1)} style={{ fontStyle: 'italic', fontFamily: 'Georgia, serif' }}>I</Btn>
      <Btn id="bullet" label="Bullet list" onClick={() => apply(toggleBullet)} style={{ fontSize: 20, lineHeight: 1 }}>•</Btn>
      {/* buttons, not a dropdown: one tap, and the text box never loses its selection */}
      {FONTS.map(([id, name]) => (
        <Btn key={id} id={`font-${id}`} label={`Font ${name}`} pressed={cur.font === id} onClick={() => apply(setFont, id)} style={{ fontFamily: cssFont(id), fontSize: 13 }}>{name}</Btn>
      ))}
      <Btn id="smaller" label="Smaller text" onClick={() => apply(changeSize, -1)} style={{ fontSize: 13 }}>A-</Btn>
      <span data-testid="letter-fmt-size" aria-live="polite" aria-label="Text size" style={{ minWidth: 30, textAlign: 'center', fontSize: 13, color: '#0f172a' }}>{cur.size ?? '–'}</span>
      <Btn id="bigger" label="Bigger text" onClick={() => apply(changeSize, 1)} style={{ fontSize: 18 }}>A+</Btn>
      {ALIGNS.map(([id, label]) => (
        <Btn key={id} id={id} label={label} pressed={cur.align === id} onClick={() => apply(setAlign, id)}><AlignIcon side={id} /></Btn>
      ))}
      <span className="hrms-cell-muted" style={{ fontSize: 11.5, flex: '1 1 160px' }}>Select text, then choose a style. Enter starts a new line; a blank line starts a new paragraph.</span>
    </div>
  );
}
