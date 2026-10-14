// Real-data screens must show "—" / "Not on file" for unknowns, never an
// invented value. Each literal below once shipped on a real payslip or record.
// Mock/demo files are exempt — they are fake by design.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync, statSync } from 'fs';
import { join, relative } from 'path';

const ROOT = join(__dirname, '..', '..'); // web/src/modules/hrms
const EXEMPT = /mockData|MockAdapter|__tests__|HrmsEngine/;

const INVENTED = [
  [/'HDFC Bank/, 'fake bank on payslip'],
  [/93919 93919/, 'fake phone for new hire'],
  [/performanceScore\s*\|\|\s*\d+/, 'invented performance score'],
  [/matchCount > 0 \?[^:]+:\s*\d+/, 'invented days present'],
  [/daysPresent\s*\?\?\s*\d+|workingDays\s*\|\|\s*\d+/, 'invented day count in UI'],
  [/AMB-\$\{String\(idx/, 'employee id invented from list position'],
  [/(\|\||\?\?)\s*'ABCDE1234F'/, 'fake PAN as a fallback value'],
];

const files = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? files(p) : /\.(jsx?|tsx?)$/.test(f) ? [p] : [];
});

describe('no invented values in real-data code', () => {
  const src = files(ROOT).filter((p) => !EXEMPT.test(p));
  for (const [re, what] of INVENTED) {
    it(`never: ${what}`, () => {
      const hits = src.filter((p) => re.test(readFileSync(p, 'utf8'))).map((p) => relative(ROOT, p));
      expect(hits).toEqual([]);
    });
  }
});
