import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { toast } from '../../../../components/Toast';
import { initialLeaveTypes } from '../../mockData';
import {
  getDynamicHolidays,
  addDynamicHoliday,
  deleteDynamicHoliday,
  clearAllHolidays,
  loadGazetteTemplates,
} from '../../services/HrmsHolidayService';
import { leaveApplicationSchema } from '../../schemas/hrmsSchemas';
import {
  transitionApproval,
  getApprovalBadgeProps,
} from '../../services/ApprovalWorkflowEngine';
import CustomLeaveEditorModal from './CustomLeaveEditorModal';
import GlobalLeavePolicyModal from './GlobalLeavePolicyModal';

import { isInactiveEmployee } from '../../services/hrmsAccountUtils';
import { monthlyQuotaOf } from '../../services/payrollAttendance';
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

const TYPE_META = {
  CL:   { id: 'CL',   name: 'Casual Leave',     color: '#0a4ca3', quota: 12,  paid: true,  carryForward: false },
  SL:   { id: 'SL',   name: 'Sick Leave',       color: '#dc2626', quota: 8,   paid: true,  carryForward: false },
  EL:   { id: 'EL',   name: 'Earned Leave',     color: '#16a34a', quota: 10,  paid: true,  carryForward: true  },
  AL:   { id: 'AL',   name: 'Annual Leave',     color: '#0d9488', quota: 15,  paid: true,  carryForward: true  },
  ML:   { id: 'ML',   name: 'Maternity Leave',  color: '#c026d3', quota: 182, paid: true,  carryForward: false },
  PL:   { id: 'PL',   name: 'Paternity Leave',  color: '#7c3aed', quota: 15,  paid: true,  carryForward: false },
  LOP:  { id: 'LOP',  name: 'Loss of Pay',      color: '#d97706', quota: 30,  paid: false, carryForward: false },
  COMP: { id: 'COMP', name: 'Compensatory Off', color: '#ea580c', quota: 4,   paid: true,  carryForward: false },
};

const ANNUAL_QUOTA = { CL: 12, SL: 8, EL: 10, AL: 15, ML: 182, PL: 15, LOP: 30, COMP: 4 };

/**
 * MODULE 6 — Leave Management
 * Leave types & policies, allocation/balance, application workflow
 * (Employee → Apply → Manager → Approve/Reject → Balance Updated)
 * and the institute holiday calendar.
 */
// The owner's per-employee paid leave days each salary month.
async function saveMonthlyQuota(emp, value) {
  const n = Number(value);
  if (value === '' || !Number.isFinite(n) || n < 0 || n > 31) { toast.error('Invalid quota', 'Enter 0 to 31 days.'); return; }
  if (n === monthlyQuotaOf(emp) && emp.monthlyPaidLeave != null) return;
  try {
    await db.updateEmployee(emp.id || emp.employeeId, { monthlyPaidLeave: n });
    emp.monthlyPaidLeave = n;
    toast.success('Quota saved', `${emp.name}: ${n} paid leave day(s) a month`);
  } catch (err) {
    toast.error('Quota not saved', err?.message || 'Try again.');
  }
}

