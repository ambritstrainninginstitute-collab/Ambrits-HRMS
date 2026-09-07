import React, { useState } from 'react';
import HrmsIcon from '../common/HrmsIcon';

/**
 * Lifecycle stages of the central Employee Management module:
 * Probation → Confirmed → Active → Notice Period → Resigned → Relieved
 */
export const LIFECYCLE_STAGES = [
  'Probation',
  'Confirmed',
  'Active',
  'Notice Period',
  'Resigned',
  'Relieved',
];

const STAGE_META = {
  Probation: 'Initial probation period for new hires',
  Confirmed: 'Probation completed; confirmed as permanent',
  Active: 'Active employee in good standing',
  'Notice Period': 'Resignation submitted; notice period active',
  Resigned: 'Officially resigned from the organization',
  Relieved: 'All formalities completed; officially relieved',
};

const toISO = (date) => date.toISOString().split('T')[0];

const addDays = (iso, days) => {
  const d = new Date(iso);
  d.setDate(d.getDate() + days);
  return toISO(d);
};

/**
 * File 12: LifecycleTracker
 * A vertical lifecycle timeline that shows where an employee is in their
 * progression (Probation → … → Relieved) and lets HR move them forward
 * (or jump) to any stage.
 *
 * Props:
 *   employee      = employee object (uses employee.status as the current stage)
 *   onStageChange = function(employeeId, updates) — parent merges updates
 *
 * Behaviour:
 *   - Moving to "Notice Period" auto-fills noticeStartDate + expectedExitDate (60 days).
 *   - Moving to "Resigned" stamps resignedDate; "Relieved" stamps relievedDate.
 *   - Without an onStageChange handler it manages its own local state (gallery mode).
 */
export default function LifecycleTracker({ employee, onStageChange }) {
  const [internalStatus, setInternalStatus] = useState(null);
  const status = internalStatus || employee?.status || LIFECYCLE_STAGES[0];
  const currentIndex = LIFECYCLE_STAGES.indexOf(status);

  const handleSelect = (stage) => {
    if (stage === status) {
      return;
    }
    const extras = {};
    if (stage === 'Notice Period') {
      const start = employee?.noticeStartDate || toISO(new Date());
      extras.noticeStartDate = start;
      extras.expectedExitDate = addDays(start, 60);
    }
    if (stage === 'Resigned' && !employee?.resignedDate) {
      extras.resignedDate = toISO(new Date());
    }
    if (stage === 'Relieved') {
      extras.relievedDate = toISO(new Date());
    }

    setInternalStatus(stage);
    if (typeof onStageChange === 'function') {
      onStageChange(employee?.id || employee?.employeeId, { status: stage, ...extras });
    }
  };

  return (
    <div className="hrms-lifecycle-block">
      <div className="hrms-lifecycle-stepper">
        {LIFECYCLE_STAGES.map((stage, index) => {
          const isDone = index < currentIndex;
          const isCurrent = index === currentIndex;
          const isLast = index === LIFECYCLE_STAGES.length - 1;
          return (
            <button
              key={stage}
              type="button"
              className={`hrms-life-stage ${isDone ? 'done' : ''} ${
                isCurrent ? 'current' : ''
              } ${isLast ? 'last' : ''}`}
              onClick={() => handleSelect(stage)}
              aria-current={isCurrent ? 'step' : undefined}
              title={`Click to update stage to ${stage} (Demo Mode)`}
              style={{ cursor: 'pointer' }}
            >
              <span className="hrms-life-rail" aria-hidden="true">
                <span className="hrms-life-node">
                  {isDone || isCurrent ? '✓' : index + 1}
                </span>
                {!isLast && (
                  <span
                    className={`hrms-life-connector ${isDone ? 'done' : ''}`}
                  />
                )}
              </span>
              <span className="hrms-life-stage-info">
                <span className="hrms-life-stage-head">
                  <span className="hrms-life-stage-title">{stage}</span>
                  {isDone && (
                    <span className="hrms-life-badge done">Done</span>
                  )}
                  {isCurrent && (
                    <span className="hrms-life-badge current">Current</span>
                  )}
                </span>
                <span className="hrms-life-desc">{STAGE_META[stage]}</span>
              </span>
            </button>
          );
        })}
      </div>

      <p className="hrms-life-hint">
        <HrmsIcon name="lightbulb" size={13} />
        Click a stage to update the employee's lifecycle status
        {employee?.status === 'Notice Period' &&
          employee?.noticeStartDate &&
          ` • Notice since ${employee.noticeStartDate}, last working day ${employee.expectedExitDate}`}
        {employee?.status === 'Relieved' &&
          employee?.relievedDate &&
          ` • Relieved on ${employee.relievedDate}`}
      </p>
    </div>
  );
}
