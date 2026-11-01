// Walk-in intake. HR types a person who came to the office into the SAME hrms_candidates collection the
// careers form writes to, so the board, Past Candidates, counts, letters and the Joined -> employee hire
// treat form applicants and walk-ins as one list. These helpers are the single place for the rules.

export const WALK_IN = 'Walk-in';
export const isWalkIn = (c) => c?.source === WALK_IN;

// Last 10 digits: "+91 98765 43210", "098765 43210" and "9876543210" are one phone. '' when too short to compare.
export const phoneKey = (p) => {
  const d = String(p || '').replace(/\D/g, '');
  return d.length >= 10 ? d.slice(-10) : '';
};
export const emailKey = (e) => String(e || '').trim().toLowerCase();
export const nameKey = (n) => String(n || '').trim().toLowerCase().replace(/\s+/g, ' ');

// Everyone already on file with this mobile or email, whichever way they came (form or walk-in).
export const findDuplicates = (candidates, { phone, email }) => {
  const p = phoneKey(phone);
  const e = emailKey(email);
  if (!p && !e) return [];
  return candidates.filter((c) => (p && phoneKey(c.phone) === p) || (e && emailKey(c.email) === e));
};

/**
 * Two candidate records represent the same applicant if:
 * 1. Email matches AND Name matches (mandatory minimum per client rule)
 * 2. OR Email matches AND Phone matches
 * 3. OR Name matches AND Phone matches
 * 4. OR Valid Email matches
 */
export const isDuplicateCandidate = (a, b) => {
  if (!a || !b) return false;
  const aId = String(a.id || '');
  const bId = String(b.id || '');
  if (aId && bId && aId === bId) return false;

  const eA = emailKey(a.email);
  const eB = emailKey(b.email);
  const pA = phoneKey(a.phone);
  const pB = phoneKey(b.phone);
  const nA = nameKey(a.name);
  const nB = nameKey(b.name);

  const hasEmail = Boolean(eA && eB && eA === eB);
  const hasPhone = Boolean(pA && pB && pA === pB);
  const hasName = Boolean(nA && nB && nA === nB);

  return (hasEmail && hasName) || (hasEmail && hasPhone) || (hasName && hasPhone) || hasEmail;
};

const dateVal = (c) => {
  if (!c) return 0;
  const d = c.rejectedAt || c.submittedAt || c.createdAt || (c.walkInDate ? `${c.walkInDate}T12:00:00` : null);
  const v = d?.toDate ? d.toDate() : d;
  const t = v ? new Date(v).getTime() : 0;
  return isNaN(t) ? 0 : t;
};

/**
 * Returns all other past and active applications submitted by this same individual,
 * ordered from newest to oldest.
 */
export const getCandidateHistory = (candidate, allCandidates = []) => {
  if (!candidate) return [];
  return allCandidates
    .filter((other) => isDuplicateCandidate(candidate, other))
    .sort((a, b) => dateVal(b) - dateVal(a));
};

/**
 * Returns corporate summary metadata and display text for repeat applicants.
 */
export const getRepeatApplicantSummary = (candidate, allCandidates = []) => {
  const history = getCandidateHistory(candidate, allCandidates);
  if (!history.length) return null;
  const totalApplications = history.length + 1;
  const latestPrior = history[0];
  const priorRole = latestPrior.position || 'Specified Role';
  const priorStatus = latestPrior.status || latestPrior.stage || 'Applied';
  const priorDate = latestPrior.submittedAt || latestPrior.createdAt || latestPrior.walkInDate;
  const dateStr = priorDate ? (priorDate?.toDate ? priorDate.toDate() : new Date(priorDate)).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Previous Date';
  const reasonText = latestPrior.rejectionReason ? ` · Reason: "${latestPrior.rejectionReason}"` : '';

  return {
    totalApplications,
    history,
    latestPrior,
    badgeText: `Repeat Applicant (${totalApplications} Applications)`,
    shortNotice: `Previously applied for ${priorRole} on ${dateStr} (${priorStatus})`,
    fullNotice: `Candidate has submitted ${totalApplications} applications across active and past records. Prior record: ${priorRole} on ${dateStr} · Status: ${priorStatus}${reasonText}.`,
  };
};

