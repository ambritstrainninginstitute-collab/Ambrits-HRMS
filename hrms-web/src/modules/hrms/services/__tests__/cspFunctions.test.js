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

// The hosting policy also covers /sw.js and /firebase-messaging-sw.js, and a worker runs under its own script's header: an import it
// blocks fails the whole worker, so no offline and no background push.
describe('CSP lets the service worker load what it imports', () => {
  const policy = JSON.parse(read('../../../../../../firebase.json')).hosting.headers.flatMap((h) => h.headers).find((h) => h.key === 'Content-Security-Policy').value;
  const scriptSrc = policy.match(/script-src([^;]*)/)[1].trim().split(/\s+/);
  const imported = [...read('../../../../../public/firebase-messaging-sw.js').matchAll(/importScripts\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]);
  // A source ending in / covers everything under that path; without a path, the whole origin.
  const allowed = (url) => scriptSrc.some((s) => (s.endsWith('/') ? url.startsWith(s) : s === new URL(url).origin));

  it('every script the worker imports is allowed by script-src', () => {
    expect(imported.length).toBeGreaterThan(0);
    imported.forEach((url) => expect(allowed(url), url).toBe(true));
  });

  it('only the Firebase SDK path and our own database host are opened as script sources, not all of gstatic', () => {
    // The database host: the realtime SDK's long-poll fallback loads its replies as script tags from it.
    expect(scriptSrc).toEqual(["'self'", 'https://www.gstatic.com/firebasejs/', 'https://ambrits-attendance-default-rtdb.firebaseio.com']);
  });
});
