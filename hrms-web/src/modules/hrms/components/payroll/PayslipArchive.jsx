import React, { useEffect, useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import PayslipPrint from './PayslipPrint';
import { db } from '../../services/HrmsDataAdapter';
import { years, monthName, filterPayslips, emptyMessage } from './payslipArchiveRows';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;

// Saved payslips by month. Staff pass `employeeIds` (their own only); HR passes none and also gets an employee box
// and "Save paid payslips" (copies this cycle's Paid rows into the archive).
export default function PayslipArchive({ employeeIds, onSavePaid }) {
  const [rows, setRows] = useState(null);
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [tick, setTick] = useState(0);
  const admin = !employeeIds;

  useEffect(() => {
    let live = true;
    db.getPayslips(admin ? {} : { employeeIds }).then((r) => live && setRows(r)).catch(() => live && setRows([]));
    return () => { live = false; };
  }, [admin, employeeIds?.join('|'), tick]); // eslint-disable-line react-hooks/exhaustive-deps

  const shown = useMemo(() => filterPayslips(rows || [], { year, month, q }), [rows, year, month, q]);

  return (
    <div className="hrms-card hrms-span-2" data-testid="payslip-archive">
      <h3 className="hrms-card-title"><HrmsIcon name="fileText" size={16} /> {admin ? 'Payslip Archive' : 'My Payslips'}</h3>
      <div className="hrms-job-actions" style={{ flexWrap: 'wrap', margin: '8px 0 12px' }}>
        <select className="hrms-cell-input" aria-label="Year" value={year} onChange={(e) => setYear(e.target.value)}>
          <option value="">All years</option>
          {years(rows || []).map((y) => <option key={y} value={y}>{y}</option>)}
        </select>
        <select className="hrms-cell-input" aria-label="Month" value={month} onChange={(e) => setMonth(e.target.value)}>
          <option value="">All months</option>
          {Array.from({ length: 12 }, (_, i) => <option key={i + 1} value={i + 1}>{monthName(i + 1)}</option>)}
        </select>
        {admin && <input className="hrms-cell-input" aria-label="Employee" placeholder="Search employee name or ID" value={q} onChange={(e) => setQ(e.target.value)} />}
        {admin && onSavePaid && (
          <button type="button" className="hrms-btn-sm btn-pay" data-testid="payslip-save-paid"
            onClick={async () => { await onSavePaid(); setTick((t) => t + 1); }}>
            Save paid payslips to archive
          </button>
        )}
      </div>
      {rows === null ? <p className="hrms-cell-muted">Loading…</p> : shown.length === 0 ? (
        <p className="hrms-cell-muted" data-testid="payslip-empty">
          {emptyMessage({ year, month, hasAny: rows.length > 0, admin })}
        </p>
      ) : (
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead><tr><th>Month</th>{admin && <th>Employee</th>}<th>Pay period</th><th>Paid on</th><th className="amt">Net pay</th><th /></tr></thead>
            <tbody>
              {shown.map((r) => (
                <tr key={r.id} data-testid="payslip-row">
                  <td>{monthName(r.month)} {r.year}</td>
                  {admin && <td>{r.name} <span className="hrms-cell-muted">{r.employeeId}</span></td>}
                  <td>{r.cycleLabel || '—'}</td>
                  <td>{(r.paidDate || r.data?.paidDate) ? `${r.paidDate || r.data.paidDate}${(r.payMethod || r.data?.payMethod) ? ` · ${r.payMethod || r.data.payMethod}` : ''}` : '—'}</td>
                  <td className="amt">{inr(r.netPay)}</td>
                  <td><button type="button" className="hrms-btn-sm btn-print" onClick={() => setOpen(r.data)}>View</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {open && <PayslipPrint payslipData={open} onClose={() => setOpen(null)} />}
    </div>
  );
}
