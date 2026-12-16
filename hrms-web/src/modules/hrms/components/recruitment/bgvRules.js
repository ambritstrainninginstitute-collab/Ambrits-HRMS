// Pre-offer background verification (BGV): what a candidate must upload and whether HR may pass it.
// One case per candidate in hrms_bgv/{token}. The candidate writes employers + files through the secret link;
// HR's per-file decisions live in `review` (a key the candidate's rule can't touch), never inside `files`.
// Ported from YUVA HRMS requirements(): a slot is verified > pending > rejected > missing over its live files.

export const PAYSLIP_MONTHS = 6;
export const LINK_DAYS = 30; // the secret link works this long, then stops (rules compare expiresAt to server time)
export const EDITABLE = ['requested', 'returned'];

// Per-candidate access code. The case doc id is link part (20 chars, in the URL) + code (emailed, typed by the candidate).
// The rules only allow `get` by exact id, so the link alone cannot open the case: the server enforces the code, no function needed.
// ponytail: no wrong-guess lockout; 32^8 (~1e12) ids make guessing impractical. Add a callable function if lockout is ever required.
export const CODE_LEN = 8;
const CODE_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars, no 0/O/1/I
export const newCaseId = (link) => link + Array.from(crypto.getRandomValues(new Uint8Array(CODE_LEN)), (b) => CODE_CHARS[b % 32]).join('');
export const splitCaseId = (id = '') => ({ link: id.slice(0, 20), code: id.slice(20) });

// Magic-byte check: the browser's reported MIME type comes from the file's name, so a renamed .exe passes it.
// Read the file's own first bytes instead. Client-side only (a page a user can still edit) — catches an honest
// wrong-file pick, not a determined attacker; the real boundary is still the storage/Firestore rules.
export function sniffType(bytes) {
  const b = (i) => bytes[i];
  if (b(0) === 0x25 && b(1) === 0x50 && b(2) === 0x44 && b(3) === 0x46) return 'application/pdf'; // %PDF
  if (b(0) === 0xff && b(1) === 0xd8 && b(2) === 0xff) return 'image/jpeg';
  if (b(0) === 0x89 && b(1) === 0x50 && b(2) === 0x4e && b(3) === 0x47) return 'image/png';
  return null;
}

// Admin override: HR may pass a case despite open blockers, but only with a written reason (same 10-char floor as
// the Letters skip reason) and only an admin account (isAttendanceAdmin() on the server has no extra say here —
// recruitment HR can already write any field — so this is a client-side policy choice, not a security boundary).
export const OVERRIDE_REASON_MIN = 10;

const ym = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const monthLabel = (m) => new Date(`${m}-01T00:00:00`).toLocaleString('en-IN', { month: 'long', year: 'numeric' });

// The payslip months: the last month at the most recent employer and the 5 before it.
// Still working there -> the 6 months before this one (this month's slip isn't out yet).
export function payslipMonths(employers, today = new Date()) {
  const cur = employers.find((e) => e.current);
  const lastTo = employers.map((e) => e.to).filter(Boolean).sort().pop();
  const anchor = cur || !lastTo ? new Date(today.getFullYear(), today.getMonth() - 1, 1) : new Date(`${lastTo}-01T00:00:00`);
  return Array.from({ length: PAYSLIP_MONTHS }, (_, i) => ym(new Date(anchor.getFullYear(), anchor.getMonth() - i, 1)));
}

// Every slot the candidate must fill: { key, label }. A file is tagged with one slot key.
export function requiredSlots(bgv, today = new Date()) {
  const slots = [
    { key: 'aadhaar', label: 'Aadhaar card' },
    { key: 'pan', label: 'PAN card' },
    { key: 'degree', label: 'Highest degree certificate / marks sheet' },
  ];
  if (bgv.isFresher) return slots;
  const employers = bgv.employers || [];
  for (const e of employers) {
    const at = e.company || 'previous employer';
    slots.push({ key: `offer:${e.id}`, label: `Offer / appointment letter (${at})` });
    if (!e.current) slots.push({ key: `relieving:${e.id}`, label: `Experience / relieving letter (${at})` });
  }
  if (employers.length) {
    for (const m of payslipMonths(employers, today)) slots.push({ key: `payslip:${m}`, label: `Payslip, ${monthLabel(m)}` });
  }
  return slots;
}

// HR's verdict counts only for the file AND the document it was given on (review.path + review.slot): the candidate can edit `files` while a case is open.
const fileStatus = (bgv, id) => { const r = bgv.review?.[id]; const f = bgv.files?.[id]; return r && f && r.path === f.path && r.slot === f.slot ? r.status : 'pending'; };

// Each slot with its files and rolled-up status.
export function slotStatuses(bgv, today = new Date()) {
  const files = Object.entries(bgv.files || {}).map(([id, f]) => ({ id, ...f, status: fileStatus(bgv, id), note: fileStatus(bgv, id) === 'pending' ? '' : bgv.review[id].note || '' }));
  return requiredSlots(bgv, today).map((s) => {
    const mine = files.filter((f) => f.slot === s.key);
    const st = new Set(mine.map((f) => f.status));
    const status = st.has('verified') ? 'verified' : st.has('pending') ? 'pending' : st.has('rejected') ? 'rejected' : 'missing';
    return { ...s, files: mine, status };
  });
}

