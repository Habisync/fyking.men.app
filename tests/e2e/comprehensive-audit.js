const puppeteer = require('puppeteer');
const fs = require('fs');
const path = require('path');

class ComprehensiveAuditor {
  constructor() {
    this.results = {
      summary: {},
      pages: {},
      errors: [],
      warnings: [],
      critical: [],
      screenshots: []
    };
    this.baseUrl = 'http://localhost:3001';
  }

  async initialize() {
    console.log('🚀  Ω AUDITOR - INITIATING COMPREHENSIVE ANALYSIS');
    this.browser = await puppeteer.launch({
      headless: 'new',
      args: [
        '--no-sandbox',
        '--disable-setuid-sandbox',
        '--disable-dev-shm-usage',
        '--disable-accelerated-2d-canvas',
        '--no-first-run',
        '--no-zygote',
        '--disable-gpu',
        '--disable-web-security',
        '--disable-features=VizDisplayCompositor'
      ]
    });
  }

  async auditPage(url, pageName) {
    console.log(`🔍 AUDITING: ${pageName} (${url})`);

    const page = await this.browser.newPage();
    const pageResults = {
      url,
      name: pageName,
      loadTime: 0,
      errors: [],
      warnings: [],
      console: [],
      accessibility: {},
      performance: {},
      security: {},
      seo: {},
      functional: {}
    };

    try {
      // Setup error monitoring
      page.on('pageerror', error => {
        pageResults.errors.push({
          type: 'javascript',
          message: error.message,
          stack: error.stack,
          timestamp: Date.now()
        });
      });

      page.on('console', msg => {
        pageResults.console.push({
          type: msg.type(),
          text: msg.text(),
          timestamp: Date.now()
        });

        if (msg.type() === 'error') {
          pageResults.errors.push({
            type: 'console',
            message: msg.text(),
            timestamp: Date.now()
          });
        }
      });

      // Setup request monitoring
      page.on('requestfailed', request => {
        pageResults.errors.push({
          type: 'network',
          url: request.url(),
          status: request.failure()?.errorText,
          timestamp: Date.now()
        });
      });

      // Start performance monitoring
      const startTime = Date.now();

      // Navigate to page
      const response = await page.goto(url, {
        waitUntil: 'networkidle0',
        timeout: 30000
      });

      pageResults.loadTime = Date.now() - startTime;

      // Check response status
      if (!response.ok()) {
        pageResults.errors.push({
          type: 'http',
          status: response.status(),
          url: response.url(),
          timestamp: Date.now()
        });
      }

      // Take screenshot
      const screenshotPath = path.join(__dirname, `../../audits/screenshots/${pageName}.png`);
      await page.screenshot({ path: screenshotPath, fullPage: true });
      pageResults.screenshot = screenshotPath;

      // Performance metrics
      const performanceMetrics = await page.evaluate(() => {
        const perfData = performance.getEntriesByType('navigation')[0];
        return {
          domContentLoaded: perfData.domContentLoadedEventEnd - perfData.domContentLoadedEventStart,
          loadComplete: perfData.loadEventEnd - perfData.loadEventStart,
          firstPaint: performance.getEntriesByName('first-paint')[0]?.startTime || 0,
          firstContentfulPaint: performance.getEntriesByName('first-contentful-paint')[0]?.startTime || 0,
          largestContentfulPaint: performance.getEntriesByName('largest-contentful-paint')[0]?.startTime || 0
        };
      });

      pageResults.performance = {
        ...performanceMetrics,
        totalLoadTime: pageResults.loadTime
      };

      // Accessibility audit
      const accessibilityResults = await page.evaluate(() => {
        const issues = [];

        // Check for missing alt text
        const images = document.querySelectorAll('img');
        images.forEach((img, index) => {
          if (!img.getAttribute('alt') && !img.getAttribute('aria-label')) {
            issues.push({
              type: 'missing-alt',
              element: `img[${index}]`,
              src: img.src
            });
          }
        });

        // Check for missing labels
        const inputs = document.querySelectorAll('input, select, textarea');
        inputs.forEach((input, index) => {
          if (!input.getAttribute('aria-label') && !input.getAttribute('aria-labelledby') &&
              !document.querySelector(`label[for="${input.id}"]`)) {
            issues.push({
              type: 'missing-label',
              element: `${input.tagName}[${index}]`,
              id: input.id
            });
          }
        });

        // Check color contrast (basic check)
        const elements = document.querySelectorAll('*');
        elements.forEach((el, index) => {
          const style = window.getComputedStyle(el);
          if (style.color && style.backgroundColor) {
            // This is a simplified check - real contrast checking requires more complex logic
            if (style.color === style.backgroundColor) {
              issues.push({
                type: 'poor-contrast',
                element: `${el.tagName}[${index}]`,
                color: style.color,
                background: style.backgroundColor
              });
            }
          }
        });

        return {
          issues,
          totalIssues: issues.length,
          score: Math.max(0, 100 - (issues.length * 5))
        };
      });

      pageResults.accessibility = accessibilityResults;

      // SEO audit
      const seoResults = await page.evaluate(() => {
        const issues = [];

        // Check title
        const title = document.title;
        if (!title || title.length < 10) {
          issues.push({ type: 'poor-title', title });
        }

        // Check meta description
        const metaDesc = document.querySelector('meta[name="description"]');
        if (!metaDesc || !metaDesc.getAttribute('content') || metaDesc.getAttribute('content').length < 50) {
          issues.push({ type: 'missing-meta-description' });
        }

        // Check headings hierarchy
        const h1s = document.querySelectorAll('h1');
        if (h1s.length === 0) {
          issues.push({ type: 'missing-h1' });
        } else if (h1s.length > 1) {
          issues.push({ type: 'multiple-h1', count: h1s.length });
        }

        // Check for broken links (basic check)
        const links = document.querySelectorAll('a');
        links.forEach((link, index) => {
          const href = link.getAttribute('href');
          if (href && !href.startsWith('http') && !href.startsWith('/') && !href.startsWith('#') && !href.startsWith('mailto:')) {
            issues.push({ type: 'suspicious-link', href, index });
          }
        });

        return {
          title,
          metaDescription: metaDesc?.getAttribute('content') || '',
          h1Count: h1s.length,
          issues,
          score: Math.max(0, 100 - (issues.length * 10))
        };
      });

      pageResults.seo = seoResults;

      // Security audit
      const securityResults = await page.evaluate(() => {
        const issues = [];

        // Check for mixed content
        const scripts = document.querySelectorAll('script[src]');
        scripts.forEach(script => {
          const src = script.getAttribute('src');
          if (src && src.startsWith('http://') && window.location.protocol === 'https:') {
            issues.push({ type: 'mixed-content', src });
          }
        });

        // Check for insecure forms
        const forms = document.querySelectorAll('form');
        forms.forEach(form => {
          const action = form.getAttribute('action');
          if (action && action.startsWith('http://') && window.location.protocol === 'https:') {
            issues.push({ type: 'insecure-form', action });
          }
        });

        // Check for exposed sensitive data (basic pattern matching)
        const bodyText = document.body?.textContent || '';
        const sensitivePatterns = [
          /\b\d{4}[\s-]?\d{4}[\s-]?\d{4}[\s-]?\d{4}\b/g, // Credit cards
          /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b/g, // Emails (exposed)
          /password|api[_-]?key|secret|token/gi // Sensitive keywords
        ];

        sensitivePatterns.forEach(pattern => {
          if (pattern.test(bodyText)) {
            issues.push({ type: 'potential-data-exposure', pattern: pattern.toString() });
          }
        });

        return {
          issues,
          score: Math.max(0, 100 - (issues.length * 20))
        };
      });

      pageResults.security = securityResults;

      // Functional testing
      const functionalResults = await page.evaluate(() => {
        const issues = [];

        // Check for unhandled errors in the console (already captured above)
        // Check for broken images
        const images = document.querySelectorAll('img');
        let brokenImages = 0;
        images.forEach(img => {
          if (img.naturalWidth === 0 && img.naturalHeight === 0 && img.src) {
            brokenImages++;
          }
        });

        if (brokenImages > 0) {
          issues.push({ type: 'broken-images', count: brokenImages });
        }

        // Check for missing CSS
        const elements = document.querySelectorAll('*');
        let invisibleElements = 0;
        elements.forEach(el => {
          const rect = el.getBoundingClientRect();
          if (rect.width === 0 && rect.height === 0 && el.textContent?.trim()) {
            invisibleElements++;
          }
        });

        if (invisibleElements > 5) { // Allow some invisible elements
          issues.push({ type: 'invisible-content', count: invisibleElements });
        }

        // Check for JavaScript errors (already captured via pageerror)

        return {
          brokenImages,
          invisibleElements,
          issues,
          overallHealth: issues.length === 0 ? 'GOOD' : issues.length < 3 ? 'FAIR' : 'POOR'
        };
      });

      pageResults.functional = functionalResults;

      // Aggregate issues
      const allIssues = [
        ...pageResults.errors,
        ...pageResults.accessibility.issues || [],
        ...pageResults.seo.issues || [],
        ...pageResults.security.issues || [],
        ...pageResults.functional.issues || []
      ];

      // Categorize issues
      pageResults.errors = allIssues.filter(i => i.type === 'javascript' || i.type === 'console' || i.type === 'network' || i.type === 'http');
      pageResults.warnings = allIssues.filter(i => ['missing-alt', 'missing-label', 'poor-title', 'missing-meta-description'].includes(i.type));
      pageResults.critical = allIssues.filter(i => ['mixed-content', 'insecure-form', 'potential-data-exposure', 'multiple-h1', 'broken-images'].includes(i.type));

    } catch (error) {
      console.error(`❌ AUDIT FAILED for ${pageName}:`, error.message);
      pageResults.errors.push({
        type: 'audit-failure',
        message: error.message,
        stack: error.stack,
        timestamp: Date.now()
      });
    } finally {
      await page.close();
    }

    return pageResults;
  }

