import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import {
  initialNewHires,
  ONBOARDING_STEPS,
} from '../../mockData';

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';

const initials = (name) =>
  (name || '').split(' ').filter(Boolean).map((w) => w[0]).slice(0, 2).join('').toUpperCase() || 'EM';

// Boolean completion of each checklist step for a hire.
const stepDone = (hire, key) => {
  switch (key) {
    case 'offerLetter': return !!hire.documents.offerLetter.signed;
    case 'appointmentLetter': return !!hire.documents.appointmentLetter.signed;
    case 'cv': return !!hire.documents.cv.verified;
    case 'aadhaar':
    case 'cnic': return !!(hire.documents.aadhaar?.verified || hire.documents.cnic?.verified);
    case 'degrees': return !!hire.documents.degrees.verified;
    case 'photos': return !!hire.documents.photos.uploaded;
    case 'experienceLetter': return !!hire.documents.experienceLetter.uploaded;
    case 'bankDetails': return !!hire.documents.bankDetails.verified;
    case 'taxInfo': return !!hire.documents.taxInfo.verified;
    case 'email': return !!hire.itSetup.email.created;
    case 'laptop': return !!hire.itSetup.laptop.allocated;
    case 'manager': return !!hire.manager;
    case 'orientation': return !!hire.orientation.completed;
    case 'training': return (hire.training || []).some((t) => t.status === 'Completed' || t.status === 'Scheduled');
    case 'ready': return false; // final sign-off, never auto-done
    default: return false;
  }
};

/**
 * MODULE 11 — Onboarding (reference layout)
 * Dashboard: KPI cards, Onboarding Progress bars, Upcoming Joining Dates.
 * New Hires: expandable cards with Checklist / Documents / IT Setup /
 * Training sub-tabs, contact strip and notes.
 */
