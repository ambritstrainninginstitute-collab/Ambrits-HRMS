// Rules for HR-built application forms. Pure functions, no React — the editor,
// the public apply page and the unit test all share them.

export const QUESTION_TYPES = {
  short: 'Short answer', paragraph: 'Paragraph', choice: 'Single choice', multi: 'Multiple choice',
  scale: 'Rating 1–5', file: 'File upload', checkbox: 'Tick box',
};

// Limits mirror firestore.rules (answers ≤ 60, files ≤ 5) so the builder never
// makes a form whose applications the database would refuse.
export const MAX_QUESTIONS = 60;
export const MAX_FILES = 5;

// The application record's name/email/phone come from these answers
// (ApplyPage), so no form may drop them.
export const LOCKED = ['fullName', 'email', 'mobile', 'whatsapp'];
export const isLocked = (q) => LOCKED.includes(q.id);

// ids are random, never derived from the label: answers are keyed by id, so a
// renamed question must keep its id and a new one must never collide.
const uid = () => `q_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const newQuestion = (type = 'short') => ({
  id: uid(), label: '', type, required: true,
  ...(type === 'choice' || type === 'multi' ? { options: ['Option 1'] } : {}),
  ...(type === 'scale' ? { min: 1, max: 5, lowLabel: '', highLabel: '' } : {}),
});

export const newSection = (title = 'New section') => ({ id: uid(), title, questions: [] });

export const blankSections = () => [{
  id: 'personal', title: 'Personal Information', questions: [
    { id: 'fullName', label: 'Full Name', type: 'short', required: true },
    { id: 'email', label: 'Email Address', type: 'short', required: true },
    { id: 'mobile', label: 'Mobile Number', type: 'short', required: true },
  ],
}];

export const allQuestions = (sections = []) => sections.flatMap((s) => s.questions || []);
export const liveQuestions = (sections = []) => allQuestions(sections).filter((q) => !q.hidden);

/** Returns a list of human-readable problems; empty means the form can be saved. */
export function validateForm({ title, sections = [] }) {
  const errors = [];
  const qs = allQuestions(sections);
  const live = qs.filter((q) => !q.hidden);
  if (!String(title || '').trim()) errors.push('Role / form title is required.');
  if (!live.length) errors.push('Add at least one question.');
  if (qs.length > MAX_QUESTIONS) errors.push(`At most ${MAX_QUESTIONS} questions per form.`);
  if (live.filter((q) => q.type === 'file').length > MAX_FILES) errors.push(`At most ${MAX_FILES} file uploads per form.`);
  if (!live.some((q) => q.id === 'fullName')) errors.push('The form must keep the Full Name question.');
  if (!live.some((q) => q.id === 'email')) errors.push('The form must keep the Email question.');
  if (!live.some((q) => q.id === 'mobile' || q.id === 'whatsapp')) errors.push('The form must keep a Mobile or WhatsApp question.');
  live.forEach((q, i) => {
    if (!String(q.label || '').trim()) errors.push(`Question ${i + 1} has no text.`);
    if ((q.type === 'choice' || q.type === 'multi') && (q.options || []).filter(Boolean).length < 2) {
      errors.push(`"${q.label || `Question ${i + 1}`}" needs at least 2 options.`);
    }
  });
  return errors;
}
