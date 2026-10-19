import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AtsOfferModal from '../AtsOfferModal';

describe('AtsOfferModal — Official Ambrits Letterhead Live Preview & Stage Move', () => {
  const candidateTrainer = {
    id: 'cand-trainer-101',
    name: 'Zubair Qureshi',
    position: 'IELTS Senior Faculty Trainer',
    department: 'Overseas Faculty & Training Division',
    email: 'zubair.trainer@example.com',
    expectedSalary: 60000,
    location: 'Mehdipatnam Campus, Hyderabad',
  };

  const candidateCounselor = {
    id: 'cand-counselor-102',
    name: 'Amina Siddiqui',
    position: 'Admission Counselor / Marketing Executive',
    department: 'Student Admissions & Outreach',
    email: 'amina.counselor@example.com',
    expectedSalary: 35000,
  };

  it('renders AtsOfferModal with live multi-page letterhead preview, signature, and stamp seal for Trainer', () => {
    render(
      <AtsOfferModal
        isOpen={true}
        candidate={candidateTrainer}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    // Header and stage movement indicator
    expect(screen.getByText('Extend Employment Offer')).toBeInTheDocument();
    expect(screen.getByText('Selected ➔ Offer')).toBeInTheDocument();
    expect(screen.getAllByText(/Zubair Qureshi/i).length).toBeGreaterThanOrEqual(2);

    // Right column preview headers and badges
    expect(screen.getByText('Official Letterhead Document Preview')).toBeInTheDocument();
    expect(screen.getByText(/Live document preview generated same-to-same/i)).toBeInTheDocument();
    expect(screen.getByText('Official Template')).toBeInTheDocument();
    expect(screen.getByText(/Director Sign & Seal/i)).toBeInTheDocument();

    // Official letterhead pages rendered as SVGs
    const letterPages = screen.getAllByTestId('letter-page');
    expect(letterPages.length).toBeGreaterThanOrEqual(1);

    // Letterhead background, signature, and stamp seal present on SVG pages
    const firstPage = letterPages[0];
    const letterheadImg = firstPage.querySelector('image[href="/ambrits_letterhead.png"]');
    expect(letterheadImg).toBeTruthy();

    const lastPage = letterPages[letterPages.length - 1];
    const signatureImg = lastPage.querySelector('image[href="/ambrits_signature.png"]');
    const stampImg = lastPage.querySelector('image[href="/ambrits_stamp_seal.png"]');
    expect(signatureImg).toBeTruthy();
    expect(stampImg).toBeTruthy();

    // Verify Signatory Rasshad Ahmed, Director
    expect(screen.getAllByText('Rasshad Ahmed').length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/Director/i).length).toBeGreaterThanOrEqual(1);
  });

  it('dynamically updates live letter preview in real-time when salary and joining date are edited', () => {
    render(
      <AtsOfferModal
        isOpen={true}
        candidate={candidateTrainer}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    // Initial salary input display
    const salaryInput = screen.getByDisplayValue(/₹60,000/);
    expect(salaryInput).toBeInTheDocument();

    // Change salary to ₹70,000 / month
    fireEvent.change(salaryInput, { target: { value: '₹70,000 / month' } });

    // Change joining date
    const dateInput = document.querySelector('input[type="date"]');
    fireEvent.change(dateInput, { target: { value: '2026-12-15' } });

    // Change location
    const locationInput = screen.getByDisplayValue('Mehdipatnam Campus, Hyderabad');
    fireEvent.change(locationInput, { target: { value: 'Hi-Tech City Campus, Hyderabad' } });

    // Live preview text updates reactively
    expect(screen.getByDisplayValue('₹70,000 / month')).toBeInTheDocument();
    expect(screen.getByDisplayValue('2026-12-15')).toBeInTheDocument();
    expect(screen.getByDisplayValue('Hi-Tech City Campus, Hyderabad')).toBeInTheDocument();
  });

  it('allows customizing letter text in-place and submitting the customized body to onConfirm', () => {
    const onConfirm = vi.fn();
    render(
      <AtsOfferModal
        isOpen={true}
        candidate={candidateCounselor}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    // Toggle letter text customizer
    const customizeBtn = screen.getByText('Customize Letter Text');
    fireEvent.click(customizeBtn);

    // Wording editor textarea appears
    const wordingTextarea = screen.getByPlaceholderText('Type custom offer letter content...');
    expect(wordingTextarea).toBeInTheDocument();

    // Type custom offer clause
    fireEvent.change(wordingTextarea, {
      target: { value: 'Dear Amina Siddiqui,\n\nWe are delighted to extend this customized offer letter for Admissions Leadership.' },
    });

    // Submit offer
    const submitBtn = screen.getByRole('button', { name: /Confirm Offer & Advance/i });
    fireEvent.click(submitBtn);

    expect(onConfirm).toHaveBeenCalled();
    const payload = onConfirm.mock.calls[0][0];
    expect(payload.recipientEmail).toBe('amina.counselor@example.com');
    expect(payload.sendEmail).toBe(true);
    expect(payload.letterBody).toContain('customized offer letter for Admissions Leadership');
  });

  it('reset to template restores full official Word doc sections (Terms, R&R, Code of Conduct, Acceptance)', () => {
    render(
      <AtsOfferModal
        isOpen={true}
        candidate={candidateTrainer}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    // Open customizer
    fireEvent.click(screen.getByText('Customize Letter Text'));
    const wordingTextarea = screen.getByPlaceholderText('Type custom offer letter content...');

    // Clear or change
    fireEvent.change(wordingTextarea, { target: { value: 'Short snippet' } });
    expect(wordingTextarea.value).toBe('Short snippet');

    // Click reset to template
    const resetBtn = screen.getByText('Reset to template');
    fireEvent.click(resetBtn);

    // Full template restored with Section II & Section III & Acceptance
    expect(wordingTextarea.value).toContain('SECTION II — ROLES & RESPONSIBILITIES');
    expect(wordingTextarea.value).toContain('SECTION III — TRAINER CODE OF CONDUCT');
    expect(wordingTextarea.value).toContain('ACCEPTANCE & ACKNOWLEDGMENT');
    expect(wordingTextarea.value).toContain('Rasshad Ahmed');
  });

  it('renders official letterhead preview for non-trainer counselor position with KEY RESPONSIBILITIES and CODE OF CONDUCT & ETHICS', () => {
    render(
      <AtsOfferModal
        isOpen={true}
        candidate={candidateCounselor}
        onClose={vi.fn()}
        onConfirm={vi.fn()}
      />
    );

    // Letterhead preview pages present
    const letterPages = screen.getAllByTestId('letter-page');
    expect(letterPages.length).toBeGreaterThanOrEqual(1);

    // Header lines and Candidate Name
    expect(screen.getAllByText(/Amina Siddiqui/i).length).toBeGreaterThanOrEqual(2);

    // Key responsibilities & workplace ethics runs present in SVG text
    expect(screen.getAllByText(/SECTION II — KEY RESPONSIBILITIES/i).length).toBeGreaterThanOrEqual(1);
    expect(screen.getAllByText(/SECTION III — CODE OF CONDUCT & ETHICS/i).length).toBeGreaterThanOrEqual(1);

    // Signature and Stamp on last page
    const lastPage = letterPages[letterPages.length - 1];
    expect(lastPage.querySelector('image[href="/ambrits_signature.png"]')).toBeTruthy();
    expect(lastPage.querySelector('image[href="/ambrits_stamp_seal.png"]')).toBeTruthy();
  });

  it('submits auto-generated official offer letter body to onConfirm when not customized', () => {
    const onConfirm = vi.fn();
    render(
      <AtsOfferModal
        isOpen={true}
        candidate={candidateTrainer}
        onClose={vi.fn()}
        onConfirm={onConfirm}
      />
    );

    const submitBtn = screen.getByRole('button', { name: /Confirm Offer & Advance/i });
    fireEvent.click(submitBtn);

    expect(onConfirm).toHaveBeenCalled();
    const payload = onConfirm.mock.calls[0][0];
    expect(payload.letterBody).toContain('SECTION II — ROLES & RESPONSIBILITIES');
    expect(payload.letterBody).toContain('SECTION III — TRAINER CODE OF CONDUCT');
    expect(payload.letterBody).toContain('ACCEPTANCE & ACKNOWLEDGMENT');
    expect(payload.letterBody).toContain('Rasshad Ahmed');
  });
});
