import { describe, it, expect, vi, beforeEach } from 'vitest';
const callHrMail = vi.fn();
const buildPdf = vi.fn();
vi.mock('../hrMailClient', async (o) => ({ ...(await o()), callHrMail: (...a) => callHrMail(...a), pdfToBase64: () => 'B64' }));
vi.mock('../../components/letters/offerLetterPdf', () => ({ buildOfficialOfferPdf: (...a) => buildPdf(...a) }));
import { sendAtsCandidateEmail, resolveCandidateEmail, _resetAtsMailGuard } from '../AtsEmailService';

const cand = { id: 'c1', name: 'Zed', position: 'Trainer', email: '  Zed@Gmail.COM ' };
beforeEach(() => { _resetAtsMailGuard(); callHrMail.mockReset().mockResolvedValue({ messageId: 'm' }); buildPdf.mockReset().mockResolvedValue({ pdfBase64: 'P', fileName: 'Offer.pdf' }); });

describe('ATS email defects', () => {
  it('recipient trimmed + lowercased', async () => {
    expect(resolveCandidateEmail(cand)).toBe('zed@gmail.com');
    const r = await sendAtsCandidateEmail({ candidate: cand, stageKey: 'offer', extraData: {} });
    expect(r.recipient).toBe('zed@gmail.com');
  });
  it('invalid address is an error, nothing sent; empty not sent', async () => {
    const r = await sendAtsCandidateEmail({ candidate: { id: 'x', email: 'bad@' }, stageKey: 'selected' });
    expect(r.ok).toBe(false); expect(r.error).toMatch(/Invalid/);
    const e = await sendAtsCandidateEmail({ candidate: { id: 'y' }, stageKey: 'selected' });
    expect(e.sent).toBe(false);
    expect(callHrMail).not.toHaveBeenCalled();
  });
  it('double click sends once; retry after failure sends again', async () => {
    const [a, b] = await Promise.all([1, 2].map(() => sendAtsCandidateEmail({ candidate: cand, stageKey: 'selected' })));
    expect(a.sent && b.sent).toBe(true); expect(callHrMail).toHaveBeenCalledTimes(1);
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'selected' });
    expect(callHrMail).toHaveBeenCalledTimes(1);
    _resetAtsMailGuard(); callHrMail.mockRejectedValueOnce(new Error('boom'));
    expect((await sendAtsCandidateEmail({ candidate: cand, stageKey: 'selected' })).ok).toBe(false);
    expect((await sendAtsCandidateEmail({ candidate: cand, stageKey: 'selected' })).sent).toBe(true);
  });
  it('letterId stable per candidate+stage', async () => {
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'offer', extraData: {} });
    expect(callHrMail.mock.calls[0][0].payload.letterId).toBe('ATS-Offer-c1');
  });
  it('no unreplaced tokens in subject/body', async () => {
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'interview', extraData: {} });
    const p = callHrMail.mock.calls[0][0].payload;
    expect(p.subject + p.body).not.toMatch(/\{\{/);
  });
  it('offer uses official PDF; failure never falls back to dummy notice', async () => {
    await sendAtsCandidateEmail({ candidate: cand, stageKey: 'offer', extraData: {} });
    expect(callHrMail.mock.calls[0][0].payload.pdfBase64).toBe('P');
    _resetAtsMailGuard(); callHrMail.mockClear(); buildPdf.mockRejectedValue(new Error('x'));
    const r = await sendAtsCandidateEmail({ candidate: cand, stageKey: 'offer', extraData: {} });
    expect(r.ok).toBe(false); expect(callHrMail).not.toHaveBeenCalled();
  });
});
