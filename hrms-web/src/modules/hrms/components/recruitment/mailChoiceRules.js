// What HR decides when a candidate changes stage: send a mail or not, and with the standard wording or their own.
import { resolveCandidateEmail } from '../../services/AtsEmailService';

// Every board stage has a mail. Interview and Offer collect their details in a second popup, which starts from this choice.
export const MAIL_STAGES = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];
const ORDER = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];

// Both ends must be board stages: reopening a Rejected or past candidate is not progress, so no mail is ticked for it.
export const isForwardMove = (from, to) => ORDER.includes(from) && ORDER.includes(to) && ORDER.indexOf(to) > ORDER.indexOf(from);

/** Template for HR's manual "send stage email" button. Only a walk-in gets "thank you for visiting". */
export const manualMailTemplate = (stage, walkIn) => {
  const key = String(stage).toLowerCase();
  if (key === 'walkin' || key === 'walk-in' || (key === 'applied' && walkIn)) return 'walkin';
  return key;
};

// What the interview and offer popups saved on the candidate, so a manual re-send states the real terms, not defaults. Nothing internal.
const SAVED_TERMS = ['interviewDate', 'interviewDay', 'interviewTime', 'interviewRound', 'interviewMode', 'interviewer', 'interviewNotes',
  'offeredSalary', 'salary', 'joiningDate', 'workLocation', 'location', 'offerNotes', 'letterBody'];
export const savedStageTerms = (c) => Object.fromEntries(SAVED_TERMS.filter((k) => c?.[k] != null && c[k] !== '').map((k) => [k, c[k]]));

/** Forward move to a candidate with an email: ticked. Stepping back, or no email on file: not ticked (nobody gets a "moved to Screening" note for a correction). */
export const initialMailChoice = ({ candidate, forward = true }) => ({
  send: Boolean(resolveCandidateEmail(candidate)) && forward, mode: 'global', subject: '', body: '',
});

/** '' when fine, else what HR must fix before confirming. */
export function mailChoiceError(choice, candidate) {
  if (!choice?.send) return '';
  if (!resolveCandidateEmail(candidate)) return 'This candidate has no email on file. Untick the email option.';
  if (choice.mode === 'custom' && (!choice.subject.trim() || !choice.body.trim())) return 'Write the subject and message, or choose the standard template.';
  return '';
}

/** Extra arguments for sendAtsCandidateEmail: only a custom mail carries wording. */
export const mailArgsFromChoice = (choice) => (choice?.send && choice.mode === 'custom' ? { customSubject: choice.subject.trim(), customBody: choice.body.trim() } : {});
