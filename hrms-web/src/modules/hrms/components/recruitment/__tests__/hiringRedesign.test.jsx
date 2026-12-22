// Hiring screen redesign (Dec 2026): what each new control shows and which existing handler it reaches.
import React from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor, within } from '@testing-library/react';

const booked = vi.hoisted(() => ({ list: [], fail: false }));
vi.mock('../../../services/HrmsDataAdapter', () => {
  const db = {
    getInterviews: async (onError) => { if (booked.fail) onError?.(new Error('offline')); return booked.fail ? [] : booked.list; },
    addInterview: vi.fn(async (i) => ({ id: 'new', ...i })), updateInterview: vi.fn(async () => {}), updateJobPosting: vi.fn(async () => {}), addJobPosting: vi.fn(async () => {}),
    getApplicationDetails: async () => null, getScreeningSet: async () => null,
  };
  return { db, default: db };
});
vi.mock('../../../services/atsPasswordClient', () => ({ verifyAtsStagePassword: async () => ({ ok: true }) }));
vi.mock('../../../config/HrmsConfig', () => ({ useHrmsConfig: () => ({ config: { lifecycleRules: { bgvRequired: true } }, save: vi.fn() }) }));

import AtsPipeline from '../AtsPipeline';
import CandidateCard from '../CandidateCard';
import RecruitmentModule from '../RecruitmentModule';
import { when } from '../candidateCardUtils';
import { db } from '../../../services/HrmsDataAdapter';

const cand = (over = {}) => ({ id: 'c1', name: 'Asha Rao', position: 'Trainer', status: 'Applied', submittedAt: new Date().toISOString(), ...over });

describe('Passed / Failed needs an interview', () => {
  it.each([['board card', (c) => <AtsPipeline candidates={[c]} />], ['candidate card', (c) => <CandidateCard candidate={c} />]])('%s: a star rating alone is neither', (_, ui) => {
    const { container } = render(ui(cand({ rating: 2 })));
    expect(container.textContent).toContain('2/5');
    expect(container.textContent).not.toMatch(/Failed|Passed/);
  });
  it('a score or a recorded result still says so', () => {
    const { container, rerender } = render(<AtsPipeline candidates={[cand({ interviewScore: 3 })]} />);
    expect(container.textContent).toContain('Failed');
    rerender(<AtsPipeline candidates={[cand({ rating: 2, interviewResult: 'Pass' })]} />);
    expect(container.textContent).toMatch(/Pass/);
  });
});

const daysBack = (n) => new Date(Date.now() - n * 86400000).toISOString();
const STAGE_KEYS = ['Applied', 'Screening', 'Shortlisted', 'Interview', 'Selected', 'Offer', 'Joined'];
const openMenu = (name) => fireEvent.click(screen.getByLabelText(`More actions for ${name}`));

