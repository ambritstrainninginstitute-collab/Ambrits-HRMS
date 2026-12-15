// The emulator enforces neither indexes nor Hosting's cache headers, so these fail only in production unless pinned here.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, it, expect } from 'vitest';

const root = resolve(process.cwd(), '..');
const json = (f) => JSON.parse(readFileSync(resolve(root, f), 'utf8'));
const indexes = json('firestore.indexes.json');
const hosting = json('firebase.json').hosting;

const hasIndex = (group, scope, fields) => indexes.indexes.some((i) => i.collectionGroup === group && i.queryScope === scope
  && JSON.stringify(i.fields.map((f) => [f.fieldPath, f.order])) === JSON.stringify(fields));
const cacheOf = (source) => hosting.headers.find((h) => h.source === source)?.headers.find((x) => x.key === 'Cache-Control')?.value;

describe('firestore.indexes.json', () => {
  it('uses collectionGroup everywhere: firebase-tools rejects the whole file on a stray collectionId', () => {
    expect(indexes.indexes.filter((i) => !i.collectionGroup)).toEqual([]);
  });

  it('serves subscribeToAnnouncements (equality + two orderBy)', () => {
    expect(hasIndex('hrms_announcements', 'COLLECTION', [['active', 'ASCENDING'], ['pinned', 'DESCENDING'], ['createdAt', 'DESCENDING']])).toBe(true);
  });

  it('serves scheduledMidnightAutoCheckout (collection group: workStatus + date)', () => {
    expect(hasIndex('records', 'COLLECTION_GROUP', [['workStatus', 'ASCENDING'], ['date', 'ASCENDING']])).toBe(true);
  });

  it('serves the collection-group hikvisionId lookup', () => {
    const o = indexes.fieldOverrides.find((f) => f.collectionGroup === 'records' && f.fieldPath === 'hikvisionId');
    expect(o?.indexes.some((i) => i.queryScope === 'COLLECTION_GROUP' && i.order === 'ASCENDING')).toBe(true);
  });
});

describe('firebase.json hosting cache', () => {
  it('marks only hashed /assets immutable: root files keep their names across deploys', () => {
    const immutable = hosting.headers.filter((h) => h.headers.some((x) => /immutable/.test(x.value))).map((h) => h.source);
    expect(immutable).toEqual(['/assets/**']);
  });

  it('never lets a browser reuse the HTML of a rewritten route', () => {
    ['/', '/index.html', '/hrms.html', '/hrms{,/**}', '/apply/**', '/bgv/**'].forEach((s) => expect(cacheOf(s), s).toMatch(/no-cache/));
  });
});

describe('firebase.json hosting rewrites', () => {
  it('leaves a missing /assets file a 404: the SPA rewrite would serve index.html under the immutable header', () => {
    expect(hosting.rewrites.map((r) => r.source)).not.toContain('**');
    expect(hosting.rewrites.at(-1)).toEqual({ source: '!/assets/**', destination: '/index.html' });
  });
});

describe('firebase.json CSP', () => {
  // @firebase/database 1.1.5 long-polls through <script src="https://<host>/.lp?..."> in a blank iframe, which inherits this CSP.
  // Only our own host: the RTDB REST API has ?callback= JSONP, so *.firebaseio.com would let anyone's database run script here.
  it('lets the RTDB long-poll fallback load its script from our own database host only', () => {
    const csp = hosting.headers.flatMap((h) => h.headers).find((x) => x.key === 'Content-Security-Policy').value;
    const scriptSrc = csp.split(';').map((s) => s.trim()).find((s) => s.startsWith('script-src ')).split(' ');
    expect(scriptSrc).toContain('https://ambrits-attendance-default-rtdb.firebaseio.com');
    expect(scriptSrc.filter((s) => s.includes('*'))).toEqual([]);
  });
});

describe('first-load bundle', () => {
  const src = (f) => readFileSync(resolve(process.cwd(), 'src', f), 'utf8');

  it('loads exceljs only when an export runs', () => {
    expect(src('utils/attendanceExcelExport.js')).not.toMatch(/^import .* from 'exceljs'/m);
  });

  it('keeps the HRMS portal, public apply page, and BGV page out of the entry chunk', () => {
    expect(src('App.jsx')).not.toMatch(/^import (HrmsPortal|ApplyPage|BgvUploadPage) /m);
  });
});
