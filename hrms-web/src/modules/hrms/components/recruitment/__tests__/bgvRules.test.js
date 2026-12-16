import { it, expect } from 'vitest';
import { demo, newCaseId, splitCaseId, CODE_LEN, sniffType } from '../bgvRules';

it('reads the real file type from its first bytes, not the name or the claimed MIME type', () => {
  expect(sniffType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31]))).toBe('application/pdf'); // %PDF-1
  expect(sniffType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0]))).toBe('image/jpeg');
  expect(sniffType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a]))).toBe('image/png');
  expect(sniffType(new Uint8Array([0x4d, 0x5a, 0x90, 0x00]))).toBe(null); // MZ: a Windows .exe renamed to .pdf
  expect(sniffType(new Uint8Array([]))).toBe(null);
});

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
