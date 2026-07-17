/**
 * EmployeeDetailScreen — Admin view of a specific employee's attendance history.
 *
 * Props: { employee: { id, name, email, jobTitle, department, phone, role }, onBack }
 *
 * - Expandable day cards with full timeline
 * - Work/break hours breakdown
 * - Missed checkout status
 */

import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO } from 'date-fns';
import { doc, getDoc, updateDoc, serverTimestamp, collection, getDocs, query, where } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { computeWorkBreak, buildTimeline, fmtMins } from '../../services/AttendanceService';
import { toast } from '../../components/Toast';
import { getSafeErrorMessage } from '../../utils/errorHelpers';

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

const WORK_STATUS_INFO = {
  working:      { label: 'Working',      color: '#059669', bg: '#ECFDF5' },
  on_break:     { label: 'On Break',     color: '#D97706', bg: '#FFFBEB' },
  overtime:     { label: 'Overtime',     color: '#7C3AED', bg: '#F5F3FF' },
  client_visit: { label: 'Client Visit', color: '#DC2626', bg: '#FEF2F2' },
  on_leave:     { label: 'On Leave',     color: '#2563EB', bg: '#EFF6FF' },
  offline:      { label: 'Offline',      color: '#64748B', bg: '#F1F5F9' },
};

