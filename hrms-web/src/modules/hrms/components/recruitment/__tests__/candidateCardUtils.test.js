import { describe, it, expect } from 'vitest';
import { stars, when, fmt, dial } from '../candidateCardUtils';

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
