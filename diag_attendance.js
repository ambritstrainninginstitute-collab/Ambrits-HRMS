/**
 * Attendance pipeline diagnostic — paste into browser DevTools console
 * while logged into the HRMS app (needs Firebase auth token).
 *
 * Usage: diagAttendance(7)  // last 7 days
 */
async function diagAttendance(days = 7) {
  // Grab token via modular SDK exposed on globalThis by Vite HMR dev build
  // (works in dev; in prod the app must expose it or use emulator)
  const getApp = globalThis.__FIREBASE_GET_APP__ ||
    (() => { throw new Error('Firebase app not on globalThis — see note below'); });

  let token;
  try {
    // Try modular SDK path (Vite dev: modules are on globalThis in some setups)
    const { getAuth } = await import('/node_modules/firebase/auth/index.esm.js').catch(() => ({}));
    if (getAuth) {
      const auth = getAuth();
      token = await auth.currentUser?.getIdToken();
    }
  } catch (_) {}

  // Fallback: look for token in localStorage (Firebase SDK caches it)
  if (!token) {
    const lsKey = Object.keys(localStorage).find(k => k.startsWith('firebase:authUser:'));
    if (lsKey) {
      try {
        const parsed = JSON.parse(localStorage.getItem(lsKey));
        token = parsed?.stsTokenManager?.accessToken;
      } catch (_) {}
    }
  }

  if (!token) {
    console.error('No Firebase token found. Make sure you are logged into HRMS.');
    return;
  }

  const PROJECT = 'ambrits-attendance';
  const BASE = `https://firestore.googleapis.com/v1/projects/${PROJECT}/databases/(default)/documents`;
  const headers = { Authorization: `Bearer ${token}` };

  const pad = n => String(n).padStart(2, '0');
  const today = new Date();
  const dates = Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
  });

  const issues = [];
  const summary = [];

  for (const dateKey of dates) {
    const res = await fetch(`${BASE}/attendance/${dateKey}/records`, { headers });
    if (res.status === 404) { summary.push(`${dateKey}: no records`); continue; }
    if (!res.ok) { summary.push(`${dateKey}: HTTP ${res.status}`); continue; }
    const json = await res.json();
    const docs = json.documents || [];
    summary.push(`${dateKey}: ${docs.length} record(s)`);

    for (const d of docs) {
      const f = d.fields || {};
      const g = k => f[k]?.stringValue ?? f[k]?.integerValue ?? f[k]?.doubleValue ?? null;
      const docId = d.name.split('/').pop();

      const userId     = g('userId');
      const employeeId = g('employeeId');
      const hikId      = g('hikvisionId');
      const checkIn    = g('checkInTime');
      const checkOut   = g('checkOutTime');
      const platform   = g('platform');
      const name       = g('employeeName');

      const row = { date: dateKey, docId, name, userId, employeeId, hikId, checkIn, checkOut, platform };

      if (employeeId && !/^AMB-/i.test(String(employeeId)))
        issues.push({ ...row, issue: 'employeeId not AMB-XXX (UID-prefix fallback, old record)' });

      if (!employeeId)
        issues.push({ ...row, issue: 'missing employeeId' });

      if (!checkIn)
        issues.push({ ...row, issue: 'missing checkInTime' });

      if (checkOut && isNaN(Date.parse(String(checkOut))))
        issues.push({ ...row, issue: `checkOutTime unparseable: "${checkOut}"` });

      if (userId && docId !== userId)
        issues.push({ ...row, issue: `docId "${docId}" ≠ userId` });
    }
  }

  console.group('── Attendance Pipeline Diagnostic ──');
  console.log('Dates checked:', dates.join(', '));
  console.table(summary.map(s => ({ result: s })));
  if (issues.length === 0) {
    console.log('%c✅ No anomalies found', 'color:#16a34a;font-weight:bold');
  } else {
    console.warn(`⚠️  ${issues.length} anomaly(ies):`);
    console.table(issues);
  }
  console.groupEnd();
  return { summary, issues };
}

diagAttendance(7);