  async auditAllPages() {
    const pages = [
      { url: '/', name: 'Home' },
      { url: '/enterprise', name: 'Enterprise' },
      { url: '/auth/login', name: 'Login' },
      { url: '/auth/signup', name: 'Signup' },
      { url: '/auth/reset-password', name: 'Reset Password' },
      { url: '/explore', name: 'Explore' },
      { url: '/events', name: 'Events' },
      { url: '/messages', name: 'Messages' },
      { url: '/profile/test-user', name: 'Profile' },
      { url: '/settings', name: 'Settings' }
    ];

    console.log('🔥  Ω AUDITOR - TESTING ALL PAGES');

    for (const pageConfig of pages) {
      try {
        const result = await this.auditPage(`${this.baseUrl}${pageConfig.url}`, pageConfig.name);
        this.results.pages[pageConfig.name] = result;

        // Log immediate results
        console.log(`📊 ${pageConfig.name}:`);
        console.log(`   Load Time: ${result.loadTime}ms`);
        console.log(`   Errors: ${result.errors.length}`);
        console.log(`   Warnings: ${result.warnings.length}`);
        console.log(`   Critical: ${result.critical.length}`);
        console.log(`   Accessibility Score: ${result.accessibility.score || 'N/A'}`);
        console.log(`   SEO Score: ${result.seo.score || 'N/A'}`);
        console.log(`   Security Score: ${result.security.score || 'N/A'}`);
        console.log('');

      } catch (error) {
        console.error(`💥 CRITICAL FAILURE on ${pageConfig.name}:`, error);
        this.results.errors.push({
          page: pageConfig.name,
          error: error.message,
          timestamp: Date.now()
        });
      }
    }
  }

