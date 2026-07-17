import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import { toast } from '../../components/Toast';
import AttendanceService, { getTodayKey } from '../../services/AttendanceService';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const DEFAULT = {
  startHour: 9, startMinute: 0,
  endHour: 18,  endMinute: 0,
  lateGraceMinutes: 15,
  minWorkHours: 8,
  enableIpVerification: false,
  officeIp: '',
  enableGpsVerification: false,
  officeLatitude: '',
  officeLongitude: '',
  allowedRadius: 50,
};
const GRACE_OPTIONS    = [0, 5, 10, 15, 20, 30];
const MIN_WORK_OPTIONS = [4, 5, 6, 7, 8, 9, 10];

function pad(n) { return String(n).padStart(2, '0'); }
function fmtH(h, m) {
  const period = h >= 12 ? 'PM' : 'AM';
  const h12    = h % 12 || 12;
  return `${h12}:${pad(m)} ${period}`;
}

export default function AdminSettingsScreen({ onBack }) {
  const { logout, profile } = useAuth();
  const [settings,    setSettings]    = useState(DEFAULT);
  const [temp,        setTemp]        = useState(DEFAULT);
  const [loading,     setLoading]     = useState(true);
  const [saving,      setSaving]      = useState(false);
  const [isEditing,   setIsEditing]   = useState(false);
  const [btnLoading,  setBtnLoading]  = useState(false);

  // Force checkout modal
  const [modalOpen,   setModalOpen]   = useState(false);
  const [activeRecs,  setActiveRecs]  = useState([]);
  const [selectedIds, setSelectedIds] = useState(new Set());
  const [submitting,  setSubmitting]  = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const d = await getDoc(doc(firestore, 'config', 'officeSettings'));
        if (d.exists()) {
          const data = { ...DEFAULT, ...d.data() };
          setSettings(data);
          setTemp(data);
        }
      } catch {}
      setLoading(false);
    })();
  }, []);

  const handleSave = async () => {
    if (temp.endHour * 60 + temp.endMinute <= temp.startHour * 60 + temp.startMinute) {
      toast.error('Work end time must be after start time.');
      return;
    }
    setSaving(true);
    try {
      const payload = {
        startHour:        +temp.startHour,
        startMinute:      +temp.startMinute,
        endHour:          +temp.endHour,
        endMinute:        +temp.endMinute,
        lateGraceMinutes: +temp.lateGraceMinutes,
        minWorkHours:     +temp.minWorkHours,
        enableIpVerification: !!temp.enableIpVerification,
        officeIp:             temp.officeIp || '',
        enableGpsVerification: !!temp.enableGpsVerification,
        officeLatitude:       temp.officeLatitude || '',
        officeLongitude:      temp.officeLongitude || '',
        allowedRadius:        +temp.allowedRadius || 50,
      };
      await setDoc(doc(firestore, 'config', 'officeSettings'), payload);
      setSettings(payload);
      setIsEditing(false);
      toast.success('Office configuration saved.');
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => { setTemp({ ...settings }); setIsEditing(false); };
  const upd = (k, v) => setTemp((p) => ({ ...p, [k]: v }));

  const openModal = async () => {
    setBtnLoading(true);
    try {
      const recs = await AttendanceService.getOpenCheckoutRecords(getTodayKey());
      setActiveRecs(recs);
      setSelectedIds(new Set(recs.map((r) => r.id)));
      setModalOpen(true);
    } catch { toast.error('Could not load records.'); }
    finally { setBtnLoading(false); }
  };

  const doForceCheckout = async () => {
    if (selectedIds.size === 0) return;
    if (!window.confirm(`Force checkout ${selectedIds.size} employee(s)? This cannot be undone.`)) return;
    setSubmitting(true);
    try {
      const recordsToClose = activeRecs
        .filter((r) => selectedIds.has(r.id))
        .map((r) => ({ id: r.id, employeeId: r.employeeId || r.userId }));
      await AttendanceService.forceCheckoutEmployees(recordsToClose);
      toast.success(`${selectedIds.size} employee(s) checked out.`);
      setModalOpen(false);
    } catch (err) { 
      console.error('[Settings] Force checkout error:', err);
      toast.error(getSafeErrorMessage(err)); 
    }
    finally { setSubmitting(false); }
  };

  if (loading) {
    return (
      <div className="page">
        <PageHeader onBack={onBack} />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <span className="spinner spinner-dark" />
        </div>
      </div>
    );
  }

  return (
    <div className="page" style={{ background: 'var(--primary)' }}>
      <PageHeader onBack={onBack} />

      <div className="page-scroll" style={{ 
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)'
      }}>
        <div style={{ padding: '32px 16px' }}>

          {/* Office Hours Section */}
          <div className="card" style={s.section}>
            <div style={s.sectionHead}>
              <div>
                <div style={s.sectionTitle}>OFFICE HOURS</div>
                <div style={s.sectionDesc}>Operational timings for employee attendance.</div>
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {isEditing && (
                  <button onClick={handleCancel} style={s.cancelBtn}>Cancel</button>
                )}
                <button
                  onClick={isEditing ? handleSave : () => { setTemp({ ...settings }); setIsEditing(true); }}
                  style={{ ...s.editBtn, ...(isEditing ? s.saveBtn : {}) }}
                  disabled={saving}
                >
                  {saving ? <span className="spinner" style={{ width: 14, height: 14 }} /> : isEditing ? 'Save' : 'Edit Rule'}
                </button>
              </div>
            </div>

            <div style={s.timeRow}>
              <TimeField label="Starts At" hour={temp.startHour} minute={temp.startMinute}
                onHour={(v) => upd('startHour', v)} onMin={(v) => upd('startMinute', v)}
                disabled={!isEditing} />
              <TimeField label="Ends At" hour={temp.endHour} minute={temp.endMinute}
                onHour={(v) => upd('endHour', v)} onMin={(v) => upd('endMinute', v)}
                disabled={!isEditing} />
            </div>

            {!isEditing && (
              <div style={s.timeDisplay}>
                🕘 {fmtH(settings.startHour, settings.startMinute)} — {fmtH(settings.endHour, settings.endMinute)}
              </div>
            )}

            <div style={{ marginTop: 16 }}>
              <div style={s.fieldLabel}>Late Grace Period (minutes)</div>
              <div style={s.pillRow}>
                {GRACE_OPTIONS.map((v) => (
                  <button key={v}
                    onClick={() => isEditing && upd('lateGraceMinutes', v)}
                    style={{ ...s.pill, ...(temp.lateGraceMinutes === v ? s.pillActive : {}), cursor: isEditing ? 'pointer' : 'default' }}>
                    {v} min
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <div style={s.fieldLabel}>Minimum Work Hours</div>
              <div style={s.pillRow}>
                {MIN_WORK_OPTIONS.map((v) => (
                  <button key={v}
                    onClick={() => isEditing && upd('minWorkHours', v)}
                    style={{ ...s.pill, ...(temp.minWorkHours === v ? s.pillActive : {}), cursor: isEditing ? 'pointer' : 'default' }}>
                    {v}h
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Wi-Fi Public IP Verification Section */}
          <div className="card" style={s.section}>
            <div style={s.sectionHead}>
              <div>
                <div style={s.sectionTitle}>WI-FI NETWORK VERIFICATION</div>
                <div style={s.sectionDesc}>Gate check-in based on office public IP address.</div>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
                <input 
                  type="checkbox" 
                  checked={temp.enableIpVerification} 
                  disabled={!isEditing}
                  onChange={(e) => upd('enableIpVerification', e.target.checked)}
                  style={{ width: 18, height: 18 }}
                />
                Require Office Wi-Fi Connection
              </label>
            </div>

            {temp.enableIpVerification && (
              <div style={{ marginTop: 16 }}>
                <div style={s.fieldLabel}>Office Public IP Address(es)</div>
                <input
                  className="input"
                  placeholder="e.g. 183.82.115.220 (comma separated for multiple)"
                  value={temp.officeIp}
                  disabled={!isEditing}
                  onChange={(e) => upd('officeIp', e.target.value)}
                  style={{ marginTop: 6 }}
                />
              </div>
            )}
          </div>

          {/* GPS Location Verification Section */}
          <div className="card" style={s.section}>
            <div style={s.sectionHead}>
              <div>
                <div style={s.sectionTitle}>GEOLOCATION RANGE GATE</div>
                <div style={s.sectionDesc}>Require checks to be made within range coordinates.</div>
              </div>
            </div>

            <div style={{ marginTop: 16 }}>
              <label style={{ display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer', fontWeight: 600, fontSize: 13 }}>
                <input 
                  type="checkbox" 
                  checked={temp.enableGpsVerification} 
                  disabled={!isEditing}
                  onChange={(e) => upd('enableGpsVerification', e.target.checked)}
                  style={{ width: 18, height: 18 }}
                />
                Require GPS Location Verification
              </label>
            </div>

            {temp.enableGpsVerification && (
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
                <div>
                  <div style={s.fieldLabel}>Office Latitude</div>
                  <input
                    className="input"
                    type="number"
                    step="any"
                    placeholder="e.g. 17.4482"
                    value={temp.officeLatitude}
                    disabled={!isEditing}
                    onChange={(e) => upd('officeLatitude', e.target.value)}
                    style={{ marginTop: 6 }}
                  />
                </div>
                <div>
                  <div style={s.fieldLabel}>Office Longitude</div>
                  <input
                    className="input"
                    type="number"
                    step="any"
                    placeholder="e.g. 78.3741"
                    value={temp.officeLongitude}
                    disabled={!isEditing}
                    onChange={(e) => upd('officeLongitude', e.target.value)}
                    style={{ marginTop: 6 }}
                  />
                </div>
                <div>
                  <div style={s.fieldLabel}>Allowed Range Radius (meters)</div>
                  <input
                    className="input"
                    type="number"
                    placeholder="e.g. 50"
                    value={temp.allowedRadius}
                    disabled={!isEditing}
                    onChange={(e) => upd('allowedRadius', e.target.value)}
                    style={{ marginTop: 6 }}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Force Checkout Section */}
          <div className="card" style={s.section}>
            <div style={s.sectionTitle}>MANUAL CHECKOUT</div>
            <div style={s.sectionDesc}>
              Force checkout employees who are still checked in, or revert an auto-system checkout.
            </div>
            <button onClick={openModal} disabled={btnLoading}
              style={{ ...s.editBtn, marginTop: 16, width: '100%', justifyContent: 'center' }}>
              {btnLoading ? <span className="spinner" style={{ width: 14, height: 14 }} /> : 'Manage Checkouts'}
            </button>
          </div>

          {/* Sign Out Section */}
          <div style={{ marginTop: 24, padding: '0 8px' }}>
            <button
              onClick={() => { if(window.confirm('Sign out from Attendance App?')) logout(); }}
              style={{
                width: '100%', padding: '14px', borderRadius: 12,
                background: '#FEF2F2', color: '#DC2626',
                border: '1.5px solid #FEE2E2', fontWeight: 700,
                fontSize: 14, cursor: 'pointer'
              }}
            >
              Sign Out from Attendance App
            </button>
            <div style={{ textAlign: 'center', marginTop: 12, fontSize: 11, color: 'var(--text-muted)' }}>
              Version 2.4.0 • Build 1056
            </div>
          </div>

        </div>
      </div>

      {/* Force Checkout Modal */}
      {modalOpen && (
        <div className="modal-overlay modal-center" onClick={() => !submitting && setModalOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>Manage Checkouts</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              {activeRecs.length} employee(s) still checked in today.
            </p>

            {activeRecs.length === 0 ? (
              <div style={{ textAlign: 'center', padding: 24, color: 'var(--text-secondary)' }}>
                <div style={{ fontSize: 32, marginBottom: 8 }}>✅</div>
                All employees have been checked out.
              </div>
            ) : (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8 }}>
                  <span style={{ fontSize: 13, color: 'var(--text-secondary)' }}>
                    {selectedIds.size} selected
                  </span>
                  <button
                    onClick={() => setSelectedIds(
                      selectedIds.size === activeRecs.length
                        ? new Set()
                        : new Set(activeRecs.map((r) => r.id))
                    )}
                    style={{ background: 'none', border: 'none', color: 'var(--primary)', fontSize: 13, fontWeight: 600, cursor: 'pointer' }}>
                    {selectedIds.size === activeRecs.length ? 'Deselect All' : 'Select All'}
                  </button>
                </div>

                {activeRecs.map((rec) => {
                  const isSel = selectedIds.has(rec.id);
                  return (
                    <div key={rec.id}
                      onClick={() => setSelectedIds((prev) => {
                        const next = new Set(prev);
                        isSel ? next.delete(rec.id) : next.add(rec.id);
                        return next;
                      })}
                      style={{ ...s.empRow, ...(isSel ? s.empRowSel : {}) }}>
                      <div style={{ ...s.checkbox, ...(isSel ? s.checkboxSel : {}) }}>
                        {isSel && <span style={{ color: '#fff', fontSize: 12 }}>✓</span>}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 600, fontSize: 14 }}>{rec.employeeName || rec.userName || rec.employeeId || '—'}</div>
                        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
                          Checked in {
                            rec.checkInTimeMs
                              ? new Date(rec.checkInTimeMs).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                              : rec.checkInTime?.toDate
                                ? rec.checkInTime.toDate().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                : rec.checkInTime
                                  ? new Date(rec.checkInTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                                  : '—'
                          }
                        </div>
                      </div>
                    </div>
                  );
                })}

                <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
                  <button onClick={() => setModalOpen(false)} style={{ ...s.cancelBtn, flex: 1, padding: '11px 0' }}>
                    Cancel
                  </button>
                  <button onClick={doForceCheckout} disabled={submitting || selectedIds.size === 0}
                    style={{ flex: 2, background: 'var(--error)', color: '#fff', border: 'none', borderRadius: 10, padding: '11px 0', fontWeight: 700, fontSize: 14, cursor: 'pointer', opacity: selectedIds.size === 0 ? 0.5 : 1 }}>
                    {submitting ? <span className="spinner" /> : `Force Checkout (${selectedIds.size})`}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

function PageHeader({ onBack }) {
  return (
    <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 0 }}>←</button>
      <div>
        <div style={{ fontSize: 13, opacity: 0.8, fontWeight: 600, letterSpacing: 0.5 }}>PREFERENCES</div>
        <div style={{ fontSize: 22, fontWeight: 800 }}>Settings</div>
      </div>
    </div>
  );
}

function TimeField({ label, hour, minute, onHour, onMin, disabled }) {
  const isPM  = hour >= 12;
  const h12   = hour % 12 || 12;

  const handleHChange = (v) => {
    let h = parseInt(v) || 0;
    if (h < 1) h = 1;
    if (h > 12) h = 12;
    
    // Convert back to 24h
    let h24 = h;
    if (isPM && h < 12) h24 += 12;
    if (!isPM && h === 12) h24 = 0;
    onHour(h24);
  };

  const toggleAMPM = () => {
    if (disabled) return;
    let h24 = hour;
    if (isPM) h24 -= 12; // Switch to AM
    else h24 += 12;      // Switch to PM
    onHour(h24 % 24);
  };

  return (
    <div style={{ flex: 1 }}>
      <div style={s.fieldLabel}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <input
          type="number" min={1} max={12} value={h12}
          onChange={(e) => handleHChange(e.target.value)}
          disabled={disabled}
          style={{ ...s.timeInput, width: 50, opacity: disabled ? 0.6 : 1 }}
        />
        <span style={{ fontWeight: 700, fontSize: 18 }}>:</span>
        <input
          type="number" min={0} max={59} value={String(minute).padStart(2, '0')}
          onChange={(e) => onMin(+e.target.value)}
          disabled={disabled}
          style={{ ...s.timeInput, width: 50, opacity: disabled ? 0.6 : 1 }}
        />
        <button
          onClick={toggleAMPM}
          disabled={disabled}
          style={{
            ...s.ampmBtn,
            background: isPM ? 'var(--primary)' : 'var(--primary-light)',
            color: isPM ? '#fff' : 'var(--primary)',
            opacity: disabled ? 0.6 : 1,
            cursor: disabled ? 'default' : 'pointer'
          }}
        >
          {isPM ? 'PM' : 'AM'}
        </button>
      </div>
    </div>
  );
}

const s = {
  section:    { padding: 20, marginBottom: 14 },
  sectionHead:{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 },
  sectionTitle:{ fontSize: 12, fontWeight: 800, color: 'var(--text-muted)', letterSpacing: 1.2, marginBottom: 4 },
  sectionDesc: { fontSize: 13, color: 'var(--text-secondary)' },
  timeRow:    { display: 'flex', gap: 16 },
  timeDisplay:{ marginTop: 12, fontSize: 15, fontWeight: 600, color: 'var(--text)', background: 'var(--bg)', borderRadius: 10, padding: '10px 14px', textAlign: 'center' },
  fieldLabel: { fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 6 },
  timeInput:  { width: 56, border: '1.5px solid var(--border)', borderRadius: 8, padding: '8px 10px', fontSize: 16, fontWeight: 700, textAlign: 'center', background: 'var(--bg)' },
  pillRow:    { display: 'flex', flexWrap: 'wrap', gap: 8 },
  pill:       { padding: '6px 14px', borderRadius: 20, border: '1.5px solid var(--border)', background: 'var(--bg)', fontSize: 13, fontWeight: 600, color: 'var(--text-secondary)', cursor: 'pointer' },
  pillActive: { background: 'var(--primary)', borderColor: 'var(--primary)', color: '#fff' },
  editBtn:    { display: 'inline-flex', alignItems: 'center', justifyContent: 'center', padding: '8px 16px', background: 'var(--primary-light)', color: 'var(--primary)', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: 13, cursor: 'pointer' },
  saveBtn:    { background: 'var(--primary)', color: '#fff' },
  cancelBtn:  { padding: '8px 14px', background: 'var(--bg)', color: 'var(--text-secondary)', border: '1.5px solid var(--border)', borderRadius: 8, fontWeight: 600, fontSize: 13, cursor: 'pointer' },
  empRow:     { display: 'flex', alignItems: 'center', gap: 12, padding: '10px 12px', borderRadius: 10, border: '1.5px solid var(--border)', marginBottom: 8, cursor: 'pointer' },
  empRowSel:  { borderColor: 'var(--primary)', background: 'var(--primary-light)' },
  checkbox:   { width: 22, height: 22, borderRadius: 6, border: '2px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  checkboxSel:{ background: 'var(--primary)', borderColor: 'var(--primary)' },
  ampmBtn:    { padding: '8px 10px', borderRadius: 8, border: 'none', fontWeight: 800, fontSize: 13, minWidth: 46 }
};
