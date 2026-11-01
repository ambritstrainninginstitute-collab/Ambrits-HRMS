// Was inline in index.html; a file here lets the CSP drop 'unsafe-inline' for scripts.
if (/^\/hrms/.test(location.pathname) || /^hrms\./.test(location.hostname)) document.title = 'Ambrits HRMS';
// On the HRMS domain, installing to the home screen names the app "Ambrits HRMS" (own colour and icon)
// instead of "Ambrits Attendance". The Attendance domain is unchanged.
if (location.hostname.indexOf('hrms.') === 0) {
  document.addEventListener('DOMContentLoaded', function () {
    var m = document.querySelector('link[rel="manifest"]');
    if (m) m.setAttribute('href', '/manifest-hrms.webmanifest');
    var c = document.querySelector('meta[name="theme-color"]');
    if (c) c.setAttribute('content', '#0a4ca3');
    var t = document.querySelector('meta[name="apple-mobile-web-app-title"]');
    if (t) t.setAttribute('content', 'Ambrits HRMS');
    document.querySelectorAll('link[rel="icon"], link[rel="apple-touch-icon"]').forEach(function (l) { l.setAttribute('href', '/favicon-hrms.png?v=2'); });
  });
}
