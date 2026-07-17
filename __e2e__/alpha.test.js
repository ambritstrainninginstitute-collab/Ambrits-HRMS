describe('Alpha End-to-End Test', () => {
    it('should launch app, login and see dashboard', async () => {
        // Wait for app to load
        await driver.pause(5000);

        // Find Email input by placeholder or class
        // In React Native Android, placeholder is often mapped to 'text' attribute initially if empty
        const emailInput = await $('android=new UiSelector().text("you@example.com")');
        await emailInput.waitForExist({ timeout: 10000 });
        await emailInput.setValue('admin@example.com');

        // Find Password input by placeholder
        const passwordInput = await $('android=new UiSelector().text("••••••••")');
        await passwordInput.setValue('adminpassword'); // User must configure actual credentials

        // Find Sign In button (it has text "Sign In")
        const signInBtn = await $('android=new UiSelector().text("Sign In")');
        await signInBtn.click();

        // Wait for Dashboard to appear by looking for a known element (e.g. text "Dashboard" or "Home")
        await driver.pause(5000);
        
        // Assert we moved away from Login
        const isEmailStillThere = await emailInput.isExisting();
        expect(isEmailStillThere).toBe(false);
    });
});
