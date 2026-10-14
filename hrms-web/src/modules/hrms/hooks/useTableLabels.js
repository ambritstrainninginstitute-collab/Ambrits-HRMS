import { useEffect } from 'react';

// Tags every cell of the list tables with its column name (data-label). On a phone the CSS turns each row into a card
// and prints that name beside the value, so a new user never has to swipe sideways to find out what a number is.
// One observer here instead of editing the 10+ screens that render these tables. It watches added/removed nodes only,
// so setting the attribute does not retrigger it.
function labelTables(root) {
  root.querySelectorAll('.hrms-table-flush table').forEach((table) => {
    const heads = [...table.querySelectorAll('thead th')].map((h) => h.textContent.replace(/[↑↓↕⇅▲▼]/g, '').trim());
    if (!heads.length) return;
    table.querySelectorAll('tbody tr').forEach((tr) => {
      const cells = tr.children;
      if (cells.length !== heads.length) return; // empty-state rows with colSpan
      for (let i = 0; i < cells.length; i++) if (cells[i].dataset.label !== heads[i]) cells[i].dataset.label = heads[i];
    });
  });
}

export default function useTableLabels() {
  useEffect(() => {
    const root = document.querySelector('.hrms-container') || document.body;
    let raf = 0;
    const run = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => labelTables(root)); };
    const mo = new MutationObserver(run);
    mo.observe(root, { childList: true, subtree: true });
    run();
    return () => { mo.disconnect(); cancelAnimationFrame(raf); };
  }, []);
}
