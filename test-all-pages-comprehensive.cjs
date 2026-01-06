const puppeteer = require('puppeteer');
const { AxeBuilder } = require('@axe-core/playwright');

async function testAllPages() {
  console.log('🔥 HORUS Ω OMNIMIRROR COMPREHENSIVE PAGE TESTING 🔥');
  console.log('Testing ALL pages for 100% functionality...\n');

  const browser = await puppeteer.launch({ 
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  // Set viewport and timeout
  await page.setViewport({ width: 1920, height: 1080 });
  page.setDefaultTimeout(60000);

  const results = {
    passed: 0,
    failed: 0,
    errors: [],
    details: []
  };

  // ALL PAGES TO TEST - Complete inventory
  const pages = [
    // Core pages
    { url: '/', name: 'Homepage', type: 'core' },
    { url: '/enterprise', name: 'Enterprise', type: 'core' },
    { url: '/explore', name: 'Explore', type: 'core' },
    { url: '/events', name: 'Events', type: 'core' },
    { url: '/messages', name: 'Messages', type: 'core' },
    { url: '/settings', name: 'Settings', type: 'core' },
    { url: '/oracle', name: 'Oracle', type: 'core' },
    { url: '/protected', name: 'Protected', type: 'core' },
    
    // Auth pages
    { url: '/auth', name: 'Auth', type: 'auth' },
    { url: '/auth/login', name: 'Login', type: 'auth' },
    { url: '/auth/sign-up', name: 'Sign Up', type: 'auth' },
    { url: '/auth/forgot-password', name: 'Forgot Password', type: 'auth' },
    { url: '/auth/error', name: 'Auth Error', type: 'auth' },
    
    // Error pages
    { url: '/this-page-does-not-exist', name: '404 Page', type: 'error', expect404: true },
    
    // API endpoints (should return JSON, not HTML)
    { url: '/api/health', name: 'Health API', type: 'api', expectJSON: true },
    { url: '/api/analytics', name: 'Analytics API', type: 'api', expectJSON: true },
  ];

  console.log(`📊 Testing ${pages.length} pages across all categories...\n`);

  for (const pageInfo of pages) {
    try {
      console.log(`🔍 Testing: ${pageInfo.name} (${pageInfo.url})`);
      
      const startTime = Date.now();
      
      // Navigate to page
      const response = await page.goto(pageInfo.url, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });
      
      const loadTime = Date.now() - startTime;
      
      // Check response status
      const statusCode = response.status();
      
      if (pageInfo.expect404 && statusCode === 404) {
        console.log(`✅ ${pageInfo.name}: Correctly returned 404 (${loadTime}ms)`);
        results.passed++;
        results.details.push({
          page: pageInfo.name,
          status: 'PASS',
          reason: 'Correctly returned 404',
          loadTime,
          statusCode
        });
        continue;
      }
      
      if (pageInfo.expectJSON) {
        // For API endpoints, check if we get JSON
        const contentType = response.headers()['content-type'];
        if (contentType && contentType.includes('application/json')) {
          console.log(`✅ ${pageInfo.name}: API endpoint working (${loadTime}ms)`);
          results.passed++;
          results.details.push({
            page: pageInfo.name,
            status: 'PASS',
            reason: 'API endpoint returned JSON',
            loadTime,
            statusCode,
            contentType
          });
        } else {
          console.log(`❌ ${pageInfo.name}: API endpoint didn't return JSON`);
          results.failed++;
          results.errors.push(`${pageInfo.name}: API endpoint didn't return JSON`);
          results.details.push({
            page: pageInfo.name,
            status: 'FAIL',
            reason: 'API endpoint didn't return JSON',
            loadTime,
            statusCode,
            contentType
          });
        }
        continue;
      }
      
      if (statusCode >= 400) {
        console.log(`❌ ${pageInfo.name}: HTTP ${statusCode}`);
        results.failed++;
        results.errors.push(`${pageInfo.name}: HTTP ${statusCode}`);
        results.details.push({
          page: pageInfo.name,
          status: 'FAIL',
          reason: `HTTP ${statusCode}`,
          loadTime,
          statusCode
        });
        continue;
      }
      
      // Check if page loaded content
      const content = await page.content();
      if (content.length < 1000) {
        console.log(`❌ ${pageInfo.name}: Page content too small (${content.length} chars)`);
        results.failed++;
        results.errors.push(`${pageInfo.name}: Page content too small`);
        results.details.push({
          page: pageInfo.name,
          status: 'FAIL',
          reason: `Page content too small (${content.length} chars)`,
          loadTime,
          contentLength: content.length
        });
        continue;
      }
      
      // Check for common page elements
      const hasTitle = await page.$('title');
      const hasBody = await page.$('body');
      const hasMainContent = await page.$('main, .main, #main, [role="main"]');
      
      if (!hasTitle || !hasBody) {
        console.log(`❌ ${pageInfo.name}: Missing basic HTML structure`);
        results.failed++;
        results.errors.push(`${pageInfo.name}: Missing basic HTML structure`);
        results.details.push({
          page: pageInfo.name,
          status: 'FAIL',
          reason: 'Missing basic HTML structure',
          loadTime,
          hasTitle: !!hasTitle,
          hasBody: !!hasBody
        });
        continue;
      }
      
      // Accessibility check (only for HTML pages, not APIs)
      if (!pageInfo.expectJSON) {
        try {
          const accessibilityResults = await new AxeBuilder({ page }).analyze();
          const violations = accessibilityResults.violations;
          
          if (violations.length > 0) {
            console.log(`⚠️ ${pageInfo.name}: ${violations.length} accessibility issues`);
            results.details.push({
              page: pageInfo.name,
              status: 'PASS_WITH_WARNINGS',
              reason: `${violations.length} accessibility issues`,
              loadTime,
              violations: violations.length
            });
          } else {
            console.log(`♿ ${pageInfo.name}: Accessibility OK`);
          }
        } catch (axeError) {
          console.log(`⚠️ ${pageInfo.name}: Could not run accessibility check`);
        }
      }
      
      // Performance check
      const performanceMetrics = await page.evaluate(() => {
        const navigation = performance.getEntriesByType('navigation')[0];
        return {
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
          loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
          firstPaint: performance.getEntriesByType('paint')[0]?.startTime || 0,
          firstContentfulPaint: performance.getEntriesByType('paint')[1]?.startTime || 0
        };
      });
      
      console.log(`✅ ${pageInfo.name}: PASS (${loadTime}ms load, ${performanceMetrics.domContentLoaded}ms DOM)`);
      results.passed++;
      results.details.push({
        page: pageInfo.name,
        status: 'PASS',
        reason: 'Page loaded successfully',
        loadTime,
        statusCode,
        performance: performanceMetrics,
        hasMainContent: !!hasMainContent
      });
      
      // Take screenshot for visual verification
      try {
        await page.screenshot({ 
          path: `screenshots/${pageInfo.name.toLowerCase().replace(/\s+/g, '-')}.png`,
          fullPage: false 
        });
      } catch (screenshotError) {
        console.log(`⚠️ Could not take screenshot for ${pageInfo.name}`);
      }
      
    } catch (error) {
      console.log(`❌ ${pageInfo.name}: ${error.message}`);
      results.failed++;
      results.errors.push(`${pageInfo.name}: ${error.message}`);
      results.details.push({
        page: pageInfo.name,
        status: 'ERROR',
        reason: error.message,
        error: error.message
      });
    }
    
    // Small delay between tests
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  await browser.close();

  // Generate comprehensive report
  console.log('\n' + '='.repeat(80));
  console.log('🔥 HORUS Ω OMNIMIRROR COMPREHENSIVE TEST RESULTS 🔥');
  console.log('='.repeat(80));
  
  console.log(`\n📊 SUMMARY:`);
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  console.log(`📈 Success Rate: ${((results.passed / (results.passed + results.failed)) * 100).toFixed(1)}%`);
  
  if (results.errors.length > 0) {
    console.log(`\n🚨 ERRORS:`);
    results.errors.forEach(error => console.log(`   ❌ ${error}`));
  }
  
  // Category breakdown
  const categories = {};
  results.details.forEach(detail => {
    const pageInfo = pages.find(p => p.name === detail.page);
    const category = pageInfo?.type || 'unknown';
    if (!categories[category]) {
      categories[category] = { pass: 0, fail: 0, total: 0 };
    }
    categories[category].total++;
    if (detail.status === 'PASS') {
      categories[category].pass++;
    } else {
      categories[category].fail++;
    }
  });
  
  console.log(`\n📋 BREAKDOWN BY CATEGORY:`);
  Object.entries(categories).forEach(([category, stats]) => {
    const rate = ((stats.pass / stats.total) * 100).toFixed(1);
    console.log(`   ${category.toUpperCase()}: ${stats.pass}/${stats.total} (${rate}%)`);
  });
  
  // Performance analysis
  const performanceData = results.details
    .filter(d => d.performance)
    .map(d => ({ page: d.page, loadTime: d.loadTime, ...d.performance }));
  
  if (performanceData.length > 0) {
    console.log(`\n⚡ PERFORMANCE ANALYSIS:`);
    const avgLoadTime = performanceData.reduce((sum, d) => sum + d.loadTime, 0) / performanceData.length;
    const avgDomTime = performanceData.reduce((sum, d) => sum + d.performance.domContentLoaded, 0) / performanceData.length;
    
    console.log(`   Average Load Time: ${avgLoadTime.toFixed(0)}ms`);
    console.log(`   Average DOM Time: ${avgDomTime.toFixed(0)}ms`);
    
    const slowestPage = performanceData.reduce((max, d) => d.loadTime > max.loadTime ? d : max);
    const fastestPage = performanceData.reduce((min, d) => d.loadTime < min.loadTime ? d : min);
    
    console.log(`   Fastest Page: ${fastestPage.page} (${fastestPage.loadTime}ms)`);
    console.log(`   Slowest Page: ${slowestPage.page} (${slowestPage.loadTime}ms)`);
  }
  
  // Final verdict
  const successRate = (results.passed / (results.passed + results.failed)) * 100;
  
  console.log(`\n🏆 FINAL VERDICT:`);
  if (successRate >= 95) {
    console.log(`🎉 EXCELLENT: ${successRate.toFixed(1)}% success rate - PRODUCTION READY!`);
  } else if (successRate >= 85) {
    console.log(`✅ GOOD: ${successRate.toFixed(1)}% success rate - Nearly production ready`);
  } else if (successRate >= 70) {
    console.log(`⚠️ FAIR: ${successRate.toFixed(1)}% success rate - Needs improvements`);
  } else {
    console.log(`❌ POOR: ${successRate.toFixed(1)}% success rate - Major issues detected`);
  }
  
  // Save detailed results
  const fs = require('fs');
  const reportData = {
    timestamp: new Date().toISOString(),
    summary: {
      total: results.passed + results.failed,
      passed: results.passed,
      failed: results.failed,
      successRate: successRate
    },
    categories,
    performance: {
      average: {
        loadTime: performanceData.length > 0 ? performanceData.reduce((sum, d) => sum + d.loadTime, 0) / performanceData.length : 0,
        domTime: performanceData.length > 0 ? performanceData.reduce((sum, d) => sum + d.performance.domContentLoaded, 0) / performanceData.length : 0
      },
      slowest: slowestPage,
      fastest: fastestPage
    },
    details: results.details,
    errors: results.errors
  };
  
  fs.writeFileSync('comprehensive-test-report.json', JSON.stringify(reportData, null, 2));
  console.log(`\n📄 Detailed report saved to: comprehensive-test-report.json`);
  
  return results;
}

// Run the tests
testAllPages().catch(console.error);
