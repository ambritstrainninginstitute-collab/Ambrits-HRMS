'use strict';
// AIMS (ambrits-training-hub) reached from the SERVER via the Admin SDK as this function's runtime service account
// (granted roles/datastore.user on ambrits-training-hub). No AIMS password. Scope: read users/students/incentives,
// write/delete expenses/hrms_salary_* only. Dependencies injected so node --test can fake db/clock.

const AIMS_PROJECT_ID = 'ambrits-training-hub';
const DATA_TTL_MS = 60 * 1000;
const MAX_NET = 1e9; // far above any salary: bigger is a typo, not a payment
const PAY_MODES = ['Cash', 'UPI', 'Card']; // Bank Transfer, Cheque, anything else -> 'Bank'
const OWNER_EMAILS = ['ambritstraininghub@gmail.com', 'ambritstrainninginstitute@gmail.com'];
// aimsData sends ONLY what hrms-web reads (AimsAdapter.js + isExcludedAccount). AIMS user docs hold plain-text login
// passwords, student docs ID numbers, addresses, DOB, mobiles, fees and payment proofs: none of that may leave the server.
const FIELDS = {
  users: ['name', 'displayName', 'employeeName', 'userName', 'email', 'userEmail', 'phone', 'phoneNumber', 'employeeId', 'userId', 'uid',
    'role', 'department', 'designation', 'hikvisionId', 'salaryDay', 'status', 'joiningDate'],
  students: ['counselorId', 'counsellorId', 'trainerId', 'counselorEmail', 'counselorName', 'track', 'course', 'courses',
    'googleReviewDone', 'startDate', 'admissionDate', 'createdAt', 'status', 'fullName', 'name'],
  incentives: ['userId', 'staffId', 'userEmail', 'email', 'amount', 'date', 'createdAt', 'status',
    'studentName', 'course', 'track', 'googleReviewDone', 'reviewBonus'],
};

const clip = (s, n) => [...String(s ?? '')].slice(0, n).join('');
// A real calendar day (rejects 2026-02-30), not just the YYYY-MM-DD shape.
const realDate = (d) => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toJSON()?.slice(0, 10) === d;

// Admin SDK data -> JSON-safe: Timestamps (anything with toDate) and Dates become ISO strings.
function plain(v) {
  if (v && typeof v.toDate === 'function') { const t = v.toDate(); return isNaN(t) ? null : t.toISOString(); }
  if (v instanceof Date) return isNaN(v) ? null : v.toISOString();
  if (Array.isArray(v)) return v.map(plain);
  if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)]));
  return v;
}

// Payslip -> AIMS expenses doc: { id, body } when it may be written, { id, skip } when only the id is known, { skip } otherwise.
function salary(p) {
  const emp = String((p && p.employeeId) || ''), monthKey = String((p && p.monthKey) || '');
  if (!emp.trim() || emp.includes('/')) return { skip: `bad employeeId "${clip(emp, 40)}"` };
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(monthKey)) return { skip: `bad monthKey "${clip(monthKey, 20)}"` };
  const payrollId = `pay-${emp}`, id = `hrms_salary_${payrollId}_${monthKey}`; // the id hrms-web already writes
  if (Buffer.byteLength(id) > 1500) return { skip: 'doc id over 1500 bytes' };
  if (!realDate(p.paidDate)) return { id, skip: `no real paidDate "${clip(p.paidDate, 20)}"` };
  const v = p.netPay, net = typeof v === 'number' ? v : typeof v === 'string' && v.trim() ? Number(v) : NaN;
  if (!(net >= 0 && net <= MAX_NET)) return { id, skip: `netPay "${clip(v, 30)}" not 0..1e9` };
  const name = p.name || '', e = emp.trim();
  return { id, body: {
    title: `Salary - ${clip(name, 100)} (${clip(e, 50)})`, category: 'Salaries', amount: Math.round(net * 100) / 100 + 0, // +0: -0 -> 0
    paymentMode: PAY_MODES.includes(p.payMethod) ? p.payMethod : 'Bank', expenseDate: p.paidDate,
    description: `HRMS salary ${p.cycleLabel || monthKey}`,
    source: 'HRMS', employeeId: e, employeeName: clip(name, 120), monthKey, hrmsPayrollId: payrollId,
  } };
}

