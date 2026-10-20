import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import InterviewFeedbackModal from '../InterviewFeedbackModal';

describe('InterviewFeedbackModal — Dynamic Scoring & Evaluation', () => {
  const mockInterview = {
    id: 'INT-99',
    candidateId: 'cand-abdul-rahman',
    candidateName: 'Abdul Rahman',
    position: 'Telecaller',
    round: 'Round 1 — Teaching Demo & Evaluation',
    date: '2026-10-22',
    time: '11:00 AM',
    mode: 'On-site',
    interviewer: 'AL Hannan & Faculty Panel',
    status: 'Scheduled',
    score: null,
    feedback: null,
  };

  it('renders candidate metadata and defaults to Pass with score 8/10', () => {
    render(
      <InterviewFeedbackModal
        isOpen={true}
        interview={mockInterview}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    expect(screen.getByText(/Interview Evaluation & Feedback/i)).toBeTruthy();
    expect(screen.getByText(/Abdul Rahman/)).toBeTruthy();
    expect(screen.getByText(/Telecaller/)).toBeTruthy();
    expect(screen.getByText(/Round 1 — Teaching Demo & Evaluation/)).toBeTruthy();

    // Default Pass & 8
    expect(screen.getByText(/★ 8\/10 — Strong — Recommended/i)).toBeTruthy();
  });

  it('switches outcome to Fail and recalibrates score to 3/10', () => {
    render(
      <InterviewFeedbackModal
        isOpen={true}
        interview={mockInterview}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    const failBtn = screen.getByRole('button', { name: /Fail & Do Not Proceed/i });
    fireEvent.click(failBtn);

    expect(screen.getByText(/★ 3\/10 — Needs Improvement/i)).toBeTruthy();
  });

  it('allows clicking individual rating buttons (1 to 10) dynamically', () => {
    render(
      <InterviewFeedbackModal
        isOpen={true}
        interview={mockInterview}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    // Click '10'
    const btn10 = screen.getByRole('button', { name: '10' });
    fireEvent.click(btn10);
    expect(screen.getByText(/★ 10\/10 — Exceptional — Top Tier/i)).toBeTruthy();

    // Click '6'
    const btn6 = screen.getByRole('button', { name: '6' });
    fireEvent.click(btn6);
    expect(screen.getByText(/★ 6\/10 — Acceptable — Average/i)).toBeTruthy();
  });

  it('appends quick observation tags into feedback textarea', () => {
    render(
      <InterviewFeedbackModal
        isOpen={true}
        interview={mockInterview}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    const tagBtn = screen.getByRole('button', { name: /\+ Strong Subject Knowledge/i });
    fireEvent.click(tagBtn);

    const textarea = screen.getByPlaceholderText(/Provide specific feedback on teaching demo/i);
    expect(textarea.value).toContain('• Strong Subject Knowledge');
  });

  it('validates required feedback notes before submitting', async () => {
    const onConfirm = vi.fn();
    render(
      <InterviewFeedbackModal
        isOpen={true}
        interview={mockInterview}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Save Pass & Score/i });
    fireEvent.click(submitBtn);

    expect(onConfirm).not.toHaveBeenCalled();
    expect(screen.getByText(/Please provide qualitative interview feedback or notes/i)).toBeTruthy();
  });

  it('submits valid score, qualitative feedback, and stage advance parameters', async () => {
    const onConfirm = vi.fn().mockResolvedValue({});
    const onClose = vi.fn();

    render(
      <InterviewFeedbackModal
        isOpen={true}
        interview={mockInterview}
        onClose={onClose}
        onConfirm={onConfirm}
      />
    );

    // Set score to 9
    const btn9 = screen.getByRole('button', { name: '9' });
    fireEvent.click(btn9);

    // Type feedback
    const textarea = screen.getByPlaceholderText(/Provide specific feedback on teaching demo/i);
    fireEvent.change(textarea, {
      target: { value: 'Demonstrated outstanding command over IELTS listening and speaking modules.' },
    });

    const submitBtn = screen.getByRole('button', { name: /Save Pass & Score/i });
    fireEvent.click(submitBtn);

    expect(onConfirm).toHaveBeenCalledWith({
      id: 'INT-99',
      candidateId: 'cand-abdul-rahman',
      candidateName: 'Abdul Rahman',
      score: 9,
      outcome: 'Pass',
      interviewer: 'AL Hannan & Faculty Panel',
      feedback: 'Demonstrated outstanding command over IELTS listening and speaking modules.',
      advanceStage: true,
      targetStage: 'Selected',
    });
  });
});