// Why the candidate can't submit yet ([] = can submit). Pending counts as present (YUVA).
export function submitBlockers(bgv, today = new Date()) {
  const out = [];
  if (!bgv.consentAt) out.push('Tick the consent box.');
  if (!bgv.isFresher && !(bgv.employers || []).length) out.push('Add your previous employer(s).');
  if ((bgv.employers || []).filter((e) => e.current).length > 1) out.push('Only one employer can be your current one.');
  for (const e of bgv.employers || []) {
    if (!e.company || !e.from || (!e.current && !e.to)) out.push(`Fill company name and dates for every employer.`);
    else if (!e.current && e.to < e.from) out.push(`${e.company}: the end month is before the start month.`);
  }
  for (const s of slotStatuses(bgv, today)) {
    if (s.status === 'missing') out.push(`Upload: ${s.label}.`);
    if (s.status === 'rejected') out.push(`Upload again: ${s.label}.`);
  }
  return [...new Set(out)];
}

// Why HR can't pass BGV yet ([] = can pass): every slot verified, nothing left pending.
export function passBlockers(bgv, today = new Date()) {
  if (bgv.status !== 'submitted') return ['The candidate has not submitted their documents yet.'];
  const out = [];
  const pending = Object.keys(bgv.files || {}).filter((id) => fileStatus(bgv, id) === 'pending').length;
  if (pending) out.push(`Review ${pending} uploaded file(s) first.`);
  for (const s of slotStatuses(bgv, today)) if (s.status !== 'verified' && s.status !== 'pending') out.push(`${s.label} is not verified.`);
  return out;
}

// The Offer gate. Stages at or after Offer need a passed BGV when the setting is on.
export function offerBlocked({ required, fromIdx, toIdx, offerIdx, bgvStatus }) {
  return required && fromIdx < offerIdx && toIdx >= offerIdx && bgvStatus !== 'passed';
}

export function demo() {
  const today = new Date('2026-12-14T00:00:00');
  const assert = (ok, msg) => { if (!ok) throw new Error(msg); };
  assert(payslipMonths([{ current: true }], today).join() === '2026-11,2026-10,2026-09,2026-08,2026-07,2026-06', 'current employer -> last 6 months');
  assert(payslipMonths([{ to: '2026-08' }, { to: '2025-01' }], today)[0] === '2026-08', 'left -> from last month worked');
  const fresher = { isFresher: true, files: {} };
  assert(requiredSlots(fresher, today).length === 3, 'fresher: ID + degree only');
  const exp = { employers: [{ id: 'a', company: 'X', from: '2024-01', current: true }] };
  assert(!requiredSlots(exp, today).some((s) => s.key === 'relieving:a'), 'current employer: no relieving letter');
  assert(requiredSlots(exp, today).length === 3 + 1 + 6, 'ID+degree, offer, 6 payslips');
  const files = Object.fromEntries(requiredSlots(exp, today).map((s, i) => [`f${i}`, { slot: s.key }]));
  const review = Object.fromEntries(Object.keys(files).map((id) => [id, { status: 'verified', slot: files[id].slot }]));
  assert(passBlockers({ ...exp, status: 'submitted', files, review }, today).length === 0, 'all verified -> pass');
  delete review.f9; // one payslip month still pending
  assert(passBlockers({ ...exp, status: 'submitted', files, review }, today).length === 1, '5 of 6 months -> blocked');
  review.f9 = { status: 'rejected', note: 'blurry', slot: files.f9.slot };
  assert(slotStatuses({ ...exp, files, review }, today)[9].status === 'rejected', 'rejected roll-up');
  files.f10 = { slot: files.f9.slot }; // re-upload (bank statement) for that month
  assert(slotStatuses({ ...exp, files, review }, today)[9].status === 'pending', 'new upload beats rejected');
  assert(offerBlocked({ required: true, fromIdx: 4, toIdx: 6, offerIdx: 5, bgvStatus: 'submitted' }), 'Selected -> Joined blocked');
  assert(!offerBlocked({ required: false, fromIdx: 4, toIdx: 5, offerIdx: 5 }), 'setting off -> free');
  // A verdict belongs to the exact file HR looked at: a candidate who re-points a verified file's entry at another upload loses the verdict.
  const swap = { isFresher: true, files: { a: { slot: 'aadhaar', path: 'x' } }, review: { a: { status: 'verified', path: 'x', slot: 'aadhaar' } } };
  assert(slotStatuses(swap, today)[0].status === 'verified', 'verdict holds for the file HR saw');
  swap.files.a.path = 'y';
  assert(slotStatuses(swap, today)[0].status === 'pending', 'swapped file needs a fresh review');
  swap.files.a = { slot: 'pan', path: 'x' }; // same upload re-tagged as another document
  assert(slotStatuses(swap, today)[1].status === 'pending' && slotStatuses(swap, today)[0].status === 'missing', 're-tagged file needs a fresh review');
  return true;
}
