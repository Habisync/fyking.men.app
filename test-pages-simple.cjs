const puppeteer = require('puppeteer');

async function testAllPagesSimple() {
  console.log('🔥 HORUS Ω OMNIMIRROR PAGE TESTING 🔥');
  console.log('Testing ALL pages for functionality...\n');

  const browser = await puppeteer.launch({ 
    headless: false,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  const page = await browser.newPage();

  await page.setViewport({ width: 1920, height: 1080 });
  page.setDefaultTimeout(30000);

  const results = {
    passed: 0,
    failed: 0,
    errors: [],
    details: []
  };

  // ALL PAGES TO TEST
  const pages = [
    { url: 'http://localhost:3000/', name: 'Homepage' },
    { url: 'http://localhost:3000/enterprise', name: 'Enterprise' },
    { url: 'http://localhost:3000/explore', name: 'Explore' },
    { url: 'http://localhost:3000/events', name: 'Events' },
    { url: 'http://localhost:3000/messages', name: 'Messages' },
    { url: 'http://localhost:3000/settings', name: 'Settings' },
    { url: 'http://localhost:3000/oracle', name: 'Oracle' },
    { url: 'http://localhost:3000/protected', name: 'Protected' },
    { url: 'http://localhost:3000/auth', name: 'Auth' },
    { url: 'http://localhost:3000/auth/login', name: 'Login' },
    { url: 'http://localhost:3000/auth/sign-up', name: 'Sign Up' },
    { url: 'http://localhost:3000/auth/forgot-password', name: 'Forgot Password' },
    { url: 'http://localhost:3000/auth/error', name: 'Auth Error' },
    { url: 'http://localhost:3000/this-page-does-not-exist', name: '404 Page', expect404: true },
    { url: 'http://localhost:3000/api/health', name: 'Health API', expectJSON: true },
    { url: 'http://localhost:3000/api/analytics', name: 'Analytics API', expectJSON: true },
  ];

  console.log(`📊 Testing ${pages.length} pages...\n`);

  for (const pageInfo of pages) {
    try {
      console.log(`🔍 Testing: ${pageInfo.name} (${pageInfo.url})`);
      
      const startTime = Date.now();
      
      const response = await page.goto(pageInfo.url, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });
      
      const loadTime = Date.now() - startTime;
      const statusCode = response.status();
      
      if (pageInfo.expect404 && statusCode === 404) {
        console.log(`✅ ${pageInfo.name}: Correctly returned 404 (${loadTime}ms)`);
        results.passed++;
        continue;
      }
      
      if (pageInfo.expectJSON) {
        const contentType = response.headers()['content-type'];
        if (contentType && contentType.includes('application/json')) {
          console.log(`✅ ${pageInfo.name}: API working (${loadTime}ms)`);
          results.passed++;
        } else {
          console.log(`❌ ${pageInfo.name}: API failed`);
          results.failed++;
          results.errors.push(`${pageInfo.name}: API failed`);
        }
        continue;
      }
      
      if (statusCode >= 400) {
        console.log(`❌ ${pageInfo.name}: HTTP ${statusCode}`);
        results.failed++;
        results.errors.push(`${pageInfo.name}: HTTP ${statusCode}`);
        continue;
      }
      
      const content = await page.content();
      if (content.length < 1000) {
        console.log(`❌ ${pageInfo.name}: Content too small`);
        results.failed++;
        results.errors.push(`${pageInfo.name}: Content too small`);
        continue;
      }
      
      const hasTitle = await page.$('title');
      const hasBody = await page.$('body');
      
      if (!hasTitle || !hasBody) {
        console.log(`❌ ${pageInfo.name}: Missing HTML structure`);
        results.failed++;
        results.errors.push(`${pageInfo.name}: Missing HTML structure`);
        continue;
      }
      
      console.log(`✅ ${pageInfo.name}: PASS (${loadTime}ms)`);
      results.passed++;
      
      // Take screenshot
      try {
        await page.screenshot({ 
          path: `screenshots/${pageInfo.name.toLowerCase().replace(/\s+/g, '-')}.png`,
          fullPage: false 
        });
      } catch (e) {
        // Ignore screenshot errors
      }
      
    } catch (error) {
      console.log(`❌ ${pageInfo.name}: ${error.message}`);
      results.failed++;
      results.errors.push(`${pageInfo.name}: ${error.message}`);
    }
    
    await new Promise(resolve => setTimeout(resolve, 1000));
  }

  await browser.close();

  console.log('\n' + '='.repeat(60));
  console.log('🔥 HORUS Ω OMNIMIRROR TEST RESULTS 🔥');
  console.log('='.repeat(60));
  
  console.log(`\n📊 SUMMARY:`);
  console.log(`✅ Passed: ${results.passed}`);
  console.log(`❌ Failed: ${results.failed}`);
  
  const successRate = (results.passed / (results.passed + results.failed)) * 100;
  console.log(`📈 Success Rate: ${successRate.toFixed(1)}%`);
  
  if (results.errors.length > 0) {
    console.log(`\n🚨 ERRORS:`);
    results.errors.forEach(error => console.log(`   ❌ ${error}`));
  }
  
  console.log(`\n🏆 FINAL VERDICT:`);
  if (successRate >= 95) {
    console.log(`🎉 EXCELLENT: ${successRate.toFixed(1)}% - PRODUCTION READY!`);
  } else if (successRate >= 85) {
    console.log(`✅ GOOD: ${successRate.toFixed(1)}% - Nearly ready`);
  } else if (successRate >= 70) {
    console.log(`⚠️ FAIR: ${successRate.toFixed(1)}% - Needs improvements`);
  } else {
    console.log(`❌ POOR: ${successRate.toFixed(1)}% - Major issues`);
  }
  
  return results;
}

// Run the tests
testAllPagesSimple().catch(console.error);
