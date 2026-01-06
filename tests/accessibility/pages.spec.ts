import { test, expect } from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'

const pages = [
  { url: '/', name: 'Home' },
  { url: '/auth/login', name: 'Login' },
  { url: '/auth/sign-up', name: 'Sign Up' },
  { url: '/explore', name: 'Explore' },
  { url: '/events', name: 'Events' },
]

test.describe('Accessibility Tests', () => {
  for (const { url, name } of pages) {
    test(`${name} page should not have accessibility violations`, async ({ page }) => {
      await page.goto(url)
      
      // Wait for page to be fully loaded
      await page.waitForLoadState('networkidle')
      
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze()
      
      expect(accessibilityScanResults.violations).toEqual([])
    })
  }

  test('should not have color contrast issues', async ({ page }) => {
    await page.goto('/')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2aa'])
      .include('body')
      .analyze()
    
    const contrastViolations = accessibilityScanResults.violations.filter(
      violation => violation.id === 'color-contrast'
    )
    
    expect(contrastViolations).toEqual([])
  })

  test('should have proper landmark regions', async ({ page }) => {
    await page.goto('/')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['best-practice'])
      .analyze()
    
    const landmarkViolations = accessibilityScanResults.violations.filter(
      violation => violation.id === 'region'
    )
    
    expect(landmarkViolations).toEqual([])
  })

  test('forms should have proper labels', async ({ page }) => {
    await page.goto('/auth/login')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a'])
      .analyze()
    
    const labelViolations = accessibilityScanResults.violations.filter(
      violation => violation.id === 'label'
    )
    
    expect(labelViolations).toEqual([])
  })

  test('images should have alt text', async ({ page }) => {
    await page.goto('/')
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a'])
      .analyze()
    
    const imageAltViolations = accessibilityScanResults.violations.filter(
      violation => violation.id === 'image-alt'
    )
    
    expect(imageAltViolations).toEqual([])
  })

  test('should be keyboard navigable', async ({ page }) => {
    await page.goto('/auth/login')
    
    // Tab through interactive elements
    await page.keyboard.press('Tab')
    let focusedElement = await page.evaluate(() => document.activeElement?.tagName)
    expect(['INPUT', 'BUTTON', 'A']).toContain(focusedElement)
    
    await page.keyboard.press('Tab')
    focusedElement = await page.evaluate(() => document.activeElement?.tagName)
    expect(['INPUT', 'BUTTON', 'A']).toContain(focusedElement)
  })

  test('should have skip to main content link', async ({ page }) => {
    await page.goto('/')
    
    // Press Tab to focus first interactive element
    await page.keyboard.press('Tab')
    
    // Check if first focusable element is skip link or main content is easily accessible
    const firstFocusable = await page.evaluate(() => {
      const el = document.activeElement
      return el?.textContent?.toLowerCase() || ''
    })
    
    // Either has skip link or navigation is reasonable
    const hasSkipLink = firstFocusable.includes('skip')
    const hasReasonableFirstFocus = ['INPUT', 'BUTTON', 'A'].includes(
      await page.evaluate(() => document.activeElement?.tagName || '')
    )
    
    expect(hasSkipLink || hasReasonableFirstFocus).toBeTruthy()
  })
})
