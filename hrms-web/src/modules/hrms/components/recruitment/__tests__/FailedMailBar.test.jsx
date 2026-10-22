import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import FailedMailBar from '../FailedMailBar';

const item = { candidate: { id: 'c1', name: 'Asha' }, stageKey: 'selected' };
// Same state flow as RecruitmentModule.noteMail/resendMail
function Harness({ send, initial }) {
  const [items, setItems] = React.useState(initial);
  const resend = async (key) => {
    const res = await send(items[key]);
    if (res.sent) setItems((p) => { const n = { ...p }; delete n[key]; return n; });
  };
  return <FailedMailBar items={items} onResend={resend} />;
}

describe('FailedMailBar', () => {
  it('shows nothing when no failures', () => {
    render(<FailedMailBar items={{}} onResend={() => {}} />);
    expect(screen.queryByTestId('failed-mail-bar')).toBeNull();
  });
  it('shows Resend for a failed email and calls once per click', () => {
    const onResend = vi.fn();
    render(<FailedMailBar items={{ 'c1:selected': item }} onResend={onResend} />);
    fireEvent.click(screen.getByTestId('resend-c1:selected'));
    expect(onResend).toHaveBeenCalledTimes(1);
    expect(onResend).toHaveBeenCalledWith('c1:selected');
  });
  it('clears after a successful resend, stays after a failed one', async () => {
    const send = vi.fn().mockResolvedValueOnce({ sent: false }).mockResolvedValueOnce({ sent: true });
    render(<Harness send={send} initial={{ 'c1:selected': item }} />);
    fireEvent.click(screen.getByTestId('resend-c1:selected'));
    await waitFor(() => expect(send).toHaveBeenCalledTimes(1));
    expect(screen.getByTestId('resend-c1:selected')).toBeTruthy();
    fireEvent.click(screen.getByTestId('resend-c1:selected'));
    await waitFor(() => expect(screen.queryByTestId('failed-mail-bar')).toBeNull());
  });
});
