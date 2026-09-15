import React, { useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import { initialExitCases, OFFBOARDING_STAGES } from '../../mockData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

/**
 * MODULE 15 — Employee Exit / Offboarding
 * Resignation → Notice Period → Handover → Clearance → Asset Return →
 * F&F → Relieving Letter. Each case renders as a horizontal stage pipeline
 * with clearance items (with pending reasons), an Asset Return register
 * (Item / Serial / Status / Returned Date) and an HR notes callout.
 */
export default function OffboardingPipeline() {
  const [cases, setCases] = useState([]);

  useEffect(() => {
    const unsubscribe = db.subscribeToOffboardingCases((data) => setCases(data || []));
    return () => unsubscribe && unsubscribe();
  }, []);

  const advance = async (id) => {
    const prevCases = [...cases];
    let updatedCase = null;
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== id) return c;
        const idx = OFFBOARDING_STAGES.indexOf(c.currentStage);
        const nextStage = OFFBOARDING_STAGES[Math.min(OFFBOARDING_STAGES.length - 1, idx + 1)];
        const mod = {
          ...c,
          currentStage: nextStage,
          exitInterviewDone: nextStage !== 'Resignation' ? true : c.exitInterviewDone,
          assetReturnDone: ['Asset Return', 'F&F Settlement', 'Relieving Letter'].includes(nextStage) ? true : c.assetReturnDone,
          hrClearance: ['Clearance', 'Asset Return', 'F&F Settlement', 'Relieving Letter'].includes(nextStage) ? true : c.hrClearance,
          financeClearance: ['F&F Settlement', 'Relieving Letter'].includes(nextStage) ? true : c.financeClearance,
          fnfStatus: nextStage === 'Relieving Letter' ? 'Settled' : c.fnfStatus,
          relievingLetterIssued: nextStage === 'Relieving Letter',
        };
        updatedCase = mod;
        return mod;
      }),
    );
    if (updatedCase) {
      try {
        await db.updateOffboardingCase(id, updatedCase);
        toast.success('Stage Advanced', `Employee moved to ${updatedCase.currentStage}`);
      } catch (err) {
        console.warn('Failed to advance exit stage:', err);
        setCases(prevCases);
        toast.error('Update Failed', err?.message || 'Could not persist offboarding stage');
      }
    }
  };

  const markAssetReturned = async (caseId, serial) => {
    const prevCases = [...cases];
    let updatedCase = null;
    setCases((prev) =>
      prev.map((c) => {
        if (c.id !== caseId) return c;
        const assets = (c.assets || []).map((a) =>
          a.serial === serial && a.status === 'Pending'
            ? { ...a, status: 'Returned', returnedDate: new Date().toISOString().slice(0, 10) }
            : a,
        );
        // All items cleared (returned or lost-billed) → asset return step complete
        const allCleared = assets.every((a) => a.status === 'Returned' || a.status.startsWith('Lost'));
        const idx = OFFBOARDING_STAGES.indexOf(c.currentStage);
        const stageOk = idx >= OFFBOARDING_STAGES.indexOf('Asset Return');
        const mod = { ...c, assets, assetReturnDone: allCleared && (c.assetReturnDone || stageOk || allCleared) ? true : allCleared && c.assetReturnDone };
        updatedCase = mod;
        return mod;
      }),
    );
    if (updatedCase) {
      try {
        await db.updateOffboardingCase(caseId, updatedCase);
        toast.success('Asset Cleared', `Asset ${serial} marked returned`);
      } catch (err) {
        console.warn('Failed to mark asset returned:', err);
        setCases(prevCases);
        toast.error('Update Failed', err?.message || 'Could not persist asset status');
      }
    }
  };

  return (
    <div className="hrms-mod-stack">
      {cases.length === 0 && (
        <div className="hrms-card" style={{ textAlign: 'center', padding: '48px 24px', color: '#64748b' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <HrmsIcon name="logout" size={36} />
          </div>
          <h3 style={{ margin: '0 0 6px', color: '#1e293b', fontSize: '16px' }}>No Active Exit or Offboarding Cases</h3>
          <p style={{ margin: 0, fontSize: '13px', maxWidth: '420px', marginInline: 'auto' }}>
            When an employee resigns or enters notice period, their exit clearances, asset returns, and full &amp; final (F&amp;F) settlement pipeline will appear here.
          </p>
        </div>
      )}
      {cases.map((c) => {
        const idx = OFFBOARDING_STAGES.indexOf(c.currentStage);
        const pct = Math.round(((idx + 1) / OFFBOARDING_STAGES.length) * 100);
        const pendingAssets = c.assets.filter((a) => a.status === 'Pending').length;
        const allCleared = c.assets.every((a) => a.status === 'Returned' || a.status.startsWith('Lost'));
        return (
          <div key={c.id} className="hrms-card">
            <div className="hrms-ob-head">
              <div>
                <h3 className="hrms-card-title">
                  <HrmsIcon name="logout" size={16} /> {c.employeeName}
                  <span className="hrms-badge badge-draft">{c.department}</span>
                  {c.fnfStatus === 'Settled' && (
                    <span className="hrms-badge badge-paid">FnF Settled</span>
                  )}
                </h3>
                <p className="hrms-card-desc">
                  Resigned {fmtDate(c.resignationDate)} · {c.noticeDays}-day notice · LWD{' '}
                  <strong>{fmtDate(c.lastWorkingDate)}</strong> · Reason: {c.reason} · Handover to {c.handoverTo}
                </p>
              </div>
              <div className={`hrms-ob-progress-chip ${c.relievingLetterIssued ? 'complete' : ''}`}>
                {c.relievingLetterIssued ? 'Offboarded' : `${pct}% through exit flow`}
              </div>
            </div>

            {/* Stage pipeline */}
            <div className="hrms-exit-pipeline">
              {OFFBOARDING_STAGES.map((stage, i) => (
                <div
                  key={stage}
                  className={`hrms-exit-stage ${i < idx ? 'done' : i === idx ? 'current' : ''}`}
                >
                  <span className="hrms-exit-stage-dot">{i < idx ? '✓' : i + 1}</span>
                  <span className="hrms-exit-stage-label">{stage}</span>
                </div>
              ))}
            </div>

            {/* Clearance items with pending reasons */}
            <div className="hrms-exit-clearance-list">
              <div className={`hrms-exit-clear-item ${c.exitInterviewDone ? 'done' : ''}`}>
                <span className="hrms-exit-clear-dot">{c.exitInterviewDone ? '✓' : ''}</span>
                <div>
                  <strong>Exit Interview</strong>
                  <span className={c.exitInterviewDone ? 'ok' : 'warn'}>
                    {c.exitInterviewDone ? 'Completed' : 'Pending: To be scheduled'}
                  </span>
                </div>
              </div>
              <div className={`hrms-exit-clear-item ${c.hrClearance ? 'done' : ''}`}>
                <span className="hrms-exit-clear-dot">{c.hrClearance ? '✓' : ''}</span>
                <div>
                  <strong>HR Clearance</strong>
                  <span className={c.hrClearance ? 'ok' : 'warn'}>
                    {c.hrClearance ? 'Completed' : 'Pending: Leave balance settlement'}
                  </span>
                </div>
              </div>
              <div className={`hrms-exit-clear-item ${c.financeClearance ? 'done' : ''}`}>
                <span className="hrms-exit-clear-dot">{c.financeClearance ? '✓' : ''}</span>
                <div>
                  <strong>Finance Clearance</strong>
                  <span className={c.financeClearance ? 'ok' : 'warn'}>
                    {c.financeClearance ? 'Completed' : 'Pending: Final settlement calculation'}
                  </span>
                </div>
              </div>
              <div className={`hrms-exit-clear-item ${c.relievingLetterIssued ? 'done' : ''}`}>
                <span className="hrms-exit-clear-dot">{c.relievingLetterIssued ? '✓' : ''}</span>
                <div>
                  <strong>Relieving Letter</strong>
                  <span className={c.relievingLetterIssued ? 'ok' : 'warn'}>
                    {c.relievingLetterIssued ? 'Issued' : 'Pending: After clearances'}
                  </span>
                </div>
              </div>
              <div className={`hrms-exit-clear-item ${allCleared ? 'done' : ''}`}>
                <span className="hrms-exit-clear-dot">{allCleared ? '✓' : ''}</span>
                <div>
                  <strong>Asset Return</strong>
                  <span className={allCleared ? 'ok' : 'warn'}>
                    {allCleared
                      ? `Completed · ${c.assets.length} items cleared`
                      : `Pending: ${pendingAssets} of ${c.assets.length} items not returned`}
                  </span>
                </div>
              </div>
              <div className={`hrms-exit-clear-item ${c.fnfStatus === 'Settled' ? 'done' : ''}`}>
                <span className="hrms-exit-clear-dot">{c.fnfStatus === 'Settled' ? '✓' : ''}</span>
                <div>
                  <strong>F&amp;F Settlement</strong>
                  <span className={c.fnfStatus === 'Settled' ? 'ok' : 'warn'}>
                    {c.fnfStatus === 'Settled' ? `Settled · ${inr(c.fnfAmount)}` : `Pending · ${inr(c.fnfAmount)} payable`}
                  </span>
                </div>
              </div>
            </div>

            {/* Asset Return register */}
            <div className="hrms-exit-assets">
              <h4 className="hrms-exit-assets-title">
                <HrmsIcon name="box" size={14} /> Asset Return
                {pendingAssets > 0 && (
                  <span className="hrms-badge badge-draft">{pendingAssets} pending</span>
                )}
                {allCleared && <span className="hrms-badge badge-paid">All cleared</span>}
              </h4>
              <table className="hrms-exit-asset-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Serial</th>
                    <th>Status</th>
                    <th>Returned Date</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {c.assets.map((a) => (
                    <tr key={a.serial}>
                      <td className="hrms-exit-asset-item">{a.item}</td>
                      <td className="hrms-exit-asset-serial">{a.serial}</td>
                      <td>
                        <span
                          className={`hrms-badge ${
                            a.status === 'Returned' ? 'badge-paid' : a.status.startsWith('Lost') ? 'badge-danger' : 'badge-draft'
                          }`}
                        >
                          {a.status}
                        </span>
                      </td>
                      <td className="hrms-exit-asset-date">{a.returnedDate ? fmtDate(a.returnedDate) : '—'}</td>
                      <td>
                        {a.status === 'Pending' && (
                          <button
                            type="button"
                            className="hrms-btn-sm btn-pay"
                            onClick={() => markAssetReturned(c.id, a.serial)}
                          >
                            Mark Returned
                          </button>
                        )}
                        {a.status.startsWith('Lost') && (
                          <span className="hrms-exit-asset-note">Billed in F&amp;F</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Notes */}
            {c.notes && (
              <div className="hrms-exit-notes">
                <span className="hrms-exit-notes-label">Notes</span>
                {c.notes}
              </div>
            )}

            {c.currentStage !== 'Relieving Letter' && (
              <button type="button" className="hrms-btn-sm btn-pay hrms-mt" onClick={() => advance(c.id)}>
                <HrmsIcon name="trendUp" size={13} /> Advance to “{OFFBOARDING_STAGES[idx + 1]}”
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
