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
    setDoc: vi.fn().mockResolvedValue(undefined),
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

  it('each letter type has an Email template button; saving stores it in hrms_settings/letterEmails', async () => {
    const { setDoc, doc } = await import('firebase/firestore');
    render(<HRLetters employees={mockEmployees} />);
    fireEvent.click(await screen.findByTestId('email-template-LT-EXP'));
    expect(screen.getByTestId('letter-email-subject').value).toBe('Your Experience Letter'); // the default until HR saves one
    fireEvent.change(screen.getByTestId('letter-email-subject'), { target: { value: 'Experience letter for {name}' } });
    fireEvent.click(screen.getByTestId('letter-email-save'));
    await waitFor(() => expect(setDoc).toHaveBeenCalledWith(undefined,
      expect.objectContaining({ templates: { experience: { subject: 'Experience letter for {name}', body: expect.any(String) } } }),
      { merge: true }));
    expect(doc).toHaveBeenCalledWith({}, 'hrms_settings', 'letterEmails');
    await waitFor(() => expect(screen.queryByTestId('letter-email-dialog')).toBeNull()); // template mode closes after saving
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

  describe('Blank Letter (letterhead with signature and stamp, HR types the content)', () => {
    const openBlank = async () => {
      render(<HRLetters employees={mockEmployees} />);
      const cards = screen.getAllByText('Generate');
      fireEvent.click(cards[cards.length - 1]); // the Blank Letter card is the last template
      await waitFor(() => expect(screen.getByText('Generate Blank Letter')).toBeInTheDocument());
      return screen.getByTestId('letter-body');
    };
    const select = (box, word) => { box.focus(); const s = box.value.indexOf(word); box.setSelectionRange(s, s + word.length); };

    it('needs no employee: the empty letterhead preview with the formatting toolbar is there at once', async () => {
      await openBlank();
      expect(screen.getAllByTestId('letter-page').length).toBeGreaterThan(0);
      expect(screen.getByTestId('letter-fmt-bold')).toBeInTheDocument();
      expect(screen.getByTestId('letter-fmt-italic')).toBeInTheDocument();
      expect(screen.getByTestId('letter-fmt-bullet')).toBeInTheDocument();
    });

    it('B and I wrap the selected words, Ctrl+B does the same, and pressing again takes it off', async () => {
      const box = await openBlank();
      fireEvent.change(box, { target: { value: 'Please note the deadline today' } });
      select(box, 'deadline');
      fireEvent.click(screen.getByTestId('letter-fmt-bold'));
      expect(box.value).toBe('Please note the **deadline** today');
      select(box, 'today');
      fireEvent.click(screen.getByTestId('letter-fmt-italic'));
      expect(box.value).toBe('Please note the **deadline** *today*');
      select(box, 'deadline');
      fireEvent.keyDown(box, { key: 'b', ctrlKey: true });
      expect(box.value).toBe('Please note the deadline *today*');
    });

    it('the bullet button puts a bullet on the selected lines', async () => {
      const box = await openBlank();
      fireEvent.change(box, { target: { value: 'one\ntwo' } });
      box.setSelectionRange(0, 7);
      fireEvent.click(screen.getByTestId('letter-fmt-bullet'));
      expect(box.value).toBe('• one\n• two');
    });

    it('will not save an empty letter', async () => {
      const { addDoc } = await import('firebase/firestore');
      await openBlank();
      fireEvent.click(screen.getByText('Save & Generate'));
      await waitFor(() => expect(screen.getByText('Save & Generate')).toBeInTheDocument());
      expect(addDoc).not.toHaveBeenCalled();
    });

    it('saves a draft with the typed text, not linked to any employee', async () => {
      const { addDoc } = await import('firebase/firestore');
      const box = await openBlank();
      fireEvent.change(box, { target: { value: 'To whom it may concern, this is **final**.' } });
      fireEvent.click(screen.getByText('Save & Generate'));
      await waitFor(() => expect(addDoc).toHaveBeenCalled());
      const saved = addDoc.mock.calls[0][1];
      expect(saved.templateId).toBe('LT-BLANK');
      expect(saved.employeeId).toBe('');
      expect(saved.employeeName).toBe('General');
      expect(saved.status).toBe('Draft');
      expect(saved.contentData.letterBody).toBe('To whom it may concern, this is **final**.');
    });

    it('a typed To becomes the letter\'s name in the history', async () => {
      const { addDoc } = await import('firebase/firestore');
      const box = await openBlank();
      fireEvent.change(box, { target: { value: 'Hello' } });
      fireEvent.change(screen.getByText('To (name or company, optional)').closest('label').querySelector('input'), { target: { value: 'Acme Books' } });
      fireEvent.click(screen.getByText('Save & Generate'));
      await waitFor(() => expect(addDoc).toHaveBeenCalled());
      expect(addDoc.mock.calls[0][1].employeeName).toBe('Acme Books');
    });

    it('picking an employee later keeps what was typed and fills in To', async () => {
      const box = await openBlank();
      fireEvent.change(box, { target: { value: 'Typed first' } });
      fireEvent.change(screen.getByRole('combobox'), { target: { value: 'emp-2' } });
      await waitFor(() => expect(screen.getByText('To (name or company, optional)').closest('label').querySelector('input').value).toBe('Jane Smith'));
      expect(screen.getByTestId('letter-body').value).toBe('Typed first');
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

    // An offer issued outside Recruitment needs a saved reason while BGV is required.
    addDoc.mockClear();
    fireEvent.click(screen.getByText('Save & Generate'));
    expect(addDoc).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText(/Reason for issuing without BGV/), { target: { value: 'Existing staff, letter re-issued' } });
    fireEvent.click(screen.getByText('Save & Generate'));

    await waitFor(() => {
      expect(addDoc).toHaveBeenCalled();
      const callArgs = addDoc.mock.calls[0][1];
      expect(callArgs.bgvSkipReason).toBe('Existing staff, letter re-issued');
      expect(callArgs.employeeName).toBe('John Doe');
      expect(callArgs.status).toBe('Draft');
      expect(callArgs.contentData.letterBody).toBe('Custom Offer Body');
    });
  });
});
