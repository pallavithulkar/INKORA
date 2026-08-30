const { chromium } = require('playwright');

(async () => {
  const browser = await chromium.launch({
    headless: true,
    args: ['--no-sandbox'],
    executablePath: 'C:\\Users\\Thulkar\\AppData\\Local\\ms-playwright\\chromium-1234\\chrome-win64\\chrome.exe'
  });
  const page = await browser.newPage();

  const pages = [
    'http://localhost:8080/index.html',
    'http://localhost:8080/about.html',
    'http://localhost:8080/services.html',
    'http://localhost:8080/showcase.html',
    'http://localhost:8080/contact.html',
  ];

  const errors = [];
  page.on('console', msg => {
    if (msg.type() === 'error') {
      errors.push(`[${msg.url()}] ${msg.text()}`);
    }
  });
  page.on('pageerror', err => {
    errors.push(`PAGE ERROR: ${err.message}`);
  });

  for (const url of pages) {
    const pageErrors = [];
    page.removeAllListeners('console');
    page.removeAllListeners('pageerror');
    page.on('console', msg => {
      if (msg.type() === 'error') pageErrors.push(msg.text());
    });
    page.on('pageerror', err => pageErrors.push(err.message));

    let resp, status = 'no response', title = '', h1Text = 'NO H1';
    try {
      resp = await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 15000 });
      await page.waitForTimeout(2000);
      status = resp ? resp.status() : 'no response';
      title = await page.title();
      const h1 = await page.$('h1');
      h1Text = h1 ? await h1.innerText() : 'NO H1 FOUND';
    } catch (e) {
      pageErrors.push(`Navigation: ${e.message}`);
    }

    // Check H1 exists
    if (!h1Text || h1Text === 'NO H1') {
      const h1 = await page.$('h1');
      h1Text = h1 ? await h1.innerText() : 'NO H1 FOUND';
    }

    console.log(`\n=== ${url} ===`);
    console.log(`Status: ${status}`);
    console.log(`Title: ${title}`);
    console.log(`H1: ${h1Text.substring(0, 60)}`);
    if (pageErrors.length) {
      console.log(`ERRORS: ${pageErrors.join('; ')}`);
    } else {
      console.log('Console errors: NONE');
    }
  }

  // Check nav links work
  await page.goto('http://localhost:8080/index.html', { waitUntil: 'networkidle' });
  const navLinks = await page.$$eval('.nav-link', links => links.map(l => l.href));
  console.log(`\n=== NAV LINKS ===`);
  navLinks.forEach(h => console.log(h));

  // Check service cards exist
  await page.goto('http://localhost:8080/index.html', { waitUntil: 'networkidle' });
  const serviceCards = await page.$$('.service-card');
  console.log(`\nService cards on home: ${serviceCards.length}`);

  const showcaseCards = await page.$$('.showcase-card');
  console.log(`Showcase cards: ${showcaseCards.length}`);

  const filterChips = await page.$$('.filter-chip');
  console.log(`Filter chips: ${filterChips.length}`);

  await browser.close();
  console.log('\n✅ Test complete');
})().catch(e => { console.error('Test failed:', e.message); process.exit(1); });
