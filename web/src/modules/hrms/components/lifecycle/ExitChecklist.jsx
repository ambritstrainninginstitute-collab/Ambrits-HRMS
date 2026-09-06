import React, { useMemo, useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';

const TOTAL_NOTICE_DAYS = 60; // Mandatory 2-month notice period

// 4-Department clearance handover checklist
const CLEARANCE_ITEMS = [
  'Academic Library: Cambridge Books Returned',
  'IT Lab: Key Card & Headphones Returned',
  'Admin: Office Locker Keys Handed Over',
  'Accounts: Full & Final Salary Settlement (₹)',
];

// Standalone fallback (mirrors mockData Zameer Ahmed) when no employee prop is passed.
const DEFAULT_EMPLOYEE = {
  name: 'Zameer Ahmed',
  noticeStartDate: '2026-08-15',
  expectedExitDate: '2026-10-15',
};

const formatDate = (dateString) => {
  if (!dateString) {
    return "—";
  }
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) {
    return dateString;
  }
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

/**
 * File 9: ExitChecklist
 * 60-day notice period tracker and exit clearance checklist.
 *
 * Props:
 *   employee = { name, noticeStartDate, expectedExitDate }
 *
 * Renders the notice progress bar plus the 4-department clearance list.
 * The FnF badge turns green "Clearance Complete" once every item is checked.
 */
export default function ExitChecklist({ employee }) {
  const emp = employee && employee.name ? employee : DEFAULT_EMPLOYEE;
  const [checkedItems, setCheckedItems] = useState(
    CLEARANCE_ITEMS.map(() => false),
  );

  const toggleItem = (index) => {
    setCheckedItems((prev) =>
      prev.map((checked, i) => (i === index ? !checked : checked)),
    );
  };

  // Days elapsed since the resignation (clamped to 0..60), used for the progress bar.
  const { progressPercent, dayNumber } = useMemo(() => {
    const start = new Date(emp.noticeStartDate);
    const end = new Date(emp.expectedExitDate);
    const totalDays = Math.max(1, Math.round((end - start) / 86400000));
    const elapsed = Math.round((Date.now() - start.getTime()) / 86400000);
    const clampedElapsed = Math.min(totalDays, Math.max(0, elapsed));
    return {
      progressPercent: Math.round((clampedElapsed / totalDays) * 100),
      dayNumber: Math.min(totalDays, clampedElapsed + 1),
    };
  }, [emp.noticeStartDate, emp.expectedExitDate]);

  const allCleared = checkedItems.every(Boolean);

  return (
    <div className="hrms-card hrms-exit-card">
      <h3 className="hrms-card-title">
        <HrmsIcon name="logout" size={16} /> 60-Day Notice Period &amp;
        Clearance Checklist
      </h3>
      <p className="hrms-card-desc">
        Mandatory 2-month handover enforcement before full &amp; final
        settlement.
      </p>

      {/* Notice period tracker */}
      <div className="hrms-notice-tracker-box">
        <div className="hrms-notice-header">
          <strong>{emp.name}</strong> (Resigned on{' '}
          {formatDate(emp.noticeStartDate)})
        </div>
        <div className="hrms-progress-bar">
          <div
            className="hrms-progress-fill"
            style={{ width: `${progressPercent}%` }}
          />
        </div>
        <small>
          Day {dayNumber} of {TOTAL_NOTICE_DAYS} • Mandatory Last Working Date:{' '}
          <strong>{formatDate(emp.expectedExitDate)}</strong>
        </small>
      </div>

      {/* 4-department clearance */}
      <h4 className="hrms-clearance-title">4-Department Clearance Handover:</h4>
      <div className="hrms-clearance-list">
        {CLEARANCE_ITEMS.map((label, index) => (
          <label
            key={label}
            className={`hrms-check-row hrms-clearance-row ${
              checkedItems[index] ? 'done' : ''
            }`}
          >
            <input
              type="checkbox"
              checked={checkedItems[index]}
              onChange={() => toggleItem(index)}
            />
            <span>
              {index + 1}. {label}
            </span>
          </label>
        ))}
      </div>

      {/* FnF settlement badge */}
      <div
        className={`hrms-fnf-badge ${
          allCleared ? 'fnf-complete' : 'fnf-pending'
        }`}
      >
        {allCleared ? (
          <span className="hrms-fnf-line">
            <HrmsIcon name="shieldCheck" size={15} /> Clearance Complete — FnF
            can be settled
          </span>
        ) : (
          <span className="hrms-fnf-line">
            <HrmsIcon name="alertTriangle" size={15} /> Pending — clearance not
            complete
          </span>
        )}
      </div>
    </div>
  );
}
