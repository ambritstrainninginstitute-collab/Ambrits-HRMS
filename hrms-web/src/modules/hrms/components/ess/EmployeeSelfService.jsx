import { safeHttpUrl } from '../../../../utils/safeUrl';
import React, { useMemo, useState, useEffect, useRef } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import PayslipPrint from '../payroll/PayslipPrint';
import PayslipArchive from '../payroll/PayslipArchive';
import { essPayslipState, dmy } from '../payroll/payslipArchiveRows';
import LeaveApplyModal from '../leave/LeaveApplyModal';
import { useHrmsConfig } from '../../config/HrmsConfig';
import { db } from '../../services/HrmsDataAdapter';
import { ownIds, isInactiveEmployee } from '../../services/hrmsAccountUtils';
import { sentLetters } from '../letters/letterStatus';
import { checkInDate, isLateBeyondGrace } from '../../services/attendanceRules';
import { buildLeaveBalanceRows } from '../../services/leaveLedger';
import { toast } from '../../../../components/Toast';
import AttendanceService from '../../../../services/AttendanceService';
import { useAuth } from '../../../../context/AuthContext';
import {
  initialLeaveTypes,

  HELPDESK_CATEGORIES,
} from '../../mockData';
import { getDynamicHolidays, holidayAppliesTo } from '../../services/HrmsHolidayService';
import { helpdeskTicketSchema } from '../../schemas/hrmsSchemas';
import { correctionPatch } from '../../services/attendanceCorrection';

// Paid rows keep the net actually paid; otherwise the admin sheet's own formula (HRA, allowances, statutory, loans).

// Mirrors EmployeeDocuments.jsx — same limits on both upload paths.
const DOC_ALLOWED_TYPES = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'image/jpeg', 'image/png'];
const DOC_MAX_SIZE = 10 * 1024 * 1024;

// LeaveApplyModal speaks 'casual'/'sick'; every other module keys off CL/SL.
const ESS_LEAVE_TYPE_CODES = { casual: 'CL', sick: 'SL' };

const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';
const fmtClock = (d) => d.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' });

/**
 * MODULE 8 — Employee Self-Service (ESS)
 * Faculty members can: view/edit permitted profile info,
 * check attendance history, apply for leave, view balances, download payslips,
 * upload documents, view holidays, raise HR requests and read announcements.
 */
