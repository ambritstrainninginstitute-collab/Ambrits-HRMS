/**
 * Paste this once anywhere on the client's website (e.g. before </body>).
 * It listens for the resize message ApplyPage.jsx posts and grows/shrinks
 * every Ambrits careers iframe on the page to fit its content — no scrollbar,
 * no guessed height.
 */
window.addEventListener('message', function (e) {
  if (!e.data || e.data.type !== 'ambrits-careers-resize') return;
  document.querySelectorAll('iframe.ambrits-careers-embed').forEach(function (f) {
    if (f.contentWindow === e.source) f.style.height = e.data.height + 'px';
  });
});