describe('candidate cards', () => {
  it('each stage has its own next step, calling the existing move', () => {
    const move = vi.fn(); const open = vi.fn(); const feedback = vi.fn();
    render(<AtsPipeline candidates={STAGE_KEYS.map((s) => cand({ id: s, name: s, status: s }))} onStageChange={move} onOpen={open} onFeedback={feedback} />);
    const press = (stage, label) => fireEvent.click(within(screen.getByTestId(`candidate-${stage}`)).getByRole('button', { name: label }));
    press('Applied', 'Start screening'); press('Screening', 'Shortlist'); press('Shortlisted', 'Schedule interview'); press('Selected', 'Make offer'); press('Offer', 'Mark joined');
    expect(move.mock.calls).toEqual([['Applied', 'Screening'], ['Screening', 'Shortlisted'], ['Shortlisted', 'Interview'], ['Selected', 'Offer'], ['Offer', 'Joined']]);
    press('Interview', 'Add feedback'); press('Joined', 'View');
    expect(feedback).toHaveBeenCalledTimes(1); expect(open).toHaveBeenCalledTimes(1); expect(move).toHaveBeenCalledTimes(5);
  });
  it('the ⋯ menu moves back, marks no reply, rejects; only Interview offers Move to Selected', () => {
    const move = vi.fn(); const reject = vi.fn();
    render(<AtsPipeline candidates={[cand({ id: 'i', name: 'Ivy', status: 'Interview' }), cand({ id: 'a', name: 'Ann' })]} onStageChange={move} onReject={reject} />);
    for (const item of ['Move to Selected', 'Move back', 'No reply', 'Reject']) { openMenu('Ivy'); fireEvent.click(screen.getByRole('menuitem', { name: item })); }
    expect(move.mock.calls).toEqual([['i', 'Selected'], ['i', 'Shortlisted'], ['i', 'No Response']]);
    expect(reject).toHaveBeenCalledWith(expect.objectContaining({ id: 'i' }));
    openMenu('Ann');
    expect(screen.queryByRole('menuitem', { name: 'Move to Selected' })).toBeNull();
    expect(screen.getByRole('menuitem', { name: 'Move back' }).disabled).toBe(true);
  });
  it('the menu works by keyboard: arrows move, Esc closes and returns to the button', () => {
    render(<AtsPipeline candidates={[cand({ status: 'Screening' })]} />);
    openMenu('Asha Rao');
    expect(document.activeElement.textContent).toBe('Move back');
    fireEvent.keyDown(document.activeElement, { key: 'ArrowDown' });
    expect(document.activeElement.textContent).toBe('No reply');
    fireEvent.keyDown(document.activeElement, { key: 'Escape' });
    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(screen.getByLabelText('More actions for Asha Rao'));
  });
  it('says "Applied … ago" at every stage, never "Waiting"', () => {
    render(<AtsPipeline candidates={STAGE_KEYS.map((s) => cand({ id: s, name: s, status: s, submittedAt: daysBack(6) }))} />);
    for (const s of STAGE_KEYS) expect(screen.getByTestId(`candidate-${s}`).textContent).toMatch(/Applied 6 days ago/);
    expect(document.body.textContent).not.toMatch(/Waiting/);
  });
  it('a reopened applicant counts from the day they applied, not the day they were rejected', () => {
    const c = { submittedAt: daysBack(20), rejectedAt: daysBack(1) };
    expect(when({ ...c, status: 'Applied' }).toISOString()).toBe(c.submittedAt);
    expect(when({ ...c, status: 'Rejected' }).toISOString()).toBe(c.rejectedAt);
  });
  it('buttons wait while that candidate is being saved', async () => {
    let done; const save = vi.fn(() => new Promise((r) => { done = r; }));
    render(<RecruitmentModule candidates={[cand({ status: 'Rejected', id: 'r', name: 'Rex' }), cand()]} onStageChange={save} />);
    openMenu('Asha Rao'); fireEvent.click(screen.getByRole('menuitem', { name: 'Reject' }));
    fireEvent.change(await screen.findByLabelText(/Detailed Reason/i), { target: { value: 'x' } });
    fireEvent.click(screen.getByRole('button', { name: /confirm rejection/i }));
    await waitFor(() => expect(screen.getByRole('button', { name: 'Saving…' }).disabled).toBe(true));
    done(false);
    await waitFor(() => expect(screen.getByRole('button', { name: 'Start screening' }).disabled).toBe(false));
  });
});

describe('Candidates screen', () => {
  const people = [cand(), cand({ id: 'c2', name: 'Old Olga', position: 'Counselor', submittedAt: daysBack(90) })];
  it('opens on All time; the filters carry over between Board and List, and only one shows', () => {
    render(<RecruitmentModule candidates={people} />);
    expect(screen.getByLabelText('Applied').value).toBe('all');
    expect(screen.getByTestId('candidate-c2')).toBeTruthy();
    expect(screen.queryByTestId('pipeline-list')).toBeNull();
    fireEvent.change(screen.getByLabelText('Applied'), { target: { value: '30' } });
    expect(screen.queryByTestId('candidate-c2')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'List' }));
    expect(screen.queryByTestId('stage-Applied')).toBeNull();
    expect(screen.getByTestId('pipeline-row-c1')).toBeTruthy(); expect(screen.queryByTestId('pipeline-row-c2')).toBeNull();
    fireEvent.change(screen.getByLabelText('Applied'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Job'), { target: { value: 'Counselor' } });
    expect(screen.queryByTestId('pipeline-row-c1')).toBeNull(); expect(screen.getByTestId('pipeline-row-c2')).toBeTruthy();
  });
  it('a filter with no match offers to clear itself', () => {
    render(<RecruitmentModule candidates={people} />);
    fireEvent.change(screen.getByTestId('board-search'), { target: { value: 'zzz' } });
    fireEvent.click(screen.getByRole('button', { name: 'Clear filters' }));
    expect(screen.getByTestId('candidate-c1')).toBeTruthy();
  });
  it('loading and failed are not shown as empty', () => {
    const { rerender } = render(<RecruitmentModule candidatesState="loading" />);
    expect(screen.getByRole('status').textContent).toMatch(/Loading candidates/);
    rerender(<RecruitmentModule candidatesState="error" />);
    expect(screen.getByRole('alert').textContent).toMatch(/Could not load candidates/);
  });
  it('HR Activity is for the Super Admin only', () => {
    const { rerender } = render(<RecruitmentModule candidates={people} />);
    expect(screen.queryByTestId('hr-activity-tab')).toBeNull();
    rerender(<RecruitmentModule candidates={people} isSuperAdmin />);
    expect(screen.getByTestId('hr-activity-tab')).toBeTruthy();
  });
  it('a hiring-only login cannot mark anyone Joined; Make offer without BGV asks for a reason', () => {
    const save = vi.fn();
    render(<RecruitmentModule canHire={false} onStageChange={save} candidates={[cand({ id: 'o', name: 'Omar', status: 'Offer', bgvStatus: 'passed' }), cand({ id: 's', name: 'Sel', status: 'Selected' })]} />);
    fireEvent.click(screen.getByRole('button', { name: 'Mark joined' }));
    fireEvent.click(screen.getByRole('button', { name: 'Make offer' }));
    expect(screen.getByLabelText(/Reason for skipping BGV/)).toBeTruthy();
    expect(save).not.toHaveBeenCalled();
  });
});

