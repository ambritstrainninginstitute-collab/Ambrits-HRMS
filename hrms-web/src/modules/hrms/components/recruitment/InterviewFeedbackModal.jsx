import React, { useState, useEffect } from 'react';
import HrmsIcon from '../common/HrmsIcon';

const QUICK_TAGS = {
  pass: [
    'Strong Subject Knowledge',
    'Excellent Communication & Accent',
    'Great Demo & Student Engagement',
    'Solid Curriculum Expertise',
    'Positive Cultural Fit',
    'Recommended for Immediate Offer',
  ],
  fail: [
    'Subject Knowledge Needs Improvement',
    'Communication / Pronunciation Gap',
    'Weak Demonstration & Class Control',
    'Lacks Required Experience',
    'Salary Expectation Mismatch',
    'Candidate Withdrew / Unresponsive',
  ],
};

/**
 * InterviewFeedbackModal
 * Interactive evaluation dialog to record dynamic interview scores (1-10),
 * detailed qualitative notes, and candidate pipeline stage synchronization.
 */
export default function InterviewFeedbackModal({
  isOpen,
  interview,
  onClose,
  onConfirm,
}) {
  if (!isOpen || !interview) return null;

  const initialScore = interview.score != null ? Number(interview.score) : 8;
  const initialOutcome =
    interview.outcome ||
    (interview.score != null
      ? interview.score >= 5
        ? 'Pass'
        : 'Fail'
      : 'Pass');

  const [outcome, setOutcome] = useState(initialOutcome);
  const [score, setScore] = useState(initialScore);
  const [interviewer, setInterviewer] = useState(
    interview.interviewer || 'AL Hannan & Faculty Panel'
  );
  const [feedback, setFeedback] = useState(interview.feedback || '');
  const [advanceStage, setAdvanceStage] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Sync state if interview prop changes
  useEffect(() => {
    if (interview) {
      const defOutcome =
        interview.outcome ||
        (interview.score != null
          ? interview.score >= 5
            ? 'Pass'
            : 'Fail'
          : 'Pass');
      const defScore =
        interview.score != null ? Number(interview.score) : defOutcome === 'Pass' ? 8 : 3;
      setOutcome(defOutcome);
      setScore(defScore);
      setInterviewer(interview.interviewer || 'AL Hannan & Faculty Panel');
      setFeedback(interview.feedback || '');
      setAdvanceStage(true);
      setError('');
    }
  }, [interview]);

  const handleOutcomeChange = (newOutcome) => {
    setOutcome(newOutcome);
    if (newOutcome === 'Pass' && score < 5) {
      setScore(8);
    } else if (newOutcome === 'Fail' && score >= 5) {
      setScore(3);
    }
  };

  const addTag = (tag) => {
    setFeedback((prev) => (prev ? `${prev.trim()}\n• ${tag}` : `• ${tag}`));
  };

  const getScoreDescriptor = (val) => {
    if (val >= 9) return { label: 'Exceptional — Top Tier', color: '#047857' };
    if (val >= 7) return { label: 'Strong — Recommended', color: '#059669' };
    if (val >= 5) return { label: 'Acceptable — Average', color: '#D97706' };
    if (val >= 3) return { label: 'Needs Improvement', color: '#DC2626' };
    return { label: 'Unacceptable / High Risk', color: '#991B1B' };
  };

  const handleSubmit = async (e) => {
    e?.preventDefault();
    if (!feedback.trim()) {
      setError('Please provide qualitative interview feedback or notes.');
      return;
    }
    const numScore = Number(score);
    if (isNaN(numScore) || numScore < 1 || numScore > 10) {
      setError('Score must be a valid rating between 1 and 10.');
      return;
    }

    setSubmitting(true);
    try {
      await onConfirm({
        id: interview.id,
        candidateId: interview.candidateId,
        candidateName: interview.candidateName,
        score: numScore,
        outcome,
        interviewer: interviewer.trim(),
        feedback: feedback.trim(),
        advanceStage,
        targetStage: outcome === 'Pass' ? 'Selected' : 'Rejected',
      });
      onClose();
    } catch (err) {
      setError(err?.message || 'Failed to save feedback.');
    } finally {
      setSubmitting(false);
    }
  };

  const descriptor = getScoreDescriptor(score);

  return (
    <div
      className="hrms-modal-overlay"
      onClick={onClose}
      style={{
        zIndex: 1300,
        backgroundColor: 'rgba(15, 23, 42, 0.65)',
        backdropFilter: 'blur(3px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 16,
      }}
    >
      <div
        className="hrms-modal-content"
        onClick={(e) => e.stopPropagation()}
        style={{
          width: '100%',
          maxWidth: 620,
          background: '#FFFFFF',
          borderRadius: 12,
          boxShadow: '0 20px 45px -10px rgba(0,0,0,0.25)',
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          maxHeight: '92vh',
        }}
      >
        {/* Header */}
        <div
          style={{
            padding: '16px 20px',
            borderBottom: '1px solid #E2E8F0',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            background: '#F8FAFC',
          }}
        >
          <div>
            <h3
              style={{
                margin: 0,
                fontSize: 17,
                fontWeight: 700,
                color: '#0F172A',
                display: 'flex',
                alignItems: 'center',
                gap: 8,
              }}
            >
              <HrmsIcon name="star" size={18} style={{ color: '#F59E0B' }} />
              Interview Evaluation &amp; Feedback
            </h3>
            <p style={{ margin: '3px 0 0', fontSize: 13, color: '#64748B' }}>
              Candidate: <strong>{interview.candidateName}</strong> ·{' '}
              {interview.position || 'Applicant'} · {interview.round}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="hrms-btn-sm btn-undo"
            style={{
              padding: '4px 10px',
              fontSize: 16,
              lineHeight: 1,
              border: 'none',
              background: 'transparent',
              cursor: 'pointer',
            }}
          >
            ✕
          </button>
        </div>

        {/* Body */}
        <form
          noValidate
          onSubmit={handleSubmit}
          style={{
            padding: '20px',
            overflowY: 'auto',
            display: 'flex',
            flexDirection: 'column',
            gap: 16,
          }}
        >
          {error && (
            <div
              style={{
                padding: '10px 14px',
                borderRadius: 8,
                background: '#FEF2F2',
                border: '1px solid #FECACA',
                color: '#991B1B',
                fontSize: 13,
                fontWeight: 600,
              }}
            >
              ⚠️ {error}
            </div>
          )}

          {/* Outcome Choice: Pass vs Fail */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: 12,
                fontWeight: 700,
                color: '#334155',
                marginBottom: 6,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Evaluation Outcome
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <button
                type="button"
                onClick={() => handleOutcomeChange('Pass')}
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: `2px solid ${outcome === 'Pass' ? '#10B981' : '#E2E8F0'}`,
                  background: outcome === 'Pass' ? '#ECFDF5' : '#FFFFFF',
                  color: outcome === 'Pass' ? '#065F46' : '#64748B',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ fontSize: 16 }}>✓</span> Pass &amp; Recommend
              </button>
              <button
                type="button"
                onClick={() => handleOutcomeChange('Fail')}
                style={{
                  padding: '12px 14px',
                  borderRadius: 8,
                  border: `2px solid ${outcome === 'Fail' ? '#EF4444' : '#E2E8F0'}`,
                  background: outcome === 'Fail' ? '#FEF2F2' : '#FFFFFF',
                  color: outcome === 'Fail' ? '#991B1B' : '#64748B',
                  fontWeight: 700,
                  fontSize: 14,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  transition: 'all 0.15s ease',
                }}
              >
                <span style={{ fontSize: 16 }}>✕</span> Fail &amp; Do Not Proceed
              </button>
            </div>
          </div>

          {/* Dynamic Score Selector: 1-10 Rating */}
          <div
            style={{
              background: '#F8FAFC',
              padding: '14px',
              borderRadius: 8,
              border: '1px solid #E2E8F0',
            }}
          >
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 8,
              }}
            >
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#334155',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Performance Rating (Out of 10)
              </label>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: descriptor.color,
                  background: '#FFFFFF',
                  padding: '2px 8px',
                  borderRadius: 12,
                  border: `1px solid ${descriptor.color}40`,
                }}
              >
                ★ {score}/10 — {descriptor.label}
              </span>
            </div>

            {/* Rating Buttons 1 to 10 */}
            <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 10 }}>
              {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((num) => {
                const isSelected = Number(score) === num;
                const isPass = num >= 5;
                return (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setScore(num)}
                    style={{
                      flex: '1 0 36px',
                      height: 38,
                      borderRadius: 6,
                      border: isSelected
                        ? `2px solid ${isPass ? '#10B981' : '#EF4444'}`
                        : '1px solid #CBD5E1',
                      background: isSelected
                        ? isPass
                          ? '#10B981'
                          : '#EF4444'
                        : '#FFFFFF',
                      color: isSelected ? '#FFFFFF' : '#334155',
                      fontWeight: isSelected ? 800 : 600,
                      fontSize: 14,
                      cursor: 'pointer',
                      transition: 'all 0.12s ease',
                    }}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            {/* Slider fine tune */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <input
                type="range"
                min="1"
                max="10"
                step="0.5"
                value={score}
                onChange={(e) => setScore(parseFloat(e.target.value))}
                style={{ flex: 1, accentColor: outcome === 'Pass' ? '#10B981' : '#EF4444' }}
              />
              <span style={{ fontSize: 13, fontWeight: 700, minWidth: 42, textAlign: 'right' }}>
                {score} / 10
              </span>
            </div>
          </div>

          {/* Interviewer */}
          <div>
            <label
              style={{
                display: 'block',
                fontSize: 12,
                fontWeight: 700,
                color: '#334155',
                marginBottom: 4,
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
              }}
            >
              Evaluator / Interviewer Name
            </label>
            <input
              type="text"
              className="hrms-cell-input"
              value={interviewer}
              onChange={(e) => setInterviewer(e.target.value)}
              placeholder="e.g. AL Hannan & Faculty Panel"
              style={{ width: '100%', direction: 'ltr', textAlign: 'left', padding: '8px 10px' }}
            />
          </div>

          {/* Qualitative Feedback Textarea */}
          <div>
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                marginBottom: 4,
              }}
            >
              <label
                style={{
                  fontSize: 12,
                  fontWeight: 700,
                  color: '#334155',
                  textTransform: 'uppercase',
                  letterSpacing: '0.04em',
                }}
              >
                Detailed Interview Notes &amp; Observations *
              </label>
              <span style={{ fontSize: 11, color: '#94A3B8' }}>Required for audit</span>
            </div>
            <textarea
              className="hrms-cell-input"
              rows={4}
              value={feedback}
              onChange={(e) => setFeedback(e.target.value)}
              placeholder="Provide specific feedback on teaching demo, communication, syllabus grasp, attitude, and final hiring recommendations..."
              style={{
                width: '100%',
                direction: 'ltr',
                textAlign: 'left',
                padding: '10px',
                fontFamily: 'inherit',
                fontSize: 13,
                lineHeight: 1.5,
              }}
              required
            />

            {/* Quick Chips */}
            <div style={{ marginTop: 6 }}>
              <span style={{ fontSize: 11, fontWeight: 600, color: '#64748B' }}>
                Quick Observations:
              </span>
              <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap', marginTop: 4 }}>
                {(outcome === 'Pass' ? QUICK_TAGS.pass : QUICK_TAGS.fail).map((tag) => (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => addTag(tag)}
                    style={{
                      fontSize: 11,
                      padding: '3px 8px',
                      borderRadius: 12,
                      border: '1px solid #CBD5E1',
                      background: '#F1F5F9',
                      color: '#475569',
                      cursor: 'pointer',
                    }}
                    title="Click to append to notes"
                  >
                    + {tag}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Pipeline Stage Movement Checkbox */}
          <div
            style={{
              background: outcome === 'Pass' ? '#F0FDF4' : '#FFF1F2',
              border: `1px solid ${outcome === 'Pass' ? '#BBF7D0' : '#FECDD3'}`,
              borderRadius: 8,
              padding: '10px 14px',
              display: 'flex',
              alignItems: 'center',
              gap: 10,
            }}
          >
            <input
              type="checkbox"
              id="advanceStageCheckbox"
              checked={advanceStage}
              onChange={(e) => setAdvanceStage(e.target.checked)}
              style={{ width: 16, height: 16, accentColor: '#4F46E5', cursor: 'pointer' }}
            />
            <label
              htmlFor="advanceStageCheckbox"
              style={{ fontSize: 13, color: '#1E293B', cursor: 'pointer', userSelect: 'none' }}
            >
              {outcome === 'Pass' ? (
                <span>
                  Automatically advance candidate to <strong>Selected</strong> stage on the ATS
                  Pipeline board.
                </span>
              ) : (
                <span>
                  Automatically move candidate to <strong>Rejected</strong> archive.
                </span>
              )}
            </label>
          </div>

          {/* Actions */}
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'flex-end',
              gap: 10,
              paddingTop: 10,
              borderTop: '1px solid #E2E8F0',
            }}
          >
            <button
              type="button"
              className="hrms-btn-sm btn-undo"
              onClick={onClose}
              disabled={submitting}
              style={{ padding: '8px 16px', fontSize: 13 }}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="hrms-btn-sm btn-pay"
              disabled={submitting}
              style={{
                padding: '8px 20px',
                fontSize: 13,
                fontWeight: 700,
                background: outcome === 'Pass' ? '#059669' : '#DC2626',
                borderColor: outcome === 'Pass' ? '#047857' : '#B91C1C',
                color: '#FFFFFF',
              }}
            >
              {submitting ? 'Saving...' : `Save ${outcome} & Score (${score}/10)`}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
