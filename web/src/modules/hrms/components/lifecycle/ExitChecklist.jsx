import React from 'react';

/**
 * ExitChecklist — 60-day notice period tracker and exit clearance checklist.
 * 
 * Props:
 *   employee = { name, noticeStartDate, expectedExitDate }
 * 
 * What to render:
 *   1. Progress bar showing days passed out of 60
 *   2. 4-Department clearance checklist
 *   3. FnF status badge (all checked → green, else → yellow)
 * 
 * TODO (Naymeen): Build notice tracker + clearance checklist. 
 *                 See guide Section 4, File 9.
 */
export default function ExitChecklist({ employee }) {
  // Calculate days elapsed (you can use this)
  const start = new Date(employee.noticeStartDate);
  const today = new Date();
  const daysElapsed = Math.min(60, Math.floor((today - start) / (1000 * 60 * 60 * 24)));
  const progressPercent = Math.round((daysElapsed / 60) * 100);

  return (
    <div className="hrms-card">
      <h3 className="hrms-card-title">📤 60-Day Notice Period & Clearance Checklist</h3>
      <p className="hrms-card-desc">
        Mandatory 2-month handover enforcement before full & final settlement.
      </p>

      {/* TODO: Notice progress bar */}
      {/* Use daysElapsed and progressPercent variables above */}
      {/* TODO: 4-Department clearance checkbox list */}
      {/* TODO: FnF status badge */}
      <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>
        🚧 ExitChecklist — {employee.name} — Day {daysElapsed}/60 ({progressPercent}%)
        — Build this (see guide Section 4, File 9)
      </p>
    </div>
  );
}
