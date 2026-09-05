// web/src/modules/hrms/components/recruitment/CandidateCard.jsx
// Interactive candidate card for IELTS & PTE faculty recruitment pipeline.

import React from 'react';
import { formatINR } from '../../config/hrmsDefaults';

const ALL_STAGES = ['Applied', 'Shortlisted', 'Interview Scheduled', 'Offered', 'Rejected'];

export default function CandidateCard({ candidate, onStageChange }) {
  if (!candidate) return null;

  const whatsappUrl = `https://wa.me/${candidate.phone?.replace(/\D/g, '')}?text=Hello%20${encodeURIComponent(candidate.name)},%20this%20is%20Ambrits%20Institute%20HR%20regarding%20your%20application%20for%20${encodeURIComponent(candidate.position || 'Faculty')}.`;

  const nextStageMap = {
    'Applied': 'Shortlisted',
    'Shortlisted': 'Interview Scheduled',
    'Interview Scheduled': 'Offered',
  };

  const nextStage = nextStageMap[candidate.status];

  return (
    <div style={{
      background: '#fff',
      border: '1px solid #e2e8f0',
      borderRadius: '6px',
      padding: '14px',
      boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
      marginBottom: '10px',
      display: 'flex',
      flexDirection: 'column',
      gap: '10px'
    }}>
      {/* Header: Name + Source Pill */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div>
          <div style={{ fontSize: '14px', fontWeight: 700, color: '#0f172a' }}>{candidate.name}</div>
          <small style={{ color: '#2563eb', fontWeight: 600 }}>{candidate.position}</small>
        </div>
        <span style={{ fontSize: '10px', background: '#f1f5f9', color: '#64748b', padding: '2px 6px', borderRadius: '4px', fontWeight: 600 }}>
          {candidate.source || 'Direct Apply'}
        </span>
      </div>

      {/* Meta info: Experience + CTC */}
      <div style={{ fontSize: '11.5px', color: '#475569', display: 'flex', justifyContent: 'space-between', background: '#f8fafc', padding: '6px 8px', borderRadius: '4px' }}>
        <span>Exp: <strong>{candidate.experienceYears || '2+'} Yrs</strong></span>
        <span>Expected: <strong>{formatINR(candidate.expectedSalary || 45000)}</strong></span>
      </div>

      {/* Stage Selector & Quick Actions */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        <select
          value={candidate.status}
          onChange={(e) => onStageChange && onStageChange(candidate.id, e.target.value)}
          style={{
            flex: 1,
            padding: '5px 8px',
            borderRadius: '4px',
            border: '1px solid #cbd5e1',
            fontSize: '11px',
            fontWeight: 600,
            background: '#fff',
            outline: 'none',
            cursor: 'pointer'
          }}
        >
          {ALL_STAGES.map(st => (
            <option key={st} value={st}>{st}</option>
          ))}
        </select>

        {nextStage && (
          <button
            onClick={() => onStageChange && onStageChange(candidate.id, nextStage)}
            title={`Advance to ${nextStage}`}
            style={{
              padding: '5px 8px',
              borderRadius: '4px',
              border: 'none',
              background: '#2563eb',
              color: '#fff',
              fontSize: '11px',
              fontWeight: 700,
              cursor: 'pointer',
              whiteSpace: 'nowrap'
            }}
          >
            Advance →
          </button>
        )}

        <a
          href={whatsappUrl}
          target="_blank"
          rel="noreferrer"
          title="Message candidate on WhatsApp"
          style={{
            padding: '5px 8px',
            borderRadius: '4px',
            background: '#22c55e',
            color: '#fff',
            textDecoration: 'none',
            fontSize: '11px',
            fontWeight: 700,
            display: 'flex',
            alignItems: 'center'
          }}
        >
          💬
        </a>
      </div>

      {candidate.status === 'Offered' && (
        <button
          onClick={() => onStageChange && onStageChange(candidate.id, 'HIRE_ACTION')}
          style={{
            width: '100%',
            padding: '6px',
            borderRadius: '4px',
            border: 'none',
            background: '#16a34a',
            color: '#fff',
            fontSize: '11.5px',
            fontWeight: 700,
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '6px'
          }}
        >
          🎉 Hire & Provision AMB-ID
        </button>
      )}
    </div>
  );
}