// Who belongs to a vacancy: by form id, else by role name (older rows, and walk-ins for a role with no form).
// Job cards and the HR dashboard both use this, so they can never disagree.
export const applicantsFor = (candidates, job) =>
  candidates.filter((c) => (c.jobId ? c.jobId === job.id : c.position === job.title));

// Photo / CV / certificate links of an applicant imported from the old Google Form. They are private Drive links
// (they open for whoever is signed into the client's Google account), and only a drive.google.com address ever
// becomes a button, because the value came from a spreadsheet, not from us.
const DRIVE_LABEL = { photo: 'Photo', cv: 'CV', certificates: 'Certificate' };
export const driveLinks = (c) => Object.keys(DRIVE_LABEL).flatMap((k) => {
  const urls = [].concat(c?.driveFiles?.[k] || []).filter((u) => /^https:\/\/drive\.google\.com\//.test(u));
  return urls.map((url, i) => ({ label: urls.length > 1 ? `${DRIVE_LABEL[k]} ${i + 1}` : DRIVE_LABEL[k], url }));
});

export const sourceCounts = (candidates) => {
  const walkIn = candidates.filter(isWalkIn).length;
  return { total: candidates.length, walkIn, online: candidates.length - walkIn };
};

// LOCAL calendar date (toISOString is UTC, which is still "yesterday" until 05:30 in India).
export const localDate = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export const OTHER_ROLE = '__other';

// First problem with the walk-in form, or '' when it can be saved.
export const validateWalkIn = (f, today = localDate()) => {
  const name = String(f.name || '').trim();
  if (name.length < 2) return 'Enter the candidate’s full name.';
  const digits = String(f.phone || '').replace(/\D/g, '');
  if (digits.length < 10 || digits.length > 13) return 'Enter a valid mobile number (10 digits).';
  const email = String(f.email || '').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return 'That email address does not look right.';
  if (!f.jobId) return 'Choose the role the candidate is applying for.';
  if (f.jobId === OTHER_ROLE && !String(f.otherRole || '').trim()) return 'Type the role the candidate is applying for.';
  if (f.experience !== '' && !(Number(f.experience) >= 0 && Number(f.experience) <= 60)) return 'Experience must be between 0 and 60 years.';
  if (f.salary !== '' && !(Number(f.salary) >= 0 && Number(f.salary) <= 10000000)) return 'Expected salary must be a positive amount.';
  if (!f.date || f.date > today) return 'The walk-in date cannot be empty or in the future.';
  if (String(f.notes || '').length > 500) return 'Notes are limited to 500 characters.';
  return '';
};

// The hrms_candidates document. Same keys the careers form writes (name, email, phone, position, jobId,
// screeningSet, documents, status, source, submittedAt) so every screen already knows how to show it.
// Optional numbers are left out when blank: Firestore rejects undefined.
export const buildWalkIn = (f, job, now = new Date()) => {
  const row = {
    name: f.name.trim().slice(0, 100),
    email: String(f.email || '').trim().slice(0, 200),
    phone: f.phone.trim().slice(0, 20),
    position: job ? job.title : f.otherRole.trim().slice(0, 100),
    jobId: job ? job.id : '',
    department: job?.department || '',
    screeningSet: job?.screeningSet || '',
    documents: [],
    status: f.stage,
    stage: f.stage,
    source: WALK_IN,
    walkInDate: f.date,
    // Today = right now; an earlier day (HR logging yesterday's walk-in) = midday of that day.
    submittedAt: f.date === localDate(now) ? now : new Date(`${f.date}T12:00:00`),
    notes: String(f.notes || '').trim().slice(0, 500),
    sendEmail: f.sendEmail !== false,
  };
  if (f.experience !== '') row.experienceYears = Number(f.experience);
  if (f.salary !== '') row.expectedSalary = Number(f.salary);
  return row;
};