export default function EmployeeSelfService({
  currentEmployee,
  employees = [],
  onUpdateProfile,
  isAdmin = false,
  loading = false,
  isLeaveModalOpen: isLeaveModalOpenProp,
  onCloseLeaveModal,
  onNavigateToLeaves,
}) {
  const staff = useMemo(() => (employees || []), [employees]);
  const [selectedEmpId, setSelectedEmpId] = useState(
    currentEmployee?.employeeId || null
  );

  const emp = useMemo(() => {
    // Only administrators can switch between different employee personas
    if (isAdmin && selectedEmpId) {
      const match = staff.find((e) => e.employeeId === selectedEmpId || e.id === selectedEmpId);
      if (match) return match;
    }
    if (currentEmployee) return currentEmployee;
    // Don't fall back to a random employee — return null so we render an honest empty state
    return null;
  }, [staff, selectedEmpId, currentEmployee, isAdmin]);

  const { config } = useHrmsConfig();
  const isEmergencyMode = Boolean(config?.allowManualWebPunch ?? config?.calendarPolicy?.allowManualWebPunch);

  const [todayRecord, setTodayRecord] = useState(null);
  const [isPunching, setIsPunching] = useState(false);

  useEffect(() => {
    if (!emp) return undefined;
    return AttendanceService.subscribeToTodayRecord(emp, (rec) => {
      setTodayRecord(rec);
    });
  }, [emp]);

  const hasCheckInToday = Boolean(todayRecord && (todayRecord.checkInTime || todayRecord.checkInTimeMs || todayRecord.inTime));
  const hasCheckOutToday = Boolean(todayRecord && (todayRecord.checkOutTime || todayRecord.checkOutTimeMs || todayRecord.outTime));

  const todayCheckInTimeStr = useMemo(() => {
    if (!todayRecord) return null;
    const dt = checkInDate(todayRecord, new Date().toISOString().slice(0, 10));
    return dt ? fmtClock(dt) : (todayRecord.inTimeStr || 'Recorded');
  }, [todayRecord]);

  const todayCheckOutTimeStr = useMemo(() => {
    if (!todayRecord) return null;
    const dt = checkInDate({ checkInTime: todayRecord.checkOutTime, checkInTimeMs: todayRecord.checkOutTimeMs }, new Date().toISOString().slice(0, 10));
    return dt ? fmtClock(dt) : (todayRecord.outTimeStr || 'Recorded');
  }, [todayRecord]);

  const handleEmergencyCheckIn = async () => {
    if (!emp) return;
    setIsPunching(true);
    try {
      // The rules want the login's uid as userId; emp.id can be the HR record key (AMB-001), so uid first like the other ESS writes.
      const uid = emp.uid || emp.authUid || emp.id || emp.employeeId;
      await AttendanceService.webPunchCheckIn(uid, emp.name, emp);
      toast.success('Check-In Recorded', 'Emergency web check-in has been logged for today.');
    } catch (err) {
      console.error('[ESS] Emergency check-in error:', err);
      toast.error('Check-In Failed', err?.message || 'Could not record emergency check-in');
    } finally {
      setIsPunching(false);
    }
  };

  // Work from home: HR gives the person the permission (users/{uid}.allowWFH, set in Shift rules or the profile). Only for the
  // logged-in person's own page, never an admin looking at someone else, and not while Emergency Web Mode already offers a punch.
  const { user: authUser, profile: login } = useAuth();
  const wfhOn = Boolean(login?.allowWFH) && !isEmergencyMode && Boolean(emp) && String(login?.employeeId || '') === String(emp.employeeId || '');
  const handleWfhCheckIn = async () => {
    setIsPunching(true);
    try {
      await AttendanceService.wfhCheckIn(authUser?.uid || emp.uid || emp.id, emp.name, emp);
      toast.success('Check-In Recorded', 'Work-from-home check-in has been logged for today.');
    } catch (err) {
      console.error('[ESS] WFH check-in error:', err);
      toast.error('Check-In Failed', err?.message || 'Could not record the check-in');
    } finally { setIsPunching(false); }
  };
  const handleWfhCheckOut = async () => {
    setIsPunching(true);
    try {
      await AttendanceService.checkOut(todayRecord || authUser?.uid || emp.id);
      toast.success('Check-Out Recorded', 'Work-from-home check-out has been logged for today.');
    } catch (err) {
      console.error('[ESS] WFH check-out error:', err);
      toast.error('Check-Out Failed', err?.message || 'Could not record the check-out');
    } finally { setIsPunching(false); }
  };

  const handleEmergencyCheckOut = async () => {
    if (!emp) return;
    setIsPunching(true);
    try {
      const target = todayRecord || emp.id || emp.uid || emp.employeeId;
      await AttendanceService.checkOut(target);
      toast.success('Check-Out Recorded', 'Emergency web checkout has been logged for today.');
    } catch (err) {
      console.error('[ESS] Emergency checkout error:', err);
      toast.error('Check-Out Failed', err?.message || 'Could not record emergency checkout');
    } finally {
      setIsPunching(false);
    }
  };

  const [profile, setProfile] = useState({
    phone: emp ? emp.phone : '',
    address: emp ? emp.address : '',
    emergencyContact: emp && emp.emergencyContact ? (emp.emergencyContact.phone || emp.emergencyContact) : '',
  });
  const [editOpen, setEditOpen] = useState(false);
  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isSubmittingTicket, setIsSubmittingTicket] = useState(false);
  const [payslipOpen, setPayslipOpen] = useState(false);
  const [profileErrors, setProfileErrors] = useState({});
  const [ticketErrors, setTicketErrors] = useState({});

  const handleSaveProfile = async () => {
    const pErrors = {};
    if (profile.phone && !/^(\+91[\s-]?)?[0-9]{10}$/.test(profile.phone)) {
      pErrors.phone = 'Phone must be a valid 10-digit number';
    }
    if (profile.emergencyContact && !/^(\+91[\s-]?)?[0-9]{10}$/.test(profile.emergencyContact)) {
      pErrors.emergencyContact = 'Emergency contact must be a valid 10-digit number';
    }
    if (profile.address && profile.address.length > 250) {
      pErrors.address = 'Address must not exceed 250 characters';
    }
    if (Object.keys(pErrors).length > 0) {
      setProfileErrors(pErrors);
      toast.error('Validation Error', Object.values(pErrors)[0]);
      return;
    }
    setProfileErrors({});

    const patch = {
      phone: profile.phone,
      address: profile.address,
      emergencyContact: profile.emergencyContact,
    };
    setIsSavingProfile(true);
    try {
      if (emp && db.updateEmployee) {
        await db.updateEmployee(emp.id || emp.employeeId, patch);
      }
      if (typeof onUpdateProfile === 'function' && emp) {
        onUpdateProfile(emp.id || emp.employeeId, patch);
      }
      toast.success('Profile Saved', 'Personal contact details updated');
      setEditOpen(false);
    } catch (err) {
      console.warn('[EmployeeSelfService] Failed to save profile updates:', err);
      toast.error('Save Failed', err?.message || 'Could not update profile details');
    } finally {
      setIsSavingProfile(false);
    }
  };
  const [ticketForm, setTicketForm] = useState({ category: HELPDESK_CATEGORIES[0], subject: '', detail: '' });
  const [myTickets, setMyTickets] = useState([]);
  const [docRows, setDocRows] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    if (typeof db.subscribeToAnnouncements !== 'function') return;
    return db.subscribeToAnnouncements(setAnnouncements);
  }, []);

  // Dynamic Holidays
  const [holidays, setHolidays] = useState(() => getDynamicHolidays());
  const myHolidays = holidays.filter((h) => holidayAppliesTo(h, emp?.employeeId));
  useEffect(() => {
    const onUpdate = (e) => {
      if (e?.detail && Array.isArray(e.detail)) setHolidays(e.detail);
      else setHolidays(getDynamicHolidays());
    };
    window.addEventListener('ambrits_holidays_updated', onUpdate);
    return () => window.removeEventListener('ambrits_holidays_updated', onUpdate);
  }, []);

  useEffect(() => {
    if (emp) {
      setProfile({
        phone: emp.phone || '',
        address: emp.address || '',
        emergencyContact: emp.emergencyContact?.phone || (typeof emp.emergencyContact === 'string' ? emp.emergencyContact : ''),
      });
      // Load documents already on file. This used to reset to [] and only ever
      // show what was uploaded in the current session, so every previously
      // uploaded document vanished from "My Documents" on reload.
      setDocRows([]);
      db.getDocuments?.(emp.employeeId).then(rows => setDocRows(rows || [])).catch(() => {});
    }
  }, [emp]);

  // Letters HR has sent to this employee, with how they were sent. Read-only: only HR changes the status.
  const [myLetters, setMyLetters] = useState([]);
  useEffect(() => {
    if (!emp) return undefined;
    return db.subscribeToMyLetters((rows) => setMyLetters(sentLetters(rows)), { employeeIds: ownIds(emp) });
  }, [emp]);

  useEffect(() => {
    if (!emp) return undefined;
    return db.subscribeHelpdeskTickets(
      (tickets) => setMyTickets(tickets.filter(t => t.employeeId === emp.employeeId)),
      { employeeIds: ownIds(emp) });
  }, [emp]);

  // STRICT READ-ONLY TAP: Live attendance & leaves for current faculty member
  const [liveAttendance, setLiveAttendance] = useState([]);
  const [liveLeaves, setLiveLeaves] = useState([]);
  const [internalLeaveModalOpen, setInternalLeaveModalOpen] = useState(false);
  const isLeaveModalOpen = isLeaveModalOpenProp !== undefined ? isLeaveModalOpenProp : internalLeaveModalOpen;
  const setIsLeaveModalOpen = (open) => {
    setInternalLeaveModalOpen(open);
    if (!open && onCloseLeaveModal) onCloseLeaveModal();
  };
  const [isUploadingDoc, setIsUploadingDoc] = useState(false);
  const docInputRef = useRef(null);
  const [livePayroll, setLivePayroll] = useState([]);
  const [corr, setCorr] = useState({ date: '', inTime: '', outTime: '', reason: '' });
  const submitCorrection = async (e) => {
    e.preventDefault();
    try {
      if (!corr.reason.trim()) throw new Error('Give a reason.');
      await db.requestAttendanceCorrection({
        ...corr,
        ...correctionPatch(corr),
        userId: emp.uid || emp.authUid || emp.id, // attendance record doc id, same key the admin edit modal writes
        employeeName: emp.name,
      });
      setCorr({ date: '', inTime: '', outTime: '', reason: '' });
      toast.success('Request sent', 'HR will review your attendance correction.');
    } catch (err) {
      toast.error('Not sent', err?.message || 'Could not send the request');
    }
  };

  useEffect(() => {
    let active = true;
    if (!emp) return;
    const myEmpId = String(emp.employeeId || emp.id || '').trim().toLowerCase();
    const myName = String(emp.name || '').trim().toLowerCase();

    db.getPayrollRecords(undefined, { employeeIds: ownIds(emp) }).then((rows) => {
      if (active && Array.isArray(rows)) {
        // Confine client-side payroll state to the authenticated user's record
        const myRecord = rows.find(r => 
          String(r.employeeId || r.id || '').trim().toLowerCase() === myEmpId ||
          String(r.name || '').trim().toLowerCase() === myName
        );
        setLivePayroll(myRecord ? [myRecord] : []);
      }
    }).catch(() => {});
    return () => { active = false; };
  }, [emp]);

  useEffect(() => {
    let active = true;
    let unsubLeaves = null;
    if (!emp) return;

    const endKey = new Date().toISOString().split('T')[0];
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);
    const startKey = startDate.toISOString().split('T')[0];

    AttendanceService.getRecordsInRange(startKey, endKey).then((rangeRecords) => {
      if (!active) return;
      const myEmpId = emp.employeeId;
      const myUid = emp.id;
      const myNameLower = (emp.name || '').toLowerCase().trim();

      const userRecords = [];
      Object.entries(rangeRecords || {}).forEach(([dateStr, dayMap]) => {
        if (!dayMap || typeof dayMap !== 'object') return;
        let foundRec = null;
        if (myUid && dayMap[myUid]) foundRec = dayMap[myUid];
        else if (myEmpId && dayMap[myEmpId]) foundRec = dayMap[myEmpId];
        else {
          for (const key of Object.keys(dayMap)) {
            const r = dayMap[key];
            if (!r) continue;
            if (r.employeeId === myEmpId || r.uid === myUid) { foundRec = r; break; }
            if (r.name && r.name.toLowerCase().trim() === myNameLower) { foundRec = r; break; }
          }
        }
        if (foundRec) {
          // Records store checkInTime/checkOutTime (same fields the admin
          // screens read). The old clockIn/inTime lookups never matched, so
          // every row showed blank times. Lateness is re-derived against the
          // employee's own grace, never the device's raw 'late' flag.
          const inAt = checkInDate(foundRec, dateStr);
          const outAt = checkInDate({ checkInTime: foundRec.checkOutTime, checkInTimeMs: foundRec.checkOutTimeMs }, dateStr);
          const rawLate = foundRec.isLate || foundRec.status === 'late';
          const isLate = rawLate && isLateBeyondGrace(emp, foundRec, dateStr, new Date(`${dateStr}T12:00:00`));
          const isPresent = foundRec.status === 'present' || !!inAt || rawLate;
          userRecords.push({
            id: `${dateStr}_${myEmpId}`,
            date: dateStr,
            inTime: inAt ? fmtClock(inAt) : foundRec.inTimeStr || null,
            outTime: outAt ? fmtClock(outAt) : foundRec.outTimeStr || null,
            status: isLate ? 'Late' : isPresent ? 'Present' : 'Absent',
          });
        }
      });
      userRecords.sort((a, b) => b.date.localeCompare(a.date));
      if (userRecords.length > 0) {
        setLiveAttendance(userRecords);
      }
    }).catch((e) => console.warn('[ESS] Live attendance range fetch error:', e));

    // Live subscription, not a one-time read: the employee must see an
    // approval/rejection land without reloading the page. The old fetch also
    // guarded on `leaves.length > 0`, so a genuinely empty list could never
    // clear a stale one.
    if (typeof db.subscribeToLiveLeaves === 'function') {
      unsubLeaves = db.subscribeToLiveLeaves((leaves) => {
        if (active) setLiveLeaves(Array.isArray(leaves) ? leaves : []);
      }, { employeeIds: ownIds(emp) });
    } else {
      db.getLiveLeaves().then((leaves) => {
        if (active) setLiveLeaves(Array.isArray(leaves) ? leaves : []);
      }).catch((e) => console.warn('[ESS] Live leaves read:', e));
    }

    return () => {
      active = false;
      if (typeof unsubLeaves === 'function') unsubLeaves();
    };
  }, [emp]);

  const myLeave = useMemo(() => {
    if (!emp) return [];
    // Same ids the query is scoped to — includes the auth uid the mobile app
    // files leave under. Name matching is gone: names are not identities.
    const ids = ownIds(emp);
    return liveLeaves.filter((r) => ids.includes(r.employeeId));
  }, [liveLeaves, emp]);

  const myAttendance = useMemo(() => {
    if (liveAttendance.length > 0) return liveAttendance;
    return [];
  }, [liveAttendance, emp]);

  // Paid (archived) payslips: the only ones an employee can see or download.
  const [myArchived, setMyArchived] = useState([]);
  useEffect(() => {
    if (!emp) return undefined;
    let live = true;
    db.getPayslips({ employeeIds: ownIds(emp) }).then((r) => live && setMyArchived(r || [])).catch(() => live && setMyArchived([]));
    return () => { live = false; };
  }, [emp]);

  const myPayslip = useMemo(() => {
    if (!emp) return null;
    const matchLive = livePayroll.find((r) => r.employeeId === emp.employeeId || r.name === emp.name);
    if (matchLive) return matchLive;
    return null;
  }, [livePayroll, emp]);

  // An employee record with no leaveBalance field is normal (Hikvision
  // auto-provisioned staff never get one), so default every key rather than
  // only guarding on `emp` — reading .casual off undefined crashed the page.
  const myBalance = { casual: 0, sick: 0, unpaid: 0, ...(emp?.leaveBalance || {}) };

  // Full leave-balance ledger across all 8 leave types.
  //
  // The stored leaveBalance on the employee doc is the single source of truth:
  // applyLeaveBalanceDelta() in HrmsFirestoreAdapter already deducts it inside
  // a transaction the moment a request is approved. This view therefore READS
  // that balance rather than recomputing it — the old version subtracted the
  // approved days a second time on top of an already-decremented balance, so
  // the same leave type showed 6 in the KPI tile and 4 in this ledger.
  //
  // Types with no stored bucket (EL/AL/ML/PL/COMP all map to 'unpaid' via
  // resolveBalanceField) have no per-type tracking yet, so they show their
  // full quota. Pending days are surfaced separately and never deducted,
  // because an unapproved request has not consumed anything.
  //
  // "Used" is always counted from APPROVED requests this year — never
  // quota − stored balance. That subtraction showed "30 used" Loss of Pay and
  // "10 used" Earned Leave to staff who took none: stored balances were never
  // seeded from these quotas, and `unpaid` is a running count of unpaid days
  // taken (0 = none), not a remaining balance.
  // Same quotas as the Leave page: Settings → Leave policy (otherwise ESS showed the built-in Sick 8 / Earned 10).
  const [leavePolicy, setLeavePolicy] = useState(null);
  useEffect(() => { db.getLeavePolicy?.().then((p) => p && setLeavePolicy(p)).catch(() => {}); }, []);
  const leaveBalanceRows = useMemo(
    () => buildLeaveBalanceRows(initialLeaveTypes, emp?.leaveBalance, myLeave, String(new Date().getFullYear()), emp?.customLeaves, leavePolicy, emp?.joiningDate),
    [emp, myLeave, leavePolicy]
  );

  if (!emp) {
    // Only claim "loading" while the employee subscription is genuinely still
    // resolving. An empty roster after loading finished is a real empty state,
    // not a spinner — the old `staff.length === 0` gate span forever whenever
    // the read failed (e.g. denied rules), which is what testers reported.
    if (loading) {
      return (
        <div style={{ padding: '40px 20px', textAlign: 'center', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
          <div style={{ fontSize: '32px', marginBottom: '8px' }}>⏳</div>
          <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1f2937', margin: '0 0 4px' }}>Loading Employee Profile...</h3>
          <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>Connecting to Ambrits staff repository.</p>
        </div>
      );
    }
    if (staff.length === 0) {
      return (
        <div className="hrms-banner-info">
          No staff records could be loaded. If this persists, your account may not
          have permission to read the employee directory — ask your HR admin.
        </div>
      );
    }
    return (
      <div className="hrms-banner-info">
        No active employee matched your session. Please select an employee profile to view ESS.
      </div>
    );
  }

  const submitTicket = async (e) => {
    e.preventDefault();

    // ── Real Zod Validation ──
    const validation = helpdeskTicketSchema.safeParse({
      employeeName: emp.name || 'Faculty Member',
      category: ticketForm.category,
      subject: ticketForm.subject ? ticketForm.subject.trim() : '',
      detail: ticketForm.detail || '',
      priority: 'Medium',
    });

    if (!validation.success) {
      const errMap = {};
      validation.error.issues.forEach((issue) => {
        const key = issue.path[0];
        if (!errMap[key]) errMap[key] = issue.message;
      });
      setTicketErrors(errMap);
      toast.error('Validation Error', validation.error.issues[0]?.message || 'Please check ticket details.');
      return;
    }
    setTicketErrors({});

    const newTicket = {
      employeeId: emp.employeeId,
      employeeName: emp.name,
      category: ticketForm.category,
      subject: ticketForm.subject.trim(),
      detail: ticketForm.detail,
      priority: 'Medium',
      status: 'Open',
      openedAt: new Date().toISOString().slice(0, 10),
      assignedTo: null,
      resolvedAt: null,
      resolution: null,
    };
    setIsSubmittingTicket(true);
    try {
      if (db.createHelpdeskTicket) {
        await db.createHelpdeskTicket(newTicket); // the live subscription lists it
      } else {
        setMyTickets((prev) => [{ id: `HRQ-${prev.length + 10}`, ...newTicket }, ...prev]);
      }
      setTicketForm({ category: ticketForm.category, subject: '', detail: '' });
      toast.success('Ticket Submitted', 'Helpdesk request registered');
    } catch (err) {
      console.warn('Failed to submit ticket:', err);
      toast.error('Submission Failed', err?.message || 'Could not submit helpdesk ticket');
    } finally {
      setIsSubmittingTicket(false);
    }
  };

  // Real upload. Same trust-boundary validation as the HR-side vault
  // (EmployeeDocuments.jsx): type + size are checked before anything is sent.
  const handleUploadPick = async (e) => {
    const file = e.target?.files?.[0];
    e.target.value = ''; // let the same file be re-picked after a failure
    if (!file || !emp) return;

    if (!DOC_ALLOWED_TYPES.includes(file.type)) {
      toast.error('Invalid Type', 'Only PDF, DOCX, JPG and PNG are allowed.');
      return;
    }
    if (file.size > DOC_MAX_SIZE) {
      toast.error('File too large', 'Maximum file size is 10MB.');
      return;
    }

    setIsUploadingDoc(true);
    try {
      const saved = await db.uploadDocument(file, {
        employeeId: emp.employeeId,
        name: file.name,
        category: 'Certificates',
        access: 'HR + Employee',
        sizeKb: Math.round(file.size / 1024),
      });
      setDocRows((prev) => [saved, ...prev]);
      toast.success('Upload Successful', `"${file.name}" added to your documents.`);
    } catch (err) {
      console.warn('[ESS] Document upload failed:', err);
      toast.error('Upload Failed', err?.message || 'Could not upload document.');
    } finally {
      setIsUploadingDoc(false);
    }
  };

  // Apply for leave. Field names are mapped to the canonical leaveRequests
  // shape the adapter expects (fromDate/toDate/days/type) — the modal's own
  // payload uses different names and 'casual'/'sick' instead of CL/SL, which
  // would silently persist days:1 and a leave type nothing else matches.
  const handleApplyLeave = async (form) => {
    // No optimistic prepend: subscribeToLiveLeaves delivers this same doc a
    // moment later, and adding it manually rendered the same id twice.
    await db.addLeaveRequest({
      employeeId: emp.employeeId,
      name: emp.name,
      type: ESS_LEAVE_TYPE_CODES[form.leaveType] || 'CL',
      fromDate: form.startDate,
      toDate: form.endDate,
      days: form.totalDeductionDays || form.requestedDays || 1,
      reason: form.reason,
      status: 'Pending_Manager',
      approvalStatus: 'Pending_Manager',
      appliedAt: new Date().toISOString().slice(0, 10),
      isSandwich: !!form.isSandwich,
      halfDaySession: form.halfDaySession || null,
    });
    toast.success('Leave Applied', 'Your request was sent to your manager for approval.');
  };

  if (!emp) {
    return (
      <div style={{ padding: '3rem', textAlign: 'center', color: 'var(--text-muted)' }}>
        <p style={{ fontSize: '1.1rem', marginBottom: '0.5rem' }}>Profile not set up yet</p>
        <p style={{ fontSize: '0.85rem' }}>Ask your HR admin to link your employee record to your login.</p>
      </div>
    );
  }

  return (
    <div className="hrms-mod-grid">
      {/* ── Admin Switcher Strip if multi-staff (ADMIN ONLY) ── */}
      {isAdmin && staff.length > 1 && (
        <div className="hrms-card hrms-span-2" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '10px 16px', background: '#f9fafb', border: '1px solid #e5e7eb' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: '#4b5563' }}>
            <HrmsIcon name="user" size={16} />
            <span>Viewing Employee Self-Service as: <strong>{emp.name}</strong> (<code>{emp.employeeId}</code>)</span>
          </div>
          <select
            className="hrms-stage-select"
            value={selectedEmpId}
            onChange={(e) => setSelectedEmpId(e.target.value)}
            style={{ maxWidth: 280 }}
          >
            {staff.filter((e) => !isInactiveEmployee(e)).map((e) => (
              <option key={e.employeeId} value={e.employeeId}>{e.name} ({e.employeeId})</option>
            ))}
          </select>
        </div>
      )}

      {wfhOn && (
        <div className="hrms-card hrms-span-2" data-testid="wfh-card" style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
          <div>
            <h3 className="hrms-card-title" style={{ margin: 0 }}>Work from home</h3>
            <p className="hrms-card-desc" style={{ margin: '2px 0 0' }}>HR has allowed you to clock in from home. Your attendance is marked as work from home.</p>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            {!hasCheckInToday ? (
              <button type="button" className="hrms-btn-sm btn-pay" data-testid="wfh-checkin-btn" disabled={isPunching} onClick={handleWfhCheckIn}>
                {isPunching ? 'Clocking in…' : 'WFH Check In'}
              </button>
            ) : (
              <>
                <span style={{ fontSize: 13 }}>Clocked in {todayCheckInTimeStr}{hasCheckOutToday ? ` · out ${todayCheckOutTimeStr}` : ''}</span>
                {!hasCheckOutToday && (
                  <button type="button" className="hrms-btn-sm btn-undo" data-testid="wfh-checkout-btn" disabled={isPunching} onClick={handleWfhCheckOut}>
                    {isPunching ? 'Clocking out…' : 'WFH Check Out'}
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      )}

      {/* ── Emergency Web Punch Banner (Active when Admin enables Emergency Web Mode) ── */}
      {isEmergencyMode && (
        <div
          className="hrms-card hrms-span-2 hrms-emergency-web-banner"
          style={{
            background: 'linear-gradient(135deg, #FFFBEB 0%, #FEF2F2 100%)',
            border: '1.5px solid #F87171',
            borderRadius: '12px',
            padding: '16px 22px',
            boxShadow: '0 4px 14px rgba(220, 38, 38, 0.08)',
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
              <div
                style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  background: '#FEE2E2',
                  color: '#DC2626',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '22px',
                  flexShrink: 0,
                }}
              >
                ⚠️
              </div>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <span
                    style={{
                      background: '#DC2626',
                      color: '#FFFFFF',
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '2px 8px',
                      borderRadius: '99px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px',
                    }}
                  >
                    Emergency Web Mode Active
                  </span>
                  <span style={{ fontSize: '13px', color: '#6B7280', fontWeight: 600 }}>
                    {new Date().toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' })}
                  </span>
                </div>
                <div style={{ fontSize: '15px', fontWeight: 700, color: '#111827', marginTop: '4px' }}>
                  Biometric Terminal Outage Override
                </div>
                <p style={{ margin: '2px 0 0', fontSize: '13px', color: '#4B5563' }}>
                  Hardware biometric device offline or LAN down. Clock your attendance directly from this portal.
                </p>
              </div>
            </div>

            {/* Emergency Action Buttons */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              {!hasCheckInToday ? (
                <button
                  type="button"
                  className="hrms-btn"
                  onClick={handleEmergencyCheckIn}
                  disabled={isPunching}
                  style={{
                    background: '#16A34A',
                    borderColor: '#15803D',
                    color: '#FFFFFF',
                    fontWeight: 700,
                    padding: '10px 20px',
                    fontSize: '14px',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                    borderRadius: '8px',
                    cursor: isPunching ? 'not-allowed' : 'pointer',
                    boxShadow: '0 2px 6px rgba(22, 163, 74, 0.3)',
                  }}
                >
                  <HrmsIcon name="clock" size={16} />
                  <span>{isPunching ? 'Clocking In...' : '🕒 Emergency Web Clock-In'}</span>
                </button>
              ) : !hasCheckOutToday ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
                  <div
                    style={{
                      background: '#DCFCE7',
                      border: '1px solid #86EFAC',
                      color: '#166534',
                      padding: '8px 14px',
                      borderRadius: '8px',
                      fontSize: '13px',
                      fontWeight: 600,
                    }}
                  >
                    ✓ Clocked In: <strong>{todayCheckInTimeStr}</strong> {todayRecord?.emergencyWebPunch ? '(Web)' : '(Biometric Hardware)'}
                  </div>
                  <button
                    type="button"
                    className="hrms-btn"
                    onClick={handleEmergencyCheckOut}
                    disabled={isPunching}
                    style={{
                      background: '#DC2626',
                      borderColor: '#B91C1C',
                      color: '#FFFFFF',
                      fontWeight: 700,
                      padding: '10px 20px',
                      fontSize: '14px',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '8px',
                      borderRadius: '8px',
                      cursor: isPunching ? 'not-allowed' : 'pointer',
                      boxShadow: '0 2px 6px rgba(220, 38, 38, 0.3)',
                    }}
                  >
                    <HrmsIcon name="logout" size={16} />
                    <span>{isPunching ? 'Clocking Out...' : '🚪 Emergency Web Clock-Out'}</span>
                  </button>
                </div>
              ) : (
                <div
                  style={{
                    background: '#F0FDF4',
                    border: '1.5px solid #86EFAC',
                    color: '#166534',
                    padding: '8px 16px',
                    borderRadius: '8px',
                    fontSize: '13px',
                    fontWeight: 700,
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px',
                  }}
                >
                  <span>✓ Today’s Attendance Completed:</span>
                  <span>{todayCheckInTimeStr} – {todayCheckOutTimeStr}</span>
                  {todayRecord?.totalHours ? <span>({todayRecord.totalHours}h)</span> : null}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── ESS header card: profile snapshot ── */}
      <div className="hrms-card hrms-ess-head">
        {emp.avatar ? (
          <img className="hrms-ess-avatar" src={emp.avatar} alt={emp.name} />
        ) : (
          <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#0a4ca3', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 'bold', fontSize: '20px', flexShrink: 0 }}>
            {emp.name?.split(' ').map((n) => n[0]).join('').slice(0, 2) || 'EM'}
          </div>
        )}
        <div className="hrms-ess-id">
          <h3 className="hrms-card-title">{emp.name}</h3>
          <div className="hrms-ess-meta">
            <code>{emp.employeeId}</code>
            <span>{emp.designation}</span>
            <span className="hrms-dept-pill">{emp.department}</span>
            <span className={`hrms-badge ${['Active', 'Confirmed'].includes(emp.status) ? 'badge-paid' : 'badge-draft'}`}>{emp.status}</span>
          </div>
          <div className="hrms-ess-contact">
            {emp.email && <span><HrmsIcon name="mail" size={13} /> {emp.email}</span>}
            {profile.phone && <span><HrmsIcon name="phone" size={13} /> {profile.phone}</span>}
            {emp.workLocation && <span><HrmsIcon name="mapPin" size={13} /> {emp.workLocation}</span>}
          </div>
        </div>
        <button type="button" className="hrms-btn-sm btn-primary" onClick={() => setEditOpen(!editOpen)}>
          {editOpen ? 'Close Editor' : 'Update Permitted Info'}
        </button>
      </div>

      {/* ── Permitted profile editor ── */}
      {editOpen && (
        <div className="hrms-card hrms-span-2">
          <h3 className="hrms-card-title"><HrmsIcon name="idCard" size={16} /> Update Permitted Information</h3>
          <p className="hrms-card-desc">Only phone, address and emergency contact are self-editable. Name, salary and bank changes require HR.</p>
          <div className="hrms-form-2col">
            <label>Phone
              <input
                type="text"
                className="hrms-cell-input"
                style={profileErrors.phone ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
                value={profile.phone}
                onChange={(e) => {
                  setProfile({ ...profile, phone: e.target.value });
                  if (profileErrors.phone) setProfileErrors(p => ({ ...p, phone: null }));
                }}
              />
              {profileErrors.phone && (
                <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                  {profileErrors.phone}
                </span>
              )}
            </label>
            <label>Emergency Contact
              <input
                type="text"
                className="hrms-cell-input"
                style={profileErrors.emergencyContact ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
                value={profile.emergencyContact}
                onChange={(e) => {
                  setProfile({ ...profile, emergencyContact: e.target.value });
                  if (profileErrors.emergencyContact) setProfileErrors(p => ({ ...p, emergencyContact: null }));
                }}
              />
              {profileErrors.emergencyContact && (
                <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                  {profileErrors.emergencyContact}
                </span>
              )}
            </label>
            <label className="hrms-form-full">Address
            <input
              type="text"
              className="hrms-cell-input"
              style={profileErrors.address ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
              value={profile.address}
              onChange={(e) => {
                setProfile({ ...profile, address: e.target.value });
                if (profileErrors.address) setProfileErrors(p => ({ ...p, address: null }));
              }}
            />
            {profileErrors.address && (
              <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                {profileErrors.address}
              </span>
            )}
            </label>
          </div>
          <button type="button" className="hrms-btn-sm btn-primary hrms-submit-btn hrms-form-save" onClick={handleSaveProfile}>Save Changes</button>
        </div>
      )}

      {/* ── Quick stats ── */}
      <div className="hrms-kpi-card">
        <span className="hrms-kpi-label">Casual Leave Left</span>
        <span className="hrms-kpi-val">{myBalance.casual}</span>
        <span className="hrms-kpi-sub">Sick {myBalance.sick} · LOP {leaveBalanceRows.find((r) => r.id === 'LOP')?.used ?? 0} used</span>
      </div>
      {(() => {
        const { latest, pending } = essPayslipState(myPayslip, myArchived);
        return (
          <div className="hrms-kpi-card">
            <span className="hrms-kpi-label">Latest Payslip{latest ? ` (${latest.cycleLabel || latest.monthKey})` : ''}</span>
            <span className="hrms-kpi-val hrms-kpi-money" data-testid="ess-payslip-net">{latest ? inr(latest.netPay) : '—'}</span>
            {latest?.paidDate && <span className="hrms-kpi-sub">Paid on {dmy(latest.paidDate)}{latest.payMethod ? ` · ${latest.payMethod}` : ''}</span>}
            {pending && (
              <span className="hrms-kpi-sub" data-testid="ess-payslip-pending" style={{ color: '#b45309', fontWeight: 600 }}>
                Payslip for {pending} not generated yet: salary not marked as paid. Please contact HR.
              </span>
            )}
            {latest && (
              <button type="button" className="hrms-btn-sm btn-print hrms-kpi-action" onClick={() => setPayslipOpen(true)}>
                <HrmsIcon name="downloadIn" size={13} /> Download Payslip
              </button>
            )}
          </div>
        );
      })()}
      <div className="hrms-kpi-card">
        <span className="hrms-kpi-label">Open HR Requests</span>
        <span className="hrms-kpi-val">{myTickets.filter((t) => t.status !== 'Resolved').length}</span>
        <span className="hrms-kpi-sub">{myTickets.length} lifetime</span>
      </div>

      {emp && <PayslipArchive employeeIds={ownIds(emp)} requester={{ userId: emp.uid || emp.authUid || emp.id, employeeId: emp.employeeId, employeeName: emp.name }} />}

      {/* ── My leave balance (all 8 types) ── */}
      <div className="hrms-card hrms-span-2">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 10 }}>
          <div>
            <h3 className="hrms-card-title">
              <HrmsIcon name="wallet" size={16} /> My Leave Balance — All Types
              <span className="hrms-count-chip">Cycle 2026</span>
            </h3>
            <p className="hrms-card-desc">
              Quota, consumed and remaining for every leave type. Approved
              applications deduct here automatically; Loss of Pay and Compensatory
              Off have no annual cap.
            </p>
          </div>
          {typeof onNavigateToLeaves === 'function' && (
            <button
              type="button"
              className="hrms-btn-sm btn-primary"
              onClick={onNavigateToLeaves}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <HrmsIcon name="calendar" size={13} /> Full Leave Portal &amp; Apply →
            </button>
          )}
        </div>

        <div className="hrms-ess-balance-grid">
          {leaveBalanceRows.map((t) => (
            <div key={t.id} className="hrms-ess-balance-card" style={{ borderLeftColor: t.color }}>
              <div className="hrms-ess-balance-head">
                <span className="hrms-ess-balance-name">{t.name}</span>
                <span className="hrms-ess-balance-left" style={{ color: t.color }}>
                  {t.remaining != null ? `${t.remaining} left` : t.paid ? 'As earned' : 'No cap'}
                </span>
              </div>
              <div className="hrms-progress-bar hrms-progress-thin">
                <div className="hrms-progress-fill" style={{ width: `${t.pct}%`, background: t.color }} />
              </div>
              <div className="hrms-ess-balance-meta">
                <span>{t.used} used</span>
                {t.pendingDays > 0 && (
                  <span className="hrms-ess-balance-pending">{t.pendingDays} pending</span>
                )}
                <span>{t.quota != null ? `of ${t.quota} / yr` : t.paid ? 'paid' : 'unpaid'}</span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── My attendance ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="clock" size={16} /> My Recent Attendance</h3>
        <div className="hrms-table-container hrms-table-flush">
          <table className="hrms-table">
            <thead><tr><th>Date</th><th>In</th><th>Out</th><th>Status</th></tr></thead>
            <tbody>
              {myAttendance.map((a) => (
                <tr key={a.id}>
                  <td>{fmtDate(a.date)}</td>
                  <td>{a.inTime || '—'}</td>
                  <td>{a.outTime || '—'}</td>
                  <td><span className={`hrms-badge ${a.status === 'Present' ? 'badge-paid' : a.status === 'Late' ? 'badge-draft' : 'badge-danger'}`}>{a.status}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <form onSubmit={submitCorrection} className="hrms-corr-form">
          <strong style={{ width: '100%' }}>Request correction</strong>
          <label>Date <input className="hrms-cell-input" type="date" required max={new Date().toISOString().slice(0, 10)} value={corr.date} onChange={(e) => setCorr({ ...corr, date: e.target.value })} /></label>
          <label>In <input className="hrms-cell-input" type="time" required value={corr.inTime} onChange={(e) => setCorr({ ...corr, inTime: e.target.value })} /></label>
          <label>Out <input className="hrms-cell-input" type="time" required value={corr.outTime} onChange={(e) => setCorr({ ...corr, outTime: e.target.value })} /></label>
          <label>Reason <input className="hrms-cell-input" type="text" required maxLength={300} value={corr.reason} onChange={(e) => setCorr({ ...corr, reason: e.target.value })} /></label>
          <button type="submit" className="hrms-btn-sm btn-pay">Send to HR</button>
        </form>
      </div>

      {/* ── My leave ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="calendar" size={16} /> My Leave
        </h3>
        <div className="hrms-holiday-list">
          {myLeave.map((l) => (
            <div key={l.id} className="hrms-holiday-row" data-testid={`ess-leave-${l.id}`}>
              <span className="hrms-holiday-date">{fmtDate(l.fromDate)}</span>
              <span>{l.type} · {l.days}d</span>
              <span className={`hrms-badge ${l.status === 'Approved' ? 'badge-paid' : l.status === 'Rejected' ? 'badge-danger' : 'badge-draft'}`}>{String(l.status).replace(/_/g, ' ')}</span>
            </div>
          ))}
          {myLeave.length === 0 && <div className="hrms-kanban-empty">No leave applications yet</div>}
        </div>
      </div>

      {/* ── My letters: what HR has issued, and how it reached the employee (set by HR, shown read-only) ── */}
      <div className="hrms-card" data-testid="my-letters">
        <h3 className="hrms-card-title"><HrmsIcon name="mail" size={16} /> My Letters</h3>
        <div className="hrms-holiday-list">
          {myLetters.map((l) => (
            <div key={l.id} className="hrms-holiday-row">
              <HrmsIcon name="fileText" size={14} />
              <span className="hrms-doc-name">{l.templateName}</span>
              <span className="hrms-badge badge-paid" data-testid="my-letter-status">{l.status}</span>
              <span className="hrms-cell-muted">{fmtDate(l.sentAt?.toDate?.() || l.createdAt?.toDate?.())}</span>
            </div>
          ))}
          {myLetters.length === 0 && <div className="hrms-kanban-empty">No letters sent to you yet</div>}
        </div>
      </div>

      {/* ── My documents ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title">
          <HrmsIcon name="folder" size={16} /> My Documents
          <button type="button" className="hrms-btn-sm btn-primary" disabled={isUploadingDoc} onClick={() => docInputRef.current?.click()}>
            <HrmsIcon name="downloadIn" size={12} /> {isUploadingDoc ? 'Uploading…' : 'Upload'}
          </button>
          <input
            type="file"
            ref={docInputRef}
            onChange={handleUploadPick}
            style={{ display: 'none' }}
            accept=".pdf,.docx,.jpg,.jpeg,.png"
          />
        </h3>
        <div className="hrms-holiday-list">
          {docRows.map((d) => (
            <div key={d.id} className="hrms-holiday-row">
              <HrmsIcon name="fileText" size={14} />
              <span className="hrms-doc-name">{d.name}</span>
              <span className="hrms-badge badge-draft">{d.category}</span>
              {safeHttpUrl(d.downloadUrl) ? (
                <button
                  type="button"
                  className="hrms-btn-sm btn-print"
                  onClick={() => window.open(d.downloadUrl, '_blank', 'noopener,noreferrer')}
                >
                  View
                </button>
              ) : (
                <span className="hrms-badge badge-danger" title="No file was stored for this record">No file</span>
              )}
            </div>
          ))}
          {docRows.length === 0 && <div className="hrms-kanban-empty">No documents uploaded yet</div>}
        </div>
      </div>

      {/* ── Raise HR request ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="messageCircle" size={16} /> Raise HR Request</h3>
        <form className="hrms-apply-form" onSubmit={submitTicket}>
          <label>Category
            <select
              className="hrms-stage-select"
              style={ticketErrors.category ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
              value={ticketForm.category}
              onChange={(e) => {
                setTicketForm({ ...ticketForm, category: e.target.value });
                if (ticketErrors.category) setTicketErrors(p => ({ ...p, category: null }));
              }}
            >
              {HELPDESK_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
            {ticketErrors.category && (
              <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                {ticketErrors.category}
              </span>
            )}
          </label>
          <label>Subject
            <input
              type="text"
              className="hrms-cell-input"
              style={ticketErrors.subject ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
              value={ticketForm.subject}
              onChange={(e) => {
                setTicketForm({ ...ticketForm, subject: e.target.value });
                if (ticketErrors.subject) setTicketErrors(p => ({ ...p, subject: null }));
              }}
            />
            {ticketErrors.subject && (
              <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                {ticketErrors.subject}
              </span>
            )}
          </label>
          <label>Details
            <input
              type="text"
              className="hrms-cell-input"
              style={ticketErrors.detail ? { borderColor: '#dc2626', background: '#fef2f2' } : {}}
              value={ticketForm.detail}
              onChange={(e) => {
                setTicketForm({ ...ticketForm, detail: e.target.value });
                if (ticketErrors.detail) setTicketErrors(p => ({ ...p, detail: null }));
              }}
            />
            {ticketErrors.detail && (
              <span style={{ color: '#dc2626', fontSize: '11px', display: 'block', marginTop: '2px', fontWeight: 500 }}>
                {ticketErrors.detail}
              </span>
            )}
          </label>
          <button
            type="submit"
            disabled={isSubmittingTicket}
            className="hrms-btn-sm btn-primary hrms-submit-btn"
            style={{ opacity: isSubmittingTicket ? 0.7 : 1, cursor: isSubmittingTicket ? 'not-allowed' : 'pointer' }}
          >
            {isSubmittingTicket ? 'Submitting...' : 'Submit Request'}
          </button>
        </form>
        <div className="hrms-holiday-list hrms-mt">
          {myTickets.map((t) => (
            <div key={t.id} className="hrms-holiday-row" data-testid={`ticket-${t.id}`}>
              <span className="hrms-badge badge-draft">{t.category}</span>
              <span className="hrms-doc-name">{t.subject}{t.resolution && <small className="hrms-cell-muted"> — HR: {t.resolution}</small>}</span>
              <span className={`hrms-badge ${t.status === 'Resolved' ? 'badge-paid' : 'badge-draft'}`}>{t.status}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Holidays ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="calendar" size={16} /> Institute Holiday Calendar</h3>
        <div className="hrms-holiday-list">
          {myHolidays.length === 0 ? (
            <div style={{ color: '#6b7280', fontSize: 13, padding: '12px 0' }}>
              🌴 No holidays currently declared by the institute.
            </div>
          ) : (
            myHolidays.map((h) => {
              const dayName = h.date ? new Date(h.date).toLocaleDateString('en-IN', { weekday: 'short' }) : '';
              return (
                <div key={h.id || h.date} className="hrms-holiday-row" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span className="hrms-holiday-date">{fmtDate(h.date)} {dayName && `(${dayName})`}</span>
                    <span style={{ fontWeight: 600 }}>{h.name}</span>
                  </div>
                  <span className="hrms-badge badge-draft" style={{ fontSize: 10, background: '#FEF3C7', color: '#92400E', border: '1px solid #FCD34D' }}>
                    Holiday
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ── Announcements ── */}
      <div className="hrms-card">
        <h3 className="hrms-card-title"><HrmsIcon name="clipboard" size={16} /> Announcements</h3>
        <div className="hrms-announce-list">
          {announcements.length === 0 && <p style={{ color: 'var(--hrms-text-secondary)', fontSize: '0.875rem' }}>No announcements right now.</p>}
          {announcements.map((a) => (
            <div key={a.id} className={`hrms-announce-row ${a.pinned ? 'pinned' : ''}`}>
              <div className="hrms-announce-title">
                {a.pinned && <span className="hrms-badge badge-draft">Pinned</span>}
                {a.title}
              </div>
              <p>{a.body}</p>
              <small>{a.author}{a.date ? ` · ${fmtDate(a.date)}` : ''}</small>
            </div>
          ))}
        </div>
      </div>

      {/* Payslip modal (File 5 component reused for ESS download) */}
      {payslipOpen && essPayslipState(myPayslip, myArchived).latest && (
        <PayslipPrint
          payslipData={essPayslipState(myPayslip, myArchived).latest.data}
          onClose={() => setPayslipOpen(false)}
        />
      )}

      <LeaveApplyModal
        isOpen={isLeaveModalOpen}
        onClose={() => setIsLeaveModalOpen(false)}
        onApply={handleApplyLeave}
        employee={emp}
      />
    </div>
  );
}
