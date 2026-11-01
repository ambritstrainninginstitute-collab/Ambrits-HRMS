import React, { useEffect, useMemo, useState } from 'react';
import { db } from '../../services/HrmsDataAdapter';
import { useEmployees } from '../../context/EmployeeContext';
import { toast } from '../../../../components/Toast';
import { activeStaff, buildOrgTree, idOf, LOOP_MESSAGE, reportingOptions, reportingPatch, reportingValue, wouldCreateCycle } from './orgHierarchy';

const SESSION_COPIES = 'ambrits_hrms_ui_employee_overrides';

// The admin portal lays this tab's saved-profile copies over the live list, so a copy holding the old manager would hide this save on the chart.
const updateSessionCopy = (emp, patch) => {
  try {
    const raw = sessionStorage.getItem(SESSION_COPIES);
    if (!raw) return;
    const copies = JSON.parse(raw);
    [emp.id, emp.employeeId].forEach((key) => { if (copies[key]) copies[key] = { ...copies[key], ...patch }; });
    sessionStorage.setItem(SESSION_COPIES, JSON.stringify(copies));
  } catch { /* storage blocked: then there are no copies to hide it */ }
};

export default function ReportingHierarchyEditor() {
  const { employees } = useEmployees();
  // Local copy: a save shows at once and a failed one rolls back; the live list replaces it whenever it refreshes.
  const [roster, setRoster] = useState(employees);
  const [saving, setSaving] = useState(false);
  useEffect(() => { setRoster(employees); }, [employees]);

  const unmatched = useMemo(() => buildOrgTree(roster).unmatched, [roster]);
  const rows = useMemo(() => activeStaff(roster), [roster]);

  const handleChange = async (emp, value) => {
    if (wouldCreateCycle(roster, idOf(emp), value)) {
      toast.error('Reporting loop', LOOP_MESSAGE);
      return;
    }
    const patch = reportingPatch(roster, value);
    const before = roster;
    setRoster(before.map((e) => (e === emp ? { ...e, ...patch } : e)));
    setSaving(true);
    try {
      await db.updateEmployee(emp.id || emp.employeeId, patch);
      updateSessionCopy(emp, patch);
      toast.success('Reporting line saved', `${emp.name} now reports to ${patch.manager}.`);
    } catch (err) {
      setRoster(before);
      toast.error('Could not save', err?.message || `${emp.name}'s manager was not changed.`);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      {unmatched.length > 0 && (
        <div role="status" style={{ background: '#fffbeb', border: '1px solid #f59e0b', borderRadius: '6px', padding: '10px 12px', marginBottom: '14px', fontSize: '13px', color: '#92400e' }}>
          <strong>These people show under the Director until you choose their manager below.</strong>
          <ul style={{ margin: '6px 0 0', paddingLeft: '18px' }}>
            {unmatched.map((u) => <li key={u.employeeId}>{u.name}: {u.reason}</li>)}
          </ul>
        </div>
      )}
      <div className="hrms-table-container">
        <table className="hrms-table">
          <thead><tr><th>Employee</th><th>Designation</th><th>Reports to</th></tr></thead>
          <tbody>
            {rows.map((emp) => (
              <tr key={idOf(emp)}>
                <td><strong>{emp.name}</strong></td>
                <td>{emp.designation || emp.role || '—'}</td>
                <td>
                  <select
                    className="hrms-stage-select"
                    aria-label={`${emp.name} reports to`}
                    value={reportingValue(roster, idOf(emp))}
                    disabled={saving}
                    onChange={(e) => handleChange(emp, e.target.value)}
                    style={{ width: '100%', padding: '7px 10px', fontSize: 13 }}
                  >
                    {reportingOptions(roster, idOf(emp)).map((o) => <option key={o.value} value={o.value} disabled={o.disabled}>{o.label}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
