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
const emailKey = (e) => String(e || '').trim().toLowerCase();

// Everyone already on file with this mobile or email, whichever way they came (form or walk-in).
export const findDuplicates = (candidates, { phone, email }) => {
  const p = phoneKey(phone);
  const e = emailKey(email);
  if (!p && !e) return [];
  return candidates.filter((c) => (p && phoneKey(c.phone) === p) || (e && emailKey(c.email) === e));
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
  };
  if (f.experience !== '') row.experienceYears = Number(f.experience);
  if (f.salary !== '') row.expectedSalary = Number(f.salary);
  return row;
};
