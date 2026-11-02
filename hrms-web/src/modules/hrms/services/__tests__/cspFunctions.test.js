import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

// The browser silently blocks any server the page's CSP connect-src does not list. sendHrMail (and every other callable)
// lives on this host, so the hosting header, the one policy, must allow it. Missing it once made the letter "Email" button
// fall back to Gmail without a single request reaching the server.
const FN_HOST = 'https://us-central1-ambrits-attendance.cloudfunctions.net';
const read = (rel) => readFileSync(fileURLToPath(new URL(rel, import.meta.url)), 'utf8');
const connectSrc = (text) => (text.match(/connect-src([^;"]*)/) || [])[1] || '';

describe('CSP lets the page reach Cloud Functions', () => {
  it('index.html carries no second policy to keep in step (a browser enforces both)', () => {
    expect(read('../../../../../index.html')).not.toContain('Content-Security-Policy');
  });

  it('firebase.json hosting header CSP allows the functions host', () => {
    expect(connectSrc(read('../../../../../../firebase.json'))).toContain(FN_HOST);
  });
});