function statusColor(s) { return { present: '#059669', late: '#D97706', absent: '#DC2626' }[s] ?? '#94A3B8'; }
function statusBg(s)    { return { present: '#ECFDF5', late: '#FFFBEB', absent: '#FEF2F2' }[s] ?? '#F1F5F9'; }
function statusLabel(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Unknown'; }

export default function EmployeeDetailScreen({ employee, onBack }) {
  const { profile: adminProfile } = useAuth();
  const [records,    setRecords]    = useState([]);
  const [loading,    setLoading]    = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [globalSettings, setGlobalSettings] = useState({ startHour: 9, startMinute: 0, endHour: 18, endMinute: 0, lateGraceMinutes: 15, minWorkHours: 8 });

  // Local employee profile state for editing support
  const [empProfile, setEmpProfile]         = useState(employee);
  const [editOpen, setEditOpen]             = useState(false);
  const [editName, setEditName]             = useState(employee?.name || '');
  const [editJobTitle, setEditJobTitle]     = useState(employee?.jobTitle || '');
  const [editDept, setEditDept]             = useState(employee?.department || '');
  const [editPhone, setEditPhone]           = useState(employee?.phone || '');
  const [editHikId, setEditHikId]           = useState(employee?.hikvisionId || '');
  const [savingProfile, setSavingProfile]   = useState(false);

  // Missed checkout verification modal
  const [verifyModal,  setVerifyModal]  = useState(null); // record being verified
  const [adminRemark,  setAdminRemark]  = useState('');
  const [verifying,    setVerifying]    = useState(false);

  // Attendance correction modal
  const [correctModal, setCorrectModal] = useState(null); // record being corrected
  const [correctHour,  setCorrectHour]  = useState('06');
  const [correctMin,   setCorrectMin]   = useState('00');
  const [correctAmPm,  setCorrectAmPm]  = useState('PM');
  const [correctReason,setCorrectReason]= useState('');
  const [correcting,   setCorrecting]   = useState(false);
  
  // Force checkout modal
  const [forceModal,   setForceModal]   = useState(null); // record being forced
  const [forceReason,   setForceReason]   = useState('');
  const [forcing,      setForcing]      = useState(false);

  useEffect(() => {
    AttendanceService.getOfficeSettings().then(setGlobalSettings).catch(() => {});
  }, []);

  useEffect(() => {
    if (!employee?.id) return;
    AttendanceService.getEmployeeHistory(employee.id, 90)
      .then((data) => { setRecords(data); setLoading(false); })
      .catch(() => setLoading(false));
  }, [employee?.id]);

  useEffect(() => {
    if (!employee?.id) return;
    getDoc(doc(firestore, 'users', employee.id)).then((snap) => {
      if (snap.exists()) {
        const data = { id: snap.id, ...snap.data() };
        setEmpProfile(data);
        setEditName(data.name || '');
        setEditJobTitle(data.jobTitle || '');
        setEditDept(data.department || '');
        setEditPhone(data.phone || '');
        setEditHikId(data.hikvisionId || '');
      }
    });
  }, [employee?.id]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    if (!editName.trim()) {
      toast.error('Name is required.');
      return;
    }
    setSavingProfile(true);
    try {
      if (editHikId.trim()) {
        const qCheck = query(
          collection(firestore, 'users'),
          where('hikvisionId', '==', editHikId.trim())
        );
        const snap = await getDocs(qCheck);
        const dup = snap.docs.find(d => d.id !== employee.id);
        if (dup) {
          toast.error(`Hikvision ID "${editHikId}" is already mapped to another employee.`);
          setSavingProfile(false);
          return;
        }
      }

      const ref = doc(firestore, 'users', employee.id);
      const updates = {
        name: editName.trim(),
        jobTitle: editJobTitle.trim() || null,
        department: editDept.trim() || null,
        phone: editPhone.trim() || null,
        hikvisionId: editHikId.trim() || null,
      };
      await updateDoc(ref, updates);
      
      setEmpProfile(prev => ({ ...prev, ...updates }));
      setEditOpen(false);
      toast.success('Employee profile updated.');
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const stats = useMemo(() => {
    const present  = records.filter((r) => r.status === 'present').length;
    const late     = records.filter((r) => r.status === 'late').length;
    const onLeave  = records.filter((r) => r.status === 'on_leave').length;
    const total    = records.filter((r) => r.checkInTimeMs || r.checkInTime).length;
    const rate     = total > 0 ? Math.round((present + late) / total * 100) : 0;
    return { present, late, onLeave, rate };
  }, [records]);

  const handleCorrect = async () => {
    if (!correctModal || !correctReason.trim()) {
      toast.error('Please provide a reason for correction.');
      return;
    }
    setCorrecting(true);
    try {
      const dateStr = correctModal.date; // YYYY-MM-DD
      const hr = parseInt(correctHour);
      const min = parseInt(correctMin);
      const h24 = correctAmPm === 'PM' ? (hr === 12 ? 12 : hr + 12) : (hr === 12 ? 0 : hr);

      const newOut = new Date(`${dateStr}T${String(h24).padStart(2, '0')}:${String(min).padStart(2, '0')}:00`);
      const checkInMs = correctModal.checkInTimeMs || (correctModal.checkInTime?.toDate ? correctModal.checkInTime.toDate().getTime() : new Date(correctModal.checkInTime).getTime());
      const diffMs = newOut.getTime() - checkInMs;
      const totalHrs = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

      const ref = doc(firestore, 'attendance', correctModal.date, 'records', correctModal.id);
      await updateDoc(ref, {
        checkOutTime:   newOut,
        checkOutTimeMs: newOut.getTime(),
        totalHours:     totalHrs,
        workStatus:     'offline',
        correctedAt:    serverTimestamp(),
        correctedBy:    adminProfile?.id,
        correctionReason: correctReason,
        missedCheckoutStatus: 'corrected',
      });

      toast.success('Attendance corrected.');
      setCorrectModal(null);
      setCorrectReason('');
      // Refresh records
      AttendanceService.getEmployeeHistory(employee.id, 90).then(setRecords).catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setCorrecting(false);
    }
  };

  const handleForceCheckout = async () => {
    if (!forceModal || !forceReason.trim()) {
      toast.error('Please provide a reason for force checkout.');
      return;
    }
    setForcing(true);
    try {
      const now = new Date();
      const checkInMs = forceModal.checkInTimeMs || (forceModal.checkInTime?.toDate ? forceModal.checkInTime.toDate().getTime() : new Date(forceModal.checkInTime).getTime());
      const diffMs = now.getTime() - checkInMs;
      const totalHrs = parseFloat((diffMs / (1000 * 60 * 60)).toFixed(2));

      const ref = doc(firestore, 'attendance', forceModal.date, 'records', forceModal.id);
      await updateDoc(ref, {
        checkOutTime:   now,
        checkOutTimeMs: now.getTime(),
        totalHours:     totalHrs,
        workStatus:     'offline',
        correctedAt:    serverTimestamp(),
        correctedBy:    adminProfile?.id,
        correctionReason: `[FORCE CHECKOUT] ${forceReason}`,
      });

      toast.success('Employee forced to checkout.');
      setForceModal(null);
      setForceReason('');
      AttendanceService.getEmployeeHistory(employee.id, 90).then(setRecords).catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setForcing(false);
    }
  };

  const handleVerify = async (action) => {
    if (!verifyModal) return;
    if (action === 'reject') {
      // Switch to correction mode
      setCorrectModal(verifyModal);
      setVerifyModal(null);
      return;
    }
    setVerifying(true);
    try {
      const ref = doc(firestore, 'attendance', verifyModal.date, 'records', verifyModal.id);
      await updateDoc(ref, {
        missedCheckoutStatus: 'approved',
        adminRemark:          adminRemark || null,
        verifiedAt:           serverTimestamp(),
        verifiedBy:           adminProfile?.id,
      });
      toast.success('Checkout time approved.');
      setVerifyModal(null);
      setAdminRemark('');
      // Refresh records
      AttendanceService.getEmployeeHistory(employee.id, 90).then(setRecords).catch(() => {});
    } catch (err) {
      console.error(err);
      toast.error(getSafeErrorMessage(err));
    } finally {
      setVerifying(false);
    }
  };

  const initials = (empProfile?.name || '?').split(' ').map((w) => w[0]).join('').toUpperCase().slice(0, 2);
  const bgColor  = avatarColor(empProfile?.name || '');

  return (
    <div className="page" style={{ background: 'var(--primary)' }}>
      {/* Header */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button onClick={onBack} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 0 }}>←</button>
            <div style={{ fontSize: 17, fontWeight: 700 }}>Employee Details</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button
              onClick={() => setEditOpen(true)}
              style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 8, color: '#fff', padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              Edit
            </button>
            <button
              onClick={() => { if(window.confirm('Delete this employee and all their history?')) AttendanceService.deleteEmployee(employee.id).then(onBack); }}
              style={{ background: 'rgba(217,67,79,0.3)', border: 'none', borderRadius: 8, color: '#fff', padding: '6px 12px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              Delete
            </button>
          </div>
        </div>
        {/* Employee profile card */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: bgColor, border: '3px solid rgba(255,255,255,.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 24, fontWeight: 800, color: '#fff', flexShrink: 0, boxShadow: '0 4px 15px rgba(0,0,0,0.1)' }}>
            {initials}
          </div>
          <div>
            <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: -0.5 }}>{empProfile?.name}</div>
            <div style={{ fontSize: 13, opacity: 0.9, fontWeight: 600 }}>{empProfile?.jobTitle || 'Team Member'}</div>
            <div style={{ fontSize: 12, opacity: 0.7 }}>{empProfile?.department || 'Unassigned'}</div>
          </div>
        </div>
      </div>

      <div className="page-scroll" style={{ 
        background: '#fff', 
        borderTopLeftRadius: 40, 
        borderTopRightRadius: 40,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.1)',
        paddingTop: 8
      }}>
        {/* Stats */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 8, padding: '14px 16px 0' }}>
          <MiniStat value={stats.present} label="Present" color="#059669" />
          <MiniStat value={stats.late}    label="Late"    color="#D97706" />
          <MiniStat value={stats.onLeave} label="Leave"   color="#2563EB" />
          <MiniStat value={`${stats.rate}%`} label="Rate" color={stats.rate >= 80 ? '#059669' : '#D97706'} />
        </div>

        {/* Contact info */}
        {(employee?.phone || employee?.email) && (
          <div className="card" style={{ margin: '14px 16px 0', padding: 16, display: 'flex', flexWrap: 'wrap', gap: 12 }}>
            {employee?.email && <InfoPair label="Email"  value={employee.email} />}
            {employee?.phone && <InfoPair label="Phone"  value={employee.phone} />}
            {employee?.department && <InfoPair label="Dept"  value={employee.department} />}
          </div>
        )}

        {/* Records */}
        <div style={{ padding: '14px 16px 0' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 32 }}><span className="spinner spinner-dark" /></div>
          ) : records.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              <div style={{ fontSize: 36, marginBottom: 8 }}>📅</div>
              No attendance records found.
            </div>
          ) : (
            records.map((rec) => (
              <DayCard
                key={rec.id}
                record={rec}
                expanded={expandedId === rec.id}
                onToggle={() => setExpandedId(expandedId === rec.id ? null : rec.id)}
                onVerify={() => { setVerifyModal(rec); setAdminRemark(''); }}
                onCorrect={() => {
                  setCorrectModal(rec);
                  setCorrectReason('');
                  const d = rec.checkOutTimeMs ? new Date(rec.checkOutTimeMs) : new Date();
                  let h = d.getHours();
                  const m = d.getMinutes();
                  const ampm = h >= 12 ? 'PM' : 'AM';
                  h = h % 12 || 12;
                  setCorrectHour(String(h).padStart(2, '0'));
                  setCorrectMin(String(m).padStart(2, '0'));
                  setCorrectAmPm(ampm);
                }}
              />
            ))
          )}
        </div>
      </div>

      {/* Correct Attendance Modal */}
      {correctModal && (
        <div className="modal-overlay modal-center" onClick={() => !correcting && setCorrectModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>Correct Attendance</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
              Set checkout time for {format(parseISO(correctModal.date), 'MMM d, yyyy')}
            </p>

            <div style={{ display: 'flex', gap: 8, marginBottom: 20 }}>
              <div style={{ flex: 1 }}>
                <label className="input-label">Hour</label>
                <select className="input" value={correctHour} onChange={(e) => setCorrectHour(e.target.value)}>
                  {Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, '0')).map(h => <option key={h} value={h}>{h}</option>)}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label className="input-label">Min</label>
                <select className="input" value={correctMin} onChange={(e) => setCorrectMin(e.target.value)}>
                  {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </div>
              <div style={{ flex: 1 }}>
                <label className="input-label">AM/PM</label>
                <select className="input" value={correctAmPm} onChange={(e) => setCorrectAmPm(e.target.value)}>
                  <option value="AM">AM</option>
                  <option value="PM">PM</option>
                </select>
              </div>
            </div>

            <div className="input-group">
              <label className="input-label">Reason for Correction *</label>
              <textarea
                className="input"
                value={correctReason}
                onChange={(e) => setCorrectReason(e.target.value)}
                placeholder="e.g. Verified via CCTV, forgot to checkout"
                rows={3}
                style={{ resize: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={() => setCorrectModal(null)}
                disabled={correcting}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1 }}
                onClick={handleCorrect}
                disabled={correcting || !correctReason.trim()}>
                {correcting ? <span className="spinner" /> : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Force Checkout Modal */}
      {forceModal && (
        <div className="modal-overlay modal-center" onClick={() => !forcing && setForceModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>Force Checkout</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
              End active session for {format(parseISO(forceModal.date), 'dd-MM-yyyy')}
            </p>

            <div className="input-group">
              <label className="input-label">Reason for Forced Checkout *</label>
              <textarea
                className="input"
                value={forceReason}
                onChange={(e) => setForceReason(e.target.value)}
                placeholder="e.g. Employee forgot to checkout, closing office"
                rows={3}
                style={{ resize: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button
                className="btn btn-ghost"
                style={{ flex: 1 }}
                onClick={() => setForceModal(null)}
                disabled={forcing}>
                Cancel
              </button>
              <button
                className="btn btn-primary"
                style={{ flex: 1, backgroundColor: 'var(--error)', border: 'none' }}
                onClick={handleForceCheckout}
                disabled={forcing || !forceReason.trim()}>
                {forcing ? <span className="spinner" /> : 'Force Checkout Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Verify Modal */}
      {verifyModal && (
        <div className="modal-overlay modal-center" onClick={() => !verifying && setVerifyModal(null)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 8 }}>Verify Missed Checkout</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>
              Employee: <strong>{employee?.name}</strong>
            </p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Claimed checkout: <strong>
                {verifyModal.claimedCheckoutTime
                  ? format(new Date(verifyModal.claimedCheckoutTime), 'hh:mm a')
                  : '—'}
              </strong>
              {verifyModal.missedCheckoutReason && (
                <span> · Reason: <em>{verifyModal.missedCheckoutReason}</em></span>
              )}
            </p>
            <div className="input-group">
              <label className="input-label">Admin Remark (optional)</label>
              <textarea
                className="input"
                value={adminRemark}
                onChange={(e) => setAdminRemark(e.target.value)}
                placeholder="Add a note..."
                rows={3}
                style={{ resize: 'none' }}
              />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button
                onClick={() => handleVerify('reject')}
                disabled={verifying}
                style={{ flex: 1, padding: '11px 0', background: 'var(--error-light)', color: 'var(--error)', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>
                Correct Time
              </button>
              <button
                onClick={() => handleVerify('approve')}
                disabled={verifying}
                style={{ flex: 1, padding: '11px 0', background: 'var(--success)', color: '#fff', border: 'none', borderRadius: 10, fontWeight: 700, cursor: 'pointer' }}>
                {verifying ? <span className="spinner" /> : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* Edit Profile Modal */}
      {editOpen && (
        <div className="modal-overlay modal-center" onClick={() => !savingProfile && setEditOpen(false)}>
          <div className="modal-sheet" onClick={(e) => e.stopPropagation()} style={{ padding: 24, maxWidth: 440, maxHeight: '85vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
              <h3 style={{ fontSize: 18, fontWeight: 800, margin: 0 }}>Edit Employee Profile</h3>
              <button onClick={() => setEditOpen(false)} style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: 'var(--text-muted)' }}>✕</button>
            </div>

            <form onSubmit={handleSaveProfile}>
              <div className="input-group">
                <label className="input-label">Full Name *</label>
                <input className="input" type="text" value={editName} onChange={(e) => setEditName(e.target.value)} required />
              </div>

              <div className="input-group">
                <label className="input-label">Job Title</label>
                <input className="input" type="text" value={editJobTitle} onChange={(e) => setEditJobTitle(e.target.value)} placeholder="e.g. Software Engineer" />
              </div>

              <div className="input-group">
                <label className="input-label">Department</label>
                <input className="input" type="text" value={editDept} onChange={(e) => setEditDept(e.target.value)} placeholder="e.g. Engineering" />
              </div>

              <div className="input-group">
                <label className="input-label">Phone Number</label>
                <input className="input" type="tel" value={editPhone} onChange={(e) => setEditPhone(e.target.value)} placeholder="+1 234 567 890" />
              </div>

              <div className="input-group">
                <label className="input-label">Hikvision Enrollment ID</label>
                <input className="input" type="text" value={editHikId} onChange={(e) => setEditHikId(e.target.value)} placeholder="e.g. 104" />
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 24 }}>
                <button type="button" className="btn btn-outline" onClick={() => setEditOpen(false)} style={{ flex: 1 }} disabled={savingProfile}>Cancel</button>
                <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={savingProfile}>
                  {savingProfile ? <span className="spinner" /> : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function DayCard({ record, expanded, onToggle, onVerify, onCorrect }) {
  const checkIn  = record.checkInTimeMs  ? new Date(record.checkInTimeMs)  : (record.checkInTime?.toDate  ? record.checkInTime.toDate()  : record.checkInTime  ? new Date(record.checkInTime)  : null);
  const checkOut = record.checkOutTimeMs ? new Date(record.checkOutTimeMs) : (record.checkOutTime?.toDate ? record.checkOutTime.toDate() : record.checkOutTime ? new Date(record.checkOutTime) : null);

  let dateLabel = record.date;
  try { dateLabel = format(parseISO(record.date), 'dd-MM-yyyy'); } catch {}

  const { workMins, breakMins } = computeWorkBreak(record);
  const timeline = buildTimeline(record);
  const hasMissed = record.missedCheckoutStatus === 'pending_admin' || record.missedCheckoutStatus === 'pending';

  return (
    <div className="card" style={{ marginBottom: 10, overflow: 'hidden' }}>
      <div onClick={onToggle} style={{ padding: '14px 16px', cursor: 'pointer', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
            <span style={{ fontWeight: 700, fontSize: 14 }}>{dateLabel}</span>
            <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: statusBg(record.status), color: statusColor(record.status) }}>
              {statusLabel(record.status)}
            </span>
            {hasMissed && (
              <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 99, background: '#FFFBEB', color: '#D97706' }}>
                ⚠️ Missed
              </span>
            )}
          </div>
          <div style={{ display: 'flex', gap: 16, fontSize: 13, color: 'var(--text-secondary)' }}>
            <span>In: {checkIn ? format(checkIn, 'hh:mm a') : '—'}</span>
            <span>Out: {checkOut ? format(checkOut, 'hh:mm a') : '—'}</span>
          </div>
          {checkOut && (workMins > 0 || breakMins > 0) && (
            <div style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 4 }}>
              Worked: {fmtMins(workMins)}{breakMins > 0 ? ` · Break: ${fmtMins(breakMins)}` : ''}
            </div>
          )}
        </div>
        <span style={{ fontSize: 16, color: 'var(--text-muted)', marginLeft: 8, marginTop: 2 }}>{expanded ? '▲' : '▼'}</span>
      </div>

      {expanded && (
        <div style={{ borderTop: '1px solid var(--border)', padding: '14px 16px' }}>
          {/* Timeline */}
          {timeline.map((ev, idx) => (
            <div key={ev.key} style={{ display: 'flex', gap: 12, marginBottom: idx < timeline.length - 1 ? 0 : 0 }}>
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <div style={{ width: 12, height: 12, borderRadius: '50%', background: ev.filled ? ev.color : 'transparent', border: `2px solid ${ev.color}`, marginTop: 3, flexShrink: 0 }} />
                {idx < timeline.length - 1 && <div style={{ width: 2, flex: 1, background: 'var(--border)', minHeight: 20 }} />}
              </div>
              <div style={{ paddingBottom: 12 }}>
                {ev.time && <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{ev.time}</div>}
                <div style={{ fontSize: 13, fontWeight: 600, color: ev.color }}>{ev.label}</div>
              </div>
            </div>
          ))}

          {/* Actions */}
          <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
            <button onClick={(e) => { e.stopPropagation(); onCorrect(); }}
              style={{ flex: 1, padding: '8px 0', background: 'var(--bg)', border: '1.5px solid var(--border)', borderRadius: 8, fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', cursor: 'pointer' }}>
              ✎ Correct Attendance
            </button>
            {hasMissed && (
              <button onClick={(e) => { e.stopPropagation(); onVerify(); }}
                style={{ flex: 1.5, padding: '8px 0', background: '#FFFBEB', color: '#D97706', border: '1.5px solid #FDE68A', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                ⚠️ Verify Missed Checkout
              </button>
            )}
            {!checkOut && record.workStatus !== 'offline' && (
              <button onClick={(e) => { e.stopPropagation(); setForceModal(record); setForceReason(''); }}
                style={{ flex: 1, padding: '8px 0', background: '#FEF2F2', color: '#DC2626', border: '1.5px solid #FCA5A5', borderRadius: 8, fontWeight: 700, fontSize: 12, cursor: 'pointer' }}>
                🛑 Force Checkout
              </button>
            )}
          </div>

          {record.correctionReason && (
            <div style={{ marginTop: 10, padding: '8px 12px', background: 'var(--info-light)', borderRadius: 8, fontSize: 12, color: 'var(--info)', fontWeight: 600 }}>
              💡 Corrected: "{record.correctionReason}"
            </div>
          )}
          {record.missedCheckoutStatus === 'approved' && (
            <div style={{ marginTop: 10, padding: '8px 12px', background: '#ECFDF5', borderRadius: 8, fontSize: 12, color: '#059669', fontWeight: 600 }}>
              ✅ Verified by admin{record.adminRemark ? ` · "${record.adminRemark}"` : ''}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function MiniStat({ value, label, color }) {
  return (
    <div className="card" style={{ padding: '10px 8px', textAlign: 'center' }}>
      <div style={{ fontSize: 18, fontWeight: 800, color }}>{value}</div>
      <div style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>{label}</div>
    </div>
  );
}

function InfoPair({ label, value }) {
  return (
    <div style={{ minWidth: 0 }}>
      <div style={{ fontSize: 11, color: 'var(--text-muted)', fontWeight: 600 }}>{label}</div>
      <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text)', wordBreak: 'break-all' }}>{value}</div>
    </div>
  );
}
