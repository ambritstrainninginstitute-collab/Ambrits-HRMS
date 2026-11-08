import React, { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import { doc, updateDoc, arrayUnion } from 'firebase/firestore';
import { firestore } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { getTodayKey, fmtMins } from '../../services/AttendanceService';
import settingsService from '../../services/SettingsService';
import { subscribeWebPunch } from '../../services/emergencyWebPunch';
import LeaveService from '../../services/LeaveService';
import EmployeeHeader from '../../components/EmployeeHeader';
import { COLLECTIONS, WORK_STATUS } from '../../config/constants';
import { toast } from '../../components/Toast';
import './EmployeeDashboard.css';

export default function EmployeeDashboard() {
  const { profile } = useAuth();
  const [record, setRecord] = useState(null);
  const [loading, setLoading] = useState(true);
  const [now, setNow] = useState(new Date());

  const [breakType, setBreakType] = useState('Lunch');
  const [breakLoading, setBreakLoading] = useState(false);
  const [webPunchOn, setWebPunchOn] = useState(false);
  const [webPunching, setWebPunching] = useState(false);

  // HR's Emergency Web Mode (biometric machine down): shows the check-in button below, live.
  useEffect(() => subscribeWebPunch(setWebPunchOn), []);

  useEffect(() => {
    const tick = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(tick);
  }, []);

  useEffect(() => {
    if (!profile?.id) { setLoading(false); return; }
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 300);
    const unsub = AttendanceService.subscribeToTodayRecord(profile, (rec) => {
      clearTimeout(timer);
      setRecord(rec);
      setLoading(false);
    });
    return () => { clearTimeout(timer); unsub(); };
  }, [profile]);

  const checkedIn = !!record?.checkInTime || !!record?.checkInTimeMs;
  const checkedOut = !!record?.checkOutTime || !!record?.checkOutTimeMs;
  const currentStatus = record?.workStatus || WORK_STATUS.OFFLINE;
  const isOnBreak = currentStatus === WORK_STATUS.ON_BREAK || currentStatus === 'break';
  const isClientVisit = currentStatus === WORK_STATUS.CLIENT_VISIT || currentStatus === 'client_visit';

  const liveDurations = useMemo(() => {
    if (!checkedIn) return { elapsed: '--', breakMins: 0, netWork: '--' };
    const parseTs = (ms, ts) => {
      if (ms) return ms;
      if (!ts) return null;
      if (ts?.toDate) return ts.toDate().getTime();
      const parsed = new Date(ts).getTime();
      return isNaN(parsed) ? null : parsed;
    };
    const inMs = parseTs(record.checkInTimeMs, record.checkInTime);
    if (!inMs) return { elapsed: '--', breakMins: 0, netWork: '--' };
    const outMs = checkedOut ? (parseTs(record.checkOutTimeMs, record.checkOutTime) || now.getTime()) : now.getTime();
    const elapsedMins = Math.max(0, Math.floor((outMs - inMs) / 60000));
    let breakMins = 0;
    const history = record.statusHistory ?? [];
    if (history.length > 0) {
      const sorted = [...history].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
      for (let i = 0; i < sorted.length; i++) {
        if (sorted[i].status === 'on_break') {
          const start = new Date(sorted[i].timestamp);
          const end = sorted[i + 1] ? new Date(sorted[i + 1].timestamp) : (checkedOut ? new Date(outMs) : now);
          const diff = Math.floor((end - start) / 60000);
          if (diff > 0) breakMins += diff;
        }
      }
    } else if (record.breaks && Array.isArray(record.breaks)) {
      record.breaks.forEach(b => {
        if (!b.startTime) return;
        const start = new Date(b.startTime);
        if (isNaN(start.getTime())) return;
        const end = b.endTime ? new Date(b.endTime) : now;
        if (isNaN(end.getTime())) return;
        const diff = Math.floor((end - start) / 60000);
        if (diff > 0) breakMins += diff;
      });
    }
    const netMins = Math.max(0, elapsedMins - breakMins);
    return { elapsed: fmtMins(elapsedMins), breakMins, breakStr: fmtMins(breakMins), netWork: fmtMins(netMins) };
  }, [record, checkedIn, checkedOut, now]);

  const coverageInfo = useMemo(() => {
    return settingsService.calculateCoveredEndTime(
      record?.checkInTime,
      profile,
      new Date()
    );
  }, [record?.checkInTime, profile]);

  const [statusLoading, setStatusLoading] = useState(false);

  const handleStatusChange = async (newStatus) => {
    if (!record?.id || statusLoading) return;
    setStatusLoading(true);
    // Optimistic status update
    setRecord(prev => prev ? { ...prev, workStatus: newStatus } : null);
    try {
      const dateKey = record.date || getTodayKey();
      const docRef = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', record.id);
      await updateDoc(docRef, {
        workStatus: newStatus,
        statusHistory: arrayUnion({ status: newStatus, timestamp: new Date().toISOString() })
      });
      toast.success(`Status: ${newStatus}`);
    } catch (err) {
      console.error(err);
      toast.error('Failed to update status');
    } finally { setStatusLoading(false); }
  };

  const handleManualCheckout = async () => {
    if (!record?.id || statusLoading) return;

    if (coverageInfo.requiresCoverage) {
      const nowDate = new Date();
      const currentMins = nowDate.getHours() * 60 + nowDate.getMinutes();
      const reqEndMins = coverageInfo.requiredEndHour * 60 + coverageInfo.requiredEndMinute;

      if (currentMins < reqEndMins) {
        const remainingMins = reqEndMins - currentMins;
        const hours = Math.floor(remainingMins / 60);
        const mins = remainingMins % 60;
        const remainStr = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

        const proceed = window.confirm(
          `Late Time Coverage Alert:\nYou checked in ${coverageInfo.lateMinutes} minutes late today.\n\nYour required shift end time is ${coverageInfo.requiredEndFormatted} to complete required work hours (${remainStr} remaining).\n\nDo you still want to check out early?`
        );
        if (!proceed) return;
      }
    } else {
      if (!window.confirm('Check out now?')) return;
    }

    setStatusLoading(true);
    // Optimistic UI state update (0ms latency!)
    const nowTs = new Date();
    setRecord(prev => prev ? { ...prev, checkOutTime: nowTs.toISOString(), checkOutTimeMs: nowTs.getTime(), workStatus: 'offline' } : null);

    try {
      const dateKey = record.date || getTodayKey();
      const docRef = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', record.id);
      await updateDoc(docRef, {
        checkOutTime: nowTs,
        checkOutTimeMs: nowTs.getTime(),
        workStatus: 'offline',
        statusHistory: arrayUnion({ status: 'offline', timestamp: nowTs.toISOString() })
      });
      toast.success('Checked out successfully!');
    } catch (err) {
      console.error(err);
      toast.error('Failed to check out');
    } finally { setStatusLoading(false); }
  };

  const handleStartBreak = async () => {
    if (!record?.id) return;
    setBreakLoading(true);
    try {
      const dateKey = record.date || getTodayKey();
      const docRef = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', record.id);
      await updateDoc(docRef, {
        breaks: arrayUnion({ type: breakType, startTime: new Date().toISOString(), endTime: null }),
        workStatus: WORK_STATUS.ON_BREAK,
        statusHistory: arrayUnion({ status: WORK_STATUS.ON_BREAK, timestamp: new Date().toISOString() })
      });
      toast.success('Break started');
    } catch (err) {
      console.error(err); toast.error('Failed to start break');
    } finally { setBreakLoading(false); }
  };

  const handleEndBreak = async () => {
    if (!record?.id) return;
    setBreakLoading(true);
    try {
      const dateKey = record.date || getTodayKey();
      const docRef = doc(firestore, COLLECTIONS.ATTENDANCE, dateKey, 'records', record.id);
      const existingBreaks = record.breaks || [];
      const updatedBreaks = [...existingBreaks];
      if (updatedBreaks.length > 0 && !updatedBreaks[updatedBreaks.length - 1].endTime) {
        updatedBreaks[updatedBreaks.length - 1].endTime = new Date().toISOString();
      }
      await updateDoc(docRef, {
        breaks: updatedBreaks,
        workStatus: WORK_STATUS.WORKING,
        statusHistory: arrayUnion({ status: WORK_STATUS.WORKING, timestamp: new Date().toISOString() })
      });
      toast.success('Break ended');
    } catch (err) {
      console.error(err); toast.error('Failed to end break');
    } finally { setBreakLoading(false); }
  };

  const format12Hour = (val) => {
    if (!val) return '—';
    const d = new Date(val);
    return isNaN(d.getTime()) ? '—' : format(d, 'hh:mm a');
  };

  // Leave Modal State
  const [showLeaveModal, setShowLeaveModal] = useState(false);
  const [leaveType, setLeaveType] = useState('casual');
  const [leaveDurationType, setLeaveDurationType] = useState('full_day');
  const [halfDayPeriod, setHalfDayPeriod] = useState('AM');
  const [leaveStartDate, setLeaveStartDate] = useState(getTodayKey());
  const [leaveEndDate, setLeaveEndDate] = useState(getTodayKey());
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveSubmitting, setLeaveSubmitting] = useState(false);

  const handleRequestLeave = async () => {
    if (!profile?.id || leaveSubmitting) return;
    if (!leaveReason.trim()) { toast.error('Please provide a reason.'); return; }
    setLeaveSubmitting(true);
    try {
      await LeaveService.submitRequest(profile.id, profile.name || 'Employee', {
        leaveType,
        startDate: leaveStartDate,
        endDate: leaveDurationType === 'multi_day' ? leaveEndDate : leaveStartDate,
        halfDay: leaveDurationType === 'half_day',
        halfDayPeriod: leaveDurationType === 'half_day' ? halfDayPeriod : null,
        reason: leaveReason.trim(),
        totalDays: leaveDurationType === 'half_day' ? 0.5 : 1,
      });
      toast.success('Leave request submitted!');
      setShowLeaveModal(false); setLeaveReason('');
    } catch (err) {
      console.error(err); toast.error(err.message || 'Failed to submit leave');
    } finally { setLeaveSubmitting(false); }
  };

  // Missed checkout state
  const [missedRecords, setMissedRecords] = useState([]);
  const [missedIdx, setMissedIdx] = useState(0);
  const [missedReason, setMissedReason] = useState('');
  const [missedHour, setMissedHour] = useState('06');
  const [missedMin, setMissedMin] = useState('00');
  const [missedAmPm, setMissedAmPm] = useState('PM');
  const [submittingMissed, setSubmittingMissed] = useState(false);

  useEffect(() => {
    if (!profile?.id) return;
    AttendanceService.getMissedCheckouts(profile.id).then(recs => {
      if (recs?.length > 0) setMissedRecords(recs);
    }).catch(console.error);
  }, [profile?.id]);

  const handleSubmitMissedCheckout = async () => {
    const rec = missedRecords[missedIdx];
    if (!rec || !missedReason.trim()) { toast.error('Enter a reason.'); return; }
    if (!profile?.id) return;
    setSubmittingMissed(true);
    try {
      const hr = parseInt(missedHour, 10);
      const min = parseInt(missedMin, 10);
      const h24 = missedAmPm === 'PM' ? (hr === 12 ? 12 : hr + 12) : (hr === 12 ? 0 : hr);
      const claimedStr = `${rec.date}T${String(h24).padStart(2,'0')}:${String(min).padStart(2,'0')}:00`;
      await AttendanceService.submitMissedCheckout(rec.date, rec.id, {
        claimedCheckoutTime: new Date(claimedStr).toISOString(),
        missedCheckoutReason: missedReason.trim(),
        missedCheckoutStatus: 'pending_admin',
        userId: profile.id,
        userName: profile.name,
      });
      toast.success('Submitted for admin review!');
      setMissedRecords(prev => prev.filter((_, i) => i !== missedIdx));
      setMissedIdx(0); setMissedReason('');
    } catch (err) {
      console.error(err); toast.error('Failed to submit.');
    } finally { setSubmittingMissed(false); }
  };

  if (loading) return <div className="emp-loading-screen">Loading dashboard...</div>;

  const currentMissed = missedRecords[missedIdx];
  const hikvisionId = profile?.hikvisionId || profile?.enrollmentId || null;

  // Status card styling
  const statusConfig = checkedOut
    ? { icon: '✓', title: 'Work Day Complete', badge: 'COMPLETED', iconBg: '#DCFCE7', iconColor: '#15803D', badgeBg: '#DCFCE7', badgeColor: '#15803D' }
    : checkedIn
      ? { icon: '⏱', title: 'Checked In', badge: record?.status === 'late' ? 'LATE' : 'ON TIME', iconBg: '#DBEAFE', iconColor: '#1D4ED8', badgeBg: record?.status === 'late' ? '#FEF3C7' : '#DCFCE7', badgeColor: record?.status === 'late' ? '#D97706' : '#15803D' }
      : { icon: '○', title: 'Not Checked In', badge: 'NOT CHECKED IN', iconBg: '#F1F5F9', iconColor: '#64748B', badgeBg: '#F1F5F9', badgeColor: '#64748B' };

  // Work status chips matching Android: colored dots
  const statusChips = [
    { key: 'working', label: 'Working', color: '#22C55E', status: WORK_STATUS.WORKING, active: currentStatus === WORK_STATUS.WORKING || currentStatus === 'working' },
    { key: 'break', label: 'On Break', color: '#EAB308', status: WORK_STATUS.ON_BREAK, active: isOnBreak },
    { key: 'client', label: 'Client Visit', color: '#EF4444', status: WORK_STATUS.CLIENT_VISIT, active: isClientVisit },
    { key: 'leave', label: 'On Leave', color: '#3B82F6', status: null, active: false, isLeave: true },
  ];

  return (
    <div className="android-emp-dashboard">
      <EmployeeHeader />

      <div className="android-emp-content">
        {/* Missed Checkout Resolution */}
        {currentMissed && (
          <div className="missed-checkout-card missed-checkout-section" data-testid="missed-checkout-card">
            <div className="missed-header"><span>⚠️</span> Missed Checkout ({currentMissed.date})</div>
            <p className="missed-desc">You didn't check out on {currentMissed.date}. State your departure time for admin review.</p>
            <div className="missed-time-row">
              <select data-testid="missed-hour-select" value={missedHour} onChange={e => setMissedHour(e.target.value)}>
                {Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(h => <option key={h} value={h}>{h}</option>)}
              </select>
              <select data-testid="missed-min-select" value={missedMin} onChange={e => setMissedMin(e.target.value)}>
                {Array.from({length:60},(_,i)=>String(i).padStart(2,'0')).map(m => <option key={m} value={m}>{m}</option>)}
              </select>
              <div className="ampm-toggle am-pm-toggle" data-testid="ampm-toggle">
                {['AM','PM'].map(a => (
                  <button key={a} data-testid={`missed-ampm-${a}`} className={missedAmPm === a ? 'active' : ''} onClick={() => setMissedAmPm(a)}>{a}</button>
                ))}
              </div>
            </div>
            <textarea data-testid="missed-reason-input" value={missedReason} onChange={e => setMissedReason(e.target.value)} placeholder="Reason for missing checkout..." rows={2} />
            <button className="btn-submit-missed" data-testid="submit-missed-btn" onClick={handleSubmitMissedCheckout} disabled={submittingMissed || !missedReason.trim()}>
              {submittingMissed ? 'Submitting...' : 'Submit to Admin for Review'}
            </button>
          </div>
        )}

        {/* 1. Attendance Status Card — Android Style */}
        <div className="android-status-card status-card" data-testid="status-card">
          <div className="status-card-top">
            <div className="status-icon-circle" style={{ background: statusConfig.iconBg, color: statusConfig.iconColor }}>
              {statusConfig.icon}
            </div>
            <div className="status-text-wrap">
              <div className="status-main-title">{statusConfig.title}</div>
              <div className="status-pill" data-testid="status-pill" style={{ background: statusConfig.badgeBg, color: statusConfig.badgeColor }}>
                {statusConfig.badge}
              </div>
            </div>
            {record?.overtime && (
              <div className="overtime-badge" data-testid="overtime-badge">OVERTIME</div>
            )}
          </div>

          {checkedIn ? (
            <div className="status-details-grid">
              <div className="detail-item">
                <span className="detail-label">Check-in</span>
                <span className="detail-val green" data-testid="checkin-time">{format12Hour(record.checkInTimeMs || record.checkInTime)}</span>
              </div>
              {checkedOut && (
                <div className="detail-item">
                  <span className="detail-label">Check-out</span>
                  <span className="detail-val blue" data-testid="checkout-time">{format12Hour(record.checkOutTimeMs || record.checkOutTime)}</span>
                </div>
              )}
              <div className="detail-item">
                <span className="detail-label">{checkedOut ? 'Total' : 'On-site'}</span>
                <span className="detail-val elapsed-time" data-testid="elapsed-time">{liveDurations.elapsed}</span>
              </div>
              <div className="detail-item">
                <span className="detail-label">Net Work</span>
                <span className="detail-val green" data-testid="net-work-time">{liveDurations.netWork}</span>
              </div>
              {coverageInfo.requiresCoverage && !checkedOut && (
                <div className="detail-item" style={{ gridColumn: '1 / -1', background: '#FEF3C7', padding: '6px 10px', borderRadius: 8 }}>
                  <span className="detail-label" style={{ color: '#D97706', fontWeight: 800 }}>⏳ Required End Time</span>
                  <span className="detail-val" style={{ color: '#B45309', fontWeight: 800 }}>
                    {coverageInfo.requiredEndFormatted} (Covers {coverageInfo.lateMinutes}m late check-in)
                  </span>
                </div>
              )}
            </div>
          ) : (
            <div className="status-hint-text">
              {webPunchOn
                ? 'The biometric machine is down today. Tap Check In below.'
                : 'Check in via Biometric device or use WFH Check In below.'}
            </div>
          )}
        </div>

        {/* 2. Work Status Chips — Android Colored Dots */}
        <div className="android-card" data-testid="work-status-card">
          <div className="card-header-label">WORK STATUS</div>
          <div className="android-status-chips" data-testid="status-chips-container">
            {statusChips.map(chip => (
              <button
                key={chip.key}
                data-testid={`chip-${chip.key}`}
                className={`android-dot-chip ${chip.active ? 'active' : ''}`}
                onClick={() => {
                  if (chip.isLeave) { setShowLeaveModal(true); return; }
                  if (chip.key === 'break' && !isOnBreak) { handleStartBreak(); return; }
                  if (chip.status) handleStatusChange(chip.status);
                }}
                disabled={!chip.isLeave && (!checkedIn || checkedOut)}
              >
                <span className="dot" style={{ background: chip.color }} />
                <span className="chip-label">{chip.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* 3. Break Panel */}
        {isOnBreak && (
          <div className="android-break-box status-indicator on-break" data-testid="break-box">
            <div className="break-title">☕ On Break ({liveDurations.breakStr})</div>
            <div className="break-types-row" data-testid="break-type-selector">
              {['Lunch', 'Tea', 'Personal'].map(t => (
                <button key={t} data-testid={`break-type-${t.toLowerCase()}`} className={`break-type-btn ${breakType === t ? 'active' : ''}`} onClick={() => setBreakType(t)}>{t}</button>
              ))}
            </div>
            <button className="btn-end-break" data-testid="end-break-btn" onClick={handleEndBreak} disabled={breakLoading}>End Break & Resume</button>
          </div>
        )}

        {/* 4. Hikvision Hardware Info & Actions */}
        <div className="android-card" data-testid="hardware-card">
          <div className="hik-box">
            <div className="hik-status-top">
              <span className="hik-badge">HIKVISION ENROLLED</span>
              <span className="hik-id">{hikvisionId ? `ID: #${hikvisionId}` : 'ID: Pending'}</span>
            </div>
            <div className="hik-desc">Biometric face recognition syncs with attendance automatically.</div>
          </div>

          {/* Emergency Web Mode: HR turned it on because the biometric machine is down */}
          {webPunchOn && !checkedIn && (
            <button className="btn-scan green" data-testid="emergency-checkin-btn" style={{ marginTop: 12 }} disabled={webPunching} onClick={async () => {
              setWebPunching(true);
              try {
                await AttendanceService.webPunchCheckIn(profile.id, profile.name || 'Employee', profile);
                toast.success('Checked in. HR can see this was a web check-in.');
              } catch (e) { toast.error(e?.message || 'Check-in failed. Try again.'); }
              finally { setWebPunching(false); }
            }}>{webPunching ? 'Checking in...' : '⬇ Check In (machine is down)'}</button>
          )}

          {/* WFH Check-In */}
          {profile?.allowWFH && !checkedIn && (
            <button className="btn-scan green" data-testid="wfh-checkin-btn" style={{ marginTop: 12 }} onClick={async () => {
              try {
                await AttendanceService.wfhCheckIn(profile.id, profile.name || 'Employee', profile);

                toast.success('WFH Check-In done!');
              } catch { toast.error('WFH Check-In failed.'); }
            }}>🏠 WFH Check In</button>
          )}

          {/* Manual Check-Out */}
          {checkedIn && !checkedOut && (
            <button className="btn-scan red" data-testid="checkout-btn" style={{ marginTop: 12 }} onClick={handleManualCheckout} disabled={statusLoading}>⬆ Check Out</button>
          )}
        </div>
      </div>

      {/* LEAVE REQUEST MODAL */}
      {showLeaveModal && (
        <div className="modal-overlay leave-modal" data-testid="leave-modal">
          <div className="modal-sheet">
            <div className="modal-header">
              <h3>Request Leave</h3>
              <button className="modal-close-btn" data-testid="leave-modal-close-btn" onClick={() => setShowLeaveModal(false)}>✕</button>
            </div>
            <div className="modal-body">
              <div className="form-label">DURATION</div>
              <div className="pill-row" data-testid="leave-duration-pills">
                {[{ key: 'full_day', label: 'Full Day' }, { key: 'half_day', label: 'Half Day' }, { key: 'multi_day', label: 'Multi Day' }].map(t => (
                  <button key={t.key} data-testid={`duration-${t.key}`} className={`pill-btn ${leaveDurationType === t.key ? 'active' : ''}`} onClick={() => setLeaveDurationType(t.key)}>{t.label}</button>
                ))}
              </div>
              {leaveDurationType === 'half_day' && (
                <>
                  <div className="form-label">HALF DAY PERIOD</div>
                  <div className="pill-row" data-testid="leave-halfday-pills">
                    {['AM', 'PM'].map(p => (
                      <button key={p} data-testid={`halfday-${p.toLowerCase()}`} className={`pill-btn ${halfDayPeriod === p ? 'active' : ''}`} onClick={() => setHalfDayPeriod(p)}>
                        {p === 'AM' ? 'Morning (AM)' : 'Afternoon (PM)'}
                      </button>
                    ))}
                  </div>
                </>
              )}
              <div className="form-label">LEAVE TYPE</div>
              <div className="pill-row" data-testid="leave-type-pills">
                {[{ key: 'casual', label: 'Casual' }, { key: 'sick', label: 'Sick' }, { key: 'earned', label: 'Earned' }].map(c => (
                  <button key={c.key} data-testid={`leave-type-${c.key}`} className={`pill-btn ${leaveType === c.key ? 'active' : ''}`} onClick={() => setLeaveType(c.key)}>{c.label}</button>
                ))}
              </div>
              <div className="date-row">
                <div className="date-col">
                  <div className="form-label">{leaveDurationType === 'multi_day' ? 'START DATE' : 'DATE'}</div>
                  <input type="date" data-testid="leave-start-date" value={leaveStartDate} onChange={e => setLeaveStartDate(e.target.value)} />
                </div>
                {leaveDurationType === 'multi_day' && (
                  <div className="date-col">
                    <div className="form-label">END DATE</div>
                    <input type="date" data-testid="leave-end-date" value={leaveEndDate} onChange={e => setLeaveEndDate(e.target.value)} />
                  </div>
                )}
              </div>
              <div className="form-label">REASON</div>
              <textarea data-testid="leave-reason-input" placeholder="Reason for leave..." rows={3} value={leaveReason} onChange={e => setLeaveReason(e.target.value)} />
              <div className="modal-actions">
                <button className="btn-cancel" data-testid="leave-modal-cancel-btn" onClick={() => setShowLeaveModal(false)}>Cancel</button>
                <button className="btn-submit" data-testid="leave-modal-submit-btn" onClick={handleRequestLeave} disabled={leaveSubmitting || !leaveReason.trim()}>
                  {leaveSubmitting ? 'Submitting...' : 'Submit Request'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
