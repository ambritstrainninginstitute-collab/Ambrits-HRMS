import { describe, it, expect } from 'vitest';
import { stars, when, fmt, dial, inPeriod, monthLabel, PERIODS, agoLabel, isLatest } from '../candidateCardUtils';

describe('candidate card helpers', () => {
  it('stars: filled then hollow, always 5 total', () => {
    expect(stars(0)).toBe('☆☆☆☆☆');
    expect(stars(3)).toBe('★★★☆☆');
    expect(stars(5)).toBe('★★★★★');
    expect(stars(undefined)).toBe('☆☆☆☆☆');
  });
  it('when: reads a Firestore Timestamp, a Date, or nothing', () => {
    const d = new Date('2026-10-13T06:00:00Z');
    expect(when({ submittedAt: { toDate: () => d } }).getTime()).toBe(d.getTime());
    expect(when({ createdAt: d }).getTime()).toBe(d.getTime());
    expect(when({ submittedAt: d, createdAt: new Date(0) }).getTime()).toBe(d.getTime()); // submittedAt wins
    expect(when({})).toBeNull();
  });
  it('fmt: a readable date, or a dash when missing', () => {
    expect(fmt(new Date('2026-10-13T06:00:00Z'))).toMatch(/2026/);
    expect(fmt(null)).toBe('—');
  });
  it('dial: a 10-digit Indian number gets 91, others keep their digits only', () => {
    expect(dial('9876543210')).toBe('919876543210');
    expect(dial('+91 98765 43210')).toBe('919876543210');
    expect(dial('022-1234')).toBe('0221234');
    expect(dial('')).toBe('');
  });
});

describe('hiring rounds by applied date', () => {
  const now = new Date(2026, 10, 8, 12); // 8 Nov 2026
  const at = (y, m, d) => ({ submittedAt: new Date(y, m, d, 10) });
  it('Last 30 days keeps the current round and drops older applicants', () => {
    expect(inPeriod(at(2026, 10, 1), '30', now)).toBe(true);
    expect(inPeriod(at(2026, 9, 12), '30', now)).toBe(true);  // 27 days ago
    expect(inPeriod(at(2026, 9, 1), '30', now)).toBe(false);  // 38 days ago
    expect(inPeriod(at(2026, 2, 19), '30', now)).toBe(false);
  });
  it('This month is the calendar month; Earlier is the complement of the last 30 days; All keeps everyone', () => {
    expect(inPeriod(at(2026, 10, 3), 'month', now)).toBe(true);
    expect(inPeriod(at(2026, 9, 31), 'month', now)).toBe(false);
    expect(inPeriod(at(2026, 9, 1), 'earlier', now)).toBe(true);
    expect(inPeriod(at(2026, 10, 1), 'earlier', now)).toBe(false);
    expect(inPeriod(at(2025, 0, 1), 'all', now)).toBe(true);
  });
  it('an applicant with no usable date is "Earlier", never silently current', () => {
    expect(inPeriod({}, '30', now)).toBe(false);
    expect(inPeriod({ submittedAt: 'not a date' }, '30', now)).toBe(false);
    expect(inPeriod({}, 'earlier', now)).toBe(true);
    expect(inPeriod({}, 'all', now)).toBe(true);
  });
  it('every applicant lands in exactly one of Last 30 days / Earlier', () => {
    for (const c of [at(2026, 10, 1), at(2026, 8, 1), {}]) expect(inPeriod(c, '30', now) !== inPeriod(c, 'earlier', now)).toBe(true);
  });
  it('month heading reads "November 2026"; no date reads "No date"', () => {
    expect(monthLabel(new Date(2026, 10, 8))).toBe('November 2026');
    expect(monthLabel(null)).toBe('No date');
    expect(monthLabel(new Date('x'))).toBe('No date');
    expect(PERIODS.map(([k]) => k)).toEqual(['today', '1', '3', '7', '15', '30', 'month', 'earlier', 'all']);
  });
});

describe('how long ago + day filters', () => {
  const now = new Date(2026, 11, 22, 15, 0);
  const ago = (n, h = 9) => ({ submittedAt: new Date(2026, 11, 22 - n, h, 0).toISOString() });
  it('labels whole calendar days', () => {
    expect(agoLabel(when(ago(0, 1)), now)).toBe('Today');
    expect(agoLabel(when(ago(1, 23)), now)).toBe('1 day ago');
    expect(agoLabel(when(ago(5)), now)).toBe('5 days ago');
  });
  it('today / 1 day / 3 / 7 filters', () => {
    expect(inPeriod(ago(0), 'today', now)).toBe(true);
    expect(inPeriod(ago(1), 'today', now)).toBe(false);
    expect(inPeriod(ago(1), '1', now)).toBe(true);
    expect(inPeriod(ago(0), '1', now)).toBe(false);
    expect(inPeriod(ago(3), '3', now)).toBe(true);
    expect(inPeriod(ago(4), '3', now)).toBe(false);
    expect(inPeriod(ago(7), '7', now)).toBe(true);
    expect(inPeriod(ago(8), '7', now)).toBe(false);
    expect(inPeriod({}, '7', now)).toBe(false);
    expect(inPeriod(ago(15), '15', now)).toBe(true);
    expect(inPeriod(ago(16), '15', now)).toBe(false);
    expect(inPeriod(ago(30), '30', now)).toBe(true);
    expect(inPeriod(ago(31), '30', now)).toBe(false);
    expect(inPeriod(ago(31), 'earlier', now)).toBe(true);
    expect(inPeriod(ago(30), 'earlier', now)).toBe(false);
    expect(inPeriod({}, 'earlier', now)).toBe(true);
    expect(isLatest(ago(0), now)).toBe(true);
    expect(isLatest(ago(1), now)).toBe(true);
    expect(isLatest(ago(2), now)).toBe(false);
    expect(isLatest({}, now)).toBe(false);
  });
});
