import { describe, it, expect } from 'vitest';
import { safeHttpUrl } from '../safeUrl';

describe('safeHttpUrl', () => {
  it('passes web links', () => {
    expect(safeHttpUrl('https://firebasestorage.googleapis.com/a?b=1')).toBe('https://firebasestorage.googleapis.com/a?b=1');
    expect(safeHttpUrl('http://127.0.0.1:9199/x')).toBe('http://127.0.0.1:9199/x');
  });
  it.each(['javascript:alert(1)', ' JaVaScRiPt:alert(1)', 'java\nscript:alert(1)', 'data:text/html,x', 'vbscript:x', '', null, undefined, 5, {}])('drops %j', (u) => {
    expect(safeHttpUrl(u)).toBeUndefined();
  });
});
