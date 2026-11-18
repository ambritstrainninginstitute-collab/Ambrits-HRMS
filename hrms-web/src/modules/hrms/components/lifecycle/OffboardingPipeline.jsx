import React, { useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import ModalHero from '../common/ModalHero';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import { OFFBOARDING_STAGES } from '../../mockData';
import { HRMS_DEFAULTS } from '../../config/hrmsDefaults';
import FnFStatementModal from './FnFStatementModal';
import { advanceBlock, stageCase, exitPatch, undoExitPatch } from './offboardingRules';
import { isInactiveEmployee } from '../../services/hrmsAccountUtils';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
const today = () => new Date().toISOString().slice(0, 10);
const addDays = (iso, n) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + Number(n || 0));
  return d.toISOString().slice(0, 10);
};
const BLANK_EXIT = { employeeId: '', resignationDate: today(), noticeDays: HRMS_DEFAULTS.noticePeriodDays, reason: '', handoverTo: '' };

/**
 * MODULE 15 — Employee Exit / Offboarding
 * Resignation → Notice Period → Handover → Clearance → Asset Return →
 * F&F → Relieving Letter. Each case renders as a horizontal stage pipeline
 * with clearance items (with pending reasons), an Asset Return register
 * (Item / Serial / Status / Returned Date) and an HR notes callout.
 */
