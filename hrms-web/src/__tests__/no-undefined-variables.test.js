// @vitest-environment node
// [white-box][regression] A variable that is used but never defined throws ReferenceError at RUN time, only when that
// line executes. A refactor once left `cStart` behind in the payroll builder: the build was green, 279 unit tests
// were green, and the whole payroll sheet came back empty. This lints every source file for exactly that, so it
// fails at test time instead.
import { describe, it, expect } from 'vitest';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const webDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// Known and deliberate. Remove an entry when the code is fixed, never add one to get a build through.
const ALLOWED = [
  // AttendanceService.convertAbsentToLeave: httpsCallable/functions are never imported. The call sits in a
  // try/catch whose fallback (a direct Firestore write) is the path that actually runs today.
  { file: 'src/services/AttendanceService.js', names: ['httpsCallable', 'functions'] },
];

let ESLint = null;
try { ({ ESLint } = await import('eslint')); } catch { /* eslint lives in the repo root; skip if this package is built on its own */ }

describe('no undefined variables in the source', () => {
  it.skipIf(!ESLint)('every identifier used is defined', async () => {
    const eslint = new ESLint({
      cwd: webDir,
      useEslintrc: false,
      allowInlineConfig: false, // inline "eslint-disable react-hooks/..." comments reference a plugin we do not load
      overrideConfig: {
        root: true,
        env: { browser: true, es2022: true, node: true },
        parserOptions: { ecmaVersion: 2022, sourceType: 'module', ecmaFeatures: { jsx: true } },
        rules: { 'no-undef': 'error' },
      },
    });
    const results = await eslint.lintFiles(['src/**/*.{js,jsx}']);
    const found = [];
    for (const r of results) {
      const rel = path.relative(webDir, r.filePath).split(path.sep).join('/');
      if (/__tests__|\.test\.|\/test\//.test(rel)) continue;
      for (const m of r.messages) {
        if (m.ruleId !== 'no-undef') { if (m.fatal) found.push(`${rel}: PARSE ERROR ${m.message}`); continue; }
        const name = (m.message.match(/'(.+?)'/) || [])[1];
        if (ALLOWED.some((a) => a.file === rel && a.names.includes(name))) continue;
        found.push(`${rel}:${m.line}  ${m.message}`);
      }
    }
    expect(found, `undefined variables:\n${found.join('\n')}`).toEqual([]);
  }, 180000);
});
