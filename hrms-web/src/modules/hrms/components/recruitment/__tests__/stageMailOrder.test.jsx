import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const callHrMail = vi.fn();
vi.mock('../../../services/hrMailClient', async (orig) => ({ ...(await orig()), callHrMail: (...a) => callHrMail(...a) }));
vi.mock('../../../services/atsPasswordClient', () => ({ verifyAtsStagePassword: vi.fn().mockResolvedValue({ ok: true }), setAtsStagePassword: vi.fn() }));
vi.mock('../../../services/HrmsDataAdapter', () => ({ db: { getInterviews: () => Promise.resolve([]) }, default: { getInterviews: () => Promise.resolve([]) } }));
vi.mock('../../../config/HrmsConfig', () => ({ useHrmsConfig: () => ({ config: {}, save: vi.fn() }) }));

import RecruitmentModule from '../RecruitmentModule';
import { _resetAtsMailGuard } from '../../../services/AtsEmailService';

const cand = (over = {}) => ({ id: 'c1', name: 'Asha Rao', position: 'Trainer', email: 'asha@example.com', status: 'Screening', stage: 'Screening', ...over });
const reject = async (onStageChange, c = cand()) => {
  render(<RecruitmentModule candidates={[c]} onStageChange={onStageChange} />);
  fireEvent.click(screen.getAllByLabelText(/^More actions for/)[0]); // Reject lives in the card's ⋯ menu
  fireEvent.click(screen.getAllByTitle('Reject candidate')[0]);
  fireEvent.change(await screen.findByLabelText(/Detailed Reason/i), { target: { value: 'internal' } });
  fireEvent.click(await screen.findByTestId('mail-send'));
  fireEvent.click(screen.getByRole('button', { name: /confirm rejection/i }));
};

beforeEach(() => { callHrMail.mockReset(); callHrMail.mockResolvedValue({ messageId: 'm' }); _resetAtsMailGuard(); });

describe('mail follows the saved stage', () => {
  it('saved: the rejection mail goes', async () => {
    await reject(vi.fn().mockResolvedValue(true));
    await waitFor(() => expect(callHrMail).toHaveBeenCalledTimes(1));
  });
  it('write refused: no rejection mail', async () => {
    const save = vi.fn().mockResolvedValue(false);
    await reject(save);
    await waitFor(() => expect(save).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 50));
    expect(callHrMail).not.toHaveBeenCalled();
  });
  it('a hiring-only login cannot reject a Joined person', async () => {
    const save = vi.fn();
    render(<RecruitmentModule canHire={false} candidates={[cand({ status: 'Joined', stage: 'Joined' })]} onStageChange={save} />);
    fireEvent.click(screen.getAllByLabelText(/^More actions for/)[0]); // Reject lives in the card's ⋯ menu
  fireEvent.click(screen.getAllByTitle('Reject candidate')[0]);
    expect(screen.queryByLabelText(/Detailed Reason/i)).toBeNull();
    expect(save).not.toHaveBeenCalled();
  });
});
