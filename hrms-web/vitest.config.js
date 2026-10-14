// The client runs in IST. Date logic (cycle windows, toISOString day-shifts) behaves differently in UTC, so pin it:
// a UTC CI box must not hide a bug that only shows for the client.
process.env.TZ = 'Asia/Kolkata';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    globals: true,
    // Unit/component tests only. Playwright owns e2e/ and tests/.
    include: ['src/**/__tests__/**/*.{test,spec}.{js,jsx}'],
    exclude: ['node_modules', 'dist', 'e2e', 'tests'],
  },
});
