// web/src/modules/hrms/components/leave/EmployeeLeavePage.jsx
// Dedicated Full-Page Employee Leave & Dynamic Balance Management

import { monthlyQuotaOf } from '../../services/payrollAttendance';
import React, { useState, useEffect, useMemo } from 'react';
import HrmsIcon from '../common/HrmsIcon';
import { db } from '../../services/HrmsDataAdapter';
import { ownIds } from '../../services/hrmsAccountUtils';
import { buildLeaveBalanceRows } from '../../services/leaveLedger';
import { initialLeaveTypes } from '../../mockData';
import { calculateLeaveDaysWithSandwich } from '../../services/HrmsEngine';
import { leaveApplicationSchema } from '../../schemas/hrmsSchemas';
import { toast } from '../../../../components/Toast';

const fmtDate = (d) =>
  d ? new Date(d).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : '—';

const ESS_LEAVE_TYPE_CODES = {
  casual: 'CL',
  sick: 'SL',
  earned: 'EL',
  annual: 'AL',
  lop: 'LOP',
  comp: 'COMP',
  maternity: 'ML',
  paternity: 'PL',
};

export default function EmployeeLeavePage({ currentEmployee, employees = [] }) {
  const [emp, setEmp] = useState(currentEmployee);
  const [liveLeaves, setLiveLeaves] = useState([]);
  const [globalPolicy, setGlobalPolicy] = useState(null);
  const [historyFilter, setHistoryFilter] = useState('all');

  // Form State
  const [selectedType, setSelectedType] = useState('CL');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [halfDay, setHalfDay] = useState(''); // '' | 'First' | 'Second' (single date only)
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Sync with prop and subscribe to employee updates for real-time custom leaves reflection
  useEffect(() => {
    setEmp(currentEmployee);
  }, [currentEmployee]);

  // Keep employee document synced with real-time Firestore updates so admin quota edits reflect instantly
  useEffect(() => {
    if (!currentEmployee) return;
    const myId = currentEmployee.employeeId || currentEmployee.id;
    const unsub = db.subscribeEmployees?.((list) => {
      if (Array.isArray(list)) {
        const found = list.find((e) => e.employeeId === myId || e.id === myId || ownIds(currentEmployee).includes(e.employeeId));
        if (found) {
          setEmp(found);
        }
      }
    });
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, [currentEmployee]);

  // Real-time subscription to global leave policies
  useEffect(() => {
    let unsub = null;
    if (typeof db.subscribeLeavePolicy === 'function') {
      unsub = db.subscribeLeavePolicy((pol) => {
        if (pol) setGlobalPolicy(pol);
      });
    } else if (typeof db.getLeavePolicy === 'function') {
      db.getLeavePolicy().then((pol) => {
        if (pol) setGlobalPolicy(pol);
      }).catch(() => {});
    }
    return () => {
      if (typeof unsub === 'function') unsub();
    };
  }, []);

  // Real-time subscription to live leave applications for this employee
  useEffect(() => {
    let active = true;
    let unsub = null;
    if (!emp) return;

    if (typeof db.subscribeToLiveLeaves === 'function') {
      unsub = db.subscribeToLiveLeaves((leaves) => {
        if (active) setLiveLeaves(Array.isArray(leaves) ? leaves : []);
      }, { employeeIds: ownIds(emp) });
    } else if (typeof db.getLiveLeaves === 'function') {
      db.getLiveLeaves().then((leaves) => {
        if (active) setLiveLeaves(Array.isArray(leaves) ? leaves : []);
      }).catch((e) => console.warn('[EmployeeLeavePage] Live leaves read error:', e));
    }

    return () => {
      active = false;
      if (typeof unsub === 'function') unsub();
    };
  }, [emp]);

  const myLeaves = useMemo(() => {
    if (!emp) return [];
    const ids = ownIds(emp);
    return liveLeaves.filter((r) => ids.includes(r.employeeId));
  }, [liveLeaves, emp]);

  // Calculate dynamic balance ledger
  const currentYear = String(new Date().getFullYear());
  const balanceRows = useMemo(() => {
    return buildLeaveBalanceRows(
      initialLeaveTypes,
      emp?.leaveBalance,
      myLeaves,
      currentYear,
      emp?.customLeaves,
      globalPolicy
    );
  }, [emp, myLeaves, currentYear, globalPolicy]);

  // Selected leave type metadata
  const currentTypeRow = useMemo(() => {
    return balanceRows.find((r) => r.id === selectedType || r.code === selectedType) || balanceRows[0];
  }, [balanceRows, selectedType]);

  // Expand date range to individual YYYY-MM-DD dates for sandwich calculation
  const dateList = useMemo(() => {
    if (!startDate) return [];
    if (!endDate || endDate === startDate) return [startDate];
    const dates = [];
    let cur = new Date(startDate);
    const stop = new Date(endDate);
    while (cur <= stop) {
      dates.push(cur.toISOString().split('T')[0]);
      cur.setDate(cur.getDate() + 1);
    }
    return dates;
  }, [startDate, endDate]);

  const sandwichCheck = useMemo(() => {
    return calculateLeaveDaysWithSandwich(dateList);
  }, [dateList]);

  // KPI Summary calculations
  const totalAllocatedQuota = useMemo(() => {
    return balanceRows.reduce((acc, r) => acc + (Number(r.quota) || 0), 0);
  }, [balanceRows]);

  const totalUsedThisYear = useMemo(() => {
    return balanceRows.reduce((acc, r) => acc + (Number(r.used) || 0), 0);
  }, [balanceRows]);

  const totalPendingDays = useMemo(() => {
    return balanceRows.reduce((acc, r) => acc + (Number(r.pendingDays) || 0), 0);
  }, [balanceRows]);

  const totalAvailableBalance = useMemo(() => {
    return balanceRows
      .filter((r) => r.id !== 'LOP')
      .reduce((acc, r) => acc + (Number(r.remaining) || 0), 0);
  }, [balanceRows]);

  // Filtered History
  const filteredHistory = useMemo(() => {
    return myLeaves.filter((l) => {
      const s = (l.status || '').toLowerCase();
      if (historyFilter === 'pending') return s.includes('pending');
      if (historyFilter === 'approved') return s === 'approved';
      if (historyFilter === 'rejected') return s === 'rejected';
      return true;
    }).sort((a, b) => new Date(b.fromDate || b.startDate || 0) - new Date(a.fromDate || a.startDate || 0));
  }, [myLeaves, historyFilter]);

  if (!emp) {
    return (
      <div style={{ padding: '40px 20px', textAlign: 'center', background: '#fff', borderRadius: '12px', border: '1px solid #e5e7eb' }}>
        <div style={{ fontSize: '32px', marginBottom: '8px' }}>⏳</div>
        <h3 style={{ fontSize: '16px', fontWeight: 600, color: '#1f2937', margin: '0 0 4px' }}>Connecting to Leave Service...</h3>
        <p style={{ fontSize: '13px', color: '#6b7280', margin: 0 }}>Syncing your personal faculty leave ledger with institute policies.</p>
      </div>
    );
  }

  const handleApply = async (e) => {
    e.preventDefault();

    const validationPayload = {
      employeeId: emp?.employeeId || 'AMB-001',
      leaveType: selectedType,
      startDate,
      endDate: endDate || startDate,
      reason: reason.trim(),
    };

    const result = leaveApplicationSchema.safeParse(validationPayload);
    if (!result.success) {
      const fieldErrors = {};
      result.error.issues.forEach((issue) => {
        const path = issue.path[0] || 'general';
        if (!fieldErrors[path]) {
          fieldErrors[path] = issue.message;
        }
      });
      setFormErrors(fieldErrors);
      toast.error('Validation Error', result.error.issues[0]?.message || 'Please check highlighted fields.');
      return;
    }
    setFormErrors({});

    const isHalf = !!halfDay && dateList.length === 1;
    const requestedDeduction = isHalf ? 0.5 : (sandwichCheck.totalDeductionDays || dateList.length || 1);
    if (currentTypeRow && currentTypeRow.remaining != null && currentTypeRow.id !== 'LOP' && requestedDeduction > currentTypeRow.remaining) {
      const confirmExceed = window.confirm(
        `You have ${currentTypeRow.remaining} days of ${currentTypeRow.name} remaining, but requested ${requestedDeduction} days. The excess days will be processed as Loss of Pay (unpaid). Do you want to proceed?`
      );
      if (!confirmExceed) return;
    }

    setIsSubmitting(true);
    try {
      await db.addLeaveRequest({
        employeeId: emp.employeeId,
        name: emp.name,
        type: selectedType,
        leaveType: currentTypeRow?.name || selectedType,
        fromDate: startDate,
        toDate: endDate || startDate,
        startDate,
        endDate: endDate || startDate,
        days: requestedDeduction,
        totalDays: requestedDeduction,
        requestedDays: isHalf ? 0.5 : (dateList.length || 1),
        totalDeductionDays: requestedDeduction,
        isSandwich: !isHalf && !!sandwichCheck.sandwichPenaltyApplied,
        halfDaySession: isHalf ? halfDay : null,
        reason: reason.trim(),
        status: 'Pending_Manager',
        approvalStatus: 'Pending_Manager',
        appliedOn: new Date().toISOString(),
      });

      toast.success('Leave Application Submitted', 'Your leave request has been submitted for administrative approval.');
      setStartDate('');
      setEndDate('');
      setReason('');
      setHalfDay('');
    } catch (err) {
      console.error('[EmployeeLeavePage] Submit error:', err);
      toast.error('Submission Failed', err?.message || 'Could not submit leave application.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* ── Top Hero Header ── */}
      <div
        style={{
          background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)',
          borderRadius: 14,
          padding: '24px 28px',
          color: '#ffffff',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
            <h1 style={{ margin: 0, fontSize: 22, fontWeight: 800, color: '#ffffff', letterSpacing: '-0.3px' }}>
              My Leave &amp; Dynamic Balance Portal
            </h1>
            <span
              style={{
                fontSize: 11,
                fontWeight: 700,
                background: 'rgba(255, 255, 255, 0.2)',
                color: '#ffffff',
                padding: '3px 8px',
                borderRadius: 20,
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
              }}
            >
              <span style={{ width: 6, height: 6, borderRadius: '50%', background: '#4ade80' }} />
              Live Synced with Admin Policy
            </span>
          </div>
          <p style={{ margin: '6px 0 0', fontSize: 13.5, color: '#bfdbfe' }}>
            Personal leave ledger for <strong>{emp.name}</strong> ({emp.employeeId}) • {emp.designation} ({emp.department})
          </p>
        </div>

        <div style={{ fontSize: 13, fontWeight: 700 }}>
          Paid leave: {monthlyQuotaOf(emp)} day(s) each salary month. Absence beyond this is Loss of Pay.
        </div>

        {emp.customLeaves && (
          <div
            style={{
              background: 'rgba(254, 240, 138, 0.2)',
              border: '1px solid rgba(254, 240, 138, 0.4)',
              borderRadius: 8,
              padding: '8px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 8,
            }}
          >
            <span style={{ fontSize: 18 }}>⭐</span>
            <div>
              <div style={{ fontSize: 12, fontWeight: 700, color: '#fef08a' }}>Custom Allocation Active</div>
              <div style={{ fontSize: 11, color: '#fef9c3' }}>Your quotas have been personalized by Admin.</div>
            </div>
          </div>
        )}
      </div>

      {/* ── Executive Metric Tiles ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 14 }}>
        <div style={{ background: '#ffffff', borderRadius: 12, padding: '16px 20px', border: '1px solid #e5e7eb', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#6b7280', letterSpacing: 0.5 }}>
            Total Annual Quota
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#1f2937', marginTop: 4 }}>
            {totalAllocatedQuota} <span style={{ fontSize: 13, fontWeight: 600, color: '#6b7280' }}>days</span>
          </div>
          <span style={{ fontSize: 11.5, color: '#9ca3af' }}>Academic Year {currentYear}</span>
        </div>

        <div style={{ background: '#f0fdf4', borderRadius: 12, padding: '16px 20px', border: '1px solid #bbf7d0', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#166534', letterSpacing: 0.5 }}>
            Approved &amp; Taken
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#16a34a', marginTop: 4 }}>
            {totalUsedThisYear} <span style={{ fontSize: 13, fontWeight: 600, color: '#166534' }}>days</span>
          </div>
          <span style={{ fontSize: 11.5, color: '#15803d' }}>Confirmed leaves this year</span>
        </div>

        <div style={{ background: '#fefce8', borderRadius: 12, padding: '16px 20px', border: '1px solid #fef08a', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#854d0e', letterSpacing: 0.5 }}>
            Pending Sign-off
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#ca8a04', marginTop: 4 }}>
            {totalPendingDays} <span style={{ fontSize: 13, fontWeight: 600, color: '#854d0e' }}>days</span>
          </div>
          <span style={{ fontSize: 11.5, color: '#a16207' }}>Awaiting management review</span>
        </div>

        <div style={{ background: '#eff6ff', borderRadius: 12, padding: '16px 20px', border: '1px solid #bfdbfe', boxShadow: '0 1px 2px rgba(0,0,0,0.04)' }}>
          <span style={{ fontSize: 11.5, fontWeight: 700, textTransform: 'uppercase', color: '#1e40af', letterSpacing: 0.5 }}>
            Available Balance
          </span>
          <div style={{ fontSize: 26, fontWeight: 800, color: '#0a4ca3', marginTop: 4 }}>
            {totalAvailableBalance} <span style={{ fontSize: 13, fontWeight: 600, color: '#1e40af' }}>days</span>
          </div>
          <span style={{ fontSize: 11.5, color: '#2563eb' }}>Ready to apply across paid types</span>
        </div>
      </div>

      {/* ── Dynamic Quota & Balance Cards Grid ── */}
      <div style={{ background: '#ffffff', borderRadius: 12, border: '1px solid #e5e7eb', padding: '20px 22px', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <div>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 8 }}>
              <HrmsIcon name="wallet" size={20} /> My Leave Quota &amp; Balance Breakdown
            </h2>
            <p style={{ margin: '3px 0 0', fontSize: 12.5, color: '#6b7280' }}>
              Real-time balance accounting. Approved applications automatically deduct from your entitlement.
            </p>
          </div>

          <div style={{ fontSize: 12, color: '#0a4ca3', fontWeight: 600, background: '#eff6ff', padding: '4px 10px', borderRadius: 6 }}>
            Click any leave card below to auto-select it in the application form
          </div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 14 }}>
          {balanceRows.map((t) => {
            const isSelected = selectedType === t.id;
            return (
              <div
                key={t.id}
                onClick={() => setSelectedType(t.id)}
                style={{
                  background: isSelected ? '#eff6ff' : '#f9fafb',
                  borderRadius: 10,
                  border: isSelected ? '2px solid #0a4ca3' : '1px solid #e5e7eb',
                  borderLeft: `5px solid ${t.color || '#0a4ca3'}`,
                  padding: '14px 16px',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  position: 'relative',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 8 }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                      <strong style={{ fontSize: 14, color: '#1f2937' }}>{t.name}</strong>
                      <span style={{ fontSize: 10, fontWeight: 700, padding: '1px 5px', borderRadius: 4, background: '#e5e7eb', color: '#4b5563' }}>
                        {t.id}
                      </span>
                    </div>
                    {t.isCustomQuota && (
                      <span style={{ fontSize: 10, fontWeight: 700, color: '#b45309', background: '#fef3c7', padding: '1px 5px', borderRadius: 3, display: 'inline-block', marginTop: 3 }}>
                        ⭐ Custom Quota
                      </span>
                    )}
                  </div>

                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: 16, fontWeight: 800, color: t.color || '#0a4ca3' }}>
                      {t.remaining != null ? `${t.remaining} left` : t.paid ? 'Earned' : 'No cap'}
                    </div>
                    <span style={{ fontSize: 10.5, color: '#6b7280' }}>
                      {t.quota != null ? `of ${t.quota} days` : 'unlimited'}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div style={{ height: 6, background: '#e5e7eb', borderRadius: 3, overflow: 'hidden', margin: '8px 0' }}>
                  <div
                    style={{
                      width: `${t.pct}%`,
                      height: '100%',
                      background: t.color || '#0a4ca3',
                      transition: 'width 0.3s ease',
                    }}
                  />
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11.5, color: '#6b7280', marginTop: 4 }}>
                  <span>{t.used} days taken</span>
                  {t.pendingDays > 0 && (
                    <span style={{ color: '#d97706', fontWeight: 600 }}>{t.pendingDays} pending</span>
                  )}
                  <span>{t.paid ? 'Paid Leave' : 'Unpaid'}</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Two Column Workspace: Full-Page Application Form & Leave History ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(320px, 100%), 1fr))', gap: 20, alignItems: 'start' }}>
        {/* Full-Page Leave Application Console */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: 12,
            border: '1px solid #e5e7eb',
            padding: '22px 24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ marginBottom: 16 }}>
            <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 8 }}>
              <HrmsIcon name="calendar" size={18} /> Apply for Faculty Leave
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: 12.5, color: '#6b7280' }}>
              Submit new leave request with dynamic weekend sandwich engine validation.
            </p>
          </div>

          <form onSubmit={handleApply} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Selected Leave Type Selector with inline balance indicator */}
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
                Leave Category:
              </label>
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                style={{
                  width: '100%',
                  padding: '9px 12px',
                  borderRadius: 8,
                  border: '1px solid #cbd5e1',
                  fontSize: 13.5,
                  fontWeight: 600,
                  color: '#1e293b',
                  background: '#ffffff',
                }}
              >
                {balanceRows.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} ({r.id}) — {r.remaining != null ? `${r.remaining} days available` : 'Unpaid / Extra'}
                  </option>
                ))}
              </select>

              {currentTypeRow && (
                <div style={{ marginTop: 6, display: 'flex', alignItems: 'center', gap: 8, fontSize: 12 }}>
                  <span
                    style={{
                      background: currentTypeRow.paid ? '#dcfce7' : '#fee2e2',
                      color: currentTypeRow.paid ? '#166534' : '#991b1b',
                      padding: '2px 8px',
                      borderRadius: 4,
                      fontWeight: 700,
                    }}
                  >
                    {currentTypeRow.paid ? 'Paid Leave' : 'Unpaid (Loss of Pay)'}
                  </span>
                  <span style={{ color: '#64748b' }}>
                    Quota: <strong>{currentTypeRow.quota ?? '∞'}</strong> | Used: <strong>{currentTypeRow.used}</strong> | Remaining: <strong style={{ color: currentTypeRow.color || '#0a4ca3' }}>{currentTypeRow.remaining ?? 'Unlimited'}</strong>
                  </span>
                </div>
              )}
            </div>

            {/* Date Range Selection */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
                  Start Date:
                </label>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: formErrors.startDate ? '1px solid #dc2626' : '1px solid #cbd5e1',
                    fontSize: 13,
                    background: '#ffffff',
                  }}
                />
                {formErrors.startDate && (
                  <span style={{ fontSize: 11, color: '#dc2626', marginTop: 2, display: 'block' }}>
                    {formErrors.startDate}
                  </span>
                )}
              </div>

              <div>
                <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
                  End Date:
                </label>
                <input
                  type="date"
                  value={endDate}
                  min={startDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 10px',
                    borderRadius: 8,
                    border: formErrors.endDate ? '1px solid #dc2626' : '1px solid #cbd5e1',
                    fontSize: 13,
                    background: '#ffffff',
                  }}
                />
                {formErrors.endDate && (
                  <span style={{ fontSize: 11, color: '#dc2626', marginTop: 2, display: 'block' }}>
                    {formErrors.endDate}
                  </span>
                )}
              </div>
            </div>

            {/* Half day: only for a single date */}
            <div>
              <label htmlFor="ess-leave-duration" style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
                Duration:
              </label>
              <select
                id="ess-leave-duration"
                data-testid="ess-leave-duration"
                value={dateList.length === 1 ? halfDay : ''}
                disabled={dateList.length !== 1}
                onChange={(e) => setHalfDay(e.target.value)}
                style={{ width: '100%', padding: '8px 10px', border: '1px solid #cbd5e1', borderRadius: 6, fontSize: 13 }}
                title={dateList.length === 1 ? 'Full or half day' : 'Half day is only for a single date'}
              >
                <option value="">Full day</option>
                <option value="First">Half day - First half (0.5)</option>
                <option value="Second">Half day - Second half (0.5)</option>
              </select>
            </div>

            {/* Live Sandwich Engine Breakdown */}
            {dateList.length > 0 && (
              <div
                style={{
                  background: sandwichCheck.sandwichPenaltyApplied ? '#fef2f2' : '#f8fafc',
                  border: sandwichCheck.sandwichPenaltyApplied ? '1px solid #fecaca' : '1px solid #e2e8f0',
                  borderRadius: 8,
                  padding: '10px 14px',
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 12.5, fontWeight: 700, color: sandwichCheck.sandwichPenaltyApplied ? '#991b1b' : '#334155' }}>
                    {sandwichCheck.sandwichPenaltyApplied ? '⚠️ Weekend Sandwich Rule Triggered' : 'Duration Breakdown'}
                  </span>
                  <span style={{ fontSize: 13, fontWeight: 800, color: sandwichCheck.sandwichPenaltyApplied ? '#dc2626' : '#0a4ca3' }}>
                    {halfDay && dateList.length === 1 ? 0.5 : sandwichCheck.totalDeductionDays} Days Deduction
                  </span>
                </div>
                <div style={{ fontSize: 11.5, color: sandwichCheck.sandwichPenaltyApplied ? '#b91c1c' : '#64748b', marginTop: 3 }}>
                  Calendar requested: {dateList.length} days
                  {sandwichCheck.sandwichPenaltyApplied && ' • Weekends spanning leave dates are counted as deduction per institutional rules.'}
                </div>
              </div>
            )}

            {/* Reason */}
            <div>
              <label style={{ display: 'block', fontSize: 12.5, fontWeight: 700, color: '#374151', marginBottom: 4 }}>
                Reason &amp; Handover Details:
              </label>
              <textarea
                rows={3}
                placeholder="State reason for leave and handovers aligned for student batches..."
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                style={{
                  width: '100%',
                  padding: '8px 12px',
                  borderRadius: 8,
                  border: formErrors.reason ? '1px solid #dc2626' : '1px solid #cbd5e1',
                  fontSize: 13,
                  resize: 'vertical',
                }}
              />
              {formErrors.reason && (
                <span style={{ fontSize: 11, color: '#dc2626', marginTop: 2, display: 'block' }}>
                  {formErrors.reason}
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={isSubmitting}
              style={{
                padding: '11px 18px',
                borderRadius: 8,
                fontSize: 14,
                fontWeight: 700,
                background: '#0a4ca3',
                color: '#ffffff',
                border: 'none',
                cursor: isSubmitting ? 'not-allowed' : 'pointer',
                opacity: isSubmitting ? 0.7 : 1,
                boxShadow: '0 2px 4px rgba(10, 76, 163, 0.25)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
                marginTop: 4,
              }}
            >
              {isSubmitting ? (
                <>⏳ Submitting Application...</>
              ) : (
                <>
                  <HrmsIcon name="paperclip" size={16} /> Submit Leave Application
                </>
              )}
            </button>
          </form>
        </div>

        {/* My Leave Applications & Live Status Register */}
        <div
          style={{
            background: '#ffffff',
            borderRadius: 12,
            border: '1px solid #e5e7eb',
            padding: '22px 24px',
            boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14, flexWrap: 'wrap', gap: 10 }}>
            <div>
              <h2 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: '#1f2937', display: 'flex', alignItems: 'center', gap: 8 }}>
                <HrmsIcon name="clipboard" size={18} /> My Leave Application Register
              </h2>
              <span style={{ fontSize: 12, color: '#6b7280' }}>
                Track real-time status of all your submitted leave requests
              </span>
            </div>

            <div style={{ display: 'flex', background: '#f1f5f9', borderRadius: 8, padding: 3, gap: 2 }}>
              {['all', 'pending', 'approved', 'rejected'].map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => setHistoryFilter(f)}
                  style={{
                    padding: '4px 10px',
                    borderRadius: 6,
                    border: 'none',
                    fontSize: 11.5,
                    fontWeight: 700,
                    textTransform: 'capitalize',
                    cursor: 'pointer',
                    background: historyFilter === f ? '#ffffff' : 'transparent',
                    color: historyFilter === f ? '#0a4ca3' : '#64748b',
                    boxShadow: historyFilter === f ? '0 1px 2px rgba(0,0,0,0.08)' : 'none',
                  }}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxHeight: 560, overflowY: 'auto' }}>
            {filteredHistory.map((l) => {
              const statusLower = (l.status || '').toLowerCase();
              const isApproved = statusLower === 'approved';
              const isRejected = statusLower === 'rejected' || statusLower === 'cancelled';
              const isPending = !isApproved && !isRejected;
              const canCancel = isPending; // approved leave is cancelled by HR (it refunds the balance)

              return (
                <div
                  key={l.id}
                  style={{
                    border: '1px solid #e2e8f0',
                    borderRadius: 10,
                    padding: '14px 16px',
                    background: '#f8fafc',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 8,
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          padding: '2px 6px',
                          borderRadius: 4,
                          background: '#e0e7ff',
                          color: '#3730a3',
                        }}
                      >
                        {l.type || l.leaveType || 'Leave'}
                      </span>
                      <strong style={{ fontSize: 13.5, color: '#0f172a' }}>
                        {fmtDate(l.fromDate || l.startDate)} {l.toDate && l.toDate !== l.fromDate ? `– ${fmtDate(l.toDate)}` : ''}
                      </strong>
                      <span style={{ fontSize: 12, color: '#64748b', fontWeight: 600 }}>
                        ({l.days || l.totalDays || 1} {Number(l.days || l.totalDays || 1) === 1 ? 'day' : 'days'})
                      </span>
                    </div>

                    <span
                      style={{
                        fontSize: 11,
                        fontWeight: 700,
                        padding: '3px 8px',
                        borderRadius: 6,
                        background: isApproved ? '#dcfce7' : isRejected ? '#fee2e2' : '#fef3c7',
                        color: isApproved ? '#166534' : isRejected ? '#991b1b' : '#92400e',
                      }}
                    >
                      {l.status || 'Pending'}
                    </span>
                  </div>

                  <p style={{ margin: 0, fontSize: 12.5, color: '#334155' }}>
                    {l.reason || 'No justification provided'}
                  </p>

                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: 11, color: '#94a3b8', borderTop: '1px dashed #e2e8f0', paddingTop: 6 }}>
                    <span>Ref: <code>{l.id}</code></span>
                    <span>Applied on: {fmtDate(l.appliedOn || l.createdAt)}</span>
                    {l.approver && <span>Reviewed by: <strong>{l.approver}</strong></span>}
                    {canCancel && (
                      <button
                        type="button"
                        data-testid={`cancel-leave-${l.id}`}
                        onClick={async () => {
                          if (!window.confirm('Withdraw this leave request?')) return;
                          try {
                            await db.withdrawLeaveRequest(l.id);
                            toast.success('Leave Withdrawn', 'Your pending request was withdrawn.');
                          } catch (err) {
                            toast.error('Withdraw Failed', err?.message || 'Could not cancel leave');
                          }
                        }}
                        style={{ fontSize: 11, fontWeight: 700, color: '#991b1b', background: '#fee2e2', border: 'none', borderRadius: 6, padding: '3px 8px', cursor: 'pointer' }}
                      >
                        Withdraw
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {filteredHistory.length === 0 && (
              <div style={{ textAlign: 'center', padding: '36px 16px', color: '#64748b', fontSize: 13 }}>
                No leave requests found under the "{historyFilter}" filter.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
