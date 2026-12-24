import { localDateKey } from '../../../services/hrmsAccountUtils';
import React from 'react';
import fs from 'fs';
import path from 'path';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach, beforeAll } from 'vitest';

// ── Mocks ──
const { adminCreateUser, updateEmployee, addEmployee, mockToast } = vi.hoisted(() => ({
  adminCreateUser: vi.fn(),
  updateEmployee: vi.fn().mockResolvedValue(),
  addEmployee: vi.fn().mockResolvedValue(),
  mockToast: {
    success: vi.fn(),
    error: vi.fn(),
    warning: vi.fn(),
  },
}));

vi.mock('../../../../../context/AuthContext', () => ({
  useAuth: () => ({ adminCreateUser }),
}));

vi.mock('../../../services/HrmsDataAdapter', () => ({
  db: {
    updateEmployee,
    addEmployee,
    getAssets: vi.fn().mockResolvedValue([]),
    subscribeToOffboardingCases: vi.fn(() => () => {}),
    subscribeToLiveLeaves: vi.fn(() => () => {}),
    subscribeToExpenses: vi.fn(() => () => {}),
  },
}));

vi.mock('../../../config/HrmsConfig', () => ({
  useHrmsConfig: () => ({ config: {} }),
}));

vi.mock('../../../services/loginAccountSync', () => ({
  syncWfhToLogin: vi.fn(),
}));

vi.mock('../../../hooks/useSharedPasswordForNewHires', () => ({
  SHARED_EMPLOYEE_PASSWORD: 'Employee@123',
}));

vi.mock('../../../../../components/Toast', () => ({
  toast: mockToast,
}));

import EmployeeSeparationModal, { SEPARATION_CATEGORIES } from '../../employee/EmployeeSeparationModal';
import EmployeeDatabase, { isSeparatedEmployee } from '../../employee/EmployeeDatabase';

