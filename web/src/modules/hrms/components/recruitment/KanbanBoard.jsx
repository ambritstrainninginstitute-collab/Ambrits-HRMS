// web/src/modules/hrms/components/recruitment/KanbanBoard.jsx
// 4-Column recruitment pipeline board for IELTS & PTE applicant tracking.

import React from 'react';
import CandidateCard from './CandidateCard';

const STAGES = [
  { key: 'Applied', label: 'Applied', color: '#64748b', bg: '#f8fafc' },
  { key: 'Shortlisted', label: 'Screening / Shortlist', color: '#2563eb', bg: '#eff6ff' },
  { key: 'Interview Scheduled', label: 'Demo Class / Interview', color: '#d97706', bg: '#fffbeb' },
  { key: 'Offered', label: 'Offer Released', color: '#16a34a', bg: '#f0fdf4' },
];

export default function KanbanBoard({ candidates = [], onStageChange }) {
  return (
    <div style={{
      display: 'grid',
      gridTemplateColumns: 'repeat(4, 1fr)',
      gap: '16px',
      alignItems: 'flex-start'
    }}>
      {STAGES.map(stage => {
        const stageCandidates = candidates.filter(c => c.status === stage.key);

        return (
          <div
            key={stage.key}
            style={{
              background: '#f1f5f9',
              borderRadius: '8px',
              border: '1px solid #e2e8f0',
              overflow: 'hidden',
              display: 'flex',
              flexDirection: 'column',
              minHeight: '420px'
            }}
          >
            {/* Column Header */}
            <div style={{
              padding: '12px 14px',
              borderBottom: '2px solid #e2e8f0',
              background: '#fff',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: stage.color }} />
                <span style={{ fontSize: '13px', fontWeight: 700, color: '#0f172a' }}>{stage.label}</span>
              </div>
              <span style={{
                fontSize: '11px', fontWeight: 700, padding: '2px 8px', borderRadius: '12px',
                background: stage.bg, color: stage.color, border: `1px solid ${stage.color}30`
              }}>
                {stageCandidates.length}
              </span>
            </div>

            {/* Candidate Cards Container */}
            <div style={{ padding: '12px', overflowY: 'auto', flex: 1 }}>
              {stageCandidates.length === 0 ? (
                <div style={{ padding: '30px 10px', textAlign: 'center', color: '#94a3b8', fontSize: '12px' }}>
                  No candidates in this stage
                </div>
              ) : (
                stageCandidates.map(c => (
                  <CandidateCard
                    key={c.id}
                    candidate={c}
                    onStageChange={onStageChange}
                  />
                ))
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
