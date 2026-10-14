// How a generated letter reached the employee. HR picks it in HR Letters; the employee sees it read-only.
export const LETTER_STATUSES = ['Draft', 'Sent by email', 'Sent manually'];
const VIA = { 'Sent by email': 'email', 'Sent manually': 'manual' };

// Letters marked plain "Sent" before these options existed keep that value, and the picker lists it so it never goes blank.
export const statusChoices = (current) => (!current || LETTER_STATUSES.includes(current) ? LETTER_STATUSES : [...LETTER_STATUSES, current]);

// What is saved when HR picks a status. Going back to Draft clears who and when.
export const statusPatch = (status, by, at) => (status === 'Draft'
  ? { status, sentVia: null, sentAt: null, sentBy: null }
  : { status, sentVia: VIA[status] || null, sentAt: at, sentBy: by || '' });

// The employee sees a letter only once it has been sent.
export const sentLetters = (letters) => (letters || []).filter((l) => l.status && l.status !== 'Draft');
