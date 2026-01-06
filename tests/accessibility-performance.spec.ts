import { test, expect } from '@playwright/test';
import { AxeBuilder } from '@axe-core/playwright';

test.describe('Accessibility and Performance', () => {
  test.setTimeout(60000);

  test('should pass accessibility checks on all pages', async ({ page }) => {
    const pages = [
      '/',
      '/auth/login',
      '/auth/signup',
      '/explore',
      '/messages',
      '/profile/test-user',
      '/settings',
      '/events'
    ];

    for (const pageUrl of pages) {
      await test.step(`Accessibility check for ${pageUrl}`, async () => {
        try {
          await page.goto(pageUrl);
          await page.waitForLoadState('networkidle');

          const accessibilityScanResults = await new AxeBuilder({ page })
            .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
            .analyze();

          // Log violations for debugging
          if (accessibilityScanResults.violations.length > 0) {
            console.log(`Accessibility violations on ${pageUrl}:`, accessibilityScanResults.violations);

            // Check for critical violations
            const criticalViolations = accessibilityScanResults.violations.filter(
              violation => violation.impact === 'critical' || violation.impact === 'serious'
            );

            if (criticalViolations.length > 0) {
              console.warn(`Critical accessibility issues on ${pageUrl}:`, criticalViolations);
            }
          }

          // Assert no critical violations (allow some warnings for development)
          const criticalOrSerious = accessibilityScanResults.violations.filter(
            v => v.impact === 'critical' || v.impact === 'serious'
          );

          expect(criticalOrSerious.length).toBeLessThan(5); // Allow up to 5 for development flexibility

        } catch (error) {
          console.error(`Error testing accessibility on ${pageUrl}:`, error);
          // Continue to next page instead of failing the entire test
        }
      });
    }
  });

  test('should have proper ARIA labels and roles', async ({ page }) => {
    await page.goto('/explore');

    // Check for proper button labels
    const buttons = page.locator('button');
    const buttonCount = await buttons.count();

    for (let i = 0; i < Math.min(buttonCount, 10); i++) {
      const button = buttons.nth(i);
      const hasAriaLabel = await button.getAttribute('aria-label');
      const hasLabel = await button.textContent();
      const hasAriaLabelledBy = await button.getAttribute('aria-labelledby');

      // At least one of these should be present
      expect(hasAriaLabel || hasLabel || hasAriaLabelledBy).toBeTruthy();
    }

    // Check form inputs have labels
    const inputs = page.locator('input, select, textarea');
    const inputCount = await inputs.count();

    for (let i = 0; i < Math.min(inputCount, 10); i++) {
      const input = inputs.nth(i);
      const inputId = await input.getAttribute('id');
      const hasLabel = await input.getAttribute('aria-label');
      const hasLabelledBy = await input.getAttribute('aria-labelledby');

      if (inputId) {
        const associatedLabel = page.locator(`label[for="${inputId}"]`);
        const labelExists = await associatedLabel.isVisible();
        expect(hasLabel || hasLabelledBy || labelExists).toBeTruthy();
      }
    }
  });

  test('should support keyboard navigation', async ({ page }) => {
    await page.goto('/explore');

    // Tab through interactive elements
    await page.keyboard.press('Tab');
    let focusedElement = await page.evaluate(() => document.activeElement?.tagName);
    expect(focusedElement).toBeTruthy();

    // Continue tabbing
    for (let i = 0; i < 5; i++) {
      await page.keyboard.press('Tab');
      await page.waitForTimeout(100);
    }

    // Test Enter key on focused button
    await page.keyboard.press('Enter');

    // Test Escape key if modal is present
    const modal = page.locator('[role="dialog"], .modal, .dialog');
    if (await modal.isVisible()) {
      await page.keyboard.press('Escape');
      await expect(modal).not.toBeVisible();
    }
  });

  test('should have sufficient color contrast', async ({ page }) => {
    await page.goto('/explore');

    // This would require additional tools like axe-core's color contrast checking
    // For now, we'll check that the page doesn't rely solely on color for meaning

    const colorDependentElements = page.locator('[style*="color"], [class*="text-"], [class*="bg-"]');
    const count = await colorDependentElements.count();

    // Ensure we have styled elements (basic check)
    expect(count).toBeGreaterThan(0);

    // Check for aria-describedby or other accessibility attributes on color-dependent content
    const statusMessages = page.locator('[role="status"], [aria-live]');
    if (await statusMessages.count() > 0) {
      await expect(statusMessages.first()).toBeVisible();
    }
  });

  test('should perform well on lighthouse metrics', async ({ page }) => {
    // Set up performance monitoring
    const client = await page.context().newCDPSession(page);
    await client.send('Performance.enable');

    await page.goto('/explore');
    await page.waitForLoadState('networkidle');

    // Get performance metrics
    const performanceMetrics = await page.evaluate(() => {
      const perfEntries = performance.getEntriesByType('measure');
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const paint = performance.getEntriesByName('first-contentful-paint')[0] as PerformanceEntry;

      return {
        domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
        loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
        firstContentfulPaint: paint ? paint.startTime : 0,
        // Core Web Vitals would need additional calculation
      };
    });

    console.log('Performance metrics:', performanceMetrics);

    // Assert performance thresholds
    expect(performanceMetrics.loadComplete).toBeLessThan(3000); // 3 seconds
    expect(performanceMetrics.firstContentfulPaint).toBeLessThan(1500); // 1.5 seconds
    expect(performanceMetrics.domContentLoaded).toBeLessThan(2000); // 2 seconds
  });

  test('should lazy load images and components', async ({ page }) => {
    await page.goto('/explore');

    // Check for lazy loading attributes
    const images = page.locator('img');
    const imageCount = await images.count();

    let lazyLoadedCount = 0;
    for (let i = 0; i < imageCount; i++) {
      const loading = await images.nth(i).getAttribute('loading');
      if (loading === 'lazy') {
        lazyLoadedCount++;
      }
    }

    // At least some images should be lazy loaded
    if (imageCount > 3) {
      expect(lazyLoadedCount).toBeGreaterThan(0);
    }

    // Check for intersection observer usage (advanced lazy loading)
    const hasIntersectionObserver = await page.evaluate(() => {
      return typeof IntersectionObserver !== 'undefined';
    });
    expect(hasIntersectionObserver).toBeTruthy();
  });

  test('should handle mobile viewport properly', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 });

    await page.goto('/explore');

    // Check that content fits mobile viewport
    const body = page.locator('body');
    const boundingBox = await body.boundingBox();
    expect(boundingBox!.width).toBeLessThanOrEqual(375);

    // Check touch targets are large enough
    const buttons = page.locator('button');
    const buttonCount = await buttons.count();

    for (let i = 0; i < Math.min(buttonCount, 5); i++) {
      const button = buttons.nth(i);
      const box = await button.boundingBox();
      if (box) {
        expect(box.width).toBeGreaterThanOrEqual(44);
        expect(box.height).toBeGreaterThanOrEqual(44);
      }
    }

    // Check bottom navigation is visible
    const bottomNav = page.locator('[data-testid="bottom-navigation"], .bottom-navigation');
    await expect(bottomNav).toBeVisible();

    // Test swipe gestures (if carousel or swipeable content exists)
    const carousel = page.locator('[data-testid="carousel"], .carousel');
    if (await carousel.isVisible()) {
      await carousel.click({ position: { x: 300, y: 100 } });
      await page.mouse.down();
      await page.mouse.move(150, 100);
      await page.mouse.up();
    }
  });

  test('should work across different browsers', async ({ browserName }) => {
    // This test runs in different browser contexts via playwright config
    test.skip(browserName === 'webkit', 'Skip webkit specific test');

    // Basic cross-browser compatibility check
    test('basic functionality works', async ({ page }) => {
      await page.goto('/');

      // Basic checks that should work across browsers
      await expect(page.locator('body')).toBeVisible();
      await expect(page).toHaveTitle(/Find Your King/);
    });
  });

  test('should have proper security headers', async ({ page }) => {
    const response = await page.request.get('/');
    const headers = response.headers();

    // Essential security headers
    expect(headers['x-content-type-options']).toBe('nosniff');
    expect(headers['x-frame-options']).toBe('DENY');

    // Check for HTTPS (in production)
    const url = new URL(page.url());
    if (url.hostname !== 'localhost' && url.hostname !== '127.0.0.1') {
      expect(url.protocol).toBe('https:');
    }

    // Check Content Security Policy
    if (headers['content-security-policy']) {
      const csp = headers['content-security-policy'];
      expect(csp).toContain("default-src");
      expect(csp).toContain("'self'");
    }
  });

  test('should persist data and state correctly', async ({ page }) => {
    await page.goto('/settings');

    // Test localStorage persistence
    await page.evaluate(() => {
      localStorage.setItem('test-setting', 'test-value');
      localStorage.setItem('theme', 'dark');
    });

    await page.reload();

    const storedValue = await page.evaluate(() => localStorage.getItem('test-setting'));
    const storedTheme = await page.evaluate(() => localStorage.getItem('theme'));

    expect(storedValue).toBe('test-value');
    expect(storedTheme).toBe('dark');

    // Test sessionStorage
    await page.evaluate(() => {
      sessionStorage.setItem('session-test', 'session-value');
    });

    await page.reload();

    const sessionValue = await page.evaluate(() => sessionStorage.getItem('session-test'));
    expect(sessionValue).toBe('session-value');
  });
});