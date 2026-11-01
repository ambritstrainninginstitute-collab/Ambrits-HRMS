import React, { useEffect, useState } from 'react';
import { collection, getDocs, limit, orderBy, query } from 'firebase/firestore';
import { firestore } from '../../../../config/firebase';

const when = (ts) => (ts?.toDate ? ts.toDate().toLocaleString('en-GB') : '');

/** Read-only list of browser errors for the super admin. Newest 50, read once per visit to Settings. */
export default function ClientErrorLog() {
  const [rows, setRows] = useState(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    getDocs(query(collection(firestore, 'clientErrors'), orderBy('at', 'desc'), limit(50)))
      .then((snap) => setRows(snap.docs.map((d) => ({ id: d.id, ...d.data() }))))
      .catch(() => setFailed(true));
  }, []);

  return (
    <div className="hrms-card" style={{ marginTop: 24, padding: 20 }} data-testid="client-error-log">
      <h3 style={{ margin: '0 0 12px' }}>Error log</h3>
      {failed && <p>The error log could not be read.</p>}
      {!failed && !rows && <p>Loading…</p>}
      {rows?.length === 0 && <p>No errors recorded.</p>}
      {rows?.length > 0 && (
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', fontSize: 13, borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ textAlign: 'left' }}><th>Time</th><th>Page</th><th>Role</th><th>User</th><th>Message</th></tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} style={{ borderTop: '1px solid #e5e7eb', verticalAlign: 'top' }}>
                  <td style={{ whiteSpace: 'nowrap', paddingRight: 12 }}>{when(r.at)}</td>
                  <td style={{ paddingRight: 12 }}>{r.route}</td>
                  <td style={{ paddingRight: 12 }}>{r.role}</td>
                  <td style={{ paddingRight: 12 }}>{r.uid}</td>
                  <td>
                    {r.message}
                    {r.stack && <details><summary>Stack</summary><pre style={{ whiteSpace: 'pre-wrap', fontSize: 11, margin: 0 }}>{r.stack}</pre></details>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
