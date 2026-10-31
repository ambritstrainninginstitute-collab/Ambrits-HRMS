// What HR decides when a candidate changes stage: send a mail or not, and with the standard wording or their own.
import { resolveCandidateEmail } from '../../services/AtsEmailService';

// Stages whose mail is a short plain note. Interview and Offer have their own popups (details + PDF) with their own tick box.
export const MAIL_STAGES = ['Applied', 'Screening', 'Shortlisted', 'Selected'];
const ORDER = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];

export const isForwardMove = (from, to) => ORDER.indexOf(to) > ORDER.indexOf(from);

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
