// One-click login from AIMS: send the one-time code the moment the page starts, not after the app bundle loads.
// AimsSsoScreen waits for window.__aimsSso; the code leaves the address bar here, so it is never kept in history.
if (location.pathname === '/hrms/sso') {
  var aimsQuery = new URLSearchParams(location.search);
  var aimsCode = aimsQuery.get('code');
  aimsQuery.delete('code'); // keep embed/to: AimsSsoScreen reads them to open the one screen AIMS asked for
  history.replaceState(null, '', '/hrms/sso' + (aimsQuery.toString() ? '?' + aimsQuery : ''));
  window.__aimsSso = aimsCode && fetch('/api/aims-sso', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: aimsCode }) })
    .then(function (r) { return r.json().catch(function () { return null; }).then(function (body) { return { ok: r.ok, body: body }; }); }, function () { return null; });
}
