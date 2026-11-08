import { describe, it, expect } from 'vitest';
import { stars, when, fmt, dial, inPeriod, monthLabel, PERIODS } from '../candidateCardUtils';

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
    expect(PERIODS.map(([k]) => k)).toEqual(['30', 'month', 'earlier', 'all']);
  });
});
