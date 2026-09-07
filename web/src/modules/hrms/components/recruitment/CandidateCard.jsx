import React from 'react';
import HrmsIcon from '../common/HrmsIcon';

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
      `Hello ${candidate.name}, greetings from Ambrits IELTS & PTE Training Institute. ` +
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
