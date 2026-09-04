import { test as baseTest, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

const NYC_OUTPUT_DIR = path.resolve(process.cwd(), '.nyc_output');

export const test = baseTest.extend({
  page: async ({ page }, use) => {
    await use(page);

    try {
      const coverage = await page.evaluate(() => window.__coverage__);
      if (coverage) {
        if (!fs.existsSync(NYC_OUTPUT_DIR)) {
          fs.mkdirSync(NYC_OUTPUT_DIR, { recursive: true });
        }
        const uuid = crypto.randomUUID();
        const filePath = path.join(NYC_OUTPUT_DIR, `coverage-${uuid}.json`);
        fs.writeFileSync(filePath, JSON.stringify(coverage), 'utf8');
      }
    } catch (err) {
      // Gracefully handle closed pages or unmounted contexts
    }
  },
});

export { expect };
