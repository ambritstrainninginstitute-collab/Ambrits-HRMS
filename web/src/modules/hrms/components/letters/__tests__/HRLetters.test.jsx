import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import HRLetters from '../HRLetters';
import { fbAuth } from '../../../../../config/firebase';

// Mock dependencies
vi.mock('firebase/firestore', () => {
  return {
    collection: vi.fn(),
    onSnapshot: vi.fn((q, cb) => {
      // simulate no letters, and support docSnap for settings
      cb({ 
        docs: [],
        exists: vi.fn().mockReturnValue(false),
        data: vi.fn().mockReturnValue({})
      });
      return vi.fn();
    }),
    addDoc: vi.fn().mockResolvedValue({ id: 'letter-1' }),
    serverTimestamp: vi.fn(),
    deleteDoc: vi.fn(),
    doc: vi.fn(),
    updateDoc: vi.fn(),
    query: vi.fn(),
    orderBy: vi.fn(),
  };
});
vi.mock('../../../../../config/firebase', () => ({
  firestore: {},
  auth: { currentUser: { email: 'hr@ambrits.com' } }
}));
vi.mock('../../../../../components/Toast', () => ({
  toast: { success: vi.fn(), error: vi.fn() }
}));

const mockEmployees = [
  {
    id: 'emp-1',
    name: 'John Doe',
    employeeId: 'AMB-01',
    baseSalary: 10000,
    panNumber: 'ABCDE1234F',
    department: 'Engineering',
    designation: 'Software Engineer',
    joiningDate: '2025-01-01',
  },
  {
    id: 'emp-2',
    name: 'Jane Smith',
    employeeId: 'AMB-02',
    baseSalary: 15000,
    // No panNumber
    department: 'Sales',
    designation: 'Sales Lead',
    joiningDate: '2024-05-15',
  }
];

describe('HRLetters', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders without crashing and shows templates', async () => {
    render(<HRLetters employees={mockEmployees} />);
    
    await waitFor(() => {
      expect(screen.getByText('Template Gallery')).toBeInTheDocument();
    });
    
    // Contains salary certificate template
    expect(screen.getByText('Salary Certificate')).toBeInTheDocument();
  });

  it('opens generator and auto-populates fields for employee with missing PAN (shows Not on file)', async () => {
    render(<HRLetters employees={mockEmployees} />);
    
    // Click Generate on Salary Certificate
    const cards = screen.getAllByText('Generate');
    fireEvent.click(cards[5]); // Salary is 6th template

    await waitFor(() => {
      expect(screen.getByText('Generate Salary Certificate')).toBeInTheDocument();
    });

    // Select Jane Smith (no PAN)
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'emp-2' } });

    // Base salary is 15000, annual CTC should be 180000.
    // Check if PAN "Not on file" is correctly populated in letter body.
    await waitFor(() => {
      const textboxes = screen.getAllByRole('textbox');
      const letterBody = textboxes[textboxes.length - 1].value;
      expect(letterBody).toContain('PAN: Not on file');
      expect(letterBody).toContain('1,80,000.00'); // Check salary breakup math formatting
    });
  });

  it('populates PAN correctly when it exists', async () => {
    render(<HRLetters employees={mockEmployees} />);
    
    const cards = screen.getAllByText('Generate');
    fireEvent.click(cards[5]);

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'emp-1' } });

    await waitFor(() => {
      const textboxes = screen.getAllByRole('textbox');
      const letterBody = textboxes[textboxes.length - 1].value;
      expect(letterBody).toContain('PAN: ABCDE1234F');
      expect(letterBody).toContain('1,20,000.00'); // 10000 * 12
    });
  });

  it('generates a letter properly with default values', async () => {
    const { addDoc } = await import('firebase/firestore');
    render(<HRLetters employees={mockEmployees} />);
    
    const cards = screen.getAllByText('Generate');
    fireEvent.click(cards[0]); // Offer Letter

    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'emp-1' } });

    // Edit letter body slightly
    const textboxes = screen.getAllByRole('textbox');
    const textbox = textboxes[textboxes.length - 1];
    fireEvent.change(textbox, { target: { value: 'Custom Offer Body' } });

    // Save & Generate
    fireEvent.click(screen.getByText('Save & Generate'));

    await waitFor(() => {
      expect(addDoc).toHaveBeenCalled();
      const callArgs = addDoc.mock.calls[0][1];
      expect(callArgs.employeeName).toBe('John Doe');
      expect(callArgs.status).toBe('Draft');
      expect(callArgs.contentData.letterBody).toBe('Custom Offer Body');
    });
  });
});
