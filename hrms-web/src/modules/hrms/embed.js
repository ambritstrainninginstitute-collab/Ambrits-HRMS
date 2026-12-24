// Shown inside AIMS (an iframe on app.ambrits.com): AIMS gives the menu and header, so HRMS hides its own.
// The flag lives in sessionStorage of this frame only, so a normal HRMS tab is never affected.
const KEY = 'hrmsEmbed';
export const EMBED_TABS = ['ess', 'leaves', 'my_expenses'];
export const isEmbedded = () => {
  try {
    if (window.self === window.top) return false;
    if (new URLSearchParams(window.location.search).get('embed') === '1') sessionStorage.setItem(KEY, '1');
    return sessionStorage.getItem(KEY) === '1';
  } catch { return false; }
};
export const embedTab = (t) => (EMBED_TABS.includes(t) ? t : 'ess');
