import { describe, it, expect, vi } from 'vitest';
vi.mock('../../../../config/firebase', () => ({ functions: {}, firestore: {} }));
import { gmailCompose } from '../hrMailClient';

describe('R10 mail link', () => {
  it('opens Gmail compose with the address encoded', () =>
    expect(gmailCompose('a+b@x.com')).toBe('https://mail.google.com/mail/?view=cm&fs=1&to=a%2Bb%40x.com'));
});
