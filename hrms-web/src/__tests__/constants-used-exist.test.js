// [regression] Every WORK_STATUS.X / ATTENDANCE_STATUS.X / COLLECTIONS.X the code reads must exist. A misspelt member is
// `undefined` at runtime and Firestore rejects the write ("Unsupported field value: undefined"): the admin "Adjust Attendance
// Time" tool used WORK_STATUS.CHECKED_OUT and could never save.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import * as constants from '../config/constants';

const SRC = path.resolve(__dirname, '..');
const files = [];
(function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== '__tests__' && e.name !== 'node_modules') walk(p); }
    else if (/\.(js|jsx)$/.test(e.name)) files.push(p);
  }
})(SRC);

describe('constants used in the source exist', () => {
  for (const name of ['WORK_STATUS', 'ATTENDANCE_STATUS', 'COLLECTIONS']) {
    it(name, () => {
      const obj = constants[name];
      expect(obj, `${name} should be exported from config/constants`).toBeTruthy();
      const missing = [];
      for (const f of files) {
        const text = fs.readFileSync(f, 'utf8');
        for (const m of text.matchAll(new RegExp(`\\b${name}\\.([A-Z_][A-Z0-9_]*)\\b`, 'g'))) {
          if (!(m[1] in obj)) missing.push(`${path.relative(SRC, f)}: ${name}.${m[1]}`);
        }
      }
      expect([...new Set(missing)]).toEqual([]);
    });
  }
});