export default function OffboardingPipeline({ employees = [], setEmployees }) {
  const [cases, setCases] = useState([]);
  const [exitForm, setExitForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [fnfCase, setFnfCase] = useState(null);

  useEffect(() => {
    const unsubscribe = db.subscribeToOffboardingCases((data) => setCases(data || []));
    return () => unsubscribe && unsubscribe();
  }, []);

  const startExit = async (e) => {
    e.preventDefault();
    const emp = employees.find((x) => (x.employeeId || x.id) === exitForm.employeeId);
    if (!emp || !exitForm.resignationDate) {
      toast.warning('Employee & Date Required', 'Pick the employee and the resignation date.');
      return;
    }
    if (cases.some((c) => c.employeeId === exitForm.employeeId && !c.relievingLetterIssued)) {
      toast.warning('Exit Already Open', `${emp.name} already has an open exit case.`);
      return;
    }
    setSaving(true);
    try {
      // Whatever the asset register says this person holds must come back.
      const held = (await db.getAssets()).filter((a) => a.assignedTo && [emp.id, emp.employeeId].includes(a.assignedTo));
      await db.addOffboardingCase({
        employeeId: exitForm.employeeId,
        employeeName: emp.name,
        department: emp.department || '',
        resignationDate: exitForm.resignationDate,
        noticeDays: Number(exitForm.noticeDays) || 0,
        lastWorkingDate: addDays(exitForm.resignationDate, exitForm.noticeDays),
        reason: exitForm.reason || '—',
        handoverTo: exitForm.handoverTo || '—',
        currentStage: 'Resignation',
        exitInterviewDone: false, hrClearance: false, financeClearance: false,
        assetReturnDone: held.length === 0,
        fnfStatus: 'Pending',
        fnfAmount: null, // HR enters it; the F&F formula needs the accountant's rules
        relievingLetterIssued: false,
        assets: held.map((a) => ({ assetId: a.id, item: a.name, serial: a.serialNumber || a.id, status: 'Pending', returnedDate: null })),
        notes: '',
      });
      toast.success('Exit Started', `${emp.name} — last working day ${fmtDate(addDays(exitForm.resignationDate, exitForm.noticeDays))}`);
      setExitForm(null);
    } catch (err) {
      console.warn('Failed to start exit case:', err);
      toast.error('Save Failed', err?.message || 'Could not start the exit case');
    } finally {
      setSaving(false);
    }
  };

  const saveFnfAmount = async (c, amount) => {
    try {
      await db.updateOffboardingCase(c.id, { fnfAmount: amount });
      toast.success('F&F Amount Saved', inr(amount));
      setFnfCase(null);
    } catch (err) {
      toast.error('Update Failed', err?.message || 'Could not save the amount');
    }
  };

  // step = +1 advance, -1 back one stage (flags derive from the stage, so back clears them)
  const moveStage = async (c, step) => {
    const block = step > 0 && advanceBlock(c);
    if (block) { toast.warning('Cannot Advance', block); return; }
    const idx = OFFBOARDING_STAGES.indexOf(c.currentStage);
    const stage = OFFBOARDING_STAGES[Math.max(0, Math.min(OFFBOARDING_STAGES.length - 1, idx + step))];
    const emp = employees.find((x) => (x.employeeId || x.id) === c.employeeId);
    const leavingRelieved = c.currentStage === 'Relieving Letter' && stage !== 'Relieving Letter';
    const updatedCase = stageCase(c, stage, emp ? (emp.status || 'Active') : undefined);
    const applyToRoster = (e, patch) => setEmployees?.((prev) => prev.map((x) => (x.id === e.id ? { ...x, ...patch } : x))); // Leave, Shift, Payroll rosters read this list
    const prevCases = [...cases];
    setCases(cases.map((x) => (x.id === c.id ? updatedCase : x)));
    try {
      await db.updateOffboardingCase(c.id, updatedCase);
      if (stage === 'Relieving Letter' && c.currentStage !== 'Relieving Letter') {
        if (emp) { await db.updateEmployee(emp.id, exitPatch(c)); applyToRoster(emp, exitPatch(c)); }
        else toast.warning('Employee Not Found', `Mark ${c.employeeName} as Relieved in the employee record.`);
      } else if (leavingRelieved && emp) {
        await db.updateEmployee(emp.id, undoExitPatch(c)); // mis-click undone: employee is back to their earlier status
        applyToRoster(emp, undoExitPatch(c));
      }
      toast.success(step > 0 ? 'Stage Advanced' : 'Stage Reverted', `Employee moved to ${stage}`);
    } catch (err) {
      console.warn('Failed to change exit stage:', err);
      setCases(prevCases);
      toast.error('Update Failed', err?.message || 'Could not persist offboarding stage');
    }
  };

  const markAssetReturned = async (caseId, serial) => {
    const prevCases = [...cases];
    let updatedCase = null;
    setCases(
      cases.map((c) => {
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
        // Free it in the asset register too, or it stays on the leaver's name.
        const a = updatedCase.assets.find((x) => x.serial === serial);
        if (a?.assetId) await db.updateAsset(a.assetId, { assignedTo: '' });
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
      <div className="hrms-card hrms-card-head-row">
        <p className="hrms-card-desc">Resignation → Notice → Handover → Clearance → Asset Return → F&amp;F → Relieving Letter</p>
        <button type="button" className="hrms-btn-sm btn-primary" onClick={() => setExitForm({ ...BLANK_EXIT })}>
          <HrmsIcon name="plus" size={14} /> Start Exit
        </button>
      </div>

      {exitForm && (
        <div className="hrms-modal-overlay" onClick={() => setExitForm(null)}>
          <div className="hrms-modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640, padding: 24 }}>
            <ModalHero inset={24} icon="logout" title="Start Exit" subtitle="Initiate resignation — notice period, handover and clearance tracking." onClose={() => setExitForm(null)} />
            <form onSubmit={startExit} className="hrms-mod-stack hrms-theme-editor">
              <div className="hrms-grid-4">
                <label className="hrms-theme-field-label">Employee*
                  <select className="hrms-cell-input" value={exitForm.employeeId} onChange={(e) => setExitForm({ ...exitForm, employeeId: e.target.value })}>
                    <option value="">— Select —</option>
                    {employees.filter((x) => !isInactiveEmployee(x)).map((x) => <option key={x.id} value={x.employeeId || x.id}>{x.name}</option>)}
                  </select>
                </label>
                <label className="hrms-theme-field-label">Resignation date*
                  <input className="hrms-cell-input" type="date" value={exitForm.resignationDate} onChange={(e) => setExitForm({ ...exitForm, resignationDate: e.target.value })} />
                </label>
                <label className="hrms-theme-field-label">Notice days
                  <input className="hrms-cell-input" type="number" min="0" value={exitForm.noticeDays} onChange={(e) => setExitForm({ ...exitForm, noticeDays: e.target.value })} />
                </label>
                <label className="hrms-theme-field-label">Handover to
                  <select className="hrms-cell-input" value={exitForm.handoverTo} onChange={(e) => setExitForm({ ...exitForm, handoverTo: e.target.value })}>
                    <option value="">— Select —</option>
                    {employees.filter((x) => !isInactiveEmployee(x) && (x.employeeId || x.id) !== exitForm.employeeId).map((x) => <option key={x.id} value={x.name}>{x.name}</option>)}
                  </select>
                </label>
              </div>
              <label className="hrms-theme-field-label">Reason
                <input className="hrms-cell-input" value={exitForm.reason} onChange={(e) => setExitForm({ ...exitForm, reason: e.target.value })} />
              </label>
              <p className="hrms-cell-muted">Last working day: {fmtDate(addDays(exitForm.resignationDate, exitForm.noticeDays))}</p>
              <div className="hrms-job-actions">
                <button type="submit" className="hrms-btn-sm btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Start exit'}</button>
                <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setExitForm(null)}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {cases.length === 0 && (
        <div className="hrms-card" style={{ textAlign: 'center', padding: '48px 24px', color: '#6b7280' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '12px' }}>
            <HrmsIcon name="logout" size={36} />
          </div>
          <h3 style={{ margin: '0 0 6px', color: '#1f2937', fontSize: '16px' }}>No Active Exit or Offboarding Cases</h3>
          <p style={{ margin: 0, fontSize: '13px', maxWidth: '420px', marginInline: 'auto' }}>
            When an employee resigns or enters notice period, their exit clearances, asset returns, and full &amp; final (F&amp;F) settlement pipeline will appear here.
          </p>
        </div>
      )}
      {cases.map((c) => {
        const idx = OFFBOARDING_STAGES.indexOf(c.currentStage);
        const pct = Math.round(((idx + 1) / OFFBOARDING_STAGES.length) * 100);
        const pendingAssets = (c.assets || []).filter((a) => a.status === 'Pending').length;
        const allCleared = (c.assets || []).every((a) => a.status === 'Returned' || a.status.startsWith('Lost'));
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
                      ? `Completed · ${(c.assets || []).length} items cleared`
                      : `Pending: ${pendingAssets} of ${(c.assets || []).length} items not returned`}
                  </span>
                </div>
              </div>
              <div className={`hrms-exit-clear-item ${c.fnfStatus === 'Settled' ? 'done' : ''}`}>
                <span className="hrms-exit-clear-dot">{c.fnfStatus === 'Settled' ? '✓' : ''}</span>
                <div>
                  <strong>F&amp;F Settlement</strong>
                  <span className={c.fnfStatus === 'Settled' ? 'ok' : 'warn'}>
                    {c.fnfAmount == null ? 'Pending · amount not set'
                      : c.fnfStatus === 'Settled' ? `Settled · ${inr(c.fnfAmount)}` : `Pending · ${inr(c.fnfAmount)} payable`}
                  </span>
                  {c.fnfStatus !== 'Settled' && (
                    <button type="button" className="hrms-btn-sm btn-undo" onClick={() => setFnfCase(c)}>F&amp;F statement</button>
                  )}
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
                  {(c.assets || []).map((a) => (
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
              <button type="button" className="hrms-btn-sm btn-pay hrms-mt" onClick={() => moveStage(c, 1)}>
                <HrmsIcon name="trendUp" size={13} /> Advance to “{OFFBOARDING_STAGES[idx + 1]}”
              </button>
            )}
            {advanceBlock(c) && <p className="hrms-cell-muted">{advanceBlock(c)}</p>}
            {idx > 0 && (
              <button type="button" className="hrms-btn-sm btn-undo hrms-mt" onClick={() => moveStage(c, -1)}>
                Back one stage
              </button>
            )}
          </div>
        );
      })}
      {fnfCase && (
        <FnFStatementModal
          employee={employees.find((x) => (x.employeeId || x.id) === fnfCase.employeeId) || { name: fnfCase.employeeName }}
          config={{ noticePeriodDays: HRMS_DEFAULTS.noticePeriodDays }}
          exitCase={fnfCase}
          onSave={(amt) => saveFnfAmount(fnfCase, amt)}
          onClose={() => setFnfCase(null)}
        />
      )}
    </div>
  );
}
