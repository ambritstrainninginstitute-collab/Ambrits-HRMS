// What HR decides when a candidate changes stage: send a mail or not, and with the standard wording or their own.
import { resolveCandidateEmail } from '../../services/AtsEmailService';

// Stages whose mail is a short plain note. Interview and Offer have their own popups (details + PDF) with their own tick box.
export const MAIL_STAGES = ['Applied', 'Screening', 'Shortlisted', 'Selected'];
const ORDER = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];

// Both ends must be board stages: reopening a Rejected or past candidate is not progress, so no mail is ticked for it.
export const isForwardMove = (from, to) => ORDER.includes(from) && ORDER.includes(to) && ORDER.indexOf(to) > ORDER.indexOf(from);

/** Template for HR's manual "send stage email" button. Only a walk-in gets "thank you for visiting". */
export const manualMailTemplate = (stage, walkIn) => {
  const key = String(stage).toLowerCase();
  if (walkIn || key === 'walkin' || key === 'walk-in') return 'walkin';
  return key;
};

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
