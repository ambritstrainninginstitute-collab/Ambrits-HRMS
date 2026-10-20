import { STAGES, CLOSED, stageOf } from './AtsPipeline';

// Rules for turning one interview result into updates on the candidate. Pure on purpose: RecruitmentModule applies the
// result, this file only decides. Two scales meet here: the interview score is 1-10, but candidate.rating is the 1-5
// star field HR and Past Candidates use, so the raw score must never be written there.

export const isValidScore = (n) => Number.isInteger(n) && n >= 1 && n <= 10;

export const starsFromScore = (score) => Math.min(5, Math.max(1, Math.ceil(score / 2)));

const at = (key) => STAGES.findIndex((s) => s.key === key);

// { stars, action: 'advance' | 'reject' | 'none', target?, extra?, reason?, note? }
//  advance: move forward to `target` (never backwards: a Pass on an old round must not undo an Offer or a hire).
//  reject:  ask HR for the mandatory reason (RejectCandidateModal), pre-filled with the feedback; never reject silently.
//  none:    leave the stage alone; `note` says why when HR asked for auto-advance.
export function interviewFollowUp({ candidate, outcome, advanceStage, score, feedback, interviewer, now = new Date().toISOString() }) {
  if (!candidate) return { stars: null, action: 'none' };
  const stars = starsFromScore(score);
  if (!advanceStage) return { stars, action: 'none' };

  const cur = stageOf(candidate);
  if (CLOSED.includes(cur)) return { stars, action: 'none', note: `${candidate.name} is already ${cur}` };

  if (outcome === 'Pass') {
    if (at(cur) >= at('Selected')) return { stars, action: 'none', note: `${candidate.name} stays at ${cur}` };
    return {
      stars,
      action: 'advance',
      target: 'Selected',
      extra: { interviewScore: score, interviewFeedback: feedback, interviewResult: outcome, interviewEvaluatedBy: interviewer, lastInterviewCompletedAt: now },
    };
  }

  if (at(cur) >= at('Offer')) return { stars, action: 'none', note: `${candidate.name} is already at ${cur}: reject manually if needed` };
  return { stars, action: 'reject', reason: feedback };
}
