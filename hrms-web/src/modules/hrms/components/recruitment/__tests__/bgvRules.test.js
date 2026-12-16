import { it, expect } from 'vitest';
import { demo, newCaseId, splitCaseId, CODE_LEN } from '../bgvRules';

it('every candidate gets a different code; the case id is link part + code and splits back', () => {
  const codes = new Set(Array.from({ length: 200 }, () => splitCaseId(newCaseId('A'.repeat(20))).code));
  expect(codes.size).toBe(200);
  const id = newCaseId('abcdefghij0123456789');
  expect(id).toHaveLength(20 + CODE_LEN);
  expect(splitCaseId(id).link).toBe('abcdefghij0123456789');
  expect(splitCaseId(id).code).toMatch(/^[A-HJ-NP-Z2-9]{8}$/);
  expect(splitCaseId('abcdefghij0123456789')).toEqual({ link: 'abcdefghij0123456789', code: '' }); // old case, no code
});

it('BGV requirements, payslip months and the offer gate', () => expect(demo()).toBe(true));