  generateReport() {
    console.log('\n🎯  Ω AUDITOR - FINAL REPORT');

    const summary = {
      totalPages: Object.keys(this.results.pages).length,
      totalErrors: 0,
      totalWarnings: 0,
      totalCritical: 0,
      averageLoadTime: 0,
      averageAccessibilityScore: 0,
      averageSeoScore: 0,
      averageSecurityScore: 0
    };

    let totalLoadTime = 0;
    let totalAccessibilityScore = 0;
    let totalSeoScore = 0;
    let totalSecurityScore = 0;

    for (const [pageName, pageData] of Object.entries(this.results.pages)) {
      summary.totalErrors += pageData.errors.length;
      summary.totalWarnings += pageData.warnings.length;
      summary.totalCritical += pageData.critical.length;

      totalLoadTime += pageData.loadTime;
      totalAccessibilityScore += pageData.accessibility.score || 0;
      totalSeoScore += pageData.seo.score || 0;
      totalSecurityScore += pageData.security.score || 0;
    }

    summary.averageLoadTime = totalLoadTime / summary.totalPages;
    summary.averageAccessibilityScore = totalAccessibilityScore / summary.totalPages;
    summary.averageSeoScore = totalSeoScore / summary.totalPages;
    summary.averageSecurityScore = totalSecurityScore / summary.totalPages;

    this.results.summary = summary;

    console.log('='.repeat(80));
    console.log(' Ω COMPREHENSIVE AUDIT RESULTS');
    console.log('='.repeat(80));
    console.log(`Total Pages Audited: ${summary.totalPages}`);
    console.log(`Average Load Time: ${summary.averageLoadTime.toFixed(0)}ms`);
    console.log(`Total Errors: ${summary.totalErrors}`);
    console.log(`Total Warnings: ${summary.totalWarnings}`);
    console.log(`Total Critical Issues: ${summary.totalCritical}`);
    console.log(`Average Accessibility Score: ${summary.averageAccessibilityScore.toFixed(1)}/100`);
    console.log(`Average SEO Score: ${summary.averageSeoScore.toFixed(1)}/100`);
    console.log(`Average Security Score: ${summary.averageSecurityScore.toFixed(1)}/100`);

    // Grade the overall application
    const overallScore = (
      (summary.averageAccessibilityScore * 0.3) +
      (summary.averageSeoScore * 0.2) +
      (summary.averageSecurityScore * 0.3) +
      (summary.averageLoadTime < 2000 ? 100 : summary.averageLoadTime < 5000 ? 80 : 60) * 0.2
    );

    const grade = overallScore >= 90 ? 'A+' : overallScore >= 80 ? 'A' : overallScore >= 70 ? 'B' : overallScore >= 60 ? 'C' : overallScore >= 50 ? 'D' : 'F';

    console.log(`\n🎓 OVERALL GRADE: ${grade} (${overallScore.toFixed(1)}/100)`);

    if (summary.totalCritical > 0) {
      console.log('\n🚨 CRITICAL ISSUES DETECTED - REQUIRES IMMEDIATE ATTENTION:');
      for (const [pageName, pageData] of Object.entries(this.results.pages)) {
        if (pageData.critical.length > 0) {
          console.log(`  ${pageName}: ${pageData.critical.length} critical issues`);
          pageData.critical.forEach(issue => {
            console.log(`    • ${issue.type}: ${issue.message || JSON.stringify(issue)}`);
          });
        }
      }
    }

    if (summary.totalErrors > 0) {
      console.log('\n⚠️  ERRORS DETECTED:');
      for (const [pageName, pageData] of Object.entries(this.results.pages)) {
        if (pageData.errors.length > 0) {
          console.log(`  ${pageName}: ${pageData.errors.length} errors`);
        }
      }
    }

    console.log('\n📸 Screenshots saved to: audits/screenshots/');
    console.log('📋 Full report available in: audits/comprehensive-report.json');

    return this.results;
  }

