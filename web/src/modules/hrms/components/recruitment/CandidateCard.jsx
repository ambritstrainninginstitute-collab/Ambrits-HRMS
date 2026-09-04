import React from 'react';

/**
 * CandidateCard — Single candidate card with details + WhatsApp button.
 * 
 * Props:
 *   candidate = { id, name, email, phone, position,
 *                 source, experienceYears, expectedSalary, status }
 *   onStageChange = function(candidateId, newStage)
 * 
 * TODO (Naymeen): Build card with name, position, source badge, experience,
 *                 salary, stage dropdown, and WhatsApp button.
 *                 See guide Section 4, File 7.
 */
export default function CandidateCard({ candidate, onStageChange }) {
  // WhatsApp link formula
  const whatsappUrl = `https://wa.me/${candidate.phone}?text=Hello%20${encodeURIComponent(candidate.name)},%20this%20is%20Ambrits%20Institute%20regarding%20your%20application.`;

  return (
    <div className="hrms-candidate-card">
      {/* TODO: Candidate name (bold) */}
      {/* TODO: Position applied for */}
      {/* TODO: Source badge (e.g., "Google Form") */}
      {/* TODO: Experience: "X Years" */}
      {/* TODO: Expected Salary: ₹{candidate.expectedSalary.toLocaleString('en-IN')} */}
      {/* TODO: <select> dropdown to change stage */}
      {/* TODO: Green WhatsApp button using whatsappUrl above */}
      <p style={{ color: '#94a3b8', textAlign: 'center', padding: '20px' }}>
        🚧 CandidateCard — {candidate.name} — Build this (see guide Section 4, File 7)
      </p>
    </div>
  );
}
