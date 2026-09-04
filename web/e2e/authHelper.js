import fs from 'fs';
import path from 'path';
import { expect } from '@playwright/test';

const AUTH_DIR = path.resolve('e2e/.auth');

if (!fs.existsSync(AUTH_DIR)) {
  fs.mkdirSync(AUTH_DIR, { recursive: true });
}

export async function loginAndSaveState(page, role, email, password, targetDashboardLocator) {
  const statePath = path.join(AUTH_DIR, `${role}.json`);

  // Try to load existing state if valid
  if (fs.existsSync(statePath)) {
    try {
      const state = JSON.parse(fs.readFileSync(statePath, 'utf8'));
      
      // Load cookies
      await page.context().addCookies(state.cookies);
      
      // Load localStorage via page.addInitScript or direct evaluation
      await page.goto('/');
      await page.evaluate((storage) => {
        for (const [key, value] of Object.entries(storage)) {
          window.localStorage.setItem(key, value);
        }
      }, state.localStorage);
      
      await page.goto('/');
      
      // Check if we are successfully authenticated
      const dashboard = page.locator(targetDashboardLocator).first();
      await dashboard.waitFor({ state: 'visible', timeout: 8000 }).catch(() => {});
      if (await dashboard.isVisible()) {
        console.log(`Successfully authenticated ${role} using cached storage state.`);
        return;
      }
    } catch (err) {
      console.warn(`Failed to restore auth state for ${role}:`, err.message);
    }
  }

  // Fallback: Perform interactive form login
  console.log(`No valid cached state found for ${role}. Performing interactive login...`);
  await page.goto('/');
  
  // Clear any partial session
  await page.context().clearCookies();
  await page.evaluate(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  }).catch(() => {});
  await page.goto('/', { waitUntil: 'domcontentloaded' });

  const emailInput = page.locator('input[type="email"]');
  await emailInput.waitFor({ state: 'visible', timeout: 15000 });
  await emailInput.fill(email);
  await page.locator('input[type="password"]').fill(password);

  const submitBtn = page.locator('button[type="submit"]');
  await expect(submitBtn).toBeEnabled({ timeout: 10000 });
  await submitBtn.click();

  // Wait for dashboard container to confirm login
  const dashboard = page.locator(targetDashboardLocator).first();
  await expect(dashboard).toBeVisible({ timeout: 35000 });

  // Save the new storage state
  try {
    const cookies = await page.context().cookies();
    const localStorage = await page.evaluate(() => {
      const items = {};
      for (let i = 0; i < window.localStorage.length; i++) {
        const key = window.localStorage.key(i);
        items[key] = window.localStorage.getItem(key);
      }
      return items;
    });

    fs.writeFileSync(statePath, JSON.stringify({ cookies, localStorage }, null, 2), 'utf8');
    console.log(`Saved auth state for ${role} to ${statePath}`);
  } catch (err) {
    console.error(`Failed to save auth state for ${role}:`, err.message);
  }
}