function makeAims({ db, aimsDb, HttpsError, now = Date.now, log = console }) {
  const pick = (d, keys) => Object.fromEntries(keys.filter((k) => d[k] !== undefined).map((k) => [k, plain(d[k])]));
  const list = async (col, q = (c) => c) => (await q(aimsDb.collection(col)).get()).docs.map((d) => ({ id: d.id, ...pick(d.data(), FIELDS[col]) }));
  const expense = (id) => aimsDb.collection('expenses').doc(id);

  // Who the HRMS UI lets open Payroll (HrmsPortal isAdmin): owner emails or users/{uid}.role 'admin'. Narrower than
  // index.js assertAdmin ('Admin', canManageAttendance), which the other callables keep.
  async function assertPayrollAdmin(auth) {
    if (!auth) throw new HttpsError('unauthenticated', 'Please sign in.');
    if (OWNER_EMAILS.includes(String((auth.token && auth.token.email) || '').toLowerCase())) return;
    const snap = await db.collection('users').doc(auth.uid).get();
    if (snap.exists && snap.data().role === 'admin') return;
    const sections = snap.exists ? snap.data().moduleAccess : null;
    if (Array.isArray(sections) && sections.some((m) => ['payroll', 'dashboard', 'hrdashboard', 'reports'].includes(m))) return;
    throw new HttpsError('permission-denied', 'HRMS payroll admins only.');
  }

  // Callable aimsData: { users, students, incentives (Active|Pending) }, payroll admins only. One shared result per instance for 60s.
  let cache = null;
  async function data(req) {
    await assertPayrollAdmin(req.auth);
    if (!cache || now() - cache.at >= DATA_TTL_MS) {
      const c = { at: now() };
      c.p = Promise.all([list('users'), list('students'),
        list('incentives', (q) => q.where('status', 'in', ['Active', 'Pending']))]) // Paid incentives are never read
        .then(([users, students, incentives]) => ({ users, students, incentives }));
      c.p.catch(() => { if (cache === c) cache = null; }); // never keep a failure
      cache = c;
    }
    try { return await cache.p; } catch (e) {
      log.error(`aimsData failed: ${e.message}`);
      throw new HttpsError('unavailable', `AIMS not reachable: ${clip(e.message, 120)}`);
    }
  }

  // Trigger on hrms_payslips/{payslipId}: paid payslip -> AIMS expenses doc, deleted payslip (Undo) -> doc removed.
  // Never throws (retry is off, no retry storms): bad data is skipped and AIMS errors are logged.
  async function syncSalary(before, after, payslipId) {
    const done = (aims, id, reason) => {
      (aims === 'failed' ? log.error : log.log)(`aimsSalarySync ${aims} ${id || '-'}${reason ? `: ${reason}` : ''}`);
      return { aims, id, reason };
    };
    // HR 'Generate payslip' (source 'manual') documents a past month, it is not a payment: never book it, and deleting
    // one never removes the expense a real payment wrote under the same id.
    const manual = (p) => Boolean(p && p.source === 'manual');
    try {
      const ev = salary(after || before);
      if (manual(after || before)) return done('skipped', ev.id, 'manual payslip');
      if (!ev.id || (after && !ev.body)) return done('skipped', ev.id, ev.skip);
      if (before && after) {
        const b = salary(before);
        if (b.id === ev.id && JSON.stringify(b.body) === JSON.stringify(ev.body)) return done('skipped', ev.id, 'no AIMS field changed');
      }
      // ponytail: events can arrive out of order (Undo then quick re-pay), so act on the payslip as it is NOW (one read).
      // Two events racing inside one AIMS round trip can still cross; add an AIMS-side version check if that ever shows up.
      const cur = payslipId ? (await db.collection('hrms_payslips').doc(payslipId).get()).data() : after;
      const job = cur ? salary(cur) : ev;
      if (!cur) { await expense(job.id).delete(); return done('deleted', job.id); }
      if (manual(cur)) return done('skipped', job.id, 'manual payslip');
      if (!job.body) return done('skipped', job.id, job.skip);
      const t = new Date(now());
      await expense(job.id).set({ ...job.body, createdBy: 'hrms-functions', createdAt: t, paidAt: t });
      return done('written', job.id);
    } catch (e) {
      return done('failed', null, e && e.message);
    }
  }

  return { data, syncSalary };
}

module.exports = { makeAims, plain, salary, AIMS_PROJECT_ID };
