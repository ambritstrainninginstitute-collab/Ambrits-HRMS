// One-click login from AIMS: send the one-time code the moment the page starts, not after the app bundle loads.
// AimsSsoScreen waits for window.__aimsSso; the code leaves the address bar here, so it is never kept in history.
if (location.pathname === '/hrms/sso') {
  var aimsCode = new URLSearchParams(location.search).get('code');
  history.replaceState(null, '', '/hrms/sso');
  window.__aimsSso = aimsCode && fetch('/api/aims-sso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: aimsCode }) })
    .then(function (r) { return r.json().catch(function () { return null; }).then(function (body) { return { ok: r.ok, body: body }; }); }, function () { return null; });
}