describe('Interviews', () => {
  const at = (status) => [cand({ status })];
  const schedule = () => screen.getByTestId('schedule-popup');
  const press = async (name = 'Add feedback') => {
    await waitFor(() => { fireEvent.click(screen.getByRole('button', { name })); expect(document.querySelector('.hrms-modal-overlay')).toBeTruthy(); });
  };
  const notes = () => document.querySelector('.hrms-modal-overlay textarea');
  const save = () => fireEvent.submit(document.querySelector('.hrms-modal-overlay form'));
  const rec = (over) => ({ id: 'i1', candidateId: 'c1', candidateName: 'Asha Rao', round: 'R', date: '2026-12-01', time: '10:00', status: 'Completed', score: 7, outcome: 'Pass', feedback: 'first notes', ...over });
  const reset = () => { db.addInterview.mockClear(); db.updateInterview.mockClear(); };

  it('Add feedback opens the booked interview before any finished one, never the schedule popup', async () => {
    booked.list = [rec(), rec({ id: 'i9', status: 'Scheduled', score: null, outcome: undefined, feedback: null, date: '2026-12-30' })];
    render(<RecruitmentModule candidates={at('Interview')} />);
    await press();
    expect(notes().value).toBe('');
    expect(screen.queryByTestId('schedule-popup')).toBeNull();
  });
  it('a finished interview reopens with the latest saved feedback and updates that record', async () => {
    reset();
    booked.list = [rec(), rec({ id: 'i2', date: '2026-12-10', feedback: 'latest notes' })];
    render(<RecruitmentModule candidates={at('Interview')} />);
    await press();
    expect(notes().value).toBe('latest notes');
    save();
    await waitFor(() => expect(db.updateInterview).toHaveBeenCalledWith('i2', expect.objectContaining({ feedback: 'latest notes' })));
    expect(db.addInterview).not.toHaveBeenCalled();
  });
  it('with none on record, the feedback form saves one finished interview dated today', async () => {
    reset(); booked.list = [];
    render(<RecruitmentModule candidates={at('Interview')} />);
    await press();
    expect(screen.queryByTestId('schedule-popup')).toBeNull();
    fireEvent.change(notes(), { target: { value: 'walked in' } });
    save();
    await waitFor(() => expect(db.addInterview).toHaveBeenCalledTimes(1));
    expect(db.addInterview.mock.calls[0][0]).toMatchObject({ candidateId: 'c1', status: 'Completed', feedback: 'walked in', round: 'Direct interview', mode: 'On-site', date: new Date().toLocaleDateString('en-CA') });
    expect(db.addInterview.mock.calls[0][0]).not.toHaveProperty('direct');
    expect(db.updateInterview).not.toHaveBeenCalled();
  });
  it('a refused save keeps the form open and moves nobody', async () => {
    reset(); booked.list = []; db.addInterview.mockRejectedValueOnce(new Error('refused'));
    const move = vi.fn(); const rate = vi.fn();
    render(<RecruitmentModule candidates={at('Interview')} onStageChange={move} onRatingChange={rate} />);
    await press();
    fireEvent.change(notes(), { target: { value: 'x' } });
    save();
    expect(await screen.findByText(/refused/)).toBeTruthy();
    expect(move).not.toHaveBeenCalled(); expect(rate).not.toHaveBeenCalled();
    expect(document.querySelector('input[type="password"]')).toBeNull();
  });
  it.each(['Applied', 'Screening', 'Shortlisted'])('%s: the menu records a direct interview, and Pass still asks for the password', async (status) => {
    reset(); booked.list = [];
    const move = vi.fn();
    render(<RecruitmentModule candidates={at(status)} onStageChange={move} />);
    await waitFor(() => { openMenu('Asha Rao'); fireEvent.click(screen.getByRole('menuitem', { name: 'Record direct interview' })); expect(notes()).toBeTruthy(); });
    fireEvent.change(notes(), { target: { value: 'good demo' } });
    save();
    await waitFor(() => expect(document.querySelector('input[type="password"]')).toBeTruthy());
    expect(db.addInterview).toHaveBeenCalledTimes(1);
    expect(move).not.toHaveBeenCalled();
  });
  it('a second round is saved from the popup, which then closes; a candidate not at Interview yet goes to the password first', async () => {
    booked.list = []; db.addInterview.mockClear();
    const { rerender } = render(<RecruitmentModule section="interviews" candidates={at('Interview')} />);
    const fill = () => {
      fireEvent.click(screen.getByRole('button', { name: 'Schedule interview' }));
      fireEvent.change(within(schedule()).getByLabelText('Candidate'), { target: { value: 'c1' } });
      fireEvent.change(within(schedule()).getByLabelText('Date'), { target: { value: '2026-12-30' } });
      fireEvent.click(within(schedule()).getByRole('button', { name: 'Schedule Interview' }));
    };
    fill();
    await waitFor(() => expect(db.addInterview).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(screen.queryByTestId('schedule-popup')).toBeNull());
    rerender(<RecruitmentModule section="interviews" candidates={at('Applied')} />);
    fill();
    expect(document.querySelector('input[type="password"]')).toBeTruthy();
    expect(db.addInterview).toHaveBeenCalledTimes(1);
  });
  it('a failed load says so and can be retried', async () => {
    booked.fail = true;
    render(<RecruitmentModule section="interviews" />);
    expect((await screen.findByRole('alert')).textContent).toMatch(/Could not load interviews/);
    booked.fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(await screen.findByText('No pending interviews scheduled.')).toBeTruthy();
  });
});

