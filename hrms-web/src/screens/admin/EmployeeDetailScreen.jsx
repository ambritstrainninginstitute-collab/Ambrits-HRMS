import React, { useState, useEffect, useMemo } from 'react';
import { format, parseISO, differenceInMinutes } from 'date-fns';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  doc, getDoc, updateDoc, serverTimestamp,
  collection, getDocs, query, where, onSnapshot,
} from 'firebase/firestore';
import { firestore, functions } from '../../config/firebase';
import { httpsCallable } from 'firebase/functions';
import { useAuth } from '../../context/AuthContext';
import AttendanceService, { computeWorkBreak, buildTimeline, fmtMins } from '../../services/AttendanceService';
import { toast } from '../../components/Toast';
import { getSafeErrorMessage, sanitizeInput } from '../../utils/errorHelpers';
import DayCard from '../../components/DayCard';
import AttendanceCalendar from '../../components/AttendanceCalendar';
import { exportAttendanceWorkbook } from '../../utils/attendanceExcelExport';

// ─── helpers ──────────────────────────────────────────────────────────────────

const AVATAR_COLORS = [
  '#2563EB', '#7C3AED', '#059669', '#D97706',
  '#DC2626', '#0284C7', '#DB2777', '#65A30D',
];
const avatarColor = (name = '') => AVATAR_COLORS[(name.charCodeAt(0) || 0) % AVATAR_COLORS.length];

function statusColor(s) { return { present: '#059669', late: '#D97706', absent: '#DC2626' }[s] ?? '#94A3B8'; }
function statusBg(s)    { return { present: '#ECFDF5', late: '#FFFBEB', absent: '#FEF2F2' }[s] ?? '#F1F5F9'; }
function statusLabel(s) { return s ? s.charAt(0).toUpperCase() + s.slice(1) : 'Unknown'; }

function getTs(v) {
  if (!v) return null;
  if (typeof v === 'number') return new Date(v);
  if (v?.toDate) return v.toDate();
  return new Date(v);
}

