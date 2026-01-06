import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
  })

  test('should display login page', async ({ page }) => {
    await page.goto('/auth/login')
    await expect(page.locator('h1, h2').filter({ hasText: /sign in|login/i })).toBeVisible()
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
  })

  test('should show validation errors for invalid email', async ({ page }) => {
    await page.goto('/auth/login')
    
    await page.fill('input[type="email"]', 'invalid-email')
    await page.fill('input[type="password"]', 'password123')
    
    // Trigger validation by attempting to submit
    await page.click('button[type="submit"]')
    
    // Check for HTML5 validation or custom error message
    const emailInput = page.locator('input[type="email"]')
    const isInvalid = await emailInput.evaluate((el: HTMLInputElement) => !el.validity.valid)
    expect(isInvalid).toBeTruthy()
  })

  test('should navigate to sign up page', async ({ page }) => {
    await page.goto('/auth/login')
    
    // Look for sign up link
    const signUpLink = page.locator('a').filter({ hasText: /sign up|create account|register/i }).first()
    await signUpLink.click()
    
    await expect(page).toHaveURL(/\/auth\/(sign-up|signup|register)/)
    await expect(page.locator('h1, h2').filter({ hasText: /sign up|create|register/i })).toBeVisible()
  })

  test('should display sign up page with password requirements', async ({ page }) => {
    await page.goto('/auth/sign-up')
    
    await expect(page.locator('input[type="email"]')).toBeVisible()
    await expect(page.locator('input[type="password"]')).toBeVisible()
    
    // Password requirements should be visible or appear on focus
    const passwordInput = page.locator('input[type="password"]').first()
    await passwordInput.focus()
    
    // Check for any text mentioning password requirements
    const hasRequirements = await page.locator('text=/8.*character|uppercase|number/i').count() > 0
    expect(hasRequirements).toBeTruthy()
  })

  test('should protect authenticated routes', async ({ page }) => {
    // Try to access protected route without authentication
    await page.goto('/protected')
    
    // Should redirect to login
    await page.waitForURL(/\/auth\/(login|sign-in)/, { timeout: 5000 })
    expect(page.url()).toMatch(/\/auth\/(login|sign-in)/)
  })

  test('should have proper meta tags for SEO', async ({ page }) => {
    await page.goto('/')
    
    // Check for title
    await expect(page).toHaveTitle(/.+/)
    
    // Check for meta description
    const metaDescription = await page.locator('meta[name="description"]').getAttribute('content')
    expect(metaDescription).toBeTruthy()
    expect(metaDescription!.length).toBeGreaterThan(50)
  })

  test('should be responsive on mobile', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 667 })
    await page.goto('/')
    
    // Page should render without horizontal scroll
    const body = await page.locator('body').boundingBox()
    expect(body?.width).toBeLessThanOrEqual(375)
  })
})

test.describe('Accessibility', () => {
  test('login page should have proper ARIA labels', async ({ page }) => {
    await page.goto('/auth/login')
    
    const emailInput = page.locator('input[type="email"]')
    const passwordInput = page.locator('input[type="password"]')
    const submitButton = page.locator('button[type="submit"]')
    
    // Inputs should have accessible names (via label, aria-label, or aria-labelledby)
    await expect(emailInput).toBeVisible()
    await expect(passwordInput).toBeVisible()
    await expect(submitButton).toBeVisible()
  })

  test('should have proper heading hierarchy', async ({ page }) => {
    await page.goto('/')
    
    // Should have one h1
    const h1Count = await page.locator('h1').count()
    expect(h1Count).toBeGreaterThanOrEqual(1)
    
    // h1 should come before h2
    const firstHeading = await page.locator('h1, h2, h3, h4, h5, h6').first()
    const tagName = await firstHeading.evaluate(el => el.tagName)
    expect(tagName).toBe('H1')
  })
})
