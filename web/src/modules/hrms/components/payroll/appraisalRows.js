// Appraisal history: every grant and every removal is one append-only record in hrms_appraisals (type SALARY_APPRAISAL).
// These helpers only shape those records for the screen; nothing here writes.

// createdAt arrives as a Firestore Timestamp, a Date, an ISO string or nothing (just written, server time not back yet).
export const whenMs = (v) => {
  if (!v) return 0;
  if (typeof v.toMillis === 'function') return v.toMillis();
  if (typeof v.seconds === 'number') return v.seconds * 1000;
  const t = v instanceof Date ? v.getTime() : Date.parse(v);
  return Number.isFinite(t) ? t : 0;
};

// A record without an explicit action (older grants) is a grant when it carried a percentage, else a removal.
export const actionOf = (r) => (r.action === 'REMOVE' || r.action === 'GRANT'
  ? r.action
  : (Number(r.appraisalPercentage) > 0 ? 'GRANT' : 'REMOVE'));

/** Newest first. `query` matches name, employee id or department, any letter case. */
export function historyRows(records, query = '') {
  const q = String(query || '').trim().toLowerCase();
  return (Array.isArray(records) ? records : [])
    .filter((r) => r && (r.type === 'SALARY_APPRAISAL' || r.appraisalPercentage != null))
    .map((r) => ({
      id: r.id,
      action: actionOf(r),
      employeeId: r.employeeId || r.empDocId || '',
      name: r.employeeName || r.name || 'Employee',
      department: r.department || '',
      pct: Number(r.appraisalPercentage) || 0,
      previousPct: Number(r.previousPercentage) || 0,
      effectiveDate: r.appraisalDate || '',
      base: Number(r.baseSalary) || 0,
      hike: Number(r.appraisalIncrement) || 0,
      newBase: Number(r.newBaseSalary ?? r.revisedBaseSalary) || 0,
      notes: r.notes || '',
      at: whenMs(r.createdAt),
    }))
    .filter((r) => !q || [r.name, r.employeeId, r.department].some((s) => String(s).toLowerCase().includes(q)))
    .sort((a, b) => b.at - a.at);
}
