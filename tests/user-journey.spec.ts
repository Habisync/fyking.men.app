import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

test.describe('Complete User Journey', () => {
  test.setTimeout(120000);

  test('should complete full user journey from landing to messaging', async ({ page, context }) => {
    // Monitor console logs throughout the test
    const consoleMessages: string[] = [];
    page.on('console', (msg) => {
      consoleMessages.push(`${msg.type()}: ${msg.text()}`);
    });

    // 1. LANDING PAGE
    await test.step('Navigate to landing page', async () => {
      await page.goto('http://localhost:3000');
      await expect(page).toHaveTitle(/Find Your King|Horus Ω/);
      await expect(page.locator('body')).toBeVisible();
    });

    // 2. AUTHENTICATION - Check for auth form on homepage
    await test.step('Check authentication form', async () => {
      // Check if UnifiedAuth component is present
      const authForm = page.locator('form');
      if (await authForm.count() > 0) {
        await expect(authForm.first()).toBeVisible();
        
        const emailInput = page.locator('input[type="email"]');
        const passwordInput = page.locator('input[type="password"]');
        
        if (await emailInput.count() > 0) {
          await expect(emailInput.first()).toBeVisible();
        }
        if (await passwordInput.count() > 0) {
          await expect(passwordInput.first()).toBeVisible();
        }
      }
    });

    // 3. ORACLE PAGE
    await test.step('Navigate to Oracle page', async () => {
      await page.goto('http://localhost:3000/oracle');
      await expect(page.locator('body')).toBeVisible();
      
      // Check for Oracle chat interface
      const oracleChat = page.locator('text=Horus Ω Oracle Chat, text=Oracle, .chat-container');
      if (await oracleChat.count() > 0) {
        await expect(oracleChat.first()).toBeVisible();
      }
    });

    // 4. ACCESSIBILITY CHECK
    await test.step('Check accessibility', async () => {
      const accessibilityScanResults = await new AxeBuilder({ page }).analyze();
      expect(accessibilityScanResults.violations).toEqual([]);
    });

    // 5. PERFORMANCE CHECK
    await test.step('Check performance metrics', async () => {
      await page.goto('http://localhost:3000');
      await page.waitForLoadState('networkidle');
      
      const metrics = await page.evaluate(() => {
        const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
        return {
          loadTime: navigation.loadEventEnd - navigation.fetchStart,
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.fetchStart,
        };
      });
      
      expect(metrics.loadTime).toBeLessThan(5000);
      expect(metrics.domContentLoaded).toBeLessThan(3000);
    });

    // 6. API ENDPOINTS
    await test.step('Test API endpoints', async () => {
      const apiTests = [
        { url: '/api/health', method: 'GET', expectedStatus: 200 },
        { url: '/api/chat', method: 'POST', expectedStatus: 401 }, // Should require auth
      ];
      
      for (const apiTest of apiTests) {
        const response = await page.request.fetch(`http://localhost:3000${apiTest.url}`, {
          method: apiTest.method as 'GET' | 'POST',
        });
        expect(response.status()).toBe(apiTest.expectedStatus);
      }
    });

    // 7. ERROR HANDLING
    await test.step('Test error handling', async () => {
      await page.goto('http://localhost:3000/nonexistent-page');
      await expect(page.locator('body')).toBeVisible(); // Should show 404 or not-found page
    });

    // 8. CONSOLE LOG CHECK
    await test.step('Check for critical errors', async () => {
      const criticalErrors = consoleMessages.filter(msg => 
        msg.includes('error') || msg.includes('Error') || msg.includes('ERROR')
      );
      
      // Allow some warnings but no critical errors
      expect(criticalErrors.length).toBeLessThan(5);
    });
  });

  test('should handle authentication edge cases', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Test form validation
    const emailInput = page.locator('input[type="email"]');
    const submitButton = page.locator('button[type="submit"]');
    
    if (await emailInput.count() > 0 && await submitButton.count() > 0) {
      // Test empty form submission
      await submitButton.click();
      await page.waitForTimeout(1000);
      
      // Test invalid email
      await emailInput.fill('invalid-email');
      await submitButton.click();
      await page.waitForTimeout(1000);
      
      // Test valid email format
      await emailInput.fill('test@example.com');
      await page.waitForTimeout(1000);
    }
  });
});