// ─── main component ───────────────────────────────────────────────────────────
export default function EmployeeDetailScreen({ employee: propsEmployee, onBack: propsOnBack }) {
  const { profile: adminProfile } = useAuth();
  const location  = useLocation();
  const navigate  = useNavigate();

  const employee  = propsEmployee || location.state?.employee;
  const onBack    = propsOnBack   || (() => navigate('/employees'));

  // Redirect safely back to /employees if opened directly without state or employee ID
  useEffect(() => {
    if (!employee && !propsEmployee) {
      navigate('/employees', { replace: true });
    }
  }, [employee, propsEmployee, navigate]);

  // ── state ──────────────────────────────────────────────────────────────────
  const [empProfile,     setEmpProfile]     = useState(employee);
  const [liveStatus,     setLiveStatus]     = useState('offline'); // 'working'|'on_break'|'offline'
  const [records,        setRecords]        = useState(() => {
    try {
      const stored = sessionStorage.getItem(`ambrits_emp_history_${employee?.id || employee?.employeeId}`);
      return stored ? JSON.parse(stored) : [];
    } catch { return []; }
  });
  const [loading,        setLoading]        = useState(() => {
    try {
      const stored = sessionStorage.getItem(`ambrits_emp_history_${employee?.id || employee?.employeeId}`);
      return stored && JSON.parse(stored).length > 0 ? false : true;
    } catch { return true; }
  });
  const [profileOpen,    setProfileOpen]    = useState(false);   // collapsible profile section
  const [expandedId,     setExpandedId]     = useState(null);
  const [globalSettings, setGlobalSettings] = useState({ startHour: 9, startMinute: 0, endHour: 18, endMinute: 0, lateGraceMinutes: 15 });
  const [breakdownModal, setBreakdownModal] = useState(null);

  const toDateSafe = (t) => {
    if (!t) return null;
    if (t?.toDate && typeof t.toDate === 'function') return t.toDate();
    if (t?.seconds !== undefined) return new Date(t.seconds * 1000);
    if (typeof t === 'number') return new Date(t);
    if (typeof t === 'string') {
      const d = new Date(t);
      return isNaN(d.getTime()) ? null : d;
    }
    return null;
  };

  const openBreakdownModal = (type) => {
    const listToFilter = dedupedRecords.length > 0 ? dedupedRecords : records;
    let filtered = [];
    let title = '';

    if (type === 'present') {
      title = 'Present Days Breakdown';
      filtered = listToFilter.filter(r => r?.status === 'present' || r?.status === 'late');
    } else if (type === 'late') {
      title = 'Late Arrivals Breakdown';
      filtered = listToFilter.filter(r => (r?.status || '').toLowerCase() === 'late');
    } else if (type === 'absent') {
      title = 'Absences Breakdown';
      filtered = listToFilter.filter(r => (r?.status || '').toLowerCase() === 'absent');
    } else if (type === 'leave') {
      title = 'Leaves Breakdown';
      filtered = listToFilter.filter(r => (r?.status || '').toLowerCase() === 'on_leave' || (r?.workStatus || '').toLowerCase() === 'on_leave');
    }

    const items = filtered.map(r => {
      let lateMins = 0;
      const checkInDate = toDateSafe(r.checkInTime);
      if (checkInDate) {
        const dayOfWeek = checkInDate.getDay();
        const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
        const dayName = DAY_NAMES[dayOfWeek];
        const sched = empProfile?.workSchedule || {};
        const weekly = sched.weeklySchedule || {};
        const dayConfig = weekly[dayName];

        let startHour = globalSettings.startHour ?? 9, startMinute = globalSettings.startMinute ?? 0;
        if (sched.useCustomSchedule && dayConfig && !dayConfig.isOff) {
          startHour = dayConfig.startHour ?? startHour;
          startMinute = dayConfig.startMinute ?? startMinute;
        } else if (sched.useCustomSchedule && sched.startHour !== undefined) {
          startHour = sched.startHour;
          startMinute = sched.startMinute ?? 0;
        }

        const shiftStartMins = startHour * 60 + startMinute;
        const checkInMins = checkInDate.getHours() * 60 + checkInDate.getMinutes();
        lateMins = Math.max(0, checkInMins - shiftStartMins);
      }

      return {
        dateKey: r.dateKey || r.date,
        checkInTime: r.checkInTime,
        checkOutTime: r.checkOutTime,
        status: r.status,
        totalHours: r.totalHours,
        grossHours: r.grossHours,
        lateMins
      };
    });

    setBreakdownModal({
      title,
      empName: empProfile?.name || 'Employee',
      type,
      items
    });
  };

  // edit profile
  const [editOpen,       setEditOpen]       = useState(false);
  const [editName,       setEditName]       = useState(employee?.name || '');
  const [editEmail,      setEditEmail]      = useState(employee?.email || '');
  const [editJobTitle,   setEditJobTitle]   = useState(employee?.jobTitle || '');
  const [editDept,       setEditDept]       = useState(employee?.department || '');
  const [editPhone,      setEditPhone]      = useState(employee?.phone || '');
  const [editHikId,      setEditHikId]      = useState(employee?.hikvisionId || '');
  const [departmentsList, setDepartmentsList] = useState([]);
  const [savingProfile,  setSavingProfile]  = useState(false);

  // correct / verify / force modals
  const [verifyModal,    setVerifyModal]    = useState(null);
  const [adminRemark,    setAdminRemark]    = useState('');
  const [verifying,      setVerifying]      = useState(false);
  const [correctModal,   setCorrectModal]   = useState(null);
  const [correctHour,    setCorrectHour]    = useState('06');
  const [correctMin,     setCorrectMin]     = useState('00');
  const [correctAmPm,    setCorrectAmPm]    = useState('PM');
  const [correctReason,  setCorrectReason]  = useState('');
  const [correcting,     setCorrecting]     = useState(false);
  const [forceModal,     setForceModal]     = useState(null);
  const [forceReason,    setForceReason]    = useState('');
  const [forcing,        setForcing]        = useState(false);

  // password reset
  const [resetPwOpen,    setResetPwOpen]    = useState(false);
  const [newPassword,    setNewPassword]    = useState('');
  const [resettingPw,    setResettingPw]    = useState(false);

  // ── effects ────────────────────────────────────────────────────────────────
  useEffect(() => { AttendanceService.getOfficeSettings().then(setGlobalSettings).catch(() => {}); }, []);

  // load departments list
  useEffect(() => {
    getDocs(collection(firestore, 'departments'))
      .then(snap => {
        const list = [];
        snap.forEach(doc => {
          if (doc.data().name) list.push(doc.data().name);
        });
        setDepartmentsList(list.sort((a, b) => a.localeCompare(b)));
      })
      .catch(console.error);
  }, []);

  // load 90 days history
  useEffect(() => {
    if (!employee) return;
    AttendanceService.getEmployeeHistory(employee, 90)
      .then(data => {
        setRecords(data || []);
        try { sessionStorage.setItem(`ambrits_emp_history_${employee?.id || employee?.employeeId}`, JSON.stringify(data || [])); } catch {}
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [employee?.id]);

  // refresh full profile from Firestore
  useEffect(() => {
    if (!employee?.id) return;
    getDoc(doc(firestore, 'users', employee.id)).then(snap => {
      if (snap.exists()) {
        const d = { id: snap.id, ...snap.data() };
        setEmpProfile(d);
        setEditName(d.name || '');
        setEditEmail(d.email || '');
        setEditJobTitle(d.jobTitle || '');
        setEditDept(d.department || '');
        setEditPhone(d.phone || '');
        setEditHikId(d.hikvisionId || '');
      }
    });
  }, [employee?.id]);

  // live workStatus listener for today
  useEffect(() => {
    if (!employee) return;
    const target = empProfile || employee;
    const unsub = AttendanceService.subscribeToTodayRecord(
      target,
      (rec) => {
        setLiveStatus(rec?.workStatus || 'offline');
      }
    );
    return () => { if (typeof unsub === 'function') unsub(); };
  }, [employee?.id, empProfile?.id]);

  // Deduplicate records by date
  const dedupedRecords = useMemo(() => {
    const map = new Map();
    (records || []).forEach(r => {
      if (r.date) {
        if (!map.has(r.date)) map.set(r.date, r);
      } else if (r.id) {
        if (!map.has(r.id)) map.set(r.id, r);
      }
    });
    return Array.from(map.values()).sort((a, b) => (b.date ?? '').localeCompare(a.date ?? ''));
  }, [records]);

  // ── computed stats: last 30 days ───────────────────────────────────────────
  const stats30 = useMemo(() => {
    const sorted30 = dedupedRecords.slice(0, 30);

    const presentDays   = sorted30.filter(r => r.status === 'present').length;
    const lateDays      = sorted30.filter(r => r.status === 'late').length;
    const leaveDays     = sorted30.filter(r => r.status === 'on_leave' || r.workStatus === 'on_leave').length;
    const absentDays    = sorted30.filter(r => r.status === 'absent').length;
    const attendedDays  = presentDays + lateDays;   // total days physically attended
    const totalWorkingDays = attendedDays + absentDays;
    
    // Attendance % = (attended days) / (attended + absent) * 100
    const attendancePct = totalWorkingDays > 0
      ? Math.round((attendedDays / totalWorkingDays) * 100)
      : 0;

    // avg late time: minutes after scheduled start time for each late record
    const lateRecs = sorted30.filter(r => r.status === 'late');
    let totalLateMin = 0;
    let countedLateRecs = 0;
    const DAY_NAMES = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    
    lateRecs.forEach(r => {
      const ci = getTs(r.checkInTimeMs ?? r.checkInTime);
      if (!ci) return;
      const dayName = DAY_NAMES[ci.getDay()];
      const empSched = empProfile?.workSchedule || {};
      const daySched = empSched.weeklySchedule?.[dayName];
      let sh = globalSettings.startHour, sm = globalSettings.startMinute;
      if (empSched.useCustomSchedule && daySched && !daySched.isOff) {
        sh = daySched.startHour ?? sh;
        sm = daySched.startMinute ?? sm;
      } else if (empSched.useCustomSchedule && empSched.startHour !== undefined) {
        sh = empSched.startHour;
        sm = empSched.startMinute ?? 0;
      }
      const shiftStart = new Date(ci);
      shiftStart.setHours(sh, sm, 0, 0);
      const diffMin = differenceInMinutes(ci, shiftStart);
      if (diffMin > 0) {
        totalLateMin += diffMin;
        countedLateRecs++;
      }
    });
    const avgLateMin = countedLateRecs > 0 ? Math.round(totalLateMin / countedLateRecs) : 0;

    return { presentDays: attendedDays, onTimeDays: presentDays, lateDays, leaveDays, absentDays, attendancePct, avgLateMin, lateCount: lateRecs.length, totalTracked: attendedDays + absentDays + leaveDays };
  }, [records, globalSettings, empProfile]);

  const [exporting, setExporting] = useState(false);

  const handleExportSingleEmployee = async () => {
    if (!dedupedRecords || dedupedRecords.length === 0) {
      toast.error('No attendance records to export.');
      return;
    }
    setExporting(true);
    try {
      const empData = empProfile || employee || {};
      const dates = dedupedRecords.map(r => r.date || r.dateKey).filter(Boolean).sort();
      const sDate = dates.length ? parseISO(dates[0]) : new Date();
      const eDate = dates.length ? parseISO(dates[dates.length - 1]) : new Date();

      const singleStat = {
        emp: empData,
        records: dedupedRecords,
        totalPresent: stats30.onTimeDays || 0,
        totalLate: stats30.lateDays || 0,
        totalAbsent: stats30.absentDays || 0,
        totalLeave: stats30.leaveDays || 0,
        attendanceRate: stats30.attendancePct || 0,
        totalMins: dedupedRecords.reduce((s, r) => s + (computeWorkBreak(r).workMins || 0), 0),
        workingDaysCount: stats30.totalTracked || dedupedRecords.length,
      };

      await exportAttendanceWorkbook({
        employeeStats: [singleStat],
        startDate: sDate,
        endDate: eDate,
        customTitle: `AMBRITS ATTENDANCE DOSSIER — ${(empData.name || 'EMPLOYEE').toUpperCase()}`,
      });
      toast.success(`Exported ${empData.name || 'Employee'}'s attendance dossier!`);
    } catch (err) {
      console.error(err);
      toast.error(err.message || 'Failed to export Excel file.');
    } finally {
      setExporting(false);
    }
  };

  // ── handlers ───────────────────────────────────────────────────────────────
  const handleSaveProfile = async e => {
    e.preventDefault();
    if (!editName.trim()) { toast.error('Name is required.'); return; }
    if (!editEmail.trim()) { toast.error('Email is required.'); return; }
    setSavingProfile(true);
    try {
      if (editHikId.trim()) {
        const snap = await getDocs(query(collection(firestore, 'users'), where('hikvisionId', '==', editHikId.trim())));
        const dup  = snap.docs.find(d => d.id !== employee.id);
        if (dup) { toast.error(`Hikvision ID "${editHikId}" already mapped to another employee.`); setSavingProfile(false); return; }
      }

      const newEmail = editEmail.trim().toLowerCase();
      const sanitizedName = sanitizeInput(editName);
      const sanitizedJob = sanitizeInput(editJobTitle);
      const sanitizedDept = sanitizeInput(editDept);
      const sanitizedPhone = sanitizeInput(editPhone);
      const sanitizedHikId = sanitizeInput(editHikId);

      // Invoke updateEmployeeProfile Cloud Function (syncs both Auth & Firestore)
      try {
        const updateProfileFn = httpsCallable(functions, 'updateEmployeeProfile');
        await updateProfileFn({
          targetUserId: employee.id,
          email: newEmail,
          name: sanitizedName,
          jobTitle: sanitizedJob || null,
          department: sanitizedDept || null,
          phone: sanitizedPhone || null,
          hikvisionId: sanitizedHikId || null,
        });
      } catch (fnErr) {
        console.warn('[EmployeeDetailScreen] updateEmployeeProfile fallback notice:', fnErr);
      }

      const updates = {
        name:        sanitizedName,
        email:       newEmail,
        jobTitle:    sanitizedJob || null,
        department:  sanitizedDept || null,
        phone:       sanitizedPhone || null,
        hikvisionId: sanitizedHikId || null,
      };
      await updateDoc(doc(firestore, 'users', employee.id), updates);
      setEmpProfile(prev => ({ ...prev, ...updates }));
      setEditOpen(false);
      toast.success(newEmail !== (empProfile?.email || employee?.email || '')
        ? 'Profile updated. Employee can now use "Forgot Password" with new email.'
        : 'Employee profile updated.');
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    } finally { setSavingProfile(false); }
  };

  const handleCorrect = async () => {
    if (!correctModal || !correctReason.trim()) { toast.error('Provide a reason.'); return; }
    setCorrecting(true);
    try {
      const hr  = parseInt(correctHour);
      const min = parseInt(correctMin);
      const h24 = correctAmPm === 'PM' ? (hr === 12 ? 12 : hr + 12) : (hr === 12 ? 0 : hr);
      const newOut = new Date(`${correctModal.date}T${String(h24).padStart(2,'0')}:${String(min).padStart(2,'0')}:00`);
      const ciMs   = correctModal.checkInTimeMs ?? getTs(correctModal.checkInTime)?.getTime() ?? 0;
      const totalHrs = parseFloat(((newOut.getTime() - ciMs) / 3600000).toFixed(2));
      await updateDoc(doc(firestore, 'attendance', correctModal.date, 'records', correctModal.id), {
        checkOutTime: newOut, checkOutTimeMs: newOut.getTime(), totalHours: totalHrs,
        workStatus: 'offline', correctedAt: serverTimestamp(),
        correctedBy: adminProfile?.id, correctionReason: correctReason,
        missedCheckoutStatus: 'corrected', isAutoCheckedOut: false,
      });
      toast.success('Attendance corrected.');
      setCorrectModal(null); setCorrectReason('');
      AttendanceService.getEmployeeHistory(empProfile || employee, 90).then(setRecords).catch(() => {});
    } catch (err) { toast.error(getSafeErrorMessage(err)); }
    finally { setCorrecting(false); }
  };

  const handleForceCheckout = async () => {
    if (!forceModal || !forceReason.trim()) { toast.error('Provide a reason.'); return; }
    setForcing(true);
    try {
      const now   = new Date();
      const ciMs  = forceModal.checkInTimeMs ?? getTs(forceModal.checkInTime)?.getTime() ?? 0;
      const total = parseFloat(((now.getTime() - ciMs) / 3600000).toFixed(2));
      await updateDoc(doc(firestore, 'attendance', forceModal.date, 'records', forceModal.id), {
        checkOutTime: now, checkOutTimeMs: now.getTime(), totalHours: total,
        workStatus: 'offline', correctedAt: serverTimestamp(),
        correctedBy: adminProfile?.id, correctionReason: `[FORCE CHECKOUT] ${forceReason}`,
      });
      toast.success('Employee forced to checkout.');
      setForceModal(null); setForceReason('');
      AttendanceService.getEmployeeHistory(empProfile || employee, 90).then(setRecords).catch(() => {});
    } catch (err) { toast.error(getSafeErrorMessage(err)); }
    finally { setForcing(false); }
  };

  const handleResetPassword = async () => {
    if (!newPassword || newPassword.length < 6) {
      toast.error('Password must be at least 6 characters.');
      return;
    }
    setResettingPw(true);
    try {
      const resetFn = httpsCallable(functions, 'resetEmployeePassword');
      await resetFn({ targetUserId: employee.id, newPassword });
      toast.success('Password reset successfully. Old password is no longer valid.');
      setResetPwOpen(false);
      setNewPassword('');
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    } finally {
      setResettingPw(false);
    }
  };

  const [leaveModalRecord, setLeaveModalRecord] = useState(null);
  const [leaveReason, setLeaveReason]           = useState('');
  const [convertingLeave, setConvertingLeave]   = useState(false);

  const handleConvertAbsentToLeave = async () => {
    if (!leaveModalRecord) return;
    setConvertingLeave(true);
    try {
      await AttendanceService.convertAbsentToLeave(
        leaveModalRecord.date || leaveModalRecord.dateKey,
        employee.id,
        leaveReason
      );
      toast.success(`Absent on ${leaveModalRecord.date || leaveModalRecord.dateKey} converted to Approved Leave.`);
      setLeaveModalRecord(null);
      setLeaveReason('');
      AttendanceService.getEmployeeHistory(empProfile || employee, 90).then(setRecords).catch(() => {});
    } catch (err) {
      toast.error(getSafeErrorMessage(err));
    } finally {
      setConvertingLeave(false);
    }
  };

  const handleVerify = async action => {

    if (!verifyModal) return;
    if (action === 'reject') { setCorrectModal(verifyModal); setVerifyModal(null); return; }
    setVerifying(true);
    try {
      await updateDoc(doc(firestore, 'attendance', verifyModal.date, 'records', verifyModal.id), {
        missedCheckoutStatus: 'approved', adminRemark: adminRemark || null,
        verifiedAt: serverTimestamp(), verifiedBy: adminProfile?.id,
      });
      toast.success('Checkout approved.'); setVerifyModal(null); setAdminRemark('');
      AttendanceService.getEmployeeHistory(empProfile || employee, 90).then(setRecords).catch(() => {});
    } catch (err) { toast.error(getSafeErrorMessage(err)); }
    finally { setVerifying(false); }
  };

  // ── derived ────────────────────────────────────────────────────────────────
  const initials = (empProfile?.name || '?').split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2);
  const bgColor  = avatarColor(empProfile?.name || '');

  const onlineLabel = (ws) => {
    if (ws === 'working' || ws === 'overtime' || ws === 'client_visit') return { label: 'Online', color: '#059669', bg: '#ECFDF5' };
    if (ws === 'on_break') return { label: 'On Break', color: '#D97706', bg: '#FFFBEB' };
    return { label: 'Offline', color: '#64748B', bg: '#F1F5F9' };
  };
  const liveInfo = onlineLabel(liveStatus);

  // work schedule from profile — day-wise summary
  const schedLabel = useMemo(() => {
    const fmt = (h, m) => {
      if (h === undefined || h === null) return 'N/A';
      const period = h >= 12 ? 'PM' : 'AM';
      const h12 = h % 12 === 0 ? 12 : h % 12;
      return `${String(h12).padStart(2, '0')}:${String(m || 0).padStart(2, '0')} ${period}`;
    };

    const sched = empProfile?.workSchedule;
    if (!sched || !sched.useCustomSchedule) {
      return `${fmt(globalSettings.startHour, globalSettings.startMinute)} – ${fmt(globalSettings.endHour, globalSettings.endMinute)}`;
    }
    const ws = sched.weeklySchedule;
    if (!ws) {
      return `${fmt(sched.startHour ?? globalSettings.startHour, sched.startMinute ?? globalSettings.startMinute)} – ${fmt(globalSettings.endHour, globalSettings.endMinute)}`;
    }
    const parts = [];
    // Group weekdays with same timing
    const mf = ws.monday;
    if (mf && !mf.isOff) {
      const allSame = ['tuesday','wednesday','thursday','friday'].every(d => {
        const dd = ws[d];
        return dd && !dd.isOff && dd.startHour === mf.startHour && dd.startMinute === mf.startMinute && dd.endHour === mf.endHour && dd.endMinute === mf.endMinute;
      });
      if (allSame) {
        parts.push(`Mon-Fri: ${fmt(mf.startHour, mf.startMinute)}–${fmt(mf.endHour, mf.endMinute)}`);
      } else {
        ['monday','tuesday','wednesday','thursday','friday'].forEach(d => {
          const dd = ws[d];
          if (dd && !dd.isOff) parts.push(`${d.slice(0,3).charAt(0).toUpperCase()+d.slice(1,3)}: ${fmt(dd.startHour, dd.startMinute)}–${fmt(dd.endHour, dd.endMinute)}`);
          else if (dd?.isOff) parts.push(`${d.slice(0,3).charAt(0).toUpperCase()+d.slice(1,3)}: Off`);
        });
      }
    }
    const sat = ws.saturday;
    if (sat && !sat.isOff) parts.push(`Sat: ${fmt(sat.startHour, sat.startMinute)}–${fmt(sat.endHour, sat.endMinute)}`);
    else if (sat?.isOff) parts.push('Sat: Off');
    const sun = ws.sunday;
    if (sun?.isOff) parts.push('Sun: Off');
    else if (sun && !sun.isOff) parts.push(`Sun: ${fmt(sun.startHour, sun.startMinute)}–${fmt(sun.endHour, sun.endMinute)}`);
    return parts.join(' | ') || 'Custom';
  }, [empProfile, globalSettings]);

  return (
    <div className="page" style={{ background: 'var(--primary)' }}>
      {/* ── Header ── */}
      <div style={{ background: 'transparent', color: '#fff', padding: '16px 16px 24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 20 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <button data-testid="back-btn" onClick={onBack} style={{ background: 'none', border: 'none', color: '#fff', fontSize: 22, cursor: 'pointer', padding: 0 }}>←</button>
            <div style={{ fontSize: 17, fontWeight: 700 }}>Employee Details</div>
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button data-testid="edit-profile-btn" onClick={() => setEditOpen(true)}
              style={{ background: 'rgba(255,255,255,0.2)', border: 'none', borderRadius: 8, color: '#fff', padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              Edit
            </button>
            <button data-testid="reset-password-btn" onClick={() => { setNewPassword(''); setResetPwOpen(true); }}
              style={{ background: 'rgba(245,158,11,0.4)', border: 'none', borderRadius: 8, color: '#fff', padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              🔑 Reset Password
            </button>
            <button data-testid="delete-employee-btn"
              onClick={() => { if (window.confirm('Delete this employee and all their history?')) AttendanceService.deleteEmployee(employee.id).then(onBack); }}
              style={{ background: 'rgba(217,67,79,0.3)', border: 'none', borderRadius: 8, color: '#fff', padding: '6px 14px', fontSize: 12, fontWeight: 700, cursor: 'pointer' }}>
              Delete
            </button>
          </div>
        </div>

        {/* Name + live status */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div style={{
            width: 68, height: 68, borderRadius: '50%', background: bgColor,
            border: '3px solid rgba(255,255,255,.4)', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: 26, fontWeight: 800, color: '#fff', flexShrink: 0,
            boxShadow: '0 4px 20px rgba(0,0,0,0.15)',
          }}>
            {initials}
          </div>
          <div>
            <div data-testid="employee-name-title" style={{ fontSize: 22, fontWeight: 800, letterSpacing: -0.5 }}>{empProfile?.name}</div>
            <div style={{ fontSize: 13, opacity: 0.85, fontWeight: 600 }}>{empProfile?.jobTitle || 'Team Member'}</div>
            {/* Online / Offline badge */}
            <div style={{
              display: 'inline-flex', alignItems: 'center', gap: 5,
              marginTop: 6, background: liveInfo.bg,
              color: liveInfo.color, borderRadius: 99,
              padding: '3px 10px', fontSize: 12, fontWeight: 700,
            }}>
              <span style={{
                width: 7, height: 7, borderRadius: '50%',
                background: liveInfo.color, display: 'inline-block',
                animation: liveStatus === 'working' ? 'pulse 1.5s infinite' : 'none',
              }} />
              {liveInfo.label}
            </div>
          </div>
        </div>
      </div>

      {/* ── Scrollable Content ── */}
      <div className="page-scroll" style={{
        background: '#F8FAFC',
        borderTopLeftRadius: 32, borderTopRightRadius: 32,
        boxShadow: '0 -10px 30px rgba(0,0,0,0.08)',
        paddingTop: 6,
      }}>

        {/* ── Collapsible Full Profile ── */}
        <div style={{ margin: '14px 16px 0' }}>
          <button
            onClick={() => setProfileOpen(o => !o)}
            style={{
              width: '100%', background: '#fff', border: '1.5px solid #E2E8F0',
              borderRadius: profileOpen ? '14px 14px 0 0' : 14,
              padding: '13px 16px', display: 'flex', alignItems: 'center',
              justifyContent: 'space-between', cursor: 'pointer',
              fontWeight: 700, fontSize: 14, color: 'var(--text)',
              transition: 'border-radius 0.2s',
            }}>
            <span>View Full Profile Details</span>
            <span style={{
              fontSize: 11, background: 'var(--primary)', color: '#fff',
              borderRadius: 99, padding: '3px 10px', fontWeight: 700,
              transition: 'transform 0.2s',
              display: 'inline-block',
              transform: profileOpen ? 'rotate(180deg)' : 'rotate(0deg)',
            }}>▼</span>
          </button>

          {profileOpen && (
            <div style={{
              background: '#fff',
              border: '1.5px solid #E2E8F0', borderTop: 'none',
              borderRadius: '0 0 14px 14px',
              padding: '4px 0 12px',
            }}>
              <ProfileRow accentColor="#004AAD" label="Employee ID"    value={empProfile?.employeeId || empProfile?.hikvisionId || employee?.id?.slice(0, 8)?.toUpperCase() || '—'} />
              <ProfileRow accentColor="#7C3AED" label="Department"     value={empProfile?.department  || '—'} />
              <ProfileRow accentColor="#0284C7" label="Email"          value={empProfile?.email        || '—'} />
              <ProfileRow accentColor="#D97706" label="Phone"          value={empProfile?.phone        || '—'} />
              <ProfileRow accentColor="#059669" label="Work Schedule"  value={schedLabel} />
              <ProfileRow accentColor={empProfile?.workFromHome  ? '#059669' : '#94A3B8'} label="Work From Home"  value={empProfile?.workFromHome  ? 'Enabled' : 'Disabled'} />
              <ProfileRow accentColor={empProfile?.hikvisionId   ? '#004AAD' : '#94A3B8'} label="Access Control" value={empProfile?.hikvisionId ? `Enrolled (ID: ${empProfile.hikvisionId})` : 'Not Enrolled'} />

              {/* Cover Late Time (Compensatory late coverage) */}
              <div style={{ padding: '10px 16px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderTop: '1px solid #F1F5F9' }}>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>⏳ Cover Late Time</div>
                  <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>If checked in late, employee must stay extra time to complete shift</div>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    const nextVal = !Boolean(empProfile?.coverLateTime);
                    try {
                      await updateDoc(doc(firestore, 'users', empProfile.id), { coverLateTime: nextVal });
                      setEmpProfile(prev => ({ ...prev, coverLateTime: nextVal }));
                      toast.success(`Late time coverage ${nextVal ? 'enabled' : 'disabled'} for ${empProfile.name || 'employee'}`);
                    } catch (err) {
                      toast.error(getSafeErrorMessage(err));
                    }
                  }}
                  style={{
                    background: empProfile?.coverLateTime ? '#D97706' : '#E2E8F0',
                    color: empProfile?.coverLateTime ? '#fff' : '#64748B',
                    border: 'none', borderRadius: 20, padding: '4px 12px', fontSize: 11, fontWeight: 700, cursor: 'pointer', transition: 'all 0.2s'
                  }}
                >
                  {empProfile?.coverLateTime ? 'Enabled' : 'Disabled'}
                </button>
              </div>

              {/* Notification Preferences */}
              <div style={{ padding: '12px 16px', borderTop: '1px solid #E2E8F0' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 8 }}>
                  <div>
                    <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text)' }}>Push Notifications & Reminders</div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>Configure automated alerts for this employee</div>
                  </div>
                  <button
                    onClick={async () => {
                      const cur = empProfile?.notificationSettings || {};
                      const nextVal = cur.enabled === false;
                      const updated = { ...cur, enabled: nextVal, shiftReminder: cur.shiftReminder !== false, shiftReminderMinutes: cur.shiftReminderMinutes || 10, lateAlert: cur.lateAlert !== false, dailyWorkSummary: cur.dailyWorkSummary !== false };
                      try {
                        await updateDoc(doc(firestore, 'users', empProfile.id), { notificationSettings: updated });
                        setEmpProfile(prev => ({ ...prev, notificationSettings: updated }));
                        toast.success(`Notifications ${nextVal ? 'enabled' : 'disabled'}`);
                      } catch (err) {
                        toast.error(getSafeErrorMessage(err));
                      }
                    }}
                    style={{
                      background: empProfile?.notificationSettings?.enabled !== false ? '#059669' : '#E2E8F0',
                      color: empProfile?.notificationSettings?.enabled !== false ? '#fff' : '#64748B',
                      border: 'none', borderRadius: 20, padding: '4px 12px', fontSize: 11, fontWeight: 700, cursor: 'pointer'
                    }}
                  >
                    {empProfile?.notificationSettings?.enabled !== false ? 'Enabled' : 'Disabled'}
                  </button>
                </div>

                {empProfile?.notificationSettings?.enabled !== false && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 10, paddingLeft: 8 }}>
                    {/* Shift Reminder */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12, color: 'var(--text)' }}>🔔 Upcoming Shift Reminder</span>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <select
                          value={empProfile?.notificationSettings?.shiftReminderMinutes || 10}
                          onChange={async (e) => {
                            const mins = Number(e.target.value);
                            const updated = { ...(empProfile?.notificationSettings || {}), enabled: true, shiftReminder: true, shiftReminderMinutes: mins };
                            await updateDoc(doc(firestore, 'users', empProfile.id), { notificationSettings: updated });
                            setEmpProfile(prev => ({ ...prev, notificationSettings: updated }));
                          }}
                          style={{ fontSize: 11, padding: '2px 6px', borderRadius: 6, border: '1px solid #CBD5E1' }}
                        >
                          <option value="5">5 min before</option>
                          <option value="10">10 min before</option>
                          <option value="15">15 min before</option>
                          <option value="30">30 min before</option>
                        </select>
                        <input
                          type="checkbox"
                          checked={empProfile?.notificationSettings?.shiftReminder !== false}
                          onChange={async (e) => {
                            const updated = { ...(empProfile?.notificationSettings || {}), enabled: true, shiftReminder: e.target.checked };
                            await updateDoc(doc(firestore, 'users', empProfile.id), { notificationSettings: updated });
                            setEmpProfile(prev => ({ ...prev, notificationSettings: updated }));
                          }}
                        />
                      </div>
                    </div>

                    {/* Late Arrival Alert */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12, color: 'var(--text)' }}>⏰ Late Arrival Notice</span>
                      <input
                        type="checkbox"
                        checked={empProfile?.notificationSettings?.lateAlert !== false}
                        onChange={async (e) => {
                          const updated = { ...(empProfile?.notificationSettings || {}), enabled: true, lateAlert: e.target.checked };
                          await updateDoc(doc(firestore, 'users', empProfile.id), { notificationSettings: updated });
                          setEmpProfile(prev => ({ ...prev, notificationSettings: updated }));
                        }}
                      />
                    </div>

                    {/* Daily Summary */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <span style={{ fontSize: 12, color: 'var(--text)' }}>🏁 Daily Work Summary (Checkout)</span>
                      <input
                        type="checkbox"
                        checked={empProfile?.notificationSettings?.dailyWorkSummary !== false}
                        onChange={async (e) => {
                          const updated = { ...(empProfile?.notificationSettings || {}), enabled: true, dailyWorkSummary: e.target.checked };
                          await updateDoc(doc(firestore, 'users', empProfile.id), { notificationSettings: updated });
                          setEmpProfile(prev => ({ ...prev, notificationSettings: updated }));
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* ── Last 30 Days Summary ── */}
        <div style={{ margin: '14px 16px 0' }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', marginBottom: 8, letterSpacing: 0.5, textTransform: 'uppercase' }}>
            Last 30 Days Summary
          </div>
          <div style={{
            display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)',
            gap: 8,
          }}>
            <SummaryCard value={stats30.presentDays} label="Present Days"  color="#7ED957" onClick={() => openBreakdownModal('present')} />
            <SummaryCard value={stats30.absentDays}  label="Absent Days"   color="#DC2626" onClick={() => openBreakdownModal('absent')} />
            <SummaryCard value={stats30.leaveDays}   label="Total Leaves"  color="#004AAD" onClick={() => openBreakdownModal('leave')} />
            <SummaryCard value={`${stats30.lateCount} times`} label="Late Arrivals" color="#D97706" onClick={() => openBreakdownModal('late')} />
            <SummaryCard
              value={stats30.avgLateMin > 0 ? fmtMins(stats30.avgLateMin) : '—'}
              label="Avg Late Time" color="#0284C7"
            />
            <SummaryCard
              value={`${stats30.attendancePct}%`}
              label="Attendance %"
              color={stats30.attendancePct >= 80 ? '#7ED957' : '#D97706'}
            />
          </div>
        </div>

        {/* ── Monthly Attendance Calendar ── */}
        <div style={{ padding: '18px 16px 0' }}>
          <AttendanceCalendar
            records={dedupedRecords}
            employee={empProfile || employee}
            showAdminActions={true}
            onCorrect={(rec) => {
              setCorrectModal(rec); setCorrectReason('');
              const d = rec.checkOutTimeMs ? new Date(rec.checkOutTimeMs) : new Date();
              let h = d.getHours(); const m = d.getMinutes();
              const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
              setCorrectHour(String(h).padStart(2, '0'));
              setCorrectMin(String(m).padStart(2, '0'));
              setCorrectAmPm(ampm);
            }}
            onConvertToLeave={(rec) => { setLeaveModalRecord(rec); setLeaveReason(''); }}
            onVerify={(rec) => { setVerifyModal(rec); setAdminRemark(''); }}
            onForce={(rec) => { setForceModal(rec); setForceReason(''); }}
          />
        </div>

        {/* ── Attendance History ── */}

        <div style={{ padding: '18px 16px 0' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-muted)', letterSpacing: 0.5, textTransform: 'uppercase' }}>
              Attendance History
            </div>
            <button
              onClick={handleExportSingleEmployee}
              disabled={exporting}
              data-testid="export-single-employee-btn"
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                background: '#EFF6FF', color: '#004AAD', border: '1px solid #BFDBFE',
                borderRadius: 20, padding: '5px 12px', fontSize: 12, fontWeight: 700,
                cursor: 'pointer', opacity: exporting ? 0.7 : 1
              }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor">
                <path d="M19 3H5c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V5c0-1.1-.9-2-2-2zm-5 14H7v-2h7v2zm3-4H7v-2h10v2zm0-4H7V7h10v2z"/>
              </svg>
              {exporting ? 'Exporting...' : 'Export .xlsx'}
            </button>
          </div>
          {loading ? (
            <div style={{ textAlign: 'center', padding: 40 }}><span className="spinner spinner-dark" /></div>
          ) : dedupedRecords.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 40, color: 'var(--text-secondary)' }}>
              No attendance records found.
            </div>
          ) : (
            dedupedRecords.map(rec => {
              const uniqueKey = rec.date ? `${rec.date}_${rec.id || ''}` : rec.id;
              return (
                <DayCard
                  key={uniqueKey}
                  record={rec}
                  expanded={expandedId === uniqueKey}
                  onToggle={() => setExpandedId(expandedId === uniqueKey ? null : uniqueKey)}
                  onVerify={() => { setVerifyModal(rec); setAdminRemark(''); }}
                  onCorrect={() => {
                    setCorrectModal(rec); setCorrectReason('');
                    const d = rec.checkOutTimeMs ? new Date(rec.checkOutTimeMs) : new Date();
                    let h = d.getHours(); const m = d.getMinutes();
                    const ampm = h >= 12 ? 'PM' : 'AM'; h = h % 12 || 12;
                    setCorrectHour(String(h).padStart(2, '0'));
                    setCorrectMin(String(m).padStart(2, '0'));
                    setCorrectAmPm(ampm);
                  }}
                  onForce={() => { setForceModal(rec); setForceReason(''); }}
                  onConvertToLeave={() => { setLeaveModalRecord(rec); setLeaveReason(''); }}
                />

              );
            })
          )}
        </div>
        <div style={{ height: 32 }} />
      </div>

      {/* ── Modals ── */}
      {correctModal && (
        <div className="modal-overlay modal-center" onClick={() => !correcting && setCorrectModal(null)}>
          <div data-testid="correction-modal" className="modal-sheet" style={{ maxWidth: 440, padding: 24, borderRadius: 20 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0 }}>Correct Attendance</h3>
                <p style={{ fontSize: 13, color: '#64748B', margin: '4px 0 0 0' }}>
                  Set checkout time for <strong style={{ color: '#004AAD' }}>{format(parseISO(correctModal.date), 'MMM d, yyyy')}</strong>
                </p>
              </div>
              <button 
                onClick={() => !correcting && setCorrectModal(null)}
                style={{ background: 'none', border: 'none', fontSize: 18, color: '#94A3B8', cursor: 'pointer', padding: 0 }}
              >
                ✕
              </button>
            </div>

            {/* Time Picker Controls */}
            <div style={{ background: '#F8FAFC', borderRadius: 14, padding: 16, border: '1px solid #E2E8F0', marginBottom: 16 }}>
              <div style={{ fontSize: 11, fontWeight: 700, color: '#64748B', letterSpacing: 0.5, textTransform: 'uppercase', marginBottom: 10 }}>
                SELECT CHECKOUT TIME
              </div>
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: 4 }}>HOUR</span>
                  <select 
                    data-testid="correct-hour-select"
                    className="hour"
                    value={correctHour} 
                    onChange={e => setCorrectHour(e.target.value)}
                    style={{
                      width: '100%', padding: '10px 8px', borderRadius: 10, border: '1.5px solid #CBD5E1',
                      background: '#FFF', fontSize: 15, fontWeight: 700, color: '#0F172A', outline: 'none', cursor: 'pointer'
                    }}
                  >
                    {Array.from({length:12},(_,i)=>String(i+1).padStart(2,'0')).map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>

                <span style={{ fontSize: 20, fontWeight: 800, color: '#64748B', marginTop: 16 }}>:</span>

                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: 4 }}>MIN</span>
                  <select 
                    data-testid="correct-minute-select"
                    className="minute"
                    value={correctMin} 
                    onChange={e => setCorrectMin(e.target.value)}
                    style={{
                      width: '100%', padding: '10px 8px', borderRadius: 10, border: '1.5px solid #CBD5E1',
                      background: '#FFF', fontSize: 15, fontWeight: 700, color: '#0F172A', outline: 'none', cursor: 'pointer'
                    }}
                  >
                    {Array.from({length:60},(_,i)=>String(i).padStart(2,'0')).map(o => <option key={o} value={o}>{o}</option>)}
                  </select>
                </div>

                <div style={{ flex: 1 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: '#94A3B8', display: 'block', marginBottom: 4 }}>AM / PM</span>
                  <div data-testid="correct-ampm-select" className="ampm" style={{ display: 'flex', background: '#E2E8F0', borderRadius: 10, padding: 2 }}>
                    {['AM', 'PM'].map(ampm => (
                      <button
                        key={ampm}
                        onClick={() => setCorrectAmPm(ampm)}
                        style={{
                          flex: 1, padding: '8px 0', border: 'none', borderRadius: 8, fontSize: 13, fontWeight: 800, cursor: 'pointer',
                          background: correctAmPm === ampm ? '#004AAD' : 'transparent',
                          color: correctAmPm === ampm ? '#FFF' : '#64748B',
                          transition: 'all 0.2s ease'
                        }}
                      >
                        {ampm}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Reason Area */}
            <div style={{ marginBottom: 20 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>
                REASON FOR CORRECTION <span style={{ color: '#DC2626' }}>*</span>
              </label>
              <textarea 
                data-testid="correct-reason-input"
                value={correctReason} 
                onChange={e => setCorrectReason(e.target.value)}
                placeholder="Reason" 
                rows={3} 
                style={{
                  width: '100%', padding: 12, borderRadius: 10, border: '1.5px solid #CBD5E1',
                  fontSize: 14, color: '#0F172A', outline: 'none', resize: 'none', boxSizing: 'border-box'
                }} 
              />
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: 12 }}>
              <button 
                data-testid="correct-cancel-btn"
                onClick={() => setCorrectModal(null)} 
                disabled={correcting}
                style={{
                  flex: 1, padding: '12px 0', borderRadius: 10, border: '1.5px solid #E2E8F0',
                  background: '#FFF', fontSize: 14, fontWeight: 700, color: '#64748B', cursor: 'pointer'
                }}
              >
                Cancel
              </button>
              <button 
                data-testid="correct-save-btn"
                onClick={handleCorrect} 
                disabled={correcting || !correctReason.trim()}
                style={{
                  flex: 1.5, padding: '12px 0', borderRadius: 10, border: 'none',
                  background: correcting || !correctReason.trim() ? '#94A3B8' : '#004AAD',
                  fontSize: 14, fontWeight: 700, color: '#FFF', cursor: 'pointer',
                  boxShadow: correcting || !correctReason.trim() ? 'none' : '0 4px 12px rgba(0,74,173,0.25)'
                }}
              >
                {correcting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </div>
        </div>
      )}

      {forceModal && (
        <div className="modal-overlay modal-center" onClick={() => !forcing && setForceModal(null)}>
          <div className="modal-sheet" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 4 }}>Force Checkout</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 20 }}>
              End active session for {empProfile?.name} on {forceModal.date}
            </p>
            <div className="input-group">
              <label className="input-label">Reason *</label>
              <textarea className="input" value={forceReason} onChange={e => setForceReason(e.target.value)}
                placeholder="e.g. Forgot to checkout, closing office" rows={3} style={{ resize: 'none' }} />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              <button className="btn btn-ghost" style={{ flex: 1 }} onClick={() => setForceModal(null)} disabled={forcing}>Cancel</button>
              <button className="btn btn-primary" style={{ flex: 1, background: 'var(--error)', border: 'none' }} onClick={handleForceCheckout} disabled={forcing || !forceReason.trim()}>
                {forcing ? <span className="spinner" /> : 'Force Checkout Now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {verifyModal && (
        <div className="modal-overlay modal-center" onClick={() => !verifying && setVerifyModal(null)}>
          <div className="modal-sheet" onClick={e => e.stopPropagation()}>
            <h3 style={{ fontSize: 17, fontWeight: 800, marginBottom: 8 }}>Verify Missed Checkout</h3>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 4 }}>Employee: <strong>{empProfile?.name}</strong></p>
            <p style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 16 }}>
              Claimed: <strong>{verifyModal.claimedCheckoutTime ? format(new Date(verifyModal.claimedCheckoutTime), 'hh:mm a') : '—'}</strong>
              {verifyModal.missedCheckoutReason && <span> · <em>{verifyModal.missedCheckoutReason}</em></span>}
            </p>
            <div className="input-group">
              <label className="input-label">Admin Remark (optional)</label>
              <textarea className="input" value={adminRemark} onChange={e => setAdminRemark(e.target.value)}
                placeholder="Add a note..." rows={3} style={{ resize: 'none' }} />
            </div>
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button onClick={() => handleVerify('reject')} disabled={verifying}
                style={{ flex:1, padding:'11px 0', background:'var(--error-light)', color:'var(--error)', border:'none', borderRadius:10, fontWeight:700, cursor:'pointer' }}>
                Correct Time
              </button>
              <button onClick={() => handleVerify('approve')} disabled={verifying}
                style={{ flex:1, padding:'11px 0', background:'var(--success)', color:'#fff', border:'none', borderRadius:10, fontWeight:700, cursor:'pointer' }}>
                {verifying ? <span className="spinner" /> : 'Approve'}
              </button>
            </div>
          </div>
        </div>
      )}

      {editOpen && (
        <div className="modal-overlay modal-center" onClick={() => !savingProfile && setEditOpen(false)}>
          <div data-testid="edit-profile-modal" className="modal-sheet" onClick={e => e.stopPropagation()} style={{ padding: 24, maxWidth: 480, borderRadius: 20, maxHeight: '90vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexShrink: 0 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0 }}>Edit Employee Profile</h3>
                <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0 0' }}>Update account details and hardware mappings</p>
              </div>
              <button 
                onClick={() => setEditOpen(false)} 
                style={{ background: 'none', border: 'none', fontSize: 18, cursor: 'pointer', color: '#94A3B8', padding: 0 }}
              >
                ✕
              </button>
            </div>
            
            <form onSubmit={handleSaveProfile} style={{ display: 'flex', flexDirection: 'column', flex: 1, minHeight: 0, overflow: 'hidden' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 14, overflowY: 'auto', flex: 1, paddingRight: 4, paddingBottom: 10 }}>
                {[
                  ['Full Name *', 'text', editName, setEditName, true, 'SABITA', 'edit-name-input', 'Name'],
                  ['Email Address *', 'email', editEmail, setEditEmail, true, 'sabita@company.com', 'edit-email-input', 'Email'],
                  ['Job Title', 'text', editJobTitle, setEditJobTitle, false, 'e.g. Software Engineer', 'edit-job-title-input', 'Job Title'],
                  ['Department', 'select', editDept, setEditDept, false, 'Select Department', 'edit-department-select', 'Department'],
                  ['Phone', 'tel', editPhone, setEditPhone, false, 'Phone Number', 'edit-phone-input', 'Phone'],
                  ['Hikvision Enrollment ID', 'text', editHikId, setEditHikId, false, 'e.g. 6', 'edit-hikvision-id-input', 'Hikvision ID'],
                ].map(([label, type, val, setter, req, ph, testId, labelText]) => (
                  <div key={label}>
                    <label htmlFor={testId} style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>
                      {label}
                    </label>
                    {type === 'select' ? (
                      <select
                        id={testId}
                        data-testid={testId}
                        aria-label={labelText}
                        value={val}
                        onChange={e => setter(e.target.value)}
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          borderRadius: 10,
                          border: '1.5px solid #CBD5E1',
                          fontSize: 14,
                          fontWeight: 600,
                          color: '#0F172A',
                          background: '#FFF',
                          outline: 'none',
                          boxSizing: 'border-box',
                          transition: 'border-color 0.2s ease',
                          cursor: 'pointer',
                        }}
                      >
                        <option value="">— No Department —</option>
                        {departmentsList.map(dept => (
                          <option key={dept} value={dept}>{dept}</option>
                        ))}
                      </select>
                    ) : (
                      <input
                        id={testId}
                        data-testid={testId}
                        aria-label={labelText}
                        type={type}
                        value={val}
                        onChange={e => setter(e.target.value)}
                        placeholder={ph}
                        required={req}
                        style={{
                          width: '100%',
                          padding: '11px 14px',
                          borderRadius: 10,
                          border: '1.5px solid #CBD5E1',
                          fontSize: 14,
                          fontWeight: 600,
                          color: '#0F172A',
                          background: '#FFF',
                          outline: 'none',
                          boxSizing: 'border-box',
                          transition: 'border-color 0.2s ease',
                        }}
                      />
                    )}
                  </div>
                ))}
              </div>

              <div style={{ display: 'flex', gap: 12, marginTop: 14, paddingTop: 14, borderTop: '1px solid #E2E8F0', flexShrink: 0, background: '#FFF' }}>
                <button 
                  data-testid="edit-cancel-btn"
                  type="button" 
                  onClick={() => setEditOpen(false)} 
                  disabled={savingProfile}
                  style={{
                    flex: 1,
                    padding: '12px 0',
                    borderRadius: 10,
                    border: '1.5px solid #E2E8F0',
                    background: '#FFF',
                    fontSize: 14,
                    fontWeight: 700,
                    color: '#64748B',
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button 
                  data-testid="edit-save-btn"
                  type="submit" 
                  disabled={savingProfile || !editName.trim()}
                  style={{
                    flex: 1.5,
                    padding: '12px 0',
                    borderRadius: 10,
                    border: 'none',
                    background: savingProfile || !editName.trim() ? '#94A3B8' : '#004AAD',
                    fontSize: 14,
                    fontWeight: 700,
                    color: '#FFF',
                    cursor: 'pointer',
                    boxShadow: savingProfile || !editName.trim() ? 'none' : '0 4px 12px rgba(0,74,173,0.25)',
                  }}
                >
                  {savingProfile ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ── Reset Password Modal ── */}
      {resetPwOpen && (
        <div className="modal-overlay modal-center" onClick={() => !resettingPw && setResetPwOpen(false)}>
          <div className="modal-sheet" style={{ maxWidth: 400, padding: 24, borderRadius: 20 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0 }}>🔑 Reset Password</h3>
                <p style={{ fontSize: 13, color: '#64748B', margin: '4px 0 0 0' }}>
                  Set new password for <strong style={{ color: '#2563EB' }}>{empProfile?.name || employee?.name}</strong>
                </p>
                <p style={{ fontSize: 11, color: '#DC2626', margin: '4px 0 0 0', fontWeight: 600 }}>
                  ⚠️ Old password will be permanently replaced
                </p>
              </div>
              <button onClick={() => !resettingPw && setResetPwOpen(false)}
                style={{ background: 'none', border: 'none', fontSize: 18, color: '#94A3B8', cursor: 'pointer', padding: 0 }}>✕</button>
            </div>
            <input
              data-testid="new-password-input"
              type="text"
              placeholder="Enter new password (min 6 chars)"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              style={{ width: '100%', padding: '10px 14px', borderRadius: 10, border: '1px solid #CBD5E1', fontSize: 14, marginBottom: 16, boxSizing: 'border-box' }}
              autoFocus
            />
            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setResetPwOpen(false)} disabled={resettingPw}
                style={{ padding: '8px 20px', borderRadius: 10, border: '1px solid #E2E8F0', background: '#fff', fontSize: 13, fontWeight: 700, cursor: 'pointer' }}>
                Cancel
              </button>
              <button data-testid="confirm-reset-pw-btn" onClick={handleResetPassword} disabled={resettingPw || newPassword.length < 6}
                style={{
                  padding: '8px 20px', borderRadius: 10, border: 'none', fontSize: 13, fontWeight: 700, cursor: 'pointer', color: '#fff',
                  background: resettingPw || newPassword.length < 6 ? '#94A3B8' : '#D97706',
                }}>
                {resettingPw ? 'Resetting...' : 'Reset Password'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Convert Absent to Leave Modal ── */}
      {leaveModalRecord && (
        <div className="modal-overlay modal-center" onClick={() => !convertingLeave && setLeaveModalRecord(null)}>
          <div data-testid="convert-leave-modal" className="modal-sheet" style={{ maxWidth: 440, padding: 24, borderRadius: 20 }} onClick={e => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0 }}>Convert Absent to Leave</h3>
                <p style={{ fontSize: 13, color: '#64748B', margin: '4px 0 0 0' }}>
                  Mark <strong style={{ color: '#2563EB' }}>{leaveModalRecord.date || leaveModalRecord.dateKey}</strong> as Approved Leave for {empProfile?.name}
                </p>
              </div>
              <button 
                onClick={() => !convertingLeave && setLeaveModalRecord(null)}
                style={{ background: 'none', border: 'none', fontSize: 18, color: '#94A3B8', cursor: 'pointer', padding: 0 }}
              >
                ✕
              </button>
            </div>

            <div style={{ marginBottom: 16 }}>
              <label style={{ fontSize: 12, fontWeight: 700, color: '#475569', display: 'block', marginBottom: 6 }}>
                Admin Reason / Approval Note
              </label>
              <textarea
                data-testid="leave-reason-input"
                value={leaveReason}
                onChange={e => setLeaveReason(e.target.value)}
                placeholder="e.g. Sick leave requested & approved by Admin"
                style={{ width: '100%', borderRadius: 10, border: '1px solid #CBD5E1', padding: 10, fontSize: 13, minHeight: 70 }}
              />
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setLeaveModalRecord(null)}
                style={{ padding: '8px 16px', background: '#F1F5F9', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, color: '#475569', cursor: 'pointer' }}
              >
                Cancel
              </button>
              <button
                data-testid="confirm-convert-leave-btn"
                onClick={handleConvertAbsentToLeave}
                disabled={convertingLeave}
                style={{ padding: '8px 16px', background: '#2563EB', border: 'none', borderRadius: 10, fontWeight: 700, fontSize: 13, color: '#fff', cursor: 'pointer' }}
              >
                {convertingLeave ? 'Converting...' : 'Confirm Leave'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Breakdown Modal (Late / Absent Detailed View) ── */}
      {breakdownModal && (
        <div 
          className="modal-overlay modal-center" 
          onClick={() => setBreakdownModal(null)}
          style={{
            position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
            background: 'rgba(15, 23, 42, 0.6)', backdropFilter: 'blur(4px)',
            display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, padding: 16
          }}
        >
          <div 
            className="modal-sheet" 
            onClick={e => e.stopPropagation()} 
            style={{
              background: '#FFF', borderRadius: 24, padding: 24, maxWidth: 540, width: '100%',
              maxHeight: '85vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              overflow: 'hidden'
            }}
          >
            {/* Modal Header */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 16, borderBottom: '1px solid #F1F5F9', paddingBottom: 12 }}>
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 800, color: '#0F172A', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ 
                    fontSize: 11, fontWeight: 800, padding: '2px 8px', borderRadius: 6,
                    background: breakdownModal.type === 'present' ? '#ECFDF5' : breakdownModal.type === 'late' ? '#FEF3C7' : breakdownModal.type === 'leave' ? '#DBEAFE' : '#FEE2E2',
                    color: breakdownModal.type === 'present' ? '#059669' : breakdownModal.type === 'late' ? '#B45309' : breakdownModal.type === 'leave' ? '#1D4ED8' : '#B91C1C'
                  }}>
                    {breakdownModal.type === 'present' ? '✅ PRESENT DAYS' : breakdownModal.type === 'late' ? '⏰ LATE ARRIVALS' : breakdownModal.type === 'leave' ? '🏖️ LEAVES' : '❌ ABSENCES'}
                  </span>
                  <span>{breakdownModal.empName}</span>
                </h3>
                <p style={{ fontSize: 12, color: '#64748B', margin: '4px 0 0 0' }}>
                  Found {breakdownModal.items.length} {breakdownModal.type === 'present' ? 'attended' : breakdownModal.type === 'late' ? 'late check-in' : breakdownModal.type === 'leave' ? 'leave' : 'absent'} {breakdownModal.items.length === 1 ? 'day' : 'days'}
                </p>
              </div>
              <button 
                onClick={() => setBreakdownModal(null)}
                style={{ background: '#F1F5F9', border: 'none', width: 32, height: 32, borderRadius: 16, fontSize: 16, color: '#64748B', cursor: 'pointer', fontWeight: 800 }}
              >
                ✕
              </button>
            </div>

            {/* List of Breakdown Items */}
            <div style={{ overflowY: 'auto', flex: 1, paddingRight: 4, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {breakdownModal.items.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '30px 0', color: '#94A3B8', fontSize: 14 }}>
                  No {breakdownModal.type} records found for this period.
                </div>
              ) : (
                breakdownModal.items.map((item, idx) => {
                  const inD = toDateSafe(item.checkInTime);
                  const outD = toDateSafe(item.checkOutTime);
                  const checkIn = inD ? format(inD, 'hh:mm a') : '—';
                  const checkOut = outD ? format(outD, 'hh:mm a') : (inD ? 'Active / Open' : '—');
                  const isItemLate = item.status === 'late' || (item.lateMins && item.lateMins > 0);
                  
                  return (
                    <div 
                      key={idx} 
                      style={{ 
                        background: '#FAFAF9', borderRadius: 14, padding: '14px 16px', 
                        border: '1px solid #E7E5E4', display: 'flex', flexDirection: 'column', gap: 8 
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <div style={{ fontSize: 14, fontWeight: 800, color: '#1C1917' }}>
                          📅 {item.dateKey || item.date}
                        </div>
                        {breakdownModal.type === 'present' ? (
                          <div style={{ 
                            background: isItemLate ? '#FFFBEB' : '#ECFDF5', 
                            color: isItemLate ? '#D97706' : '#059669', 
                            border: `1px solid ${isItemLate ? '#FCD34D' : '#6EE7B7'}`, 
                            padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 
                          }}>
                            {isItemLate ? (item.lateMins > 0 ? (Math.floor(item.lateMins / 60) > 0 ? `Present (${Math.floor(item.lateMins / 60)}h ${item.lateMins % 60}m late)` : `Present (${item.lateMins}m late)`) : 'Present (Late)') : 'Present (On Time)'}
                          </div>
                        ) : breakdownModal.type === 'late' ? (
                          <div style={{ background: '#FFFBEB', color: '#D97706', border: '1px solid #FCD34D', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 }}>
                            {item.lateMins > 0 ? (
                              Math.floor(item.lateMins / 60) > 0
                                ? `${Math.floor(item.lateMins / 60)}h ${item.lateMins % 60}m late`
                                : `${item.lateMins}m late`
                            ) : 'Late'}
                          </div>
                        ) : breakdownModal.type === 'leave' ? (
                          <div style={{ background: '#EFF6FF', color: '#004AAD', border: '1px solid #93C5FD', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 }}>
                            Approved Leave
                          </div>
                        ) : (
                          <div style={{ background: '#FEF2F2', color: '#DC2626', border: '1px solid #FCA5A5', padding: '3px 10px', borderRadius: 12, fontSize: 12, fontWeight: 800 }}>
                            Full Day Absent
                          </div>
                        )}
                      </div>

                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 8, background: '#FFF', padding: 10, borderRadius: 10, border: '1px solid #F5F5F4', fontSize: 12 }}>
                        <div>
                          <span style={{ color: '#A8A29E', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Check In</span>
                          <strong style={{ color: inD ? '#059669' : '#A8A29E' }}>{checkIn}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#A8A29E', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Check Out</span>
                          <strong style={{ color: outD ? '#0284C7' : '#A8A29E' }}>{checkOut}</strong>
                        </div>
                        <div>
                          <span style={{ color: '#A8A29E', fontSize: 10, fontWeight: 700, display: 'block', textTransform: 'uppercase' }}>Status</span>
                          <strong style={{ 
                            color: item.status === 'present' ? '#059669' : item.status === 'late' ? '#D97706' : item.status === 'on_leave' ? '#004AAD' : '#DC2626' 
                          }}>
                            {item.status ? item.status.toUpperCase() : 'ABSENT'}
                          </strong>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}


// ProfileRow: left accent bar + label/value, matching Android detailItem style
function ProfileRow({ accentColor, label, value }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'stretch',
      borderBottom: '1px solid #F1F5F9',
    }}>
      {/* colored left bar — matches Android cardBar */}
      <div style={{ width: 4, background: accentColor, borderRadius: '0 0 0 0', flexShrink: 0 }} />
      <div style={{ flex: 1, padding: '11px 16px' }}>
        <div style={{ fontSize: 11, color: '#94A3B8', fontWeight: 600, marginBottom: 2, textTransform: 'uppercase', letterSpacing: 0.4 }}>{label}</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: '#0F172A' }}>{value}</div>
      </div>
    </div>
  );
}

// SummaryCard: pure number + label only, matching Android summaryItem style
function SummaryCard({ value, label, color, onClick }) {
  return (
    <div 
      onClick={onClick}
      style={{
        background: '#fff', borderRadius: 10,
        padding: '14px 8px 12px',
        textAlign: 'center',
        borderTop: `3px solid ${color}`,
        border: `1px solid #E2E8F0`,
        borderTopWidth: 3,
        borderTopColor: color,
        boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        cursor: onClick ? 'pointer' : 'default',
        transition: 'transform 0.15s ease'
      }}
    >
      <div style={{ fontSize: 20, fontWeight: 800, color, lineHeight: 1.1, marginBottom: 4 }}>{value}</div>
      <div style={{ fontSize: 10, color: '#94A3B8', fontWeight: 600, letterSpacing: 0.3, textTransform: 'uppercase' }}>
        {label}
      </div>
    </div>
  );
}




