import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import { historyRows } from './appraisalRows';

const inr = (n) => Number(n || 0).toLocaleString('en-IN');
const fmtWhen = (ms) => (ms
  ? new Date(ms).toLocaleString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  : '—');

// Every grant and removal of a salary appraisal, newest first. Read-only: records are never edited or deleted here.
export default function AppraisalHistory({ refreshKey = 0 }) {
  const [records, setRecords] = useState(null);
  const [failed, setFailed] = useState(false);
  const [q, setQ] = useState('');

  useEffect(() => {
    let live = true;
    setFailed(false);
    db.getSalaryAppraisals()
      .then((r) => { if (live) setRecords(r || []); })
      .catch(() => { if (live) { setFailed(true); setRecords([]); } });
    return () => { live = false; };
  }, [refreshKey]);

  const rows = useMemo(() => historyRows(records, q), [records, q]);

  return (
    <div className="hrms-card" data-testid="appraisal-history" style={{ background: '#FFFFFF', borderRadius: 12, padding: '20px 24px', border: '1px solid #e5e7eb' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 12 }}>
        <div>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: '#1f2937' }}>Appraisal History ({rows.length})</h3>
          <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6b7280' }}>Every hike given and every hike removed, newest first. This list is never edited.</p>
        </div>
        <input
          type="text"
          aria-label="Search appraisal history"
          placeholder="Search employee, ID or department..."
          value={q}
          onChange={(e) => setQ(e.target.value)}
          style={{ padding: '6px 12px', borderRadius: 6, border: '1px solid #d1d5db', fontSize: 12.5, width: 260, maxWidth: '100%' }}
        />
      </div>

      {failed && <p style={{ color: '#b91c1c', fontSize: 13 }}>The history could not be loaded. Refresh the page and try again.</p>}
      {records === null && !failed && <p style={{ color: '#6b7280', fontSize: 13 }}>Loading history…</p>}
      {records !== null && !failed && rows.length === 0 && <p style={{ color: '#6b7280', fontSize: 13 }}>{q ? 'No history matches that search.' : 'No appraisal has been given yet.'}</p>}

      {rows.length > 0 && (
        <div className="hrms-table-container">
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Date and time</th>
                <th>Employee</th>
                <th>What happened</th>
                <th>Effective</th>
                <th>Base salary</th>
                <th>Hike</th>
                <th>Salary after</th>
                <th>Remarks</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} data-testid="appraisal-history-row" data-action={r.action}>
                  <td style={{ whiteSpace: 'nowrap' }}>{fmtWhen(r.at)}</td>
                  <td><strong>{r.name}</strong><div style={{ fontSize: 11.5, color: '#6b7280' }}><code>{r.employeeId}</code>{r.department ? ` · ${r.department}` : ''}</div></td>
                  <td>
                    {r.action === 'GRANT'
                      ? <span style={{ background: '#D1FAE5', color: '#065F46', border: '1px solid #6EE7B7', padding: '2px 8px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>Hike +{r.pct}%</span>
                      : <span style={{ background: '#FEE2E2', color: '#991B1B', border: '1px solid #FCA5A5', padding: '2px 8px', borderRadius: 12, fontWeight: 700, fontSize: 12 }}>Removed{r.previousPct ? ` (was +${r.previousPct}%)` : ''}</span>}
                  </td>
                  <td>{r.action === 'GRANT' ? (r.effectiveDate || '—') : '—'}</td>
                  <td>₹{inr(r.base)}</td>
                  <td>{r.action === 'GRANT' ? `+₹${inr(r.hike)}` : '—'}</td>
                  <td><strong>₹{inr(r.newBase)}</strong></td>
                  <td style={{ fontSize: 12, color: '#4b5563' }}>{r.notes || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
