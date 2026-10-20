// web/src/modules/hrms/components/leave/LeaveApplyModal.jsx
// LV-01: Faculty Leave Application Modal with live Weekend Sandwich Rule Engine

import React, { useState, useMemo } from 'react';
import { calculateLeaveDaysWithSandwich } from '../../services/HrmsEngine';
import { leaveApplicationSchema } from '../../schemas/hrmsSchemas';
import { toast } from '../../../../components/Toast';

export default function LeaveApplyModal({ isOpen, onClose, onApply, employee }) {
  const [leaveType, setLeaveType] = useState('casual');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [reason, setReason] = useState('');
  const [halfDay, setHalfDay] = useState(''); // '' | 'First' | 'Second'
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState({});

  // Expand date range to individual YYYY-MM-DD dates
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

  if (!isOpen) return null;
  const isHalf = !!halfDay && dateList.length === 1;

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ── Real Zod Validation ──
    const validationPayload = {
      employeeId: employee?.employeeId || 'AMB-001',
      leaveType,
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
      setErrors(fieldErrors);
      toast.error('Validation Error', result.error.issues[0]?.message || 'Please check the highlighted fields.');
      return;
    }
    setErrors({});

    setIsSubmitting(true);
    try {
      if (typeof onApply === 'function') {
        await onApply({
          employeeId: employee?.employeeId || 'AMB-001',
          employeeName: employee?.name || 'Faculty Member',
          leaveType,
          startDate,
          endDate: endDate || startDate,
          requestedDays: dateList.length,
          totalDeductionDays: isHalf ? 0.5 : sandwichCheck.totalDeductionDays,
          halfDaySession: isHalf ? halfDay : null,
          isSandwich: sandwichCheck.sandwichPenaltyApplied,
          reason: reason.trim(),
        });
      }
      onClose();
    } catch (err) {
      console.warn('Failed to apply leave:', err);
      toast.error('Leave Request Failed', err?.message || 'Could not submit leave application');
    } finally {
      setIsSubmitting(false);
    }
  };

  const casualBal = employee?.leaveBalance?.casual || 0;
  const sickBal = employee?.leaveBalance?.sick || 0;
  const remainingBal = leaveType === 'casual' ? casualBal : sickBal;

  return (
    <div style={{
      position: 'fixed', top: 0, left: 0, right: 0, bottom: 0,
      background: 'rgba(15, 23, 42, 0.65)', backdropFilter: 'blur(3px)',
      display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000,
    }}>
      <div style={{
        background: '#fff', borderRadius: '12px', width: '480px', maxWidth: '90%',
        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.2)', border: '1px solid #e5e7eb',
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '16px 20px', background: 'linear-gradient(135deg, #0a4ca3 0%, #083a7d 100%)', color: '#fff',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <div>
            <h3 style={{ margin: 0, fontSize: '16px', fontWeight: 700 }}>📅 Apply for Faculty Leave</h3>
            <small style={{ color: 'rgba(255, 255, 255, 0.75)' }}>Remaining: {casualBal} Casual | {sickBal} Sick</small>
          </div>
          <button
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: 'rgba(255, 255, 255, 0.75)', fontSize: '20px', cursor: 'pointer' }}
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ padding: '20px' }}>
          {/* Leave Type Selector */}
          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
              LEAVE CATEGORY
            </label>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                onClick={() => setLeaveType('casual')}
                style={{
                  flex: 1, padding: '8px', borderRadius: '6px', fontSize: '12px', fontWeight: 600,
                  border: leaveType === 'casual' ? '1.5px solid #0a4ca3' : '1px solid #e5e7eb',
                  background: leaveType === 'casual' ? '#eaf1fa' : '#f9fafb',
                  color: leaveType === 'casual' ? '#0a4ca3' : '#4b5563',
                  cursor: 'pointer',
                }}
              >
                Casual Leave ({casualBal} left)
              </button>
              <button
                type="button"
                onClick={() => setLeaveType('sick')}
                style={{
                  flex: 1, padding: '8px', borderRadius: '6px', fontSize: '12px', fontWeight: 600,
                  border: leaveType === 'sick' ? '1.5px solid #0a4ca3' : '1px solid #e5e7eb',
                  background: leaveType === 'sick' ? '#eaf1fa' : '#f9fafb',
                  color: leaveType === 'sick' ? '#0a4ca3' : '#4b5563',
                  cursor: 'pointer',
                }}
              >
                Sick Leave ({sickBal} left)
              </button>
            </div>
          </div>

          {/* Dates */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#4b5563', marginBottom: '4px' }}>
                START DATE
              </label>
              <input
                type="date"
                required
                value={startDate}
                onChange={e => {
                  setStartDate(e.target.value);
                  if (!endDate) setEndDate(e.target.value);
                  if (errors.startDate) setErrors(prev => ({ ...prev, startDate: null }));
                }}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: errors.startDate ? '1.5px solid #dc2626' : '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
              {errors.startDate && (
                <span style={{ display: 'block', color: '#dc2626', fontSize: '11px', marginTop: '4px', fontWeight: 500 }}>
                  {errors.startDate}
                </span>
              )}
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#4b5563', marginBottom: '4px' }}>
                END DATE
              </label>
              <input
                type="date"
                required
                min={startDate}
                value={endDate}
                onChange={e => {
                  setEndDate(e.target.value);
                  if (errors.endDate) setErrors(prev => ({ ...prev, endDate: null }));
                }}
                style={{
                  width: '100%',
                  padding: '8px',
                  border: errors.endDate ? '1.5px solid #dc2626' : '1px solid #d1d5db',
                  borderRadius: '6px',
                  fontSize: '13px',
                  boxSizing: 'border-box'
                }}
              />
              {errors.endDate && (
                <span style={{ display: 'block', color: '#dc2626', fontSize: '11px', marginTop: '4px', fontWeight: 500 }}>
                  {errors.endDate}
                </span>
              )}
            </div>
          </div>

          {dateList.length === 1 && (
            <div style={{ marginBottom: '16px' }}>
              <label htmlFor="leave-half-day" style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#4b5563', marginBottom: '4px' }}>
                DURATION
              </label>
              <select
                id="leave-half-day"
                value={halfDay}
                onChange={(e) => setHalfDay(e.target.value)}
                style={{ width: '100%', padding: '8px', border: '1px solid #d1d5db', borderRadius: '6px', fontSize: '13px' }}
              >
                <option value="">Full day (1)</option>
                <option value="First">Half day - First half (0.5)</option>
                <option value="Second">Half day - Second half (0.5)</option>
              </select>
            </div>
          )}

          {/* Sandwich Rule Live Alert */}
          {sandwichCheck.sandwichPenaltyApplied && (
            <div style={{
              background: '#fffbeb', border: '1.5px solid #f59e0b', borderRadius: '8px',
              padding: '12px', marginBottom: '16px', color: '#92400e', fontSize: '12px'
            }}>
              <strong style={{ display: 'block', marginBottom: '4px' }}>Notice: Weekend Sandwich Rule Applied</strong>
              Because your leave request spans Friday and Monday, Saturday (working day) and Sunday (off day) are counted as leave days under institute policy.
              <div style={{ marginTop: '6px', fontWeight: 700 }}>
                Total Deduction: {sandwichCheck.totalDeductionDays} Days ({dateList.length} applied + 2 sandwich days)
              </div>
            </div>
          )}

          {/* Balance exhaustion warning */}
          {sandwichCheck.totalDeductionDays > remainingBal && (
            <div style={{
              background: '#fef2f2', border: '1px solid #f87171', borderRadius: '6px',
              padding: '10px 12px', marginBottom: '16px', color: '#991b1b', fontSize: '11.5px'
            }}>
              Notice: Leaves requested ({sandwichCheck.totalDeductionDays} days) exceed your remaining {leaveType} balance ({remainingBal} days).
              Excess days will be deducted as <strong>Loss of Pay (LOP)</strong> in the next payroll run.
            </div>
          )}

          {/* Reason */}
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', fontSize: '12px', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>
              REASON FOR LEAVE
            </label>
            <textarea
              required
              rows={3}
              placeholder="e.g., Medical appointment, family event..."
              value={reason}
              onChange={e => {
                setReason(e.target.value);
                if (errors.reason) setErrors(prev => ({ ...prev, reason: null }));
              }}
              style={{
                width: '100%',
                padding: '8px 12px',
                border: errors.reason ? '1.5px solid #dc2626' : '1px solid #d1d5db',
                borderRadius: '6px',
                fontSize: '13px',
                boxSizing: 'border-box'
              }}
            />
            {errors.reason && (
              <span style={{ display: 'block', color: '#dc2626', fontSize: '11px', marginTop: '4px', fontWeight: 500 }}>
                {errors.reason}
              </span>
            )}
          </div>

          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{ padding: '9px 16px', background: '#f3f4f6', border: 'none', borderRadius: '6px', fontSize: '13px', fontWeight: 600, color: '#4b5563', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={dateList.length === 0 || isSubmitting}
              style={{
                padding: '9px 20px',
                background: (dateList.length === 0 || isSubmitting) ? '#9ca3af' : '#0a4ca3',
                border: 'none',
                borderRadius: '6px',
                fontSize: '13px',
                fontWeight: 700,
                color: '#fff',
                cursor: (dateList.length === 0 || isSubmitting) ? 'not-allowed' : 'pointer',
              }}
            >
              {isSubmitting ? 'Submitting...' : `Submit Application (${sandwichCheck.totalDeductionDays || 1} Days)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
