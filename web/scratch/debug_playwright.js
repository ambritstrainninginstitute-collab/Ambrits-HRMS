import { chromium } from '@playwright/test';
import fs from 'fs';
import path from 'path';

async function run() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  // Listen to console logs
  page.on('console', msg => {
    console.log(`[BROWSER CONSOLE ${msg.type().toUpperCase()}]:`, msg.text());
  });

  // Listen to page errors
  page.on('pageerror', err => {
    console.error('[BROWSER CRASH]:', err.message, err.stack);
  });

  try {
    console.log('Navigating to live app...');
    await page.goto('http://localhost:3000');
    
    const emailInput = page.locator('input[type="email"]');
    await emailInput.waitFor({ state: 'visible', timeout: 15000 });
    
    console.log('Filling employee credentials...');
    await emailInput.fill('alhannan_test@ambrits.com');
    await page.locator('input[type="password"]').fill('REDACTED****');
    
    console.log('Clicking login button...');
    await page.click('button[type="submit"]');
    
    console.log('Waiting for employee dashboard...');
    const dashboard = page.locator('.mobile-app-header, .emp-status-badge').first();
    await dashboard.waitFor({ state: 'visible', timeout: 15000 });
    
    console.log('Navigating to Leave screen...');
    await page.click('.bottom-nav-item:has-text("Leave")');
    
    console.log('Waiting for Leave screen...');
    await page.locator('.emp-leave-screen').waitFor({ state: 'visible', timeout: 10000 });
    
    console.log('Clicking + New Leave Request button...');
    await page.click('button:has-text("+ New Leave Request")');
    
    console.log('Filling out leave form...');
    const leaveTypeSelect = page.locator('select.leave-input').first();
    await leaveTypeSelect.selectOption('sick');
    
    const dateInputs = page.locator('.leave-form input[type="date"]');
    await dateInputs.nth(0).fill('2026-08-10');
    await dateInputs.nth(1).fill('2026-08-11');
    
    // Toggling Half Day
    console.log('Toggling Half Day...');
    const halfDayWrapper = page.locator('.half-day-group .atm-toggle-wrapper');
    await halfDayWrapper.click({ force: true });
    
    // Read date values to verify they are set
    const startDateVal = await dateInputs.nth(0).inputValue();
    const endDateVal = await dateInputs.nth(1).inputValue();
    console.log(`Dates set: Start=${startDateVal}, End=${endDateVal}`);

    const reasonTextarea = page.locator('textarea.leave-textarea');
    await reasonTextarea.fill('Automated E2E Playwright test leave request');
    const reasonVal = await reasonTextarea.inputValue();
    console.log(`Reason set: ${reasonVal}`);

    const totalDaysText = await page.locator('.total-days-group').innerText();
    console.log(`Days text: ${totalDaysText}`);
    
    console.log('Clicking Submit Request...');
    const submitBtn = page.locator('.leave-form button:has-text("Submit Request")');
    await submitBtn.click();
    
    console.log('Waiting 5 seconds for submit action to process...');
    await page.waitForTimeout(5000);
    
    const modalOverlay = page.locator('.emp-leave-modal-overlay');
    const isModalVisible = await modalOverlay.isVisible();
    console.log('Is leave request modal visible?', isModalVisible);
    
  } catch (err) {
    console.error('Error during run:', err);
  } finally {
    await browser.close();
  }
}

run();
