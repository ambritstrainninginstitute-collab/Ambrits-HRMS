import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * The "⋯" menu on a candidate card or a job row.
 * items: [{ label, onClick | href, title, danger, disabled, testId }] (falsy entries are skipped)
 * Placed with position:fixed so the sideways-scrolling board cannot cut it off. Arrow keys move, Esc closes.
 */
export default function RowMenu({ label, items, disabled }) {
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState({ top: 0, left: 0 });
  const btn = useRef(null);
  const menu = useRef(null);
  const enabled = () => [...menu.current.querySelectorAll('[role="menuitem"]:not(:disabled)')];
  const close = (refocus) => { setOpen(false); if (refocus) btn.current?.focus(); };

  useLayoutEffect(() => {
    if (!open) return;
    const b = btn.current.getBoundingClientRect();
    const m = menu.current.getBoundingClientRect();
    const floor = window.innerHeight - (window.innerWidth <= 900 ? 72 : 8); // clear of the phone bottom bar
    const below = b.bottom + 4;
    setPos({ top: Math.max(8, below + m.height > floor ? b.top - m.height - 4 : below), left: Math.max(8, b.right - m.width) });
    enabled()[0]?.focus({ preventScroll: true });
  }, [open]);

  useEffect(() => {
    if (!open) return undefined;
    const away = (e) => { if (!menu.current?.contains(e.target) && !btn.current?.contains(e.target)) setOpen(false); };
    // It is fixed, so it closes if its button moves. A late scroll event that moved nothing (a scroll-into-view just before the click) must not close it.
    const from = btn.current.getBoundingClientRect();
    const shut = () => { const now = btn.current?.getBoundingClientRect(); if (!now || Math.abs(now.top - from.top) > 2 || Math.abs(now.left - from.left) > 2) setOpen(false); };
    document.addEventListener('pointerdown', away);
    window.addEventListener('scroll', shut, true);
    window.addEventListener('resize', shut);
    return () => { document.removeEventListener('pointerdown', away); window.removeEventListener('scroll', shut, true); window.removeEventListener('resize', shut); };
  }, [open]);

  const onKeyDown = (e) => {
    if (e.key === 'Escape') { e.stopPropagation(); close(true); return; }
    if (e.key === 'Tab') { close(false); return; }
    const list = enabled();
    const at = list.indexOf(document.activeElement);
    const to = { ArrowDown: (at + 1) % list.length, ArrowUp: (at - 1 + list.length) % list.length, Home: 0, End: list.length - 1 }[e.key];
    if (to === undefined) return;
    e.preventDefault();
    list[to]?.focus();
  };

  return (
    <span className="ats-menu">
      <button ref={btn} type="button" className="ats-menu-btn" aria-haspopup="menu" aria-expanded={open} aria-label={`More actions for ${label}`} disabled={disabled}
        onClick={() => setOpen((v) => !v)}>⋯</button>
      {open && (
        <span ref={menu} role="menu" aria-label={`Actions for ${label}`} className="ats-menu-list" style={pos} onKeyDown={onKeyDown}>
          {items.filter(Boolean).map((it) => (it.href
            ? <a key={it.label} role="menuitem" tabIndex={-1} href={it.href} target="_blank" rel="noreferrer" title={it.title} onClick={() => close(false)}>{it.label}</a>
            : (
              <button key={it.label} type="button" role="menuitem" tabIndex={-1} disabled={it.disabled} title={it.title} data-testid={it.testId}
                className={it.danger ? 'danger' : undefined} onClick={() => { close(true); it.onClick(); }}>{it.label}</button>
            )))}
        </span>
      )}
    </span>
  );
}
