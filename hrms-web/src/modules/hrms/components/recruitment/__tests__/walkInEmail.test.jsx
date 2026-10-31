import { describe, it, expect } from 'vitest';
import { DEFAULT_ATS_TEMPLATES } from '../../../services/AtsEmailService';
import { buildWalkIn } from '../candidateIntake';

describe('Walk-in Email Integration', () => {
  it('DEFAULT_ATS_TEMPLATES includes the walkin acknowledgment template', () => {
    expect(DEFAULT_ATS_TEMPLATES.walkin).toBeDefined();
    expect(DEFAULT_ATS_TEMPLATES.walkin.subject).toContain('Thank You for Visiting Ambrits Training Hub');
    expect(DEFAULT_ATS_TEMPLATES.walkin.body).toContain('{{candidateName}}');
    expect(DEFAULT_ATS_TEMPLATES.walkin.body).toContain('{{position}}');
  });

  it('buildWalkIn preserves sendEmail flag', () => {
    const formWithEmail = {
      name: 'Test Candidate',
      phone: '+91 99999 88888',
      email: 'candidate@example.com',
      jobId: 'job-1',
      date: '2026-10-27',
      stage: 'Applied',
      notes: 'Walk-in applicant test',
      experience: '2',
      salary: '25000',
      sendEmail: true,
    };
    const job = { id: 'job-1', title: 'IELTS Faculty', department: 'Academic' };
    const row = buildWalkIn(formWithEmail, job);

    expect(row.sendEmail).toBe(true);
    expect(row.email).toBe('candidate@example.com');
    expect(row.source).toBe('Walk-in');
  });
});