describe('stage popup', () => {
  const confirm = () => fireEvent.submit(document.querySelector('input[type="password"]').closest('form'));
  const type = () => fireEvent.change(document.querySelector('input[type="password"]'), { target: { value: 'x' } });
  it('HR picks another stage from the dropdown and that one is saved', async () => {
    const move = vi.fn();
    render(<RecruitmentModule candidates={[cand()]} onStageChange={move} />);
    fireEvent.click(screen.getByRole('button', { name: 'Start screening' }));
    expect(screen.getByLabelText('Move to').value).toBe('Screening');
    fireEvent.change(screen.getByLabelText('Move to'), { target: { value: 'Selected' } });
    type(); confirm();
    await waitFor(() => expect(move).toHaveBeenCalledWith('c1', 'Selected', undefined));
  });
  it('without a passed BGV, the offer needs a written reason, which is saved with the move', async () => {
    const move = vi.fn();
    render(<RecruitmentModule candidates={[cand({ status: 'Selected' })]} canHire onStageChange={move} />);
    fireEvent.click(screen.getByRole('button', { name: 'Make offer' }));
    type(); confirm();
    expect(await screen.findByText(/at least 10 letters/)).toBeTruthy();
    expect(move).not.toHaveBeenCalled();
    fireEvent.change(screen.getByLabelText('Move to'), { target: { value: 'Joined' } });
    fireEvent.change(screen.getByLabelText(/Reason for skipping BGV/), { target: { value: 'client selected directly' } });
    type(); confirm();
    await waitFor(() => expect(move).toHaveBeenCalledWith('c1', 'Joined', { bgvSkipReason: 'client selected directly' }));
  });
});

describe('Job forms', () => {
  const jobs = [{ id: 'j1', title: 'Trainer', department: 'Training', status: 'published', openings: 2 }, { id: 'j2', title: 'Clerk', status: 'draft', openings: 1 }];
  it('one line per job: counts, the one visible button, and the right ⋯ actions', async () => {
    render(<RecruitmentModule section="forms" openPositions={jobs} candidates={[cand({ status: 'Joined' })]} />);
    expect(screen.getByTestId('job-applicants-j1').textContent).toBe('1 applicants');
    expect(screen.getByText('1/2 filled')).toBeTruthy();
    expect(screen.getAllByRole('button', { name: 'Copy form link' })).toHaveLength(1);
    const names = () => screen.getAllByRole('menuitem').map((e) => e.textContent);
    openMenu('Trainer'); expect(names()).toEqual(['Edit', 'Preview', 'Duplicate', 'Copy embed code', 'Close form']);
    fireEvent.click(screen.getByRole('menuitem', { name: 'Close form' }));
    await waitFor(() => expect(db.updateJobPosting).toHaveBeenCalledWith('j1', { status: 'closed' }));
    openMenu('Clerk'); expect(names()).toEqual(['Edit', 'Preview', 'Duplicate']);
    fireEvent.click(screen.getByRole('button', { name: 'Open form' }));
    await waitFor(() => expect(db.updateJobPosting).toHaveBeenCalledWith('j2', { status: 'published' }));
  });
});
