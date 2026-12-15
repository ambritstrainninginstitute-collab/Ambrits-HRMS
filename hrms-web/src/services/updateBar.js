// If the normal update has not reloaded the page within 4 s (a newer deploy replaced the waiting build, or another tab still holds
// the old one), the button used to sit on "Updating…" for good. Drop the app's own offline copy and reload from the network.
// Service workers are NOT unregistered: the phone alerts are attached to them.
async function freshLoad() {
  try { for (const k of await caches.keys()) if (/precache|workbox/i.test(k)) await caches.delete(k); } catch { /* no cache API */ }
  window.location.reload();
}

// "New version available" bar for the installed phone app and open tabs: the new build waits until the person taps Update.
export function showUpdateBar(onUpdate) {
  if (document.getElementById('app-update-bar')) return;
  const bar = document.createElement('div');
  bar.id = 'app-update-bar';
  bar.setAttribute('role', 'status');
  Object.assign(bar.style, {
    // Top of the screen: the bottom holds the phone menu and the "Turn on alerts" card, and the two overlapped there.
    position: 'fixed', left: '50%', top: 'calc(12px + env(safe-area-inset-top))', transform: 'translateX(-50%)',
    zIndex: '100000', display: 'flex', alignItems: 'center', gap: '12px', padding: '10px 10px 10px 16px',
    width: 'max-content', maxWidth: 'calc(100vw - 32px)', boxSizing: 'border-box', borderRadius: '12px',
    background: '#0E1B33', color: '#fff', font: '500 14px/1.3 system-ui, sans-serif', boxShadow: '0 8px 24px rgba(0,0,0,.25)',
  });
  const text = document.createElement('span');
  text.textContent = 'A new version of the app is available.';
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.textContent = 'Update';
  Object.assign(btn.style, {
    minHeight: '40px', padding: '0 16px', border: '0', borderRadius: '8px', background: '#2E7D32', color: '#fff',
    font: '600 14px system-ui, sans-serif', cursor: 'pointer', flexShrink: '0',
  });
  btn.onclick = () => { btn.disabled = true; btn.textContent = 'Updating…'; onUpdate(); setTimeout(freshLoad, 4000); };
  bar.append(text, btn);
  document.body.append(bar);
}
