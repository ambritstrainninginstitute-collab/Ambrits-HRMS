const { chromium } = require('playwright');

async function runTest() {
  console.log('1. Launching Playwright Chromium...');
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  page.on('console', msg => {
    if (msg.type() === 'error' || msg.text().includes('records') || msg.text().includes('Hannan')) {
      console.log('BROWSER LOG:', msg.type(), msg.text());
    }
  });

  console.log('2. Navigating to https://ambrits-attendance.web.app...');
  await page.goto('https://ambrits-attendance.web.app', { waitUntil: 'networkidle' });

  // Check login
  const emailInput = page.locator('input[type="email"]');
  if (await emailInput.isVisible()) {
    console.log('3. Logging in as Admin (ambritstrainninginstitute@gmail.com)...');
    await emailInput.fill('ambritstrainninginstitute@gmail.com');
    await page.locator('input[type="password"]').fill('REDACTED****');
    await page.locator('button[type="submit"]').click();
    await page.waitForTimeout(4000);
  }

  console.log('4. Navigating to /employees...');
  await page.goto('https://ambrits-attendance.web.app/employees', { waitUntil: 'networkidle' });
  await page.waitForTimeout(2000);

  console.log('5. Clicking AL HANNAN...');
  const hannanBtn = page.locator('text=AL HANNAN').first();
  if (await hannanBtn.isVisible()) {
    await hannanBtn.click();
    await page.waitForTimeout(4000);
  } else {
    console.log('   AL HANNAN card not found on /employees page!');
  }

  console.log('6. Inspecting rendered cards on screen...');
  const cards = await page.locator('.card, div[style*="marginBottom: 10"]').allInnerTexts();
  console.log(`   TOTAL RENDERED CARDS IN DOM: ${cards.length}`);
  cards.slice(0, 15).forEach((txt, idx) => {
    console.log(`Card ${idx + 1}: ${txt.replace(/\n+/g, ' | ')}`);
  });

  await page.screenshot({ path: 'hannan_screen.png', fullPage: true });
  console.log('7. Screenshot saved to hannan_screen.png');

  await browser.close();
}

runTest().catch(console.error);