export default function OnboardingTracker() {
  const [hires, setHires] = useState(initialNewHires);
  const [view, setView] = useState('dashboard'); // dashboard | hires
  const [expandedId, setExpandedId] = useState(null);
  const [tab, setTab] = useState('checklist'); // checklist | documents | it | training

  // ── Dashboard KPIs ──
  const kpis = useMemo(() => {
    const docItems = hires.flatMap((h) => [
      h.documents.cv, h.documents.aadhaar || h.documents.cnic, h.documents.degrees, h.documents.photos,
      h.documents.experienceLetter, h.documents.bankDetails, h.documents.taxInfo,
      h.documents.offerLetter, h.documents.appointmentLetter,
    ].filter(Boolean));
    const uploaded = docItems.filter((d) => d.uploaded || d.sent).length;
    const verified = docItems.filter((d) => d.verified || d.signed).length;
    return {
      total: hires.length,
      inProgress: hires.filter((h) => h.status === 'In Progress').length,
      docUploaded: uploaded,
      docTotal: docItems.length,
      docVerified: verified,
      emailsReady: hires.filter((h) => h.itSetup.email.created).length,
      laptops: hires.filter((h) => h.itSetup.laptop.allocated).length,
    };
  }, [hires]);

  // ── Upcoming joining dates (relative to "today" 2026-09-06) ──
  const upcoming = useMemo(
    () =>
      [...hires]
        .sort((a, b) => new Date(a.joiningDate) - new Date(b.joiningDate))
        .map((h) => {
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const days = Math.ceil((new Date(h.joiningDate) - today) / 86400000);
          return { ...h, days };
        }),
    [hires],
  );

  // ── Interactions ──
  const toggleStep = (hireId, stepKey) => {
    setHires((prev) =>
      prev.map((h) => {
        if (h.id !== hireId) return h;
        const done = stepDone(h, stepKey);
        if (stepKey === 'photos' || stepKey === 'experienceLetter' || stepKey === 'taxInfo') {
          return { ...h, documents: { ...h.documents, [stepKey]: { ...h.documents[stepKey], uploaded: !done, verified: !done ? h.documents[stepKey].verified : false } } };
        }
        if (stepKey === 'offerLetter' || stepKey === 'appointmentLetter') {
          return { ...h, documents: { ...h.documents, [stepKey]: { ...h.documents[stepKey], sent: true, signed: !done } } };
        }
        if (stepKey === 'email') {
          const parts = (h.name || 'user').split(' ').filter(Boolean);
          const first = (parts[0] || 'employee').toLowerCase();
          const second = (parts[1] || 'x').toLowerCase();
          return { ...h, itSetup: { ...h.itSetup, email: { account: !done ? `${first}.${second}@ambrits.com` : null, created: !done } } };
        }
        if (stepKey === 'laptop') {
          return { ...h, itSetup: { ...h.itSetup, laptop: { model: !done ? 'Dell Latitude 5540' : null, serial: !done ? `AMB-${Math.floor(Math.random() * 9000 + 1000)}` : null, allocated: !done, date: !done ? new Date().toISOString().slice(0, 10) : null } } };
        }
        if (stepKey === 'orientation') {
          return { ...h, orientation: { ...h.orientation, scheduled: true, completed: !done } };
        }
        // document-verification steps (cv, aadhaar, cnic, degrees, bankDetails, taxInfo handled above)
        const docKey = ['cv', 'aadhaar', 'cnic', 'degrees', 'bankDetails', 'taxInfo'].includes(stepKey) ? stepKey : null;
        if (docKey) {
          return { ...h, documents: { ...h.documents, [docKey]: { ...h.documents[docKey], uploaded: true, verified: !done } } };
        }
        return h; // manager & ready are static/derived
      }),
    );
  };

  const toggleAccess = (hireId, accessKey) => {
    setHires((prev) =>
      prev.map((h) =>
        h.id === hireId
          ? { ...h, itSetup: { ...h.itSetup, access: { ...h.itSetup.access, [accessKey]: !h.itSetup.access[accessKey] } } }
          : h,
      ),
    );
  };

  const setTrainingStatus = (hireId, trainingId, status) => {
    setHires((prev) =>
      prev.map((h) =>
        h.id === hireId
          ? { ...h, training: h.training.map((t) => (t.id === trainingId ? { ...t, status } : t)) }
          : h,
      ),
    );
  };

  const progressOf = (h) => {
    const done = ONBOARDING_STEPS.filter((s) => stepDone(h, s.key)).length;
    return { done, pct: Math.round((done / ONBOARDING_STEPS.length) * 100) };
  };

  const TABS = [
    { key: 'checklist', label: 'Checklist', icon: 'clipboard' },
    { key: 'documents', label: 'Documents', icon: 'fileText' },
    { key: 'it', label: 'IT Setup', icon: 'server' },
    { key: 'training', label: 'Training', icon: 'users' },
  ];

  return (
    <div className="hrms-mod-stack">
      {/* ── View switcher ── */}
      <div className="hrms-ob-viewswitch">
        <button
          type="button"
          className={`hrms-ob-view-btn ${view === 'dashboard' ? 'active' : ''}`}
          onClick={() => setView('dashboard')}
        >
          <HrmsIcon name="grid" size={14} /> Dashboard
        </button>
        <button
          type="button"
          className={`hrms-ob-view-btn ${view === 'hires' ? 'active' : ''}`}
          onClick={() => setView('hires')}
        >
          <HrmsIcon name="users" size={14} /> New Hires
        </button>
      </div>

      {view === 'dashboard' && (
        <>
          {/* ── KPI cards ── */}
          <div className="hrms-grid-4">
            <div className="hrms-kpi-card kpi-indigo">
              <span className="hrms-kpi-label">Total New Hires</span>
              <span className="hrms-kpi-val">{kpis.total}</span>
              <span className="hrms-kpi-sub">{kpis.inProgress} in progress</span>
            </div>
            <div className="hrms-kpi-card kpi-blue">
              <span className="hrms-kpi-label">Documents Uploaded</span>
              <span className="hrms-kpi-val">{kpis.docUploaded}/{kpis.docTotal}</span>
              <span className="hrms-kpi-sub">{kpis.docVerified} verified</span>
            </div>
            <div className="hrms-kpi-card kpi-green">
              <span className="hrms-kpi-label">IT Accounts Ready</span>
              <span className="hrms-kpi-val">{kpis.emailsReady}/{kpis.total}</span>
              <span className="hrms-kpi-sub">{kpis.laptops} laptops allocated</span>
            </div>
            <div className="hrms-kpi-card kpi-amber">
              <span className="hrms-kpi-label">Checklist Steps</span>
              <span className="hrms-kpi-val">{ONBOARDING_STEPS.length}</span>
              <span className="hrms-kpi-sub">per new hire</span>
            </div>
          </div>

          {/* ── Onboarding Progress ── */}
          <div className="hrms-card">
            <h3 className="hrms-card-title"><HrmsIcon name="trendUp" size={16} /> Onboarding Progress</h3>
            <div className="hrms-ob-progress-list">
              {hires.map((h) => {
                const { done, pct } = progressOf(h);
                return (
                  <div key={h.id} className="hrms-ob-progress-row">
                    <div className="hrms-ob-avatar">{initials(h.name)}</div>
                    <div className="hrms-ob-progress-main">
                      <div className="hrms-ob-progress-head">
                        <span className="hrms-ob-progress-name">{h.name}</span>
                        <span className="hrms-ob-progress-pct">{pct}% complete</span>
                      </div>
                      <div className="hrms-progress-bar">
                        <div className="hrms-progress-fill hrms-progress-indigo" style={{ width: `${pct}%` }} />
                      </div>
                      <small>{done}/{ONBOARDING_STEPS.length} steps · Joining {fmtDate(h.joiningDate)}</small>
                    </div>
                    <button type="button" className="hrms-btn-sm btn-print" onClick={() => { setExpandedId(h.id); setView('hires'); setTab('checklist'); }}>
                      Open
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* ── Upcoming joining dates ── */}
          <div className="hrms-card">
            <h3 className="hrms-card-title"><HrmsIcon name="calendar" size={16} /> Upcoming Joining Dates</h3>
            <div className="hrms-ob-upcoming-list">
              {upcoming.map((h) => (
                <div key={h.id} className="hrms-ob-upcoming-row">
                  <div className="hrms-ob-upcoming-left">
                    <div className="hrms-ob-avatar hrms-ob-avatar-sm">{initials(h.name)}</div>
                    <div>
                      <div className="hrms-ob-upcoming-name">{h.name}</div>
                      <small>{h.designation} · {h.department}</small>
                    </div>
                  </div>
                  <div className="hrms-ob-upcoming-right">
                    <span className="hrms-ob-upcoming-date">{fmtDate(h.joiningDate)}</span>
                    <span className={`hrms-ob-days ${h.days <= 3 ? 'urgent' : h.days <= 7 ? 'soon' : ''}`}>
                      {h.days <= 0 ? 'Joining today!' : `${h.days} days away`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}

      {view === 'hires' && (
        <div className="hrms-ob-cards">
          {hires.map((h) => {
            const { done, pct } = progressOf(h);
            const expanded = expandedId === h.id;
            return (
              <div key={h.id} className="hrms-card hrms-ob-hire-card">
                {/* Card head (click to expand) */}
                <button type="button" className="hrms-ob-hire-head" onClick={() => setExpandedId(expanded ? null : h.id)} aria-expanded={expanded}>
                  <div className="hrms-ob-avatar hrms-ob-avatar-lg">{initials(h.name)}</div>
                  <div className="hrms-ob-hire-id">
                    <h3 className="hrms-ob-hire-name">{h.name}</h3>
                    <p className="hrms-ob-hire-role">{h.designation} · {h.department}</p>
                    <div className="hrms-ob-hire-meta">
                      <span><HrmsIcon name="calendar" size={12} /> Joining: {fmtDate(h.joiningDate)}</span>
                      <span><HrmsIcon name="mapPin" size={12} /> {h.location}</span>
                      <span><HrmsIcon name="banknote" size={12} /> {inr(h.salary)}</span>
                    </div>
                  </div>
                  <div className="hrms-ob-hire-side">
                    <div className="hrms-ob-hire-progress">
                      <div className="hrms-progress-bar hrms-progress-thin">
                        <div className="hrms-progress-fill hrms-progress-indigo" style={{ width: `${pct}%` }} />
                      </div>
                      <small>{done}/{ONBOARDING_STEPS.length} steps</small>
                    </div>
                    <span className={`hrms-badge ${h.status === 'Completed' ? 'badge-paid' : h.status === 'In Progress' ? 'badge-draft' : 'badge-type-general'}`}>
                      {h.status}
                    </span>
                    <HrmsIcon name={expanded ? 'chevronDown' : 'chevronRight'} size={16} />
                  </div>
                </button>

                {/* Expanded body */}
                {expanded && (
                  <div className="hrms-ob-hire-body">
                    {/* Contact strip */}
                    <div className="hrms-ob-contact-strip">
                      <span><HrmsIcon name="mail" size={13} /> {h.email || 'email not created'}</span>
                      <span><HrmsIcon name="phone" size={13} /> {h.phone}</span>
                      <span><HrmsIcon name="user" size={13} /> Manager: {h.manager}</span>
                      <span><HrmsIcon name="briefcase" size={13} /> {h.employmentType}</span>
                    </div>

                    {/* Sub-tabs */}
                    <div className="hrms-ob-tabs">
                      {TABS.map((t) => (
                        <button
                          key={t.key}
                          type="button"
                          className={`hrms-ob-tab ${tab === t.key ? 'active' : ''}`}
                          onClick={() => setTab(t.key)}
                        >
                          <HrmsIcon name={t.icon} size={13} /> {t.label}
                        </button>
                      ))}
                    </div>

                    {/* Checklist */}
                    {tab === 'checklist' && (
                      <div className="hrms-ob-checklist">
                        {ONBOARDING_STEPS.map((s) => {
                          const isDone = stepDone(h, s.key);
                          return (
                            <div key={s.id} className={`hrms-ob-check-row ${isDone ? 'done' : ''}`}>
                              <label className="hrms-ob-check-main">
                                <input
                                  type="checkbox"
                                  checked={isDone}
                                  onChange={() => toggleStep(h.id, s.key)}
                                />
                                <span className={`hrms-ob-cat cat-${s.category.toLowerCase().replace(' ', '')}`}>{s.category}</span>
                                <span className="hrms-ob-check-label">{s.label}</span>
                              </label>
                              <span className={`hrms-ob-check-state ${isDone ? 'ok' : ''}`}>
                                {isDone ? '✓ Done' : 'Pending'}
                              </span>
                            </div>
                          );
                        })}
                        <div className="hrms-ob-check-foot">
                          <span>Progress</span>
                          <span>{done} / {ONBOARDING_STEPS.length}</span>
                        </div>
                        <div className="hrms-progress-bar">
                          <div className="hrms-progress-fill hrms-progress-green" style={{ width: `${pct}%` }} />
                        </div>
                      </div>
                    )}

                    {/* Documents */}
                    {tab === 'documents' && (
                      <div className="hrms-ob-docs">
                        {[
                          ['offerLetter', 'Offer Letter'], ['appointmentLetter', 'Appointment Letter'],
                          ['cv', 'CV / Resume'], ['aadhaar', 'Aadhaar / Govt ID'], ['degrees', 'Degrees'],
                          ['photos', 'Photos'], ['experienceLetter', 'Experience Letter'],
                        ].map(([key, label]) => {
                          const d = h.documents[key] || (key === 'aadhaar' ? h.documents.cnic : null) || {};
                          return (
                            <div key={key} className="hrms-ob-doc-row">
                              <HrmsIcon name="fileText" size={14} />
                              <span className="hrms-ob-doc-name">{label}</span>
                              <span className="hrms-ob-doc-file">{d.name || '— not uploaded —'}</span>
                              <span className={`hrms-badge ${d.uploaded || d.sent ? 'badge-paid' : 'badge-type-general'}`}>
                                {d.uploaded || d.sent ? (d.verified || d.signed ? 'Verified' : 'Uploaded') : 'Missing'}
                              </span>
                            </div>
                          );
                        })}
                        <div className="hrms-ob-doc-row">
                          <HrmsIcon name="wallet" size={14} />
                          <span className="hrms-ob-doc-name">Bank Details</span>
                          <span className="hrms-ob-doc-file">{h.documents.bankDetails.bank ? `${h.documents.bankDetails.bank} · ${h.documents.bankDetails.accountNumber || '—'}` : '— not submitted —'}</span>
                          <span className={`hrms-badge ${h.documents.bankDetails.verified ? 'badge-paid' : 'badge-type-general'}`}>
                            {h.documents.bankDetails.verified ? 'Verified' : h.documents.bankDetails.uploaded ? 'Uploaded' : 'Missing'}
                          </span>
                        </div>
                        <div className="hrms-ob-doc-row">
                          <HrmsIcon name="creditCard" size={14} />
                          <span className="hrms-ob-doc-name">Tax Info (NTN)</span>
                          <span className="hrms-ob-doc-file">{h.documents.taxInfo.NTN || '— not submitted —'}</span>
                          <span className={`hrms-badge ${h.documents.taxInfo.verified ? 'badge-paid' : 'badge-type-general'}`}>
                            {h.documents.taxInfo.verified ? 'Verified' : h.documents.taxInfo.uploaded ? 'Uploaded' : 'Missing'}
                          </span>
                        </div>
                      </div>
                    )}

                    {/* IT Setup */}
                    {tab === 'it' && (
                      <div className="hrms-ob-it">
                        <div className="hrms-ob-it-grid">
                          <div className="hrms-ob-it-box">
                            <h5><HrmsIcon name="mail" size={13} /> Email Account</h5>
                            <p className={h.itSetup.email.created ? '' : 'hrms-cell-muted'}>
                              {h.itSetup.email.created ? h.itSetup.email.account : 'Not created'}
                            </p>
                            <span className={`hrms-badge ${h.itSetup.email.created ? 'badge-paid' : 'badge-danger'}`}>
                              {h.itSetup.email.created ? 'Created' : 'Pending'}
                            </span>
                          </div>
                          <div className="hrms-ob-it-box">
                            <h5><HrmsIcon name="packageBox" size={13} /> Laptop</h5>
                            <p className={h.itSetup.laptop.allocated ? '' : 'hrms-cell-muted'}>
                              {h.itSetup.laptop.allocated
                                ? `${h.itSetup.laptop.model} (${h.itSetup.laptop.serial})`
                                : 'Not allocated'}
                            </p>
                            <span className={`hrms-badge ${h.itSetup.laptop.allocated ? 'badge-paid' : 'badge-danger'}`}>
                              {h.itSetup.laptop.allocated ? `Allocated ${h.itSetup.laptop.date || ''}` : 'Pending'}
                            </span>
                          </div>
                        </div>
                        <div className="hrms-ob-it-box hrms-ob-it-software">
                          <h5><HrmsIcon name="layers" size={13} /> Software Assigned</h5>
                          <div className="hrms-ob-chip-row">
                            {h.itSetup.software.length
                              ? h.itSetup.software.map((s) => <span key={s} className="hrms-ob-chip">{s}</span>)
                              : <span className="hrms-cell-muted">None assigned</span>}
                          </div>
                        </div>
                        <div className="hrms-ob-it-box">
                          <h5><HrmsIcon name="shieldCheck" size={13} /> System Access</h5>
                          <div className="hrms-ob-access-grid">
                            {Object.entries(h.itSetup.access).map(([k, v]) => (
                              <button
                                key={k}
                                type="button"
                                className={`hrms-ob-access-toggle ${v ? 'on' : ''}`}
                                onClick={() => toggleAccess(h.id, k)}
                                title="Click to toggle access"
                              >
                                {v ? '✓' : '✗'} {k.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase())}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Training */}
                    {tab === 'training' && (
                      <div className="hrms-ob-training">
                        {h.training.map((t) => (
                          <div key={t.id} className={`hrms-ob-training-row tr-${t.status.toLowerCase()}`}>
                            <div className="hrms-ob-training-main">
                              <strong>{t.title}</strong>
                              <small>
                                {t.date ? `${fmtDate(t.date)} · ` : 'Unscheduled · '}{t.duration} · Trainer: {t.trainer}
                              </small>
                            </div>
                            <div className="hrms-ob-training-actions">
                              {['Completed', 'Scheduled', 'Pending'].map((s) => (
                                <button
                                  key={s}
                                  type="button"
                                  className={`hrms-btn-sm ${t.status === s ? (s === 'Completed' ? 'btn-pay' : 'btn-print') : 'btn-undo'}`}
                                  onClick={() => setTrainingStatus(h.id, t.id, s)}
                                >
                                  {s}
                                </button>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>
                    )}

                    {/* Notes */}
                    {h.notes && (
                      <div className="hrms-ob-notes">
                        <p className="hrms-ob-notes-label">Notes</p>
                        <p className="hrms-ob-notes-body">{h.notes}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
