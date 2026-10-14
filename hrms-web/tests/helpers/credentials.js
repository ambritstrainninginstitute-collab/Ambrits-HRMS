// Test credentials — read from the environment, never hardcoded.
//
// Defaults point at the local Firebase Auth emulator, where these accounts are
// created fresh by scripts/seed_emulator.cjs on every run. They are fake by
// design: the emulator has no connection to the client's real Firebase project.
//
// To run against a real deployment (rare, and never in CI), set these in
// web/.env.test.local — a gitignored file — and pass PW_TARGET=prod.

const env = (key, fallback) => process.env[key] || fallback;

export const ADMIN_EMAIL = env('TEST_ADMIN_EMAIL', 'admin@ambrits.test');
export const ADMIN_PASSWORD = env('TEST_ADMIN_PASSWORD', 'TestAdmin123!');
export const EMPLOYEE_EMAIL = env('TEST_EMPLOYEE_EMAIL', 'habiba@ambrits.test');
export const EMPLOYEE_PASSWORD = env('TEST_EMPLOYEE_PASSWORD', 'TestEmp123!');

// Production is opt-in only. Anything else runs against the local dev server,
// which is backed by the emulator when VITE_USE_EMULATOR=true.
export const BASE_URL =
  process.env.PW_TARGET === 'prod'
    ? 'https://ambrits-attendance.web.app'
    : env('TEST_BASE_URL', 'http://localhost:3000');
