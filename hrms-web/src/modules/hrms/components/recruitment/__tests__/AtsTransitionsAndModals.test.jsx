import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import AtsOfferModal from '../AtsOfferModal';
import AtsInterviewScheduleModal from '../AtsInterviewScheduleModal';

describe('ATS Transition Modals & Back-and-Forth Resilience', () => {
  describe('AtsOfferModal', () => {
    it('resolves recipient email from candidate.answers.email and displays in editable input', () => {
      const candidate = {
        id: 'cand-abdul',
        name: 'C Abdul Rahman Telecom',
        answers: { email: 'abdul.rahman.telecom@example.com' },
        expectedSalary: 50000,
      };

      render(
        <AtsOfferModal
          isOpen={true}
          candidate={candidate}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      );

      const emailInput = screen.getByPlaceholderText('candidate@example.com');
      expect(emailInput.value).toBe('abdul.rahman.telecom@example.com');
      expect(screen.getByText(/abdul\.rahman\.telecom@example\.com/)).toBeTruthy();
    });

    it('allows editing recipient email and submits updated recipientEmail', () => {
      const candidate = {
        id: 'cand-abdul',
        name: 'C Abdul Rahman Telecom',
        email: 'old@example.com',
        expectedSalary: 30000, // salary is now required (no invented fallback)
      };
      const onConfirm = vi.fn();

      render(
        <AtsOfferModal
          isOpen={true}
          candidate={candidate}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      const emailInput = screen.getByPlaceholderText('candidate@example.com');
      fireEvent.change(emailInput, { target: { value: 'new.override@example.com' } });

      const submitBtn = screen.getByRole('button', { name: /Confirm Offer/i });
      fireEvent.click(submitBtn);

      expect(onConfirm).toHaveBeenCalled();
      const payload = onConfirm.mock.calls[0][0];
      expect(payload.recipientEmail).toBe('new.override@example.com');
      expect(payload.sendEmail).toBe(true);
    });

    it('blocks submission and displays error when sendEmail is checked and email is invalid', () => {
      const candidate = {
        id: 'cand-no-email',
        name: 'Walk-in Candidate',
      };
      const onConfirm = vi.fn();

      render(
        <AtsOfferModal
          isOpen={true}
          candidate={candidate}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      const emailInput = screen.getByPlaceholderText('candidate@example.com');
      expect(emailInput.value).toBe('');

      const submitBtn = screen.getByRole('button', { name: /Confirm Offer/i });
      fireEvent.click(submitBtn);

      expect(onConfirm).not.toHaveBeenCalled();
      expect(screen.getByText(/Recipient email is required/i)).toBeTruthy();

      // Enter invalid email
      fireEvent.change(emailInput, { target: { value: 'notanemail' } });
      fireEvent.click(submitBtn);

      expect(onConfirm).not.toHaveBeenCalled();
      expect(screen.getByText(/Please enter a valid email address/i)).toBeTruthy();
    });

    it('prepopulates existing offer data on back-and-forth candidate reopening', () => {
      const candidate = {
        id: 'cand-abdul',
        name: 'C Abdul Rahman Telecom',
        email: 'abdul@example.com',
        offeredSalary: '₹65,000 / month',
        joiningDate: '2026-11-15',
        workLocation: 'Regional Office',
        offerNotes: 'Prior offer retained',
      };

      render(
        <AtsOfferModal
          isOpen={true}
          candidate={candidate}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      );

      expect(screen.getByDisplayValue('₹65,000 / month')).toBeTruthy();
      expect(screen.getByDisplayValue('2026-11-15')).toBeTruthy();
      expect(screen.getByDisplayValue('Regional Office')).toBeTruthy();
      expect(screen.getByDisplayValue('Prior offer retained')).toBeTruthy();
    });

    it('allows changing salary and date, and submits the updated compensation and joining terms', () => {
      const candidate = {
        id: 'cand-sara',
        name: 'Sara Khan',
        email: 'sara@example.com',
        expectedSalary: 45000,
      };
      const onConfirm = vi.fn();

      render(
        <AtsOfferModal
          isOpen={true}
          candidate={candidate}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      // Verify the attached document notice and preview mention Roles & Responsibilities and Code of Conduct
      expect(screen.getAllByText(/Roles & Responsibilities/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Code of Conduct/i).length).toBeGreaterThanOrEqual(1);

      // Change salary and date
      const salaryInput = screen.getByDisplayValue('₹45,000 / month');
      fireEvent.change(salaryInput, { target: { value: '₹75,000 / month' } });

      const dateInput = document.querySelector('input[type="date"]');
      fireEvent.change(dateInput, { target: { value: '2026-12-01' } });

      const submitBtn = screen.getByRole('button', { name: /Confirm Offer/i });
      fireEvent.click(submitBtn);

      expect(onConfirm).toHaveBeenCalled();
      const payload = onConfirm.mock.calls[0][0];
      expect(payload.offeredSalary).toBe('₹75,000 / month');
      expect(payload.joiningDate).toBe('2026-12-01');
      expect(payload.customVars.salary).toBe('₹75,000 / month');
      expect(payload.customVars.joiningDate).toBe('2026-12-01');
    });
  });

  describe('AtsInterviewScheduleModal', () => {
    it('resolves candidate email and submits custom recipientEmail', () => {
      const candidate = {
        id: 'cand-interview-1',
        name: 'Fatima Begum',
        contactEmail: 'fatima.interview@example.com',
      };
      const onConfirm = vi.fn();

      render(
        <AtsInterviewScheduleModal
          isOpen={true}
          candidate={candidate}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      const emailInput = screen.getByPlaceholderText('candidate@example.com');
      expect(emailInput.value).toBe('fatima.interview@example.com');

      const submitBtn = screen.getByRole('button', { name: /Schedule & Confirm/i });
      fireEvent.click(submitBtn);

      expect(onConfirm).toHaveBeenCalled();
      const payload = onConfirm.mock.calls[0][0];
      expect(payload.recipientEmail).toBe('fatima.interview@example.com');
      expect(payload.sendEmail).toBe(true);
    });

    it('blocks schedule submission if recipient email is left blank when sendEmail is checked', () => {
      const candidate = {
        id: 'cand-blank',
        name: 'No Email Candidate',
      };
      const onConfirm = vi.fn();

      render(
        <AtsInterviewScheduleModal
          isOpen={true}
          candidate={candidate}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      const submitBtn = screen.getByRole('button', { name: /Schedule & Confirm/i });
      fireEvent.click(submitBtn);

      expect(onConfirm).not.toHaveBeenCalled();
      expect(screen.getByText(/Recipient email is required/i)).toBeTruthy();
    });
  });
});
