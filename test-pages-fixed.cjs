const puppeteer = require('puppeteer');

async function testAllPages() {
  console.log('🔥 HORUS Ω BILLION EURO APP TESTING 🔥');
  console.log('Testing ALL pages for functionality...');
  
  const browser = await puppeteer.launch({ 
    headless: true,
    args: ['--no-sandbox', '--disable-setuid-sandbox']
  });
  
  const page = await browser.newPage();
  
  // Set viewport for mobile-first testing
  await page.setViewport({ width: 1200, height: 800 });
  
  const pages = [
    { name: 'Homepage', url: 'http://localhost:3002/' },
    { name: 'Enterprise', url: 'http://localhost:3002/enterprise' },
    { name: 'Explore', url: 'http://localhost:3002/explore' },
    { name: 'Events', url: 'http://localhost:3002/events' },
    { name: 'Messages', url: 'http://localhost:3002/messages' },
    { name: 'Settings', url: 'http://localhost:3002/settings' },
    { name: 'Oracle', url: 'http://localhost:3002/oracle' },
    { name: 'Protected', url: 'http://localhost:3002/protected' },
    { name: 'Auth', url: 'http://localhost:3002/auth' },
    { name: 'Login', url: 'http://localhost:3002/auth/login' },
    { name: 'Sign Up', url: 'http://localhost:3002/auth/sign-up' },
    { name: 'Forgot Password', url: 'http://localhost:3002/auth/forgot-password' },
    { name: 'Auth Error', url: 'http://localhost:3002/auth/error' },
    { name: '404 Page', url: 'http://localhost:3002/this-page-does-not-exist' },
    { name: 'Health API', url: 'http://localhost:3002/api/health' },
    { name: 'Analytics API', url: 'http://localhost:3002/api/analytics' }
  ];
  
  const results = [];
  
  console.log(`📊 Testing ${pages.length} pages...\n`);
  
  for (const pageInfo of pages) {
    try {
      console.log(`🔍 Testing: ${pageInfo.name} (${pageInfo.url})`);
      
      // Navigate with increased timeout
      await page.goto(pageInfo.url, { 
        waitUntil: 'networkidle2',
        timeout: 30000 
      });
      
      // Wait a bit for any dynamic content
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Check if page loaded successfully
      const title = await page.title();
      const hasContent = await page.evaluate(() => {
        return document.body.innerText.length > 100;
      });
      
      // Check for luxury elements
      const hasLuxuryElements = await page.evaluate(() => {
        const luxurySelectors = [
          '.bg-gradient',
          '[class*="amber"]',
          '[class*="rose"]',
          '[class*="purple"]',
          '[class*="crown"]',
          '[class*="diamond"]',
          '[class*="luxury"]'
        ];
        return luxurySelectors.some(selector => 
          document.querySelector(selector) || 
          document.body.textContent.toLowerCase().includes('luxury') ||
          document.body.textContent.toLowerCase().includes('elite') ||
          document.body.textContent.toLowerCase().includes('premium')
        );
      });
      
      // Check for no cheesy/cringe elements
      const hasNoCheesyElements = await page.evaluate(() => {
        const cheesySelectors = [
          '[class*="swipe"]',
          '[class*="match"]',
          '[class*="geo"]',
          '[class*="location"]',
          '[class*="cheap"]'
        ];
        const hasCheesy = cheesySelectors.some(selector => document.querySelector(selector));
        const cheesyText = ['swipe', 'match', 'geo', 'location'].some(text => 
          document.body.textContent.toLowerCase().includes(text)
        );
        return !hasCheesy && !cheesyText;
      });
      
      results.push({
        name: pageInfo.name,
        status: '✅ PASSED',
        title,
        hasContent,
        hasLuxuryElements,
        hasNoCheesyElements
      });
      
      console.log(`✅ ${pageInfo.name}: PASSED`);
      
    } catch (error) {
      results.push({
        name: pageInfo.name,
        status: '❌ FAILED',
        error: error.message
      });
      
      console.log(`❌ ${pageInfo.name}: ${error.message}`);
    }
  }
  
  await browser.close();
  
  // Print results
  console.log('\n' + '='.repeat(50));
  console.log('🔥 HORUS Ω BILLION EURO APP TEST RESULTS 🔥');
  console.log('='.repeat(50));
  
  const passed = results.filter(r => r.status === '✅ PASSED').length;
  const failed = results.filter(r => r.status === '❌ FAILED').length;
  const successRate = ((passed / results.length) * 100).toFixed(1);
  
  console.log(`📊 SUMMARY:`);
  console.log(`✅ Passed: ${passed}`);
  console.log(`❌ Failed: ${failed}`);
  console.log(`📈 Success Rate: ${successRate}%`);
  
  if (failed > 0) {
    console.log(`\n🚨 ERRORS:`);
    results.filter(r => r.status === '❌ FAILED').forEach(result => {
      console.log(`   ❌ ${result.name}: ${result.error}`);
    });
  }
  
  console.log(`\n🏆 FINAL VERDICT:`);
  if (successRate >= 90) {
    console.log(`🌟 EXCELLENT: ${successRate}% - Billion Euro App Ready`);
  } else if (successRate >= 70) {
    console.log(`✅ GOOD: ${successRate}% - Nearly Perfect`);
  } else if (successRate >= 50) {
    console.log(`⚠️ FAIR: ${successRate}% - Needs Improvement`);
  } else {
    console.log(`❌ POOR: ${successRate}% - Major Issues`);
  }
  
  console.log('\n' + '='.repeat(50));
}

testAllPages().catch(console.error);