describe('Corporate Separation Lifecycle & Input Alignment Test Suite', () => {
  let indexCssContent = '';
  let portalCssContent = '';

  beforeAll(() => {
    // Read raw CSS source files from disk for invariant checks
    const indexCssPath = path.resolve(__dirname, '../../../../../../src/index.css');
    const portalCssPath = path.resolve(__dirname, '../../../../../../src/modules/hrms/HrmsPortal.css');

    if (fs.existsSync(indexCssPath)) {
      indexCssContent = fs.readFileSync(indexCssPath, 'utf-8');
    }
    if (fs.existsSync(portalCssPath)) {
      portalCssContent = fs.readFileSync(portalCssPath, 'utf-8');
    }

    // Inject CSS into document.head so computed styles are evaluated
    const styleTag = document.createElement('style');
    styleTag.setAttribute('data-testid', 'test-injected-styles');
    styleTag.innerHTML = `
      ${indexCssContent}
      ${portalCssContent}
    `;
    document.head.appendChild(styleTag);
  });

  beforeEach(() => {
    vi.clearAllMocks();
  });

  // ────────────────────────────────────────────────────────────
  // Test 1: Global Input Alignment & Invariant Checks
  // ────────────────────────────────────────────────────────────
  describe('Test 1: Global Input Alignment & CSS Invariants', () => {
    it('verifies src/index.css mandates direction: ltr and text-align: left for inputs, textareas, and selects', () => {
      expect(indexCssContent).toContain('direction: ltr !important');
      expect(indexCssContent).toContain('text-align: left');
      expect(indexCssContent).toMatch(/input:not\(\[dir="rtl"\]\),\s*textarea:not\(\[dir="rtl"\]\),\s*select:not\(\[dir="rtl"\]\)/);
      expect(indexCssContent).toMatch(/input\[type="password"\],\s*input\[type="text"\]/);
    });

    it('verifies src/modules/hrms/HrmsPortal.css mandates ltr/left on .hrms-cell-input and right-aligns numeric payroll cells', () => {
      // .hrms-cell-input must be direction: ltr and text-align: left
      expect(portalCssContent).toMatch(/\.hrms-cell-input\s*\{[^}]*text-align:\s*left;/s);
      expect(portalCssContent).toMatch(/\.hrms-cell-input\s*\{[^}]*direction:\s*ltr;/s);

      // Numeric payroll cells must be explicitly right-aligned
      expect(portalCssContent).toMatch(/\.hrms-cell-input\.salary-input/);
      expect(portalCssContent).toMatch(/\.hrms-cell-input\.hrms-lop-input/);
      expect(portalCssContent).toMatch(/\.hrms-cell-input\.hrms-bonus-input/);
      expect(portalCssContent).toMatch(/\.hrms-cell-input\.amt/);
      expect(portalCssContent).toMatch(/\.deduction-input/);
      expect(portalCssContent).toMatch(/\.bonus-input/);
      expect(portalCssContent).toMatch(/text-align:\s*right;/);
    });

    it('verifies computed direction: ltr and text-align: left on rendered elements vs numeric cells', () => {
      const { container } = render(
        <div>
          <input type="text" data-testid="inp-text" />
          <input type="password" data-testid="inp-pass" />
          <input type="email" data-testid="inp-email" />
          <textarea data-testid="inp-textarea" />
          <select data-testid="inp-select">
            <option value="1">Option 1</option>
          </select>
          <input type="text" className="hrms-cell-input" data-testid="inp-cell-default" />

          {/* Numeric / currency payroll cells */}
          <input type="text" className="hrms-cell-input salary-input" data-testid="cell-salary" />
          <input type="text" className="hrms-cell-input hrms-lop-input" data-testid="cell-lop" />
          <input type="text" className="hrms-cell-input hrms-bonus-input" data-testid="cell-bonus" />
          <input type="text" className="hrms-cell-input amt" data-testid="cell-amt" />
          <input type="text" className="deduction-input" data-testid="cell-deduction" />
          <input type="text" className="bonus-input" data-testid="cell-bonus-custom" />
        </div>
      );

      // Standard inputs
      const textInp = screen.getByTestId('inp-text');
      const passInp = screen.getByTestId('inp-pass');
      const emailInp = screen.getByTestId('inp-email');
      const textarea = screen.getByTestId('inp-textarea');
      const select = screen.getByTestId('inp-select');
      const cellDefault = screen.getByTestId('inp-cell-default');

      expect(window.getComputedStyle(textInp).direction).toBe('ltr');
      expect(window.getComputedStyle(textInp).textAlign).toBe('left');

      expect(window.getComputedStyle(passInp).direction).toBe('ltr');
      expect(window.getComputedStyle(passInp).textAlign).toBe('left');

      expect(window.getComputedStyle(emailInp).direction).toBe('ltr');
      expect(window.getComputedStyle(emailInp).textAlign).toBe('left');

      expect(window.getComputedStyle(textarea).direction).toBe('ltr');
      expect(window.getComputedStyle(textarea).textAlign).toBe('left');

      expect(window.getComputedStyle(select).direction).toBe('ltr');
      expect(window.getComputedStyle(select).textAlign).toBe('left');

      expect(window.getComputedStyle(cellDefault).direction).toBe('ltr');
      expect(window.getComputedStyle(cellDefault).textAlign).toBe('left');

      // Numeric payroll cells
      expect(window.getComputedStyle(screen.getByTestId('cell-salary')).textAlign).toBe('right');
      expect(window.getComputedStyle(screen.getByTestId('cell-lop')).textAlign).toBe('right');
      expect(window.getComputedStyle(screen.getByTestId('cell-bonus')).textAlign).toBe('right');
      expect(window.getComputedStyle(screen.getByTestId('cell-amt')).textAlign).toBe('right');
      expect(window.getComputedStyle(screen.getByTestId('cell-deduction')).textAlign).toBe('right');
      expect(window.getComputedStyle(screen.getByTestId('cell-bonus-custom')).textAlign).toBe('right');
    });

    it('verifies EmployeeSeparationModal inputs, select, and remarks textarea render with direction: ltr and text-align: left', () => {
      const dummyEmp = { id: 'EMP-001', employeeId: 'AMB-001', name: 'Al Hannan' };
      render(
        <EmployeeSeparationModal
          isOpen={true}
          employee={dummyEmp}
          onClose={vi.fn()}
          onConfirm={vi.fn()}
        />
      );

      const categorySelect = screen.getByRole('combobox');
      const dateInput = screen.getByDisplayValue(localDateKey(new Date()));
      const remarksTextarea = screen.getByPlaceholderText(/Record reason for separation/i);
      const radioEligible = screen.getByLabelText(/Eligible for Rehire/i);

      // Verify inline/computed styles
      expect(categorySelect.style.direction).toBe('ltr');
      expect(categorySelect.style.textAlign).toBe('left');

      expect(dateInput.style.direction).toBe('ltr');
      expect(dateInput.style.textAlign).toBe('left');

      expect(remarksTextarea.style.direction).toBe('ltr');
      expect(remarksTextarea.style.textAlign).toBe('left');

      expect(radioEligible.style.direction).toBe('ltr');
      expect(radioEligible.style.textAlign).toBe('left');
    });
  });

  // ────────────────────────────────────────────────────────────
  // Test 2: Separation Lifecycle Transition
  // ────────────────────────────────────────────────────────────
  describe('Test 2: Separation Lifecycle Transition', () => {
    it('executes modal transition and calls onConfirm with complete separation payload', () => {
      const onConfirm = vi.fn();
      const onClose = vi.fn();
      const emp = {
        id: 'EMP-010',
        employeeId: 'AMB-010',
        name: 'Rashad Ahmed',
        designation: 'Senior Faculty Lead',
        department: 'Academic Faculty & Counseling',
      };

      render(
        <EmployeeSeparationModal
          isOpen={true}
          employee={emp}
          onClose={onClose}
          onConfirm={onConfirm}
        />
      );

      // Verify employee banner
      expect(screen.getByText('Rashad Ahmed')).toBeInTheDocument();
      expect(screen.getByText(/AMB-010/)).toBeInTheDocument();

      // Change category
      const select = screen.getByRole('combobox');
      fireEvent.change(select, { target: { value: 'Contract Concluded' } });

      // Change effective date
      const dateInp = screen.getByDisplayValue(localDateKey(new Date()));
      fireEvent.change(dateInp, { target: { value: '2026-10-31' } });

      // Change rehire eligibility to Ineligible / Flagged
      const radioIneligible = screen.getByLabelText(/Ineligible \/ Flagged/i);
      fireEvent.click(radioIneligible);

      // Fill remarks
      const remarks = screen.getByPlaceholderText(/Record reason for separation/i);
      fireEvent.change(remarks, { target: { value: '12-month fixed corporate trainer contract completed cleanly.' } });

      // Confirm
      const submitBtn = screen.getByRole('button', { name: /Confirm Separation/i });
      fireEvent.click(submitBtn);

      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onConfirm).toHaveBeenCalledWith({
        separationCategory: 'Contract Concluded',
        separationDate: '2026-10-31',
        rehireEligible: false,
        remarks: '12-month fixed corporate trainer contract completed cleanly.',
      });
    });

    it('integrates with EmployeeDatabase: moves employee to Separated Archive with audit history and updates DB', async () => {
      const setEmployees = vi.fn();
      const activeEmployee = {
        id: 'EMP-020',
        employeeId: 'AMB-020',
        name: 'Farhan Siddiqui',
        department: 'Academic Faculty & Counseling',
        designation: 'Counselor & Trainer',
        status: 'Active',
        role: 'Staff',
      };

      render(
        <EmployeeDatabase
          employees={[activeEmployee]}
          setEmployees={setEmployees}
        />
      );

      // Verify active employee listed
      expect(screen.getByText('Farhan Siddiqui')).toBeInTheDocument();

      // Trigger separation via action button
      const separateBtn = screen.getByTitle('Initiate Corporate Separation');
      fireEvent.click(separateBtn);

      // Modal appears
      expect(screen.getByText(/Initiate Corporate Separation/i)).toBeInTheDocument();

      // Fill form
      const select = screen.getByLabelText(/Separation Category/i);
      fireEvent.change(select, { target: { value: 'Resigned (Notice Served)' } });

      const remarks = screen.getByPlaceholderText(/Record reason for separation/i);
      fireEvent.change(remarks, { target: { value: 'Resignation accepted. All assets handed over to Academic team.' } });

      const confirmBtn = screen.getByRole('button', { name: /Confirm Separation/i });
      fireEvent.submit(confirmBtn.closest('form'));

      // Verify setEmployees was called with state transition
      expect(setEmployees).toHaveBeenCalledTimes(1);
      const stateUpdater = setEmployees.mock.calls[0][0];
      const updatedList = stateUpdater([activeEmployee]);
      const updatedEmp = updatedList[0];

      expect(updatedEmp.status).toBe('Separated');
      expect(updatedEmp.separationCategory).toBe('Resigned (Notice Served)');
      expect(updatedEmp.separationRemarks).toBe('Resignation accepted. All assets handed over to Academic team.');
      expect(updatedEmp.rehireEligible).toBe(true);
      expect(updatedEmp.separationDate).toBeDefined();
      expect(updatedEmp.separatedAt).toBeDefined();

      // Audit history verification
      expect(updatedEmp.separationHistory).toHaveLength(1);
      expect(updatedEmp.separationHistory[0]).toMatchObject({
        action: 'Separated',
        category: 'Resigned (Notice Served)',
        rehireEligible: true,
        remarks: 'Resignation accepted. All assets handed over to Academic team.',
      });

      // Verify Firestore persistence call
      expect(updateEmployee).toHaveBeenCalledWith(
        'EMP-020',
        expect.objectContaining({
          status: 'Separated',
          separationCategory: 'Resigned (Notice Served)',
          separationRemarks: 'Resignation accepted. All assets handed over to Academic team.',
          rehireEligible: true,
        })
      );
    });

    it('transitions to status: "Absconded" when category is "Absconded / Did Not Report"', async () => {
      const setEmployees = vi.fn();
      const activeEmployee = {
        id: 'EMP-021',
        employeeId: 'AMB-021',
        name: 'Tariq Mehmood',
        status: 'Active',
      };

      render(
        <EmployeeDatabase
          employees={[activeEmployee]}
          setEmployees={setEmployees}
        />
      );

      fireEvent.click(screen.getByTitle('Initiate Corporate Separation'));

      const select = screen.getByLabelText(/Separation Category/i);
      fireEvent.change(select, { target: { value: 'Absconded / Did Not Report' } });

      const remarks = screen.getByPlaceholderText(/Record reason for separation/i);
      fireEvent.change(remarks, { target: { value: 'Did not report after 3 show-cause notices.' } });

      const confirmBtn = screen.getByRole('button', { name: /Confirm Separation/i });
      fireEvent.submit(confirmBtn.closest('form'));

      expect(setEmployees).toHaveBeenCalledTimes(1);
      const stateUpdater = setEmployees.mock.calls[0][0];
      const updatedList = stateUpdater([activeEmployee]);
      expect(updatedList[0].status).toBe('Absconded');
      expect(updatedList[0].separationCategory).toBe('Absconded / Did Not Report');

      expect(isSeparatedEmployee(updatedList[0])).toBe(true);
    });
  });

  // ────────────────────────────────────────────────────────────
  // Test 3: Reversibility / Reactivation
  // ────────────────────────────────────────────────────────────
  describe('Test 3: Reversibility / Reactivation', () => {
    it('restores status to "Active", clears separation fields, and appends Reactivated audit record', async () => {
      const setEmployees = vi.fn();
      const separatedEmployee = {
        id: 'EMP-030',
        employeeId: 'AMB-030',
        name: 'Safa Sheikh',
        department: 'IELTS & PTE Training',
        designation: 'Senior IELTS Trainer',
        status: 'Separated',
        separationCategory: 'Resigned (Notice Served)',
        separationDate: '2026-09-01',
        separatedAt: '2026-09-01T10:00:00.000Z',
        rehireEligible: true,
        separationRemarks: 'Relocation to Gulf',
        separationHistory: [
          {
            action: 'Separated',
            category: 'Resigned (Notice Served)',
            date: '2026-09-01',
            timestamp: '2026-09-01T10:00:00.000Z',
            rehireEligible: true,
            remarks: 'Relocation to Gulf',
          },
        ],
      };

      render(
        <EmployeeDatabase
          employees={[separatedEmployee]}
          setEmployees={setEmployees}
        />
      );

      // Switch filter to "Separated Talent & Archives"
      const archivesBtn = screen.getByRole('button', { name: /Separated Talent & Archives/i });
      fireEvent.click(archivesBtn);

      // Verify separated employee row and details
      expect(screen.getByText('Safa Sheikh')).toBeInTheDocument();
      expect(screen.getByText('Resigned (Notice Served)')).toBeInTheDocument();
      expect(screen.getByText('Relocation to Gulf')).toBeInTheDocument();
      expect(screen.getByText(/Eligible/i)).toBeInTheDocument();

      // Click "Restore to Active"
      const restoreBtn = screen.getByRole('button', { name: /Restore to Active/i });
      fireEvent.click(restoreBtn);

      // Verify setEmployees called
      expect(setEmployees).toHaveBeenCalledTimes(1);
      const stateUpdater = setEmployees.mock.calls[0][0];
      const nextList = stateUpdater([separatedEmployee]);
      const restoredEmp = nextList[0];

      // Verifications for restored employee
      expect(restoredEmp.status).toBe('Active');
      expect(restoredEmp.separationCategory).toBeNull();
      expect(restoredEmp.separationDate).toBeNull();
      expect(restoredEmp.separatedAt).toBeNull();
      expect(restoredEmp.separationRemarks).toBeNull();
      expect(restoredEmp.rehireEligible).toBe(true);

      // Audit history must contain BOTH the past separation and the reactivation
      expect(restoredEmp.separationHistory).toHaveLength(2);
      expect(restoredEmp.separationHistory[0]).toMatchObject({
        action: 'Separated',
        category: 'Resigned (Notice Served)',
        remarks: 'Relocation to Gulf',
      });
      expect(restoredEmp.separationHistory[1]).toMatchObject({
        action: 'Reactivated',
        notes: 'Restored to Active status',
      });
      expect(restoredEmp.separationHistory[1].date).toBeDefined();
      expect(restoredEmp.separationHistory[1].timestamp).toBeDefined();

      // Verify database update call
      expect(updateEmployee).toHaveBeenCalledWith(
        'EMP-030',
        expect.objectContaining({
          status: 'Active',
          separationCategory: null,
          separationDate: null,
          separatedAt: null,
          rehireEligible: true,
          separationRemarks: null,
        })
      );

      // Invariant check: restored employee is no longer classified as separated
      expect(isSeparatedEmployee(restoredEmp)).toBe(false);
    });
  });

  // ────────────────────────────────────────────────────────────
  // Test 4: Validation & Edge Cases
  // ────────────────────────────────────────────────────────────
  describe('Test 4: Validation & Edge Cases', () => {
    it('rejects empty remarks with validation error banner and does not call onConfirm', () => {
      const onConfirm = vi.fn();
      const emp = { id: 'EMP-050', name: 'Zubair Qureshi' };

      render(
        <EmployeeSeparationModal
          isOpen={true}
          employee={emp}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      // Click confirm without remarks
      const submitBtn = screen.getByRole('button', { name: /Confirm Separation/i });
      fireEvent.submit(submitBtn.closest('form'));

      expect(onConfirm).not.toHaveBeenCalled();
      expect(screen.getByText(/HR Remarks & Legal Notes are required\./i)).toBeInTheDocument();
      expect(mockToast.error).toHaveBeenCalledWith('Validation Error', expect.stringContaining('required'));
    });

    it('rejects whitespace-only remarks', () => {
      const onConfirm = vi.fn();
      const emp = { id: 'EMP-051', name: 'Zubair Qureshi' };

      render(
        <EmployeeSeparationModal
          isOpen={true}
          employee={emp}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      const remarks = screen.getByPlaceholderText(/Record reason for separation/i);
      fireEvent.change(remarks, { target: { value: '     \n\t   ' } });

      const submitBtn = screen.getByRole('button', { name: /Confirm Separation/i });
      fireEvent.submit(submitBtn.closest('form'));

      expect(onConfirm).not.toHaveBeenCalled();
      expect(screen.getByText(/HR Remarks & Legal Notes are required\./i)).toBeInTheDocument();
    });

    it('handles special characters and Unicode in remarks cleanly without distortion or escaping errors', () => {
      const onConfirm = vi.fn();
      const emp = { id: 'EMP-052', name: 'Dr. Sarah Smith' };

      render(
        <EmployeeSeparationModal
          isOpen={true}
          employee={emp}
          onClose={vi.fn()}
          onConfirm={onConfirm}
        />
      );

      const complexRemarks =
        'Relocated to 東京 🇯🇵 / Zurich 🇨🇭. Final F&F settlement: ₹1,50,000 + 18% GST <cleared & approved> "Ref: #AMB/2026/09" — no assets pending.';

      const remarks = screen.getByPlaceholderText(/Record reason for separation/i);
      fireEvent.change(remarks, { target: { value: complexRemarks } });

      const submitBtn = screen.getByRole('button', { name: /Confirm Separation/i });
      fireEvent.click(submitBtn);

      expect(onConfirm).toHaveBeenCalledTimes(1);
      expect(onConfirm).toHaveBeenCalledWith(
        expect.objectContaining({
          remarks: complexRemarks,
        })
      );
    });

    it('renders null when isOpen is false or employee is null', () => {
      const { container: c1 } = render(
        <EmployeeSeparationModal isOpen={false} employee={{ id: '1', name: 'Test' }} />
      );
      expect(c1).toBeEmptyDOMElement();

      const { container: c2 } = render(
        <EmployeeSeparationModal isOpen={true} employee={null} />
      );
      expect(c2).toBeEmptyDOMElement();
    });

    it('triggers onClose when Cancel button or modal overlay is clicked', () => {
      const onClose = vi.fn();
      render(
        <EmployeeSeparationModal
          isOpen={true}
          employee={{ id: 'EMP-060', name: 'Test User' }}
          onClose={onClose}
          onConfirm={vi.fn()}
        />
      );

      // Cancel button
      const cancelBtn = screen.getByRole('button', { name: /Cancel/i });
      fireEvent.click(cancelBtn);
      expect(onClose).toHaveBeenCalledTimes(1);

      // Overlay click
      const overlay = document.querySelector('.hrms-modal-overlay');
      fireEvent.click(overlay);
      expect(onClose).toHaveBeenCalledTimes(2);

      // Content container click should stopPropagation (no extra onClose call)
      const content = document.querySelector('.hrms-modal-content');
      fireEvent.click(content);
      expect(onClose).toHaveBeenCalledTimes(2);
    });
  });
});