export default function LeaveManagement({ employees = [], liveLeaves = null, onLeaveStatusChange = null }) {
  const staff = useMemo(() => (employees || []), [employees]);
  const activeStaff = useMemo(() => staff.filter((x) => !isInactiveEmployee(x)), [staff]);
  const [allRequests, setRequests] = useState(() => (Array.isArray(liveLeaves) ? liveLeaves : []));
  // People who have left vanish from every list here (pending, history, balances); their requests stay in the database.
  const requests = useMemo(() => {
    const gone = new Set(staff.filter((x) => isInactiveEmployee(x))
      .flatMap((x) => [x.employeeId, x.rawEmployeeId, x.id, x.attendanceUid, x.authUid]).filter(Boolean));
    return gone.size ? allRequests.filter((r) => !gone.has(r.employeeId) && !gone.has(r.userId)) : allRequests;
  }, [allRequests, staff]);
  const [historyFilter, setHistoryFilter] = useState('all');
  const [historySearch, setHistorySearch] = useState('');
  const [selectedEmpFilter, setSelectedEmpFilter] = useState(null);
  const [balanceSearch, setBalanceSearch] = useState('');

  // ── Dynamic Custom Leaves & Policy Modals ──
  const [selectedEmpForCustomLeaves, setSelectedEmpForCustomLeaves] = useState(null);
  const [isGlobalPolicyModalOpen, setIsGlobalPolicyModalOpen] = useState(false);
  const [globalPolicy, setGlobalPolicy] = useState(null);

  React.useEffect(() => {
    let unsub = null;
    if (typeof db.subscribeLeavePolicy === 'function') {
      unsub = db.subscribeLeavePolicy(setGlobalPolicy);
    } else if (typeof db.getLeavePolicy === 'function') {
      db.getLeavePolicy().then((p) => { if (p) setGlobalPolicy(p); }).catch(() => {});
    }
    return () => { if (typeof unsub === 'function') unsub(); };
  }, []);

  // ── Administrative "Record / Grant Staff Leave" Modal State ──
  const [isRecordModalOpen, setIsRecordModalOpen] = useState(false);
  const [isSubmittingRecord, setIsSubmittingRecord] = useState(false);
  const [recordForm, setRecordForm] = useState({
    employeeId: '',
    type: 'CL',
    fromDate: '',
    toDate: '',
    reason: '',
    authorizationMode: 'approved',
    adminNotes: 'Direct Administrative Grant & Signoff',
  });
  const [recordErrors, setRecordErrors] = useState({});

  // ── Rejection Modal State ──
  const [rejectingRequest, setRejectingRequest] = useState(null);
  const [rejectionRemark, setRejectionRemark] = useState('');
  const [isSubmittingReject, setIsSubmittingReject] = useState(false);

  // ── Calendar view ──
  const [calView, setCalView] = useState(false);
  const [calMonth, setCalMonth] = useState(() => {
    const d = new Date(); return { y: d.getFullYear(), m: d.getMonth() };
  });

  // ── Bulk selection ──
  const [selectedIds, setSelectedIds] = useState(new Set());
  const toggleSelect = (id) => setSelectedIds(prev => {
    const next = new Set(prev);
    next.has(id) ? next.delete(id) : next.add(id);
    return next;
  });
  const toggleAll = (ids) => setSelectedIds(prev =>
    prev.size === ids.length ? new Set() : new Set(ids)
  );
  const bulkDecide = async (action) => {
    const ids = [...selectedIds];
    await Promise.all(ids.map(id => decide(id, action)));
    setSelectedIds(new Set());
  };

  // Auto-sync employeeId for record form when staff list loads
  React.useEffect(() => {
    if (!recordForm.employeeId && activeStaff.length > 0) {
      setRecordForm((prev) => ({ ...prev, employeeId: activeStaff[0].employeeId }));
    }
  }, [activeStaff, recordForm.employeeId]);

  // Dynamic Holidays State
  const [holidays, setHolidays] = useState(() => getDynamicHolidays());
  const [newHolidayDate, setNewHolidayDate] = useState('');
  const [newHolidayName, setNewHolidayName] = useState('');
  const [newHolidayFor, setNewHolidayFor] = useState([]); // employee ids; none = everyone
  const [holidayMsg, setHolidayMsg] = useState(null);

  React.useEffect(() => {
    const handleUpdate = (e) => {
      if (e?.detail && Array.isArray(e.detail)) {
        setHolidays(e.detail);
      } else {
        setHolidays(getDynamicHolidays());
      }
    };
    window.addEventListener('ambrits_holidays_updated', handleUpdate);
    return () => window.removeEventListener('ambrits_holidays_updated', handleUpdate);
  }, []);

  const handleAddHoliday = (e) => {
    if (e) e.preventDefault();
    if (!newHolidayDate || !newHolidayName.trim()) {
      setHolidayMsg({ type: 'error', text: 'Please choose a date and enter the holiday occasion.' });
      setTimeout(() => setHolidayMsg(null), 3000);
      return;
    }
    const created = addDynamicHoliday({ date: newHolidayDate, name: newHolidayName, employeeIds: newHolidayFor });
    if (created) {
      setHolidays(getDynamicHolidays());
      setNewHolidayDate('');
      setNewHolidayName('');
      setNewHolidayFor([]);
      // "marked" only once the server has it; a failed save is said plainly instead of looking saved on this screen alone
      created.saved.then((ok) => {
        setHolidays(getDynamicHolidays());
        setHolidayMsg(ok
          ? { type: 'success', text: `Holiday "${created.name}" marked on ${fmtDate(created.date)}!` }
          : { type: 'error', text: `Holiday "${created.name}" was not saved to the server. Check the connection and add it again.` });
        setTimeout(() => setHolidayMsg(null), 4000);
      });
    }
  };

  const handleDeleteHoliday = (id, name) => {
    deleteDynamicHoliday(id);
    setHolidays(getDynamicHolidays());
    setHolidayMsg({ type: 'info', text: `Holiday "${name}" removed.` });
    setTimeout(() => setHolidayMsg(null), 3000);
  };

  const handleClearAll = () => {
    if (window.confirm('Clear all declared holidays?')) {
      clearAllHolidays();
      setHolidays([]);
      setHolidayMsg({ type: 'info', text: 'All holidays cleared.' });
      setTimeout(() => setHolidayMsg(null), 3000);
    }
  };

  const handleLoadTemplate = () => {
    const loaded = loadGazetteTemplates();
    setHolidays(loaded);
    setHolidayMsg({ type: 'success', text: 'Gazette holidays template loaded.' });
    setTimeout(() => setHolidayMsg(null), 3000);
  };

  // Sync with liveLeaves from parent portal if supplied
  React.useEffect(() => {
    if (Array.isArray(liveLeaves)) {
      setRequests(liveLeaves);
    }
  }, [liveLeaves]);

  // Fallback real-time subscription when accessed directly without parent state
  React.useEffect(() => {
    if (Array.isArray(liveLeaves) && liveLeaves.length > 0) return;
    let active = true;
    let unsub = null;
    if (typeof db.subscribeToLiveLeaves === 'function') {
      unsub = db.subscribeToLiveLeaves((liveList) => {
        if (active && Array.isArray(liveList)) setRequests(liveList);
      });
    } else if (typeof db.getLiveLeaves === 'function') {
      db.getLiveLeaves().then((liveList) => {
        if (active && Array.isArray(liveList)) setRequests(liveList);
      }).catch(e => console.warn('[LeaveManagement] Live leaves read:', e));
    }
    return () => {
      active = false;
      if (typeof unsub === 'function') unsub();
    };
  }, [liveLeaves]);

  // Approved days per employee per type — scoped to current year so prior-year
  // leaves don't inflate this year's "Used" tally. Respects custom employee quotas and dynamic policies.
  const currentYear = String(new Date().getFullYear());
  const balances = useMemo(() => {
    const map = {};
    staff.forEach((e) => {
      const eid = e.employeeId || e.id;
      map[eid] = {};
      const customQ = e.customLeaves?.quotas || (typeof e.customLeaves === 'object' && !Array.isArray(e.customLeaves) ? e.customLeaves : {});
      Object.keys(ANNUAL_QUOTA).forEach((t) => {
        const q = customQ?.[t] ?? globalPolicy?.[t]?.quota ?? globalPolicy?.[t] ?? ANNUAL_QUOTA[t];
        map[eid][t] = { quota: Number(q), used: 0, isCustom: customQ?.[t] != null };
      });
      // Also register any extra custom leave types assigned to this staff member
      const extraTypes = e.customLeaves?.customTypes || [];
      if (Array.isArray(extraTypes)) {
        extraTypes.forEach((xt) => {
          if (xt && xt.id) {
            map[eid][xt.id] = { quota: Number(xt.quota || 0), used: 0, isCustom: true, name: xt.name, isExtra: true };
          }
        });
      }
    });
    requests.forEach((r) => {
      const isApproved = r.status === 'Approved' || (r.status && r.status.toLowerCase() === 'approved');
      if (!isApproved) return;
      const leaveDate = r.fromDate || r.startDate || r.date || '';
      if (!String(leaveDate).startsWith(currentYear)) return;
      const eid = r.employeeId || r.userId;
      const b = map[eid] && (map[eid][r.type] || map[eid][r.leaveType]);
      if (b) b.used += (Number(r.days) || Number(r.totalDays) || 1);
    });
    return map;
  }, [requests, staff, currentYear, globalPolicy]);

  const pending = useMemo(() => requests.filter((r) => {
    const s = (r.status || '').toLowerCase();
    return s === 'pending' || s === 'pending_manager' || s === 'pending_admin' || s === 'pending_hr' || s === 'pending review';
  }), [requests]);

  const approvedLeaves = useMemo(() => requests.filter((r) => {
    const s = (r.status || '').toLowerCase();
    return s === 'approved';
  }), [requests]);

  const rejectedLeaves = useMemo(() => requests.filter((r) => {
    const s = (r.status || '').toLowerCase();
    return s === 'rejected';
  }), [requests]);

  const todayIso = new Date().toISOString().split('T')[0];
  const onLeaveToday = useMemo(() => {
    return approvedLeaves.filter((l) => {
      const start = l.fromDate || l.startDate;
      const end = l.toDate || l.endDate || start;
      return Boolean(start && todayIso >= start && todayIso <= end);
    });
  }, [approvedLeaves, todayIso]);

  const filteredHistory = useMemo(() => {
    return requests.filter((r) => {
      const s = (r.status || '').toLowerCase();
      if (historyFilter === 'pending' && !s.includes('pending')) return false;
      if (historyFilter === 'approved' && s !== 'approved') return false;
      if (historyFilter === 'rejected' && s !== 'rejected') return false;

      if (selectedEmpFilter) {
        const matchesEmp =
          r.employeeId === selectedEmpFilter ||
          r.userId === selectedEmpFilter ||
          (staff.find((x) => x.employeeId === selectedEmpFilter)?.name === r.name);
        if (!matchesEmp) return false;
      }

      if (historySearch.trim()) {
        const q = historySearch.toLowerCase().trim();
        const matchName = (r.name || '').toLowerCase().includes(q);
        const matchId = (r.employeeId || '').toLowerCase().includes(q);
        const matchReason = (r.reason || '').toLowerCase().includes(q);
        const matchType = (r.type || '').toLowerCase().includes(q);
        const matchApprover = (r.approver || '').toLowerCase().includes(q);
        if (!matchName && !matchId && !matchReason && !matchType && !matchApprover) return false;
      }
      return true;
    });
  }, [requests, historyFilter, historySearch, selectedEmpFilter, staff]);

  // ── Filtered Staff for Balances ──
  const filteredStaffBalances = useMemo(() => {
    if (!balanceSearch.trim()) return activeStaff;
    const q = balanceSearch.toLowerCase().trim();
    return activeStaff.filter((e) =>
      (e.name || '').toLowerCase().includes(q) ||
      (e.employeeId || '').toLowerCase().includes(q) ||
      (e.designation || '').toLowerCase().includes(q)
    );
  }, [activeStaff, balanceSearch]);

  const decide = async (id, action = 'approve', comments = '') => {
    const target = requests.find((r) => r.id === id);
    if (!target) return;

    const prevRequests = [...requests];
    const isDirectApproved = action === 'direct_approve';
    const isReject = action === 'reject';
    const effectiveAction = isDirectApproved ? 'approve' : action;

    let updated;
    if (isDirectApproved) {
      updated = {
        ...target,
        status: 'Approved',
        approvalStatus: 'Approved',
        approver: 'Rashad Ahmed (Owner & Director)',
        approvedAt: new Date().toISOString(),
        finalNotes: comments || 'Direct Administrative Signoff',
        adminRemark: comments || 'Direct Administrative Signoff',
      };
    } else if (isReject) {
      updated = {
        ...target,
        status: 'Rejected',
        approvalStatus: 'Rejected',
        approver: 'Rashad Ahmed (Admin / Director)',
        rejectedAt: new Date().toISOString(),
        adminRemark: comments || 'Rejected during administrative review',
        finalNotes: comments || 'Rejected during administrative review',
      };
    } else {
      updated = transitionApproval({
        record: target,
        action: effectiveAction,
        actorName: 'Authorized Reviewer',
        actorRole: (target.status === 'Pending_Manager' || target.status === 'Pending') ? 'Manager' : 'Director / Admin',
        comments,
        module: 'leave',
      });
      if (updated.status === 'Approved') {
        updated.approvalStatus = 'Approved';
        updated.approver = updated.approver || 'HR / Admin';
      }
    }

    setRequests((prev) => prev.map((r) => (r.id === id ? updated : r)));
    try {
      await db.updateLeaveRequestStatus(id, updated);
      if (typeof onLeaveStatusChange === 'function') {
        onLeaveStatusChange(id, updated);
      }
      toast.success('Leave Updated', `Request status is now ${updated.status}`);
    } catch (err) {
      console.warn('Failed to update leave status:', err);
      setRequests(prevRequests);
      toast.error('Update Failed', err?.message || 'Could not update leave status in database');
    }
  };

  // ── Open Administrative "Record / Grant Staff Leave" Modal ──
  const handleOpenRecordModal = (preselectedEmpId = null) => {
    const initialEmpId = preselectedEmpId || activeStaff[0]?.employeeId || '';
    setRecordForm({
      employeeId: initialEmpId,
      type: 'CL',
      fromDate: todayIso,
      toDate: todayIso,
      reason: '',
      authorizationMode: 'approved',
      adminNotes: 'Direct Administrative Grant & Signoff',
    });
    setRecordErrors({});
    setIsRecordModalOpen(true);
  };

  // ── Submit Administrative Staff Leave Record ──
  const handleSaveRecordLeave = async (e) => {
    e.preventDefault();

    const validation = leaveApplicationSchema.safeParse({
      employeeId: recordForm.employeeId,
      leaveType: recordForm.type,
      startDate: recordForm.fromDate,
      endDate: recordForm.toDate || recordForm.fromDate,
      reason: recordForm.reason ? recordForm.reason.trim() : '',
    });

    if (!validation.success) {
      const errMap = {};
      validation.error.issues.forEach((issue) => {
        const key = issue.path[0] === 'startDate' ? 'fromDate' : issue.path[0] === 'endDate' ? 'toDate' : issue.path[0];
        if (!errMap[key]) errMap[key] = issue.message;
      });
      setRecordErrors(errMap);
      toast.error('Validation Error', validation.error.issues[0]?.message || 'Please check all required fields.');
      return;
    }
    setRecordErrors({});

    const effectiveToDate = recordForm.toDate || recordForm.fromDate;
    const days = Math.round((new Date(effectiveToDate) - new Date(recordForm.fromDate)) / 86400000) + 1;
    if (isNaN(days) || days <= 0) {
      toast.error('Invalid Date Range', 'End date cannot be earlier than start date.');
      return;
    }

    const emp = staff.find((x) => x.employeeId === recordForm.employeeId || x.id === recordForm.employeeId);
    const empName = emp ? emp.name : recordForm.employeeId;
    const isDirectApproved = recordForm.authorizationMode === 'approved';

    const newLeave = {
      employeeId: recordForm.employeeId,
      name: empName,
      type: recordForm.type,
      fromDate: recordForm.fromDate,
      toDate: effectiveToDate,
      days,
      reason: recordForm.reason.trim(),
      status: isDirectApproved ? 'Approved' : 'Pending_Manager',
      approvalStatus: isDirectApproved ? 'Approved' : 'Pending_Manager',
      appliedAt: todayIso,
      approver: isDirectApproved ? 'Rashad Ahmed (Admin / Director)' : null,
      approvedAt: isDirectApproved ? new Date().toISOString() : null,
      adminRemark: recordForm.adminNotes?.trim() || (isDirectApproved ? 'Direct Administrative Grant & Signoff' : null),
    };

    setIsSubmittingRecord(true);
    try {
      const created = await db.addLeaveRequest(newLeave);
      setRequests((prev) => [created, ...prev]);
      setIsRecordModalOpen(false);
      toast.success(
        'Staff Leave Recorded',
        isDirectApproved
          ? `Leave for ${empName} successfully recorded and approved.`
          : `Leave request for ${empName} submitted to approval queue.`
      );
    } catch (err) {
      console.warn('Failed to record staff leave:', err);
      toast.error('Submission Failed', err?.message || 'Could not save leave record to database');
    } finally {
      setIsSubmittingRecord(false);
    }
  };

  // ── Open Rejection Dialog ──
  const handleOpenRejectModal = (request) => {
    setRejectingRequest(request);
    setRejectionRemark('');
  };

  // ── Confirm Rejection with Administrative Remarks ──
  const handleConfirmRejection = async () => {
    if (!rejectingRequest) return;
    setIsSubmittingReject(true);
    try {
      await decide(rejectingRequest.id, 'reject', rejectionRemark || 'Rejected during administrative review');
      setRejectingRequest(null);
    } finally {
      setIsSubmittingReject(false);
    }
  };

  // ── Export Filtered History to CSV ──
  const handleExportCsv = () => {
    if (filteredHistory.length === 0) {
      toast.info('No Data', 'No leave records match the current filter to export.');
      return;
    }
    const headers = ['Employee ID', 'Name', 'Leave Type', 'From Date', 'To Date', 'Days', 'Reason', 'Status', 'Approver', 'Admin Remark', 'Applied At'];
    const rows = filteredHistory.map((r) => [
      `"${r.employeeId || ''}"`,
      `"${(r.name || '').replace(/"/g, '""')}"`,
      `"${r.type || ''}"`,
      `"${r.fromDate || ''}"`,
      `"${r.toDate || ''}"`,
      r.days || 1,
      `"${(r.reason || '').replace(/"/g, '""')}"`,
      `"${r.status || ''}"`,
      `"${(r.approver || '').replace(/"/g, '""')}"`,
      `"${(r.adminRemark || '').replace(/"/g, '""')}"`,
      `"${r.appliedAt || ''}"`,
    ]);
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((e) => e.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `hrms_leave_records_${todayIso}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    toast.success('Export Complete', `Exported ${filteredHistory.length} leave records to CSV`);
  };

  // Selected Employee for the Record Modal
  const recordSelectedEmp = staff.find((x) => x.employeeId === recordForm.employeeId || x.id === recordForm.employeeId);
  const recordSelectedBal = recordSelectedEmp ? balances[recordSelectedEmp.employeeId || recordSelectedEmp.id] : null;

  // Selected Filter Employee Object
  const filterEmpObj = staff.find((x) => x.employeeId === selectedEmpFilter);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 40 }}>
      {/* ── Executive Top Header Action Bar ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          padding: '18px 24px',
          border: '1px solid #e5e7eb',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div
              style={{
                width: 36,
                height: 36,
                borderRadius: 8,
                background: 'linear-gradient(135deg, #0a4ca3, #083a7d)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: '#ffffff',
              }}
            >
              <HrmsIcon name="clipboard" size={20} />
            </div>
            <div>
              <h2 style={{ margin: 0, fontSize: 19, fontWeight: 800, color: '#1f2937', letterSpacing: '-0.3px' }}>
                Leave Management &amp; Approvals
              </h2>
              <span style={{ fontSize: 12.5, color: '#6b7280' }}>
                Staff Leave Authorizations, Statutory Allocations &amp; Institutional Holiday Calendar
              </span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          {/* View toggle */}
          <div style={{ display: 'flex', background: '#f3f4f6', borderRadius: 8, padding: 3, gap: 2 }}>
            <button type="button" onClick={() => setCalView(false)}
              style={{ padding: '6px 14px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: !calView ? '#ffffff' : 'transparent', color: !calView ? '#1f2937' : '#6b7280', boxShadow: !calView ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>
              Queue
            </button>
            <button type="button" onClick={() => setCalView(true)}
              style={{ padding: '6px 14px', borderRadius: 6, border: 'none', fontSize: 12, fontWeight: 600, cursor: 'pointer', background: calView ? '#ffffff' : 'transparent', color: calView ? '#1f2937' : '#6b7280', boxShadow: calView ? '0 1px 3px rgba(0,0,0,0.1)' : 'none' }}>
              📅 Calendar
            </button>
          </div>
          <a
            href="#hrms-holiday-section"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              color: '#4b5563',
              background: '#f9fafb',
              border: '1px solid #d1d5db',
              textDecoration: 'none',
            }}
          >
            <HrmsIcon name="calendar" size={14} /> Holidays ({holidays.length})
          </a>

          <button
            type="button"
            onClick={() => setIsGlobalPolicyModalOpen(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '8px 14px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              color: '#1e293b',
              background: '#f1f5f9',
              border: '1px solid #cbd5e1',
              cursor: 'pointer',
              transition: 'all 0.15s ease',
            }}
            title="Configure Institute Global Leave Quotas"
          >
            ⚙️ Quota Policies
          </button>


          <button
            type="button"
            onClick={() => handleOpenRecordModal()}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 8,
              padding: '9px 18px',
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              color: '#ffffff',
              background: '#0a4ca3',
              border: 'none',
              cursor: 'pointer',
              boxShadow: '0 2px 4px rgba(37,99,235,0.25)',
              transition: 'all 0.15s ease',
            }}
          >
            <HrmsIcon name="plus" size={15} /> Record / Grant Staff Leave
          </button>
        </div>
      </div>

      {/* ── Executive Leave KPIs ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(210px, 100%), 1fr))', gap: 14 }}>
        <div style={{ background: '#ffffff', borderRadius: 10, padding: '16px 20px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', letterSpacing: 0.5 }}>
            Total Requests
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#1f2937', marginTop: 4 }}>{requests.length}</div>
          <span style={{ fontSize: 11.5, color: '#9ca3af' }}>All historical records</span>
        </div>

        <div style={{ background: '#fefce8', borderRadius: 10, padding: '16px 20px', border: '1px solid #fef08a', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#854d0e', letterSpacing: 0.5 }}>
            Pending Approvals
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#ca8a04', marginTop: 4 }}>{pending.length}</div>
          <span style={{ fontSize: 11.5, color: '#a16207' }}>Awaiting administrative signoff</span>
        </div>

        <div style={{ background: '#f0fdf4', borderRadius: 10, padding: '16px 20px', border: '1px solid #bbf7d0', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#166534', letterSpacing: 0.5 }}>
            Approved Leaves
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>{approvedLeaves.length}</div>
          <span style={{ fontSize: 11.5, color: '#15803d' }}>Confirmed granted leaves</span>
        </div>

        <div style={{ background: '#eaf1fa', borderRadius: 10, padding: '16px 20px', border: '1px solid #c5d8ee', boxShadow: '0 1px 2px rgba(0,0,0,0.03)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#083a7d', letterSpacing: 0.5 }}>
            On Leave Today
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#0a4ca3', marginTop: 4 }}>{onLeaveToday.length}</div>
          <span style={{ fontSize: 11.5, color: '#0a4ca3' }}>Active off-duty staff</span>
        </div>
      </div>

      {/* ── Calendar Month View ── */}
      {calView && (() => {
        const { y, m } = calMonth;
        const firstDay = new Date(y, m, 1).getDay(); // 0=Sun
        const daysInMonth = new Date(y, m + 1, 0).getDate();
        const monthName = new Date(y, m, 1).toLocaleString('en-IN', { month: 'long', year: 'numeric' });
        // Build a map: dateStr → [{name, type, color}]
        const dayMap = {};
        requests.forEach(r => {
          if (['rejected', 'cancelled'].includes(String(r.status).toLowerCase())) return;
          const from = new Date(r.fromDate);
          const to = new Date(r.toDate || r.fromDate);
          const emp = staff.find(e => e.employeeId === r.employeeId);
          const name = emp ? (emp.firstName || emp.name || r.employeeId) : (r.employeeName || r.employeeId);
          const meta = TYPE_META[r.leaveType] || { color: '#6b7280' };
          for (let d = new Date(from); d <= to; d.setDate(d.getDate() + 1)) {
            const key = `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
            if (!dayMap[key]) dayMap[key] = [];
            dayMap[key].push({ name, color: meta.color, type: r.leaveType, status: r.status });
          }
        });
        const today = new Date();
        const todayKey = `${today.getFullYear()}-${String(today.getMonth()+1).padStart(2,'0')}-${String(today.getDate()).padStart(2,'0')}`;
        const cells = [];
        for (let i = 0; i < firstDay; i++) cells.push(null);
        for (let d = 1; d <= daysInMonth; d++) cells.push(d);

        return (
          <div style={{ background: '#fff', borderRadius: 12, border: '1px solid #e5e7eb', padding: 20, boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
            {/* Nav header */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
              <button type="button" onClick={() => setCalMonth(prev => {
                const d = new Date(prev.y, prev.m - 1, 1);
                return { y: d.getFullYear(), m: d.getMonth() };
              })} style={{ background: '#f3f4f6', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontWeight: 700, fontSize: 16 }}>‹</button>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: '#1f2937' }}>{monthName}</h3>
              <button type="button" onClick={() => setCalMonth(prev => {
                const d = new Date(prev.y, prev.m + 1, 1);
                return { y: d.getFullYear(), m: d.getMonth() };
              })} style={{ background: '#f3f4f6', border: 'none', borderRadius: 8, padding: '6px 12px', cursor: 'pointer', fontWeight: 700, fontSize: 16 }}>›</button>
            </div>
            {/* Day-of-week headers */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginBottom: 4 }}>
              {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(d => (
                <div key={d} style={{ textAlign: 'center', fontSize: 11, fontWeight: 700, color: '#9ca3af', padding: '4px 0' }}>{d}</div>
              ))}
            </div>
            {/* Day cells */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4 }}>
              {cells.map((day, i) => {
                if (day === null) return <div key={`empty-${i}`} />;
                const key = `${y}-${String(m+1).padStart(2,'0')}-${String(day).padStart(2,'0')}`;
                const leaves = dayMap[key] || [];
                const isToday = key === todayKey;
                return (
                  <div key={key} style={{ minHeight: 64, borderRadius: 8, background: isToday ? '#eaf1fa' : '#fafafa', border: isToday ? '2px solid #0a4ca3' : '1px solid #e5e7eb', padding: '4px 6px' }}>
                    <div style={{ fontSize: 12, fontWeight: isToday ? 800 : 600, color: isToday ? '#0a4ca3' : '#374151', marginBottom: 3 }}>{day}</div>
                    {leaves.slice(0, 3).map((l, li) => (
                      <div key={li} title={`${l.name} — ${l.type} (${l.status})`} style={{ fontSize: 10, fontWeight: 600, color: '#fff', background: l.color, borderRadius: 4, padding: '1px 5px', marginBottom: 2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', opacity: l.status === 'pending' ? 0.7 : 1 }}>
                        {l.name}
                      </div>
                    ))}
                    {leaves.length > 3 && <div style={{ fontSize: 9, color: '#6b7280' }}>+{leaves.length - 3} more</div>}
                  </div>
                );
              })}
            </div>
            {/* Legend */}
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 14 }}>
              {Object.values(TYPE_META).map(t => (
                <div key={t.id} style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: t.color }} />
                  <span style={{ color: '#4b5563' }}>{t.id}</span>
                </div>
              ))}
              <div style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11 }}>
                <div style={{ width: 10, height: 10, borderRadius: 3, background: '#9ca3af', opacity: 0.6 }} />
                <span style={{ color: '#4b5563' }}>Pending (dimmed)</span>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Main Workstation: Approval Queue & Interactive Staff Leave Balances ── */}
      <div style={{ display: calView ? 'none' : 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(420px, 100%), 1fr))', gap: 20 }}>
        {/* Left: Approval Queue */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: 12,
            border: '1px solid #e5e7eb',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: '4px 12px' }}>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: '#1f2937', flexWrap: 'wrap' }}>
              <HrmsIcon name="clipboard" size={18} /> Pending Approval Queue
              {pending.length > 0 && (
                <span
                  style={{
                    background: '#fef3c7',
                    color: '#92400e',
                    border: '1px solid #fcd34d',
                    padding: '2px 8px',
                    borderRadius: 12,
                    fontSize: 11,
                    fontWeight: 700,
                  }}
                >
                  {pending.length} pending
                </span>
              )}
            </h3>
            <span style={{ fontSize: 11.5, color: '#6b7280' }}>Multi-Tier Review Pipeline</span>
          </div>

          {/* Bulk action bar */}
          {pending.length > 1 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 8, padding: '8px 12px', background: '#f9fafb', borderRadius: 8, border: '1px solid #e5e7eb' }}>
              <input
                type="checkbox"
                checked={selectedIds.size === pending.length}
                onChange={() => toggleAll(pending.map(r => r.id))}
                style={{ width: 15, height: 15, cursor: 'pointer' }}
              />
              <span style={{ fontSize: 12, color: '#4b5563', flex: 1 }}>
                {selectedIds.size > 0 ? `${selectedIds.size} selected` : 'Select all'}
              </span>
              {selectedIds.size > 0 && (
                <>
                  <button
                    type="button"
                    className="hrms-btn hrms-btn-primary"
                    style={{ fontSize: 12, padding: '5px 14px' }}
                    onClick={() => bulkDecide('approve')}
                  >
                    Approve {selectedIds.size}
                  </button>
                  <button
                    type="button"
                    className="hrms-btn hrms-btn-ghost"
                    style={{ fontSize: 12, padding: '5px 14px', color: '#dc2626' }}
                    onClick={() => bulkDecide('reject')}
                  >
                    Reject {selectedIds.size}
                  </button>
                </>
              )}
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 12, overflowY: 'auto', maxHeight: 520, paddingRight: 4 }}>
            {pending.map((r) => {
              const badge = getApprovalBadgeProps(r.status);
              const isManagerStage = r.status === 'Pending_Manager' || r.status === 'Pending';
              const emp = staff.find((x) => x.employeeId === r.employeeId || x.id === r.employeeId || x.attendanceUid === r.employeeId);
              const empBadge = emp?.employeeId || r.employeeId || '—';
              const meta = TYPE_META[r.type] || { name: r.type, color: '#0a4ca3' };

              return (
                <div
                  key={r.id}
                  data-testid={`leave-request-${r.id}`}
                  style={{
                    background: '#f9fafb',
                    borderRadius: 10,
                    border: '1px solid #e5e7eb',
                    borderLeft: `4px solid ${meta.color}`,
                    padding: '14px 16px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 10,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(r.id)}
                        onChange={() => toggleSelect(r.id)}
                        style={{ marginTop: 3, width: 14, height: 14, cursor: 'pointer', flexShrink: 0 }}
                      />
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <strong style={{ fontSize: 14, color: '#1f2937' }}>{r.name}</strong>
                        <span
                          style={{
                            fontSize: 10.5,
                            padding: '1px 6px',
                            fontWeight: 700,
                            borderRadius: 4,
                            background: '#e5e7eb',
                            color: '#374151',
                          }}
                        >
                          {empBadge}
                        </span>
                        <span
                          style={{
                            fontSize: 10.5,
                            fontWeight: 700,
                            padding: '2px 7px',
                            borderRadius: 4,
                            background: badge.bg,
                            color: badge.color,
                          }}
                        >
                          {badge.label}
                        </span>
                      </div>
                      <span style={{ fontSize: 11.5, color: '#6b7280' }}>
                        {emp?.designation || emp?.role || 'Staff Member'}
                      </span>
                    </div>
                    </div>

                    <span
                      style={{
                        fontSize: 12,
                        fontWeight: 700,
                        color: meta.color,
                        background: '#ffffff',
                        padding: '3px 8px',
                        borderRadius: 6,
                        border: '1px solid #e5e7eb',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {meta.name} · {r.days || r.totalDays || 1} day{(r.days || r.totalDays || 1) !== 1 ? 's' : ''}
                    </span>
                  </div>

                  <div style={{ fontSize: 12, color: '#4b5563', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, color: '#1f2937' }}>
                      {fmtDate(r.fromDate)} → {fmtDate(r.toDate)}
                    </span>
                    {r.appliedAt && (
                      <span style={{ fontSize: 11, color: '#9ca3af' }}>
                        · Applied on {fmtDate(r.appliedAt)}
                      </span>
                    )}
                  </div>

                  {r.reason && (
                    <div
                      style={{
                        fontSize: 12,
                        color: '#374151',
                        background: '#ffffff',
                        padding: '6px 10px',
                        borderRadius: 6,
                        border: '1px solid #e5e7eb',
                        fontStyle: 'italic',
                      }}
                    >
                      "{r.reason}"
                    </div>
                  )}

                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 8, paddingTop: 4 }}>
                    {isManagerStage ? (
                      <>
                        <button
                          type="button"
                          onClick={() => decide(r.id, 'approve')}
                          style={{
                            background: '#0a4ca3',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 6,
                            padding: '6px 12px',
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                          title="Advance to Tier 2 Administrative Review"
                        >
                          Approve (Tier 1)
                        </button>
                        <button
                          type="button"
                          onClick={() => decide(r.id, 'direct_approve')}
                          style={{
                            background: '#1f2937',
                            color: '#ffffff',
                            border: 'none',
                            borderRadius: 6,
                            padding: '6px 12px',
                            fontSize: 11.5,
                            fontWeight: 700,
                            cursor: 'pointer',
                          }}
                          title="Director Master Bypass: Full Instant Approval"
                        >
                          Direct Signoff
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => decide(r.id, 'approve')}
                        style={{
                          background: '#16a34a',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: 6,
                          padding: '6px 14px',
                          fontSize: 11.5,
                          fontWeight: 700,
                          cursor: 'pointer',
                        }}
                        title="Final HR / Administrative Signoff"
                      >
                        Approve (Final)
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => handleOpenRejectModal(r)}
                      style={{
                        background: '#ffffff',
                        color: '#dc2626',
                        border: '1px solid #fca5a5',
                        borderRadius: 6,
                        padding: '6px 12px',
                        fontSize: 11.5,
                        fontWeight: 700,
                        cursor: 'pointer',
                      }}
                      title="Reject with administrative reason"
                    >
                      Reject...
                    </button>
                  </div>
                </div>
              );
            })}

            {pending.length === 0 && (
              <div
                style={{
                  textAlign: 'center',
                  padding: '48px 16px',
                  background: '#f9fafb',
                  borderRadius: 10,
                  border: '1px dashed #d1d5db',
                  color: '#6b7280',
                }}
              >
                <div style={{ fontSize: 28, marginBottom: 8 }}>✅</div>
                <strong style={{ display: 'block', fontSize: 14, color: '#1f2937' }}>Approval Queue Clear</strong>
                <span style={{ fontSize: 12 }}>All staff leave applications have been reviewed and finalized.</span>
              </div>
            )}
          </div>
        </div>

        {/* Right: Interactive Staff Leave Balances */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: 12,
            border: '1px solid #e5e7eb',
            padding: 20,
            display: 'flex',
            flexDirection: 'column',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12, flexWrap: 'wrap', gap: 8 }}>
            <div>
              <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: '#1f2937' }}>
                <HrmsIcon name="wallet" size={18} /> Staff Quota Balances
              </h3>
              <span style={{ fontSize: 11.5, color: '#6b7280' }}>
                Click any staff member to filter leave records below
              </span>
            </div>

            <input
              type="text"
              placeholder="Search staff..."
              value={balanceSearch}
              onChange={(e) => setBalanceSearch(e.target.value)}
              style={{
                padding: '5px 10px',
                fontSize: 12,
                borderRadius: 6,
                border: '1px solid #d1d5db',
                width: 160,
              }}
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, overflowY: 'auto', maxHeight: 520, paddingRight: 4 }}>
            {filteredStaffBalances.map((x) => {
              const b = balances[x.employeeId || x.id];
              if (!b) return null;
              const isSelected = selectedEmpFilter === x.employeeId;

              return (
                <div
                  key={x.employeeId || x.id}
                  onClick={() => setSelectedEmpFilter(isSelected ? null : x.employeeId)}
                  style={{
                    background: isSelected ? '#eaf1fa' : '#f9fafb',
                    borderRadius: 10,
                    border: isSelected ? '2px solid #0a4ca3' : '1px solid #e5e7eb',
                    padding: '12px 14px',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease',
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <strong style={{ fontSize: 13, color: isSelected ? '#083a7d' : '#1f2937' }}>{x.name}</strong>
                        <span style={{ fontSize: 10.5, padding: '1px 5px', fontWeight: 700, borderRadius: 4, background: '#e5e7eb', color: '#4b5563' }}>
                          {x.employeeId}
                        </span>
                        {isSelected && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: '#0a4ca3', color: '#ffffff' }}>
                            Active Filter
                          </span>
                        )}
                        {x.customLeaves && (
                          <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: '#fef3c7', color: '#92400e', border: '1px solid #fde68a' }}>
                            ⭐ Custom Quota
                          </span>
                        )}
                      </div>
                      <span style={{ fontSize: 11, color: '#6b7280' }}>
                        {x.designation || x.role || 'Staff Member'}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <label style={{ fontSize: 11, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 4 }} onClick={(e) => e.stopPropagation()}>
                        Paid leave / month
                        <input
                          type="number" min="0" max="31" step="0.5" style={{ width: 52 }}
                          aria-label={`Paid leave per month for ${x.name}`}
                          defaultValue={monthlyQuotaOf(x)}
                          onBlur={(e) => saveMonthlyQuota(x, e.target.value)}
                        />
                      </label>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSelectedEmpForCustomLeaves(x);
                        }}
                        style={{
                          border: '1px solid #c084fc',
                          background: x.customLeaves ? '#faf5ff' : '#ffffff',
                          color: '#7e22ce',
                          borderRadius: 6,
                          padding: '4px 8px',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                        title={`Configure dynamic custom quotas for ${x.name}`}
                      >
                        ⚙️ Quotas
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleOpenRecordModal(x.employeeId);
                        }}
                        style={{
                          border: '1px solid #c5d8ee',
                          background: '#ffffff',
                          color: '#0a4ca3',
                          borderRadius: 6,
                          padding: '4px 8px',
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: 4,
                        }}
                        title={`Record leave for ${x.name}`}
                      >
                        <HrmsIcon name="plus" size={12} /> Grant Leave
                      </button>
                    </div>
                  </div>


                  {/* Progress bars for main statutory types */}
                  {['CL', 'SL', 'EL', 'AL'].map((t) => {
                    const quota = b[t]?.quota || ANNUAL_QUOTA[t] || 12;
                    const used = b[t]?.used || 0;
                    const remaining = Math.max(0, quota - used);
                    const pct = Math.min(100, Math.round((used / Math.max(1, quota)) * 100));
                    const meta = TYPE_META[t] || { color: '#0a4ca3' };

                    return (
                      <div key={t} style={{ display: 'grid', gridTemplateColumns: '32px 1fr 54px', alignItems: 'center', gap: 8, margin: '3px 0' }}>
                        <span style={{ fontSize: 10.5, fontWeight: 800, color: '#4b5563' }}>{t}</span>
                        <div style={{ height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden' }}>
                          <div
                            style={{
                              width: `${pct}%`,
                              height: '100%',
                              background: meta.color,
                              transition: 'width 0.3s ease',
                            }}
                          />
                        </div>
                        <span style={{ fontSize: 10.5, color: '#6b7280', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                          {remaining} left
                        </span>
                      </div>
                    );
                  })}
                </div>
              );
            })}

            {filteredStaffBalances.length === 0 && (
              <div style={{ textAlign: 'center', padding: '24px 12px', color: '#6b7280', fontSize: 12.5 }}>
                No staff members match the search query.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Statutory Leave Policies (8 Types) ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          border: '1px solid #e5e7eb',
          padding: 20,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ marginBottom: 14 }}>
          <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: '#1f2937' }}>
            <HrmsIcon name="layers" size={18} /> Statutory Leave Policies &amp; Quotas
          </h3>
          <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6b7280' }}>
            Eight institutional leave categories: Casual, Sick, Earned, Annual, Maternity and Paternity are paid; Loss of Pay is unpaid; Compensatory Off is awarded for weekend/extra duties.
          </p>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(210px, 100%), 1fr))', gap: 12 }}>
          {Object.entries(TYPE_META).map(([id, meta]) => (
            <div
              key={id}
              style={{
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderLeft: `4px solid ${meta.color}`,
                borderRadius: 10,
                padding: '12px 14px',
                display: 'flex',
                flexDirection: 'column',
                gap: 6,
              }}
            >
              <div style={{ fontWeight: 800, fontSize: 13.5, color: '#1f2937' }}>{meta.name}</div>
              <div style={{ fontSize: 12.5, color: '#4b5563', fontWeight: 600 }}>
                {meta.quota} days / year
              </div>
              <div style={{ display: 'flex', gap: 6, marginTop: 2 }}>
                <span
                  style={{
                    fontSize: 10.5,
                    fontWeight: 700,
                    padding: '2px 6px',
                    borderRadius: 4,
                    background: meta.paid ? '#dcfce7' : '#fee2e2',
                    color: meta.paid ? '#166534' : '#991b1b',
                  }}
                >
                  {meta.paid ? 'Paid' : 'Unpaid'}
                </span>
                {meta.carryForward && (
                  <span
                    style={{
                      fontSize: 10.5,
                      fontWeight: 700,
                      padding: '2px 6px',
                      borderRadius: 4,
                      background: '#fef3c7',
                      color: '#92400e',
                    }}
                  >
                    Carry Forward
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* ── Leave History & Full Audit Trail ── */}
      <div
        style={{
          background: '#ffffff',
          borderRadius: 12,
          border: '1px solid #e5e7eb',
          padding: 20,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14, marginBottom: 16 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: '#1f2937' }}>
              <HrmsIcon name="clock" size={18} /> Leave History &amp; Audit Trail
            </h3>
            <span style={{ fontSize: 12, color: '#6b7280' }}>
              Showing {filteredHistory.length} of {requests.length} leave records
            </span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            {/* Status Tabs */}
            <div style={{ display: 'flex', background: '#f3f4f6', borderRadius: 8, padding: 3 }}>
              {['all', 'pending', 'approved', 'rejected'].map((f) => {
                const count =
                  f === 'all' ? requests.length :
                  f === 'pending' ? pending.length :
                  f === 'approved' ? approvedLeaves.length :
                  rejectedLeaves.length;
                const active = historyFilter === f;

                return (
                  <button
                    key={f}
                    type="button"
                    onClick={() => setHistoryFilter(f)}
                    style={{
                      border: 'none',
                      background: active ? '#ffffff' : 'transparent',
                      color: active ? '#1f2937' : '#6b7280',
                      fontWeight: active ? 700 : 500,
                      fontSize: 12,
                      padding: '5px 12px',
                      borderRadius: 6,
                      cursor: 'pointer',
                      boxShadow: active ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
                      textTransform: 'capitalize',
                    }}
                  >
                    {f} ({count})
                  </button>
                );
              })}
            </div>

            {/* Search Box */}
            <input
              type="text"
              className="hrms-cell-input"
              style={{ width: 220, fontSize: 12.5, padding: '6px 12px', height: 34 }}
              placeholder="Search employee, ID, reason..."
              value={historySearch}
              onChange={(e) => setHistorySearch(e.target.value)}
            />

            {/* Export CSV */}
            <button
              type="button"
              onClick={handleExportCsv}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                background: '#f9fafb',
                color: '#374151',
                border: '1px solid #d1d5db',
                borderRadius: 6,
                padding: '6px 12px',
                fontSize: 12,
                fontWeight: 600,
                cursor: 'pointer',
                height: 34,
              }}
              title="Export filtered records to CSV"
            >
              <HrmsIcon name="downloadIn" size={14} /> Export CSV
            </button>
          </div>
        </div>

        {/* Selected Employee Filter Indicator */}
        {selectedEmpFilter && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              background: '#eaf1fa',
              border: '1px solid #c5d8ee',
              borderRadius: 8,
              padding: '8px 14px',
              marginBottom: 14,
              fontSize: 12.5,
              color: '#083a7d',
            }}
          >
            <span>
              <strong>Filtered by Staff:</strong> {filterEmpObj ? filterEmpObj.name : selectedEmpFilter} ({selectedEmpFilter})
            </span>
            <button
              type="button"
              onClick={() => setSelectedEmpFilter(null)}
              style={{
                background: 'transparent',
                border: 'none',
                color: '#083a7d',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: 12,
              }}
            >
              ✕ Clear Filter
            </button>
          </div>
        )}

        <div className="hrms-table-container hrms-table-flush" style={{ maxHeight: 440, overflowY: 'auto' }}>
          <table className="hrms-table">
            <thead>
              <tr>
                <th>Employee</th>
                <th>Type</th>
                <th>Duration</th>
                <th>Days</th>
                <th>Reason</th>
                <th>Status</th>
                <th>Approver &amp; Remarks</th>
              </tr>
            </thead>
            <tbody>
              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '36px 16px', color: '#6b7280' }}>
                    No leave requests match the selected filter.
                  </td>
                </tr>
              )}
              {filteredHistory.map((r) => {
                const emp = staff.find((x) => x.employeeId === r.employeeId || x.id === r.employeeId || x.attendanceUid === r.employeeId);
                const empId = emp?.employeeId || r.employeeId || '—';
                const badge = getApprovalBadgeProps(r.status);
                const meta = TYPE_META[r.type] || { name: r.type, color: '#0a4ca3' };

                return (
                  <tr key={r.id}>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                          <strong>{r.name}</strong>
                          <span className="hrms-badge badge-draft" style={{ fontSize: 10, padding: '1px 5px', fontWeight: 700 }}>
                            {empId}
                          </span>
                        </div>
                        <span style={{ fontSize: 11, color: '#6b7280' }}>
                          {emp?.designation || emp?.role || 'Staff'}
                        </span>
                      </div>
                    </td>
                    <td>
                      <span style={{ color: meta.color, fontWeight: 700, fontSize: 12 }}>
                        {meta.name}
                      </span>
                    </td>
                    <td style={{ whiteSpace: 'nowrap', fontSize: 12 }}>
                      {fmtDate(r.fromDate)} → {fmtDate(r.toDate)}
                    </td>
                    <td style={{ fontWeight: 700, fontSize: 12 }}>
                      {r.days || r.totalDays || 1}
                    </td>
                    <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', fontSize: 12 }} title={r.reason}>
                      {r.reason || '—'}
                    </td>
                    <td>
                      <span
                        style={{
                          display: 'inline-flex',
                          alignItems: 'center',
                          gap: 4,
                          fontSize: 11,
                          fontWeight: 600,
                          padding: '3px 8px',
                          borderRadius: 6,
                          background: badge.bg,
                          color: badge.color,
                        }}
                      >
                        <HrmsIcon name={badge.icon} size={11} />
                        {badge.label}
                      </span>
                    </td>
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span style={{ fontSize: 12, fontWeight: 600 }}>{r.approver || '—'}</span>
                        {r.adminRemark && (
                          <span style={{ fontSize: 11, color: '#6b7280', fontStyle: 'italic' }}>
                            "{r.adminRemark}"
                          </span>
                        )}
                        {!['rejected', 'cancelled'].includes(String(r.status).toLowerCase()) && (
                          <button
                            type="button"
                            data-testid={`hr-cancel-leave-${r.id}`}
                            onClick={async () => {
                              if (!window.confirm('Cancel this leave? Deducted balance is refunded.')) return;
                              const updated = { ...r, status: 'Cancelled', cancelledBy: 'HR' };
                              try {
                                await db.updateLeaveRequestStatus(r.id, updated);
                                setRequests((prev) => prev.map((x) => (x.id === r.id ? updated : x)));
                                toast.success('Leave Cancelled', 'Balance refunded.');
                              } catch (err) {
                                toast.error('Cancel Failed', err?.message || 'Could not cancel leave');
                              }
                            }}
                            style={{ marginTop: 4, fontSize: 11, fontWeight: 700, color: '#991b1b', background: '#fee2e2', border: 'none', borderRadius: 6, padding: '2px 8px', cursor: 'pointer', alignSelf: 'flex-start' }}
                          >
                            Cancel leave
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── Institute Holiday Calendar ── */}
      <div
        id="hrms-holiday-section"
        style={{
          background: '#ffffff',
          borderRadius: 12,
          border: '1px solid #e5e7eb',
          padding: 20,
          boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 14 }}>
          <div>
            <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8, color: '#1f2937' }}>
              <HrmsIcon name="calendar" size={18} /> Institute Holiday Calendar
            </h3>
            <p style={{ marginTop: 4, marginBottom: 0, fontSize: 12.5, color: '#6b7280' }}>
              No fixed holidays. Dynamically declare institute holidays below. Marked dates reflect across the calendar, ESS portal, and attendance registers.
            </p>
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            {holidays.length > 0 ? (
              <button
                type="button"
                onClick={handleClearAll}
                style={{
                  fontSize: 12,
                  padding: '5px 12px',
                  color: '#dc2626',
                  borderColor: '#fca5a5',
                  background: '#ffffff',
                  border: '1px solid #fca5a5',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
                title="Clear all declared holidays"
              >
                Clear All
              </button>
            ) : (
              <button
                type="button"
                onClick={handleLoadTemplate}
                style={{
                  fontSize: 12,
                  padding: '5px 12px',
                  color: '#4b5563',
                  background: '#ffffff',
                  border: '1px solid #d1d5db',
                  borderRadius: 6,
                  cursor: 'pointer',
                  fontWeight: 600,
                }}
                title="Pre-populate with standard gazetted holidays"
              >
                Load Gazette Template
              </button>
            )}
          </div>
        </div>

        {/* Dynamic Holiday Declaration Bar */}
        <form
          onSubmit={handleAddHoliday}
          style={{
            margin: '16px 0',
            padding: '14px 16px',
            background: '#f9fafb',
            borderRadius: 8,
            border: '1px solid #e5e7eb',
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            flexWrap: 'wrap',
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: '#4b5563', textTransform: 'uppercase' }}>Select Date</label>
            <input
              type="date"
              className="hrms-input"
              style={{ padding: '6px 10px', fontSize: 13, minWidth: 160 }}
              value={newHolidayDate}
              onChange={(e) => setNewHolidayDate(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 260px' }}>
            <label style={{ fontSize: 11, fontWeight: 700, color: '#4b5563', textTransform: 'uppercase' }}>Holiday Occasion / Reason</label>
            <input
              type="text"
              className="hrms-input"
              style={{ padding: '6px 12px', fontSize: 13 }}
              placeholder="e.g. Eid Festival, Founder's Day, Annual Sports Day"
              value={newHolidayName}
              onChange={(e) => setNewHolidayName(e.target.value)}
              required
            />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 220px' }}>
            <label htmlFor="holiday-for" style={{ fontSize: 11, fontWeight: 700, color: '#4b5563', textTransform: 'uppercase' }}>Only for (none picked = everyone)</label>
            <select id="holiday-for" multiple size={3} className="hrms-input" data-testid="holiday-for" style={{ padding: '4px 8px', fontSize: 13 }} title="Hold Ctrl to pick several employees"
              value={newHolidayFor} onChange={(e) => setNewHolidayFor(Array.from(e.target.selectedOptions, (o) => o.value))}>
              {activeStaff.map((s) => <option key={s.employeeId} value={s.employeeId}>{s.name}</option>)}
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'flex-end', alignSelf: 'flex-end' }}>
            <button
              type="submit"
              style={{
                padding: '8px 16px',
                fontSize: 13,
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                gap: 6,
                background: '#0a4ca3',
                color: '#ffffff',
                border: 'none',
                borderRadius: 6,
                cursor: 'pointer',
              }}
            >
              <HrmsIcon name="plus" size={14} /> Mark as Holiday
            </button>
          </div>
        </form>

        {holidayMsg && (
          <div
            style={{
              padding: '8px 12px',
              marginBottom: 12,
              borderRadius: 6,
              fontSize: 12,
              fontWeight: 600,
              background: holidayMsg.type === 'success' ? '#dcfce7' : '#f3f4f6',
              color: holidayMsg.type === 'success' ? '#166534' : '#374151',
              border: `1px solid ${holidayMsg.type === 'success' ? '#86efac' : '#d1d5db'}`,
            }}
          >
            {holidayMsg.text}
          </div>
        )}

        {/* Holiday list display */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginTop: 8 }}>
          {holidays.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '24px 12px', color: '#6b7280', fontSize: 13, background: '#f9fafb', borderRadius: 6, border: '1px dashed #d1d5db' }}>
              🌴 No institute holidays declared. Pick a date and enter an occasion above to mark it as an official holiday.
            </div>
          ) : (
            holidays.map((h) => {
              const dayName = h.date ? new Date(h.date).toLocaleDateString('en-IN', { weekday: 'short' }) : '';
              return (
                <div
                  key={h.id || h.date}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '9px 14px',
                    borderRadius: 8,
                    background: '#f9fafb',
                    border: '1px solid #e5e7eb',
                  }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 14, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 700, minWidth: 140, color: '#083a7d', fontSize: 12.5 }}>
                      {fmtDate(h.date)} {dayName && <span style={{ color: '#6b7280', fontWeight: 500 }}>({dayName})</span>}
                    </span>
                    <span style={{ fontWeight: 600, color: '#1f2937', fontSize: 13 }}>{h.name}</span>
                    <span style={{ fontSize: 10, padding: '2px 6px', background: '#fef3c7', color: '#92400e', border: '1px solid #fcd34d', borderRadius: 4, fontWeight: 700 }}>
                      Declared Holiday
                    </span>
                    {h.employeeIds?.length > 0 && (
                      <span style={{ fontSize: 11, color: '#4b5563' }}>Only: {h.employeeIds.map((id) => staff.find((s) => s.employeeId === id)?.name || id).join(', ')}</span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteHoliday(h.id || h.date, h.name)}
                    style={{
                      border: 'none',
                      background: 'transparent',
                      color: '#ef4444',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      padding: '4px 8px',
                      borderRadius: 4,
                      fontWeight: 600,
                    }}
                    title="Remove this holiday"
                  >
                    ✕ Remove
                  </button>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* ════════════════════════════════════════════════════════════
          MODAL: Record / Grant Staff Leave (Administrative Action)
          ════════════════════════════════════════════════════════════ */}
      {isRecordModalOpen && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16,
          }}
          onClick={() => !isSubmittingRecord && setIsRecordModalOpen(false)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 14,
              width: 520,
              maxWidth: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #e5e7eb',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                padding: '16px 20px',
                background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <HrmsIcon name="clipboard" size={18} /> Record / Grant Staff Leave
                </h3>
                <small style={{ color: 'rgba(255, 255, 255, 0.75)', fontSize: 11.5 }}>
                  Direct Administrative Authorization on Behalf of Employee
                </small>
              </div>
              <button
                type="button"
                onClick={() => setIsRecordModalOpen(false)}
                disabled={isSubmittingRecord}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: 'rgba(255, 255, 255, 0.75)',
                  fontSize: 20,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveRecordLeave} style={{ padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
              {/* Employee Selector */}
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                  Select Employee
                </label>
                <select
                  value={recordForm.employeeId}
                  onChange={(e) => setRecordForm({ ...recordForm, employeeId: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: recordErrors.employeeId ? '1px solid #dc2626' : '1px solid #d1d5db',
                    fontSize: 13,
                    background: '#ffffff',
                  }}
                  required
                >
                  {activeStaff.map((x) => (
                    <option key={x.employeeId || x.id} value={x.employeeId}>
                      {x.name} ({x.employeeId}) · {x.designation || x.role || 'Staff'}
                    </option>
                  ))}
                </select>
                {recordSelectedBal && (
                  <div style={{ marginTop: 6, fontSize: 11.5, color: '#083a7d', background: '#eaf1fa', padding: '5px 10px', borderRadius: 6, border: '1px solid #c5d8ee' }}>
                    Available: CL: {Math.max(0, recordSelectedBal.CL.quota - recordSelectedBal.CL.used)} left · SL: {Math.max(0, recordSelectedBal.SL.quota - recordSelectedBal.SL.used)} left · EL: {Math.max(0, recordSelectedBal.EL.quota - recordSelectedBal.EL.used)} left
                  </div>
                )}
              </div>

              {/* Leave Type */}
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                  Leave Type
                </label>
                <select
                  value={recordForm.type}
                  onChange={(e) => setRecordForm({ ...recordForm, type: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #d1d5db',
                    fontSize: 13,
                    background: '#ffffff',
                  }}
                >
                  {Object.entries(TYPE_META).map(([id, meta]) => (
                    <option key={id} value={id}>
                      {meta.name} ({meta.quota} days/yr — {meta.paid ? 'Paid' : 'Unpaid'})
                    </option>
                  ))}
                </select>
              </div>

              {/* Date Range */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                    From Date
                  </label>
                  <input
                    type="date"
                    value={recordForm.fromDate}
                    onChange={(e) => setRecordForm({ ...recordForm, fromDate: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: recordErrors.fromDate ? '1px solid #dc2626' : '1px solid #d1d5db',
                      fontSize: 13,
                    }}
                    required
                  />
                  {recordErrors.fromDate && (
                    <span style={{ color: '#dc2626', fontSize: 11, marginTop: 2, display: 'block' }}>{recordErrors.fromDate}</span>
                  )}
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                    To Date
                  </label>
                  <input
                    type="date"
                    value={recordForm.toDate}
                    onChange={(e) => setRecordForm({ ...recordForm, toDate: e.target.value })}
                    style={{
                      width: '100%',
                      padding: '8px 10px',
                      borderRadius: 6,
                      border: recordErrors.toDate ? '1px solid #dc2626' : '1px solid #d1d5db',
                      fontSize: 13,
                    }}
                    required
                  />
                  {recordErrors.toDate && (
                    <span style={{ color: '#dc2626', fontSize: 11, marginTop: 2, display: 'block' }}>{recordErrors.toDate}</span>
                  )}
                </div>
              </div>

              {/* Calculated Days Preview */}
              {recordForm.fromDate && recordForm.toDate && (
                <div style={{ fontSize: 12, fontWeight: 600, color: '#4b5563' }}>
                  Duration: {Math.max(1, Math.round((new Date(recordForm.toDate) - new Date(recordForm.fromDate)) / 86400000) + 1)} calendar day(s)
                </div>
              )}

              {/* Reason */}
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                  Official Reason / Justification
                </label>
                <input
                  type="text"
                  placeholder="e.g. Approved medical leave, family emergency, academic leave"
                  value={recordForm.reason}
                  onChange={(e) => setRecordForm({ ...recordForm, reason: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: recordErrors.reason ? '1px solid #dc2626' : '1px solid #d1d5db',
                    fontSize: 13,
                  }}
                  required
                />
                {recordErrors.reason && (
                  <span style={{ color: '#dc2626', fontSize: 11, marginTop: 2, display: 'block' }}>{recordErrors.reason}</span>
                )}
              </div>

              {/* Administrative Authorization Mode */}
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                  Authorization Action
                </label>
                <div style={{ display: 'flex', gap: 12 }}>
                  <label
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: recordForm.authorizationMode === 'approved' ? '2px solid #16a34a' : '1px solid #d1d5db',
                      background: recordForm.authorizationMode === 'approved' ? '#f0fdf4' : '#ffffff',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="radio"
                      name="authMode"
                      checked={recordForm.authorizationMode === 'approved'}
                      onChange={() => setRecordForm({ ...recordForm, authorizationMode: 'approved' })}
                    />
                    Direct Signoff (Approved)
                  </label>

                  <label
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 8,
                      padding: '8px 12px',
                      borderRadius: 6,
                      border: recordForm.authorizationMode === 'pending' ? '2px solid #ca8a04' : '1px solid #d1d5db',
                      background: recordForm.authorizationMode === 'pending' ? '#fefce8' : '#ffffff',
                      cursor: 'pointer',
                      fontSize: 12.5,
                      fontWeight: 600,
                    }}
                  >
                    <input
                      type="radio"
                      name="authMode"
                      checked={recordForm.authorizationMode === 'pending'}
                      onChange={() => setRecordForm({ ...recordForm, authorizationMode: 'pending' })}
                    />
                    Queue for Review (Pending)
                  </label>
                </div>
              </div>

              {/* Admin Notes */}
              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                  Admin Notes / Remarks
                </label>
                <input
                  type="text"
                  placeholder="Optional admin audit remark"
                  value={recordForm.adminNotes}
                  onChange={(e) => setRecordForm({ ...recordForm, adminNotes: e.target.value })}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #d1d5db',
                    fontSize: 12.5,
                  }}
                />
              </div>

              {/* Buttons */}
              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setIsRecordModalOpen(false)}
                  disabled={isSubmittingRecord}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: '1px solid #d1d5db',
                    background: '#ffffff',
                    color: '#4b5563',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingRecord}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 6,
                    border: 'none',
                    background: '#0a4ca3',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: isSubmittingRecord ? 'not-allowed' : 'pointer',
                    opacity: isSubmittingRecord ? 0.7 : 1,
                  }}
                >
                  {isSubmittingRecord ? 'Saving...' : 'Authorize & Save Leave'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ════════════════════════════════════════════════════════════
          MODAL: Rejection Remarks Dialog
          ════════════════════════════════════════════════════════════ */}
      {rejectingRequest && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(15, 23, 42, 0.65)',
            backdropFilter: 'blur(4px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 9999,
            padding: 16,
          }}
          onClick={() => !isSubmittingReject && setRejectingRequest(null)}
        >
          <div
            style={{
              background: '#ffffff',
              borderRadius: 14,
              width: 480,
              maxWidth: '100%',
              boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)',
              border: '1px solid #e5e7eb',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div
              style={{
                padding: '16px 20px',
                background: '#dc2626',
                color: '#ffffff',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>
                  Reject Leave Application
                </h3>
                <small style={{ color: '#fecaca', fontSize: 11.5 }}>
                  Provide an official administrative remark for this rejection
                </small>
              </div>
              <button
                type="button"
                onClick={() => setRejectingRequest(null)}
                disabled={isSubmittingReject}
                style={{
                  background: 'transparent',
                  border: 'none',
                  color: '#ffffff',
                  fontSize: 20,
                  cursor: 'pointer',
                }}
              >
                ✕
              </button>
            </div>

            <div style={{ padding: 20, display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div style={{ background: '#f9fafb', padding: '10px 14px', borderRadius: 8, border: '1px solid #e5e7eb', fontSize: 12.5 }}>
                <div><strong>Employee:</strong> {rejectingRequest.name} ({rejectingRequest.employeeId})</div>
                <div><strong>Leave:</strong> {rejectingRequest.type} · {rejectingRequest.days} day(s) ({fmtDate(rejectingRequest.fromDate)} → {fmtDate(rejectingRequest.toDate)})</div>
                {rejectingRequest.reason && <div><strong>Applicant Reason:</strong> "{rejectingRequest.reason}"</div>}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 6, textTransform: 'uppercase' }}>
                  Quick Rejection Reasons
                </label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {[
                    'Exceeded available leave quota',
                    'Critical department workload / deadlines',
                    'Incomplete justification / documentation',
                    'Overlapping faculty commitments',
                  ].map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => setRejectionRemark(preset)}
                      style={{
                        fontSize: 11,
                        padding: '4px 8px',
                        borderRadius: 4,
                        border: '1px solid #d1d5db',
                        background: rejectionRemark === preset ? '#eaf1fa' : '#ffffff',
                        color: rejectionRemark === preset ? '#0a4ca3' : '#4b5563',
                        cursor: 'pointer',
                        fontWeight: 600,
                      }}
                    >
                      {preset}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 11.5, fontWeight: 700, color: '#374151', marginBottom: 4, textTransform: 'uppercase' }}>
                  Administrative Remark
                </label>
                <textarea
                  rows={3}
                  value={rejectionRemark}
                  onChange={(e) => setRejectionRemark(e.target.value)}
                  placeholder="Enter specific reason for rejecting this leave request..."
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: 6,
                    border: '1px solid #d1d5db',
                    fontSize: 12.5,
                    fontFamily: 'inherit',
                  }}
                />
              </div>

              <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
                <button
                  type="button"
                  onClick={() => setRejectingRequest(null)}
                  disabled={isSubmittingReject}
                  style={{
                    padding: '8px 16px',
                    borderRadius: 6,
                    border: '1px solid #d1d5db',
                    background: '#ffffff',
                    color: '#4b5563',
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: 'pointer',
                  }}
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmRejection}
                  disabled={isSubmittingReject}
                  style={{
                    padding: '8px 20px',
                    borderRadius: 6,
                    border: 'none',
                    background: '#dc2626',
                    color: '#ffffff',
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: isSubmittingReject ? 'not-allowed' : 'pointer',
                    opacity: isSubmittingReject ? 0.7 : 1,
                  }}
                >
                  {isSubmittingReject ? 'Rejecting...' : 'Confirm Rejection'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ── Dynamic Per-Staff Custom Leave Quota Editor Modal ── */}

      {selectedEmpForCustomLeaves && (
        <CustomLeaveEditorModal
          isOpen={Boolean(selectedEmpForCustomLeaves)}
          onClose={() => setSelectedEmpForCustomLeaves(null)}
          employee={selectedEmpForCustomLeaves}
          staff={staff}
          globalPolicy={globalPolicy}
          onSaveSuccess={() => setSelectedEmpForCustomLeaves(null)}
        />
      )}

      {/* ── Institute-Wide Global Leave Quotas Modal ── */}
      {isGlobalPolicyModalOpen && (
        <GlobalLeavePolicyModal
          isOpen={isGlobalPolicyModalOpen}
          onClose={() => setIsGlobalPolicyModalOpen(false)}
          currentPolicy={globalPolicy}
          onSaveSuccess={(p) => setGlobalPolicy(p)}
        />
      )}
    </div>
  );
}
