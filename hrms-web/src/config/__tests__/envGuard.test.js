import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

// firebase.js throws at load on any missing key, before React and its error boundary exist: the deployed app is a blank page.
describe('build env guard', () => {
  it('the build refuses every key firebase.js requires at runtime', () => {
    const vite = readFileSync(resolve('vite.config.js'), 'utf8');
    const needed = [...readFileSync(resolve('src/config/firebase.js'), 'utf8').matchAll(/requiredEnv\('(VITE_\w+)'\)/g)].map((m) => m[1]);
    expect(needed.length).toBeGreaterThan(0);
    expect(needed.filter((k) => !vite.includes(`'${k}'`))).toEqual([]);
  });
});