  async saveReport() {
    // Create audits directory
    const auditDir = path.join(__dirname, '../../audits');
    const screenshotDir = path.join(auditDir, 'screenshots');

    if (!fs.existsSync(auditDir)) {
      fs.mkdirSync(auditDir, { recursive: true });
    }

    if (!fs.existsSync(screenshotDir)) {
      fs.mkdirSync(screenshotDir, { recursive: true });
    }

    // Save comprehensive report
    const reportPath = path.join(auditDir, 'comprehensive-report.json');
    fs.writeFileSync(reportPath, JSON.stringify(this.results, null, 2));

    console.log(`📋 Report saved to: ${reportPath}`);
  }

  async cleanup() {
    if (this.browser) {
      await this.browser.close();
    }
  }
}

// Run the audit
async function runComprehensiveAudit() {
  const auditor = new ComprehensiveAuditor();

  try {
    await auditor.initialize();
    await auditor.auditAllPages();
    const results = auditor.generateReport();
    await auditor.saveReport();

    return results;
  } catch (error) {
    console.error('💥 AUDIT SYSTEM FAILURE:', error);
    throw error;
  } finally {
    await auditor.cleanup();
  }
}

// Export for use in other scripts
module.exports = { ComprehensiveAuditor, runComprehensiveAudit };

// Run if called directly
if (require.main === module) {
  runComprehensiveAudit()
    .then(() => {
      console.log('\n✅  Ω AUDIT COMPLETE');
      process.exit(0);
    })
    .catch((error) => {
      console.error('\n❌  Ω AUDIT FAILED:', error);
      process.exit(1);
    });
}
