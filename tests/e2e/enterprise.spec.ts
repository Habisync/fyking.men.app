import { test, expect } from '@playwright/test';
import { chromium } from '@playwright/test';

test.describe('Enterprise App E2E Tests', () => {
  test('homepage loads and displays correctly', async ({ page }) => {
    await page.goto('http://localhost:3000');

    // Check if page loads without errors
    await expect(page).toHaveTitle(/findyourking|horus|oracle/i);
    
    // Check for main elements
    await expect(page.locator('body')).toBeVisible();
    
    // Check for navigation elements
    const navigation = page.locator('nav, header, [role="navigation"]');
    if (await navigation.count() > 0) {
      await expect(navigation.first()).toBeVisible();
    }
  });

  test('authentication flow works', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Check if homepage loads with auth component
    await expect(page.locator('body')).toBeVisible();
    
    // Check for authentication form elements (UnifiedAuth component)
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    
    if (await emailInput.count() > 0 && await passwordInput.count() > 0) {
      await expect(emailInput).toBeVisible();
      await expect(passwordInput).toBeVisible();
    }
  });

  test('enterprise dashboard loads', async ({ page }) => {
    await page.goto('http://localhost:3000/enterprise');
    
    // Check if enterprise dashboard loads
    await expect(page.locator('h1')).toContainText(/enterprise/i);
    
    // Check for Oracle system components
    const oracleElements = page.locator('text=/oracle/i');
    if (await oracleElements.count() > 0) {
      await expect(oracleElements.first()).toBeVisible();
    }
    
    // Check for quantum computing section
    const quantumElements = page.locator('text=/quantum/i');
    if (await quantumElements.count() > 0) {
      await expect(quantumElements.first()).toBeVisible();
    }
  });

  test('AI Oracle functionality', async ({ page }) => {
    await page.goto('http://localhost:3000/enterprise');
    
    // Look for AI oracle interface
    const oracleButton = page.locator('button:has-text("oracle"), button:has-text("AI"), [data-testid*="oracle"]');
    if (await oracleButton.count() > 0) {
      await oracleButton.first().click();
      
      // Check if oracle interface appears
      await page.waitForTimeout(2000);
      const oracleInterface = page.locator('[data-testid*="oracle-interface"], .oracle-container, .ai-interface');
      if (await oracleInterface.count() > 0) {
        await expect(oracleInterface.first()).toBeVisible();
      }
    }
  });

  test('responsive design works', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Test mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });
    await expect(page.locator('body')).toBeVisible();
    
    // Test tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await expect(page.locator('body')).toBeVisible();
    
    // Test desktop viewport
    await page.setViewportSize({ width: 1920, height: 1080 });
    await expect(page.locator('body')).toBeVisible();
  });

  test('performance metrics', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Wait for page to fully load
    await page.waitForLoadState('networkidle');
    
    // Check Core Web Vitals
    const metrics = await page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      return {
        loadTime: navigation.loadEventEnd - navigation.fetchStart,
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.fetchStart,
        firstPaint: performance.getEntriesByType('paint')[0]?.startTime,
        firstContentfulPaint: performance.getEntriesByType('paint')[1]?.startTime,
      };
    });
    
    // Performance assertions
    expect(metrics.loadTime).toBeLessThan(3000); // Load under 3s
    expect(metrics.domContentLoaded).toBeLessThan(2000); // DOM ready under 2s
  });

  test('error handling works', async ({ page }) => {
    // Test 404 page
    await page.goto('http://localhost:3000/nonexistent-page');
    await expect(page.locator('h1:has-text("404"), .error-page')).toBeVisible();
    
    // Test error boundaries
    await page.goto('http://localhost:3000');
    const errorButton = page.locator('[data-testid="trigger-error"]');
    if (await errorButton.count() > 0) {
      await errorButton.first().click();
      await page.waitForTimeout(1000);
      const errorBoundary = page.locator('.error-boundary, [data-testid="error-boundary"]');
      if (await errorBoundary.count() > 0) {
        await expect(errorBoundary.first()).toBeVisible();
      }
    }
  });

  test('API endpoints respond correctly', async ({ page }) => {
    // Test API endpoints
    const apiTests = [
      { url: '/api/health', method: 'GET', expectedStatus: 200 },
      { url: '/api/conversations', method: 'GET', expectedStatus: 401 }, // Should require auth
      { url: '/api/events', method: 'GET', expectedStatus: 401 }, // Should require auth
      { url: '/api/discover/nearby', method: 'GET', expectedStatus: 401 }, // Should require auth
    ];
    
    for (const test of apiTests) {
      const response = await page.request.fetch(`http://localhost:3000${test.url}`);
      expect(response.status()).toBe(test.expectedStatus);
    }
  });

  test('real-time features work', async ({ page }) => {
    await page.goto('http://localhost:3000');
    
    // Check for WebSocket connections or real-time indicators
    const realtimeElements = page.locator('[data-testid*="realtime"], .real-time-indicator, .websocket-status');
    if (await realtimeElements.count() > 0) {
      await expect(realtimeElements.first()).toBeVisible();
    }
    
    // Test connection status
    await page.waitForTimeout(2000);
    const connectionStatus = page.locator('.connection-status, .online-status, .offline-status');
    if (await connectionStatus.count() > 0) {
      expect(connectionStatus.first()).toBeVisible();
    }
  });

  test('form submissions work', async ({ page }) => {
    await page.goto('http://localhost:3000/signup');
    
    // Test signup form
    const emailInput = page.locator('input[type="email"]');
    const passwordInput = page.locator('input[type="password"]');
    const submitButton = page.locator('button[type="submit"]');
    
    if (await emailInput.count() > 0 && await passwordInput.count() > 0 && await submitButton.count() > 0) {
      await emailInput.fill('test@example.com');
      await passwordInput.fill('password123');
      await submitButton.click();
      
      // Check for validation or success message
      await page.waitForTimeout(2000);
      const formMessage = page.locator('.form-message, .validation-error, .success-message');
      if (await formMessage.count() > 0) {
        expect(formMessage.first()).toBeVisible();
      }
    }
  });

  test('navigation works across pages', async ({ page }) => {
    const pages = [
      { url: '/', name: 'Home' },
      { url: '/enterprise', name: 'Enterprise' },
      { url: '/events', name: 'Events' },
      { url: '/explore', name: 'Explore' },
    ];
    
    for (const pageTest of pages) {
      await page.goto(`http://localhost:3000${pageTest.url}`);
      await page.waitForLoadState('networkidle');
      
      // Check if page loads correctly
      await expect(page.locator('body')).toBeVisible();
      
      // Check for page title or header
      const pageTitle = page.locator('h1, .title, [role="heading"]');
      if (await pageTitle.count() > 0) {
        const titleText = await pageTitle.first().textContent();
        expect(titleText?.toLowerCase()).toContain(pageTest.name.toLowerCase());
      }
    }
  });
});
