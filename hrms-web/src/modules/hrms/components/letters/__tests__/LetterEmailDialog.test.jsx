import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import LetterEmailDialog from '../LetterEmailDialog';

const T = { subject: 'Your {letter}', body: 'Hello {name},\n\nAttached.\n\n{company}' };
const props = (over = {}) => ({ mode: 'send', title: 'Email Experience Letter', template: T, onSave: vi.fn(), onSend: vi.fn(), onClose: vi.fn(), ...over });

describe('LetterEmailDialog', () => {
  it('send: To starts with the employee email; Send passes To, subject and message (placeholders kept)', async () => {
    const p = props({ initialTo: 'safa@x.com' });
    render(<LetterEmailDialog {...p} />);
    expect(screen.getByTestId('letter-email-to').value).toBe('safa@x.com');
    fireEvent.click(screen.getByTestId('letter-email-send'));
    await waitFor(() => expect(p.onSend).toHaveBeenCalledWith({ to: 'safa@x.com', subject: T.subject, body: T.body }));
  });

  it('send (blank letter, no email on file): Send stays off until HR types a valid address', async () => {
    const p = props();
    render(<LetterEmailDialog {...p} />);
    const send = screen.getByTestId('letter-email-send');
    expect(send).toBeDisabled();
    fireEvent.change(screen.getByTestId('letter-email-to'), { target: { value: 'not-an-email' } });
    expect(send).toBeDisabled();
    expect(screen.getByText(/Enter a full email address/)).toBeInTheDocument();
    fireEvent.change(screen.getByTestId('letter-email-to'), { target: { value: '  client@company.com ' } });
    expect(send).not.toBeDisabled();
    fireEvent.click(send);
    await waitFor(() => expect(p.onSend).toHaveBeenCalledWith(expect.objectContaining({ to: 'client@company.com' })));
  });

  it('send: an empty subject or message blocks Send', () => {
    render(<LetterEmailDialog {...props({ initialTo: 'a@b.com' })} />);
    fireEvent.change(screen.getByTestId('letter-email-subject'), { target: { value: '   ' } });
    expect(screen.getByTestId('letter-email-send')).toBeDisabled();
  });

  it('template mode: no To or Send; Save template passes the edited subject and message', async () => {
    const p = props({ mode: 'template' });
    render(<LetterEmailDialog {...p} />);
    expect(screen.queryByTestId('letter-email-to')).toBeNull();
    expect(screen.queryByTestId('letter-email-send')).toBeNull();
    fireEvent.change(screen.getByTestId('letter-email-subject'), { target: { value: 'New subject for {name}' } });
    fireEvent.click(screen.getByTestId('letter-email-save'));
    await waitFor(() => expect(p.onSave).toHaveBeenCalledWith('New subject for {name}', T.body));
  });
});
