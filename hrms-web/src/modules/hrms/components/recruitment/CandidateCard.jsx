import React from 'react';
import HrmsIcon from '../common/HrmsIcon';

// Recorded outcome decides; score (or star rating) only when no outcome was recorded.
export const interviewPassed = (outcome, score, rating) =>
  outcome ? /^pass/i.test(outcome) : score != null ? score >= 5 : rating >= 3;

const formatINR = (amount) =>
  `₹${(Number(amount) || 0).toLocaleString('en-IN')}`;

// Stage options shared with the portal's ATS data model.
const STAGE_OPTIONS = [
  'Applied',
  'Shortlisted',
  'Interview Scheduled',
  'Offered',
  'Hired',
  'Rejected',
];

/**
 * File 7: CandidateCard
 * A single card showing candidate details + a WhatsApp launcher button.
 *
 * Props:
 *   candidate = {
 *     id, name, email, phone, position, source,
 *     experienceYears, expectedSalary, status
 *   }
 *   onStageChange = function(candidateId, newStage)
 */
export default function CandidateCard({ candidate, onStageChange }) {
  if (!candidate) {
    return null;
  }

  const whatsappHref =
    `https://wa.me/${candidate.phone}?text=` +
    encodeURIComponent(
      `Hello ${candidate.name}, greetings from Ambrits Training Hub. ` +
        `We have reviewed your application for the ${candidate.position} position. ` +
        "Are you available for a demo class / interview this week?"
    );

  return (
    <div className="hrms-candidate-card">
      <div className="hrms-candidate-head">
        <h4 className="hrms-candidate-name">{candidate.name}</h4>
        <span className="hrms-source-badge">{candidate.source}</span>
      </div>

      <p className="hrms-candidate-position">{candidate.position}</p>

      {(candidate.interviewScore != null || candidate.rating != null) && (
        <div
          style={{
            background: interviewPassed(candidate.interviewResult, candidate.interviewScore, candidate.rating) ? '#ECFDF5' : '#FEF2F2',
            color: interviewPassed(candidate.interviewResult, candidate.interviewScore, candidate.rating) ? '#065F46' : '#991B1B',
            border: `1px solid ${interviewPassed(candidate.interviewResult, candidate.interviewScore, candidate.rating) ? '#A7F3D0' : '#FECACA'}`,
            borderRadius: 4,
            fontSize: 10,
            padding: '2px 6px',
            fontWeight: 600,
            display: 'inline-flex',
            alignItems: 'center',
            gap: 4,
            marginBottom: 6,
            width: 'fit-content',
          }}
          title={candidate.interviewFeedback || candidate.ratingNote || `Interview Rating: ${candidate.interviewScore || candidate.rating}/10`}
        >
          <span>★ {candidate.interviewScore != null ? `${candidate.interviewScore}/10` : `${candidate.rating}★`}</span>
          <span>·</span>
          <span>{candidate.interviewResult || (interviewPassed(candidate.interviewResult, candidate.interviewScore, candidate.rating) ? 'Passed' : 'Failed')}</span>
        </div>
      )}

      <div className="hrms-candidate-meta">
        <span className="hrms-candidate-exp">
          <HrmsIcon name="briefcase" size={13} /> {candidate.experienceYears} Years
        </span>
        <span className="hrms-candidate-salary">
          {formatINR(candidate.expectedSalary)}
        </span>
      </div>

      <div className="hrms-candidate-contact">{candidate.email}</div>

      <div className="hrms-candidate-footer">
        <select
          className="hrms-stage-select"
          value={candidate.status}
          disabled
          style={{ opacity: 0.7, cursor: 'not-allowed' }}
          title="Candidate stage changes locked in read-only testing mode"
        >
          {STAGE_OPTIONS.map((stage) => (
            <option key={stage} value={stage}>
              {stage}
            </option>
          ))}
        </select>

        <a
          href={whatsappHref}
          target="_blank"
          rel="noreferrer"
          className="hrms-whatsapp-btn"
        >
          <HrmsIcon name="messageCircle" size={14} /> WhatsApp
        </a>
      </div>
    </div>
  );
}
